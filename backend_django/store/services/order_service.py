"""Logique métier transactionnelle des commandes E-commerce et Caisse POS."""

from decimal import Decimal, ROUND_HALF_UP
import secrets

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from store.models import (
    CurrencyCode,
    Customer,
    Order,
    OrderChannel,
    OrderItem,
    OrderPaymentLeg,
    OrderStatus,
    PaymentMethodConfig,
    PaymentMethodId,
    Product,
    PromoCode,
    StockMovement,
    StoreSettings,
)

MANUAL_VERIFICATION_METHODS = {
    PaymentMethodId.CHECK,
    PaymentMethodId.MONCASH,
    PaymentMethodId.NATCASH,
    PaymentMethodId.TRANSFER_SOGEBANK_GDS,
    PaymentMethodId.TRANSFER_SOGEBANK_US,
    PaymentMethodId.TRANSFER_UNIBANK_US,
    PaymentMethodId.TRANSFER_ZELLE,
}


def _q2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def generate_order_number(channel: str) -> str:
    prefix = "POS" if channel == OrderChannel.POS else "WEB"
    year = timezone.now().year
    for _ in range(10):
        candidate = f"{prefix}-{year}-{secrets.randbelow(9000) + 1000}"
        if not Order.objects.filter(order_number=candidate).exists():
            return candidate
    return f"{prefix}-{year}-{secrets.token_hex(3).upper()}"


def _resolve_rate(method: str, currency: str, settings_obj: StoreSettings) -> Decimal:
    if currency == CurrencyCode.USD:
        return Decimal("1.0000")
    if method == PaymentMethodId.TRANSFER_SOGEBANK_GDS:
        cfg = PaymentMethodConfig.objects.filter(code="sogebank_gds").first()
        return cfg.rate if cfg else Decimal("133.0000")
    if method == PaymentMethodId.MONCASH:
        cfg = PaymentMethodConfig.objects.filter(code="moncash").first()
        return cfg.rate if cfg else settings_obj.htg_rate
    if method == PaymentMethodId.NATCASH:
        cfg = PaymentMethodConfig.objects.filter(code="natcash").first()
        return cfg.rate if cfg else settings_obj.htg_rate
    return settings_obj.htg_rate


@transaction.atomic
def create_order_with_payments(
    *,
    channel: str,
    items_payload: list[dict],
    payments_payload: list[dict],
    customer_id: int | None = None,
    customer_name: str = "Client comptoir",
    customer_email: str = "",
    customer_phone: str = "",
    delivery_mode: str = "",
    shipping_address: str = "",
    promo_code_str: str = "",
    cashier=None,
) -> Order:
    """Crée une commande atomique : prix serveur, promo, taxes, stock et monnaie rendue exacte."""
    if not items_payload:
        raise ValidationError({"items": "La commande doit contenir au moins un article."})
    if not payments_payload:
        raise ValidationError({"payments": "Ajoutez au moins un moyen de paiement."})

    settings_obj = StoreSettings.get_solo()

    # Verrouille les produits concernés pour éviter toute vente concurrente au-delà du stock
    product_ids = [item["product_id"] for item in items_payload]
    products_map = {
        p.id: p
        for p in Product.objects.select_for_update().filter(id__in=product_ids)
    }

    subtotal_usd = Decimal("0.00")
    prepared_items: list[tuple[Product, int, Decimal]] = []

    for row in items_payload:
        product = products_map.get(row["product_id"])
        if product is None:
            raise ValidationError(
                {"items": f"Produit introuvable (id={row['product_id']})."}
            )
        if channel == OrderChannel.ECOMMERCE and not product.published:
            raise ValidationError(
                {"items": f"Le produit « {product.name} » n'est pas disponible en ligne."}
            )
        qty = int(row["quantity"])
        if qty < 1:
            raise ValidationError({"items": "La quantité doit être supérieure à 0."})
        if product.stock < qty:
            raise ValidationError(
                {
                    "items": (
                        f"Stock insuffisant pour « {product.name} » "
                        f"({product.stock} disponible(s), {qty} demandé(s))."
                    )
                }
            )
        unit_price = _q2(product.price_usd)
        subtotal_usd += unit_price * qty
        prepared_items.append((product, qty, unit_price))

    subtotal_usd = _q2(subtotal_usd)

    # Remise promo validée côté serveur
    discount_usd = Decimal("0.00")
    applied_promo_code = ""
    if promo_code_str and promo_code_str.strip():
        promo = PromoCode.objects.select_for_update().filter(
            code=promo_code_str.strip().upper(), active=True
        ).first()
        if not promo:
            raise ValidationError({"promo_code": "Code promo invalide ou inactif."})
        if subtotal_usd < promo.min_order_usd:
            raise ValidationError(
                {
                    "promo_code": (
                        f"Montant minimum requis : {promo.min_order_usd:.2f} USD "
                        f"pour le code {promo.code}."
                    )
                }
            )
        discount_usd = promo.compute_discount(subtotal_usd)
        applied_promo_code = promo.code
        promo.usage_count += 1
        promo.save(update_fields=["usage_count"])

    taxable_amount = max(Decimal("0.00"), subtotal_usd - discount_usd)
    tax_usd = _q2(taxable_amount * settings_obj.default_tax_pct / Decimal("100"))
    total_usd = _q2(taxable_amount + tax_usd)

    customer = None
    if customer_id is not None and cashier is not None and cashier.is_authenticated:
        customer = Customer.objects.filter(id=customer_id).first()
        if customer and not customer_name.strip():
            customer_name = customer.name
        if customer and not customer_email:
            customer_email = customer.email
        if customer and not customer_phone:
            customer_phone = customer.phone

    # Calcul et validation exacte des paiements (dont espèces avec monnaie rendue USD/HTG)
    prepared_legs: list[dict] = []
    paid_usd_total = Decimal("0.00")
    requires_verification = False

    for leg in payments_payload:
        method = leg["method"]
        currency = leg.get("currency", CurrencyCode.USD)
        rate = _resolve_rate(method, currency, settings_obj)
        amount_in_curr = _q2(Decimal(str(leg["amount_in_currency"])))
        if amount_in_curr <= Decimal("0.00"):
            raise ValidationError({"payments": "Chaque règlement doit être supérieur à 0."})

        amount_usd = _q2(amount_in_curr / rate) if currency == CurrencyCode.HTG else amount_in_curr
        paid_usd_total += amount_usd

        tendered_in_curr = None
        change_in_curr = None
        tendered_usd = None
        change_usd = None

        if method == PaymentMethodId.CASH:
            raw_tendered = leg.get("tendered_in_currency")
            if raw_tendered is not None:
                tendered_in_curr = _q2(Decimal(str(raw_tendered)))
                if tendered_in_curr < amount_in_curr:
                    raise ValidationError(
                        {
                            "payments": (
                                f"Montant reçu insuffisant ({tendered_in_curr:.2f} {currency} "
                                f"reçus pour {amount_in_curr:.2f} {currency})."
                            )
                        }
                    )
                change_in_curr = _q2(tendered_in_curr - amount_in_curr)
            else:
                tendered_in_curr = amount_in_curr
                change_in_curr = Decimal("0.00")

            tendered_usd = (
                _q2(tendered_in_curr / rate) if currency == CurrencyCode.HTG else tendered_in_curr
            )
            change_usd = (
                _q2(change_in_curr / rate) if currency == CurrencyCode.HTG else change_in_curr
            )

        if channel == OrderChannel.ECOMMERCE and method in MANUAL_VERIFICATION_METHODS:
            requires_verification = True
        elif channel == OrderChannel.POS and method == PaymentMethodId.CHECK:
            requires_verification = True

        prepared_legs.append(
            {
                "method": method,
                "label": leg.get("label") or dict(PaymentMethodId.choices).get(method, method),
                "amount_usd": amount_usd,
                "currency": currency,
                "amount_in_currency": amount_in_curr,
                "exchange_rate_used": rate,
                "reference": (leg.get("reference") or "").strip(),
                "bank_name": (leg.get("bank_name") or "").strip(),
                "check_number": (leg.get("check_number") or "").strip(),
                "tendered_usd": tendered_usd,
                "change_usd": change_usd,
                "tendered_in_currency": tendered_in_curr,
                "change_in_currency": change_in_curr,
            }
        )

    # Tolérance d'arrondi de 0.05 USD pour les conversions HTG -> USD
    if paid_usd_total + Decimal("0.05") < total_usd:
        missing = _q2(total_usd - paid_usd_total)
        raise ValidationError(
            {
                "payments": (
                    f"Règlement insuffisant : {paid_usd_total:.2f} USD couverts "
                    f"sur {total_usd:.2f} USD (manque {missing:.2f} USD)."
                )
            }
        )

    status = (
        OrderStatus.PENDING_VERIFICATION if requires_verification else OrderStatus.PAID
    )

    order = Order.objects.create(
        order_number=generate_order_number(channel),
        channel=channel,
        cashier=cashier if (cashier and cashier.is_authenticated) else None,
        customer=customer,
        customer_name=customer_name.strip() or "Client comptoir",
        customer_email=customer_email.strip(),
        customer_phone=customer_phone.strip(),
        delivery_mode=delivery_mode or "",
        shipping_address=shipping_address.strip(),
        promo_code=applied_promo_code,
        subtotal_usd=subtotal_usd,
        discount_usd=discount_usd,
        tax_usd=tax_usd,
        total_usd=total_usd,
        htg_rate_applied=settings_obj.htg_rate,
        status=status,
    )

    reason = "Vente Caisse POS" if channel == OrderChannel.POS else "Vente E-commerce"
    for product, qty, unit_price in prepared_items:
        OrderItem.objects.create(
            order=order,
            product=product,
            name=product.name,
            quantity=qty,
            unit_price_usd=unit_price,
            barcode=product.manufacturer_barcode or product.internal_barcode,
        )
        product.stock -= qty
        product.save(update_fields=["stock", "updated_at"])
        StockMovement.objects.create(
            product=product,
            product_name=product.name,
            delta=-qty,
            reason=reason,
            reference=order.order_number,
            created_by=cashier if (cashier and cashier.is_authenticated) else None,
        )

    for leg_data in prepared_legs:
        OrderPaymentLeg.objects.create(order=order, **leg_data)

    return order


@transaction.atomic
def update_order_status_with_restock(*, order: Order, new_status: str, actor=None) -> Order:
    """Met à jour le statut d'une commande et réintègre le stock automatiquement sur remboursement."""
    if new_status not in dict(OrderStatus.choices):
        raise ValidationError({"status": "Statut de commande invalide."})

    old_status = order.status
    if old_status == new_status:
        return order

    if new_status == OrderStatus.REFUNDED and old_status != OrderStatus.REFUNDED:
        for item in order.items.select_related("product").all():
            if item.product_id:
                product = Product.objects.select_for_update().get(pk=item.product_id)
                product.stock += item.quantity
                product.save(update_fields=["stock", "updated_at"])
                StockMovement.objects.create(
                    product=product,
                    product_name=product.name,
                    delta=item.quantity,
                    reason="Retour / Remboursement",
                    reference=order.order_number,
                    created_by=actor if (actor and actor.is_authenticated) else None,
                )

    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    return order


def build_receipt_payload(order: Order) -> dict:
    """Construit le ticket de caisse thermique complet (avec montant reçu & monnaie rendue)."""
    settings_obj = StoreSettings.get_solo()
    payments_data = []
    for leg in order.payments.all():
        payments_data.append(
            {
                "id": leg.id,
                "method": leg.method,
                "label": leg.label,
                "currency": leg.currency,
                "amount_in_currency": float(leg.amount_in_currency),
                "amount_usd": float(leg.amount_usd),
                "exchange_rate_used": float(leg.exchange_rate_used),
                "reference": leg.reference,
                "bank_name": leg.bank_name,
                "check_number": leg.check_number,
                "tendered_in_currency": (
                    float(leg.tendered_in_currency)
                    if leg.tendered_in_currency is not None
                    else None
                ),
                "change_in_currency": (
                    float(leg.change_in_currency)
                    if leg.change_in_currency is not None
                    else None
                ),
                "tendered_usd": (
                    float(leg.tendered_usd) if leg.tendered_usd is not None else None
                ),
                "change_usd": (
                    float(leg.change_usd) if leg.change_usd is not None else None
                ),
            }
        )

    return {
        "store": {
            "name": settings_obj.store_name,
            "tagline": settings_obj.tagline,
            "phone": settings_obj.phone,
            "email": settings_obj.email,
            "address": settings_obj.address,
        },
        "order_number": order.order_number,
        "channel": order.channel,
        "status": order.status,
        "status_label": order.get_status_display(),
        "created_at": order.created_at.isoformat(),
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "promo_code": order.promo_code,
        "htg_rate_applied": float(order.htg_rate_applied),
        "items": [
            {
                "name": item.name,
                "barcode": item.barcode,
                "quantity": item.quantity,
                "unit_price_usd": float(item.unit_price_usd),
                "line_total_usd": float(item.line_total_usd),
            }
            for item in order.items.all()
        ],
        "totals": {
            "subtotal_usd": float(order.subtotal_usd),
            "discount_usd": float(order.discount_usd),
            "tax_usd": float(order.tax_usd),
            "total_usd": float(order.total_usd),
            "total_htg": float(_q2(order.total_usd * order.htg_rate_applied)),
            "total_received_usd": float(order.total_received_usd),
            "total_change_usd": float(order.total_change_usd),
        },
        "payments": payments_data,
    }
