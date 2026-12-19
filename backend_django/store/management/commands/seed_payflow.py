"""Commande idempotente pour initialiser les données de démonstration PayFlow Store & POS."""

from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.utils import timezone

from store.models import (
    BarcodeFormat,
    Category,
    CurrencyCode,
    Customer,
    DeliveryMode,
    Order,
    OrderChannel,
    OrderItem,
    OrderPaymentLeg,
    OrderStatus,
    PaymentMethodConfig,
    PaymentMethodId,
    Product,
    ProductSource,
    PromoCode,
    PromoType,
    StockMovement,
    StoreSettings,
    Supplier,
)


def _days_ago(days: int, hour: int = 11):
    dt = timezone.now() - timedelta(days=days)
    return dt.replace(hour=hour, minute=20, second=0, microsecond=0)


class Command(BaseCommand):
    help = "Charge les données initiales PayFlow (boutique, POS, paiements locaux, clients, commandes)."

    def handle(self, *args, **options):
        # 1. Paramètres globaux
        settings_obj = StoreSettings.get_solo()
        settings_obj.store_name = "PayFlow Store"
        settings_obj.tagline = "Électronique, matériel POS & commerce connecté"
        settings_obj.phone = "+509 3700 4512"
        settings_obj.email = "contact@payflow-store.ht"
        settings_obj.address = "Pétion-Ville, Port-au-Prince, Haïti"
        settings_obj.htg_rate = Decimal("133.5000")
        settings_obj.default_tax_pct = Decimal("0.00")
        settings_obj.low_stock_default = 8
        settings_obj.save()

        # 2. Méthodes de paiement locales & USD
        payment_methods = [
            {
                "code": "moncash",
                "name": "Moncash",
                "rate": Decimal("133.5000"),
                "currency": CurrencyCode.HTG,
                "beneficiary": "PayFlow Store / ClairLivre SARL",
                "account_label": "Numéro marchand MonCash",
                "account_value": "+509 3700 4512",
                "instructions": "Composez *202# ou ouvrez l'app MonCash, envoyez le montant exact en HTG puis saisissez l'ID de transaction.",
                "reference_placeholder": "Ex. MC-9482015",
                "sort_order": 1,
            },
            {
                "code": "natcash",
                "name": "Natcash",
                "rate": Decimal("133.5000"),
                "currency": CurrencyCode.HTG,
                "beneficiary": "PayFlow Store / ClairLivre SARL",
                "account_label": "Compte NatCash Marchand",
                "account_value": "+509 4120 8890",
                "instructions": "Effectuez le transfert depuis NatCash en HTG et reportez le numéro de confirmation.",
                "reference_placeholder": "Ex. NC-6620193",
                "sort_order": 2,
            },
            {
                "code": "sogebank_gds",
                "name": "Sogebank GDS",
                "rate": Decimal("133.0000"),
                "currency": CurrencyCode.HTG,
                "beneficiary": "PayFlow Store / ClairLivre SARL",
                "account_label": "Compte Sogebank (Gourdes)",
                "account_value": "110-045892-1 (HTG)",
                "instructions": "Réalisez le virement ou dépôt en gourdes (HTG) sur ce compte puis indiquez la référence du bordereau.",
                "reference_placeholder": "Ex. SOG-GDS-30194",
                "sort_order": 3,
            },
            {
                "code": "sogebank_us",
                "name": "Sogebank US",
                "rate": Decimal("1.0000"),
                "currency": CurrencyCode.USD,
                "beneficiary": "PayFlow Store / ClairLivre SARL",
                "account_label": "Compte Sogebank (Dollars US)",
                "account_value": "210-098431-7 (USD)",
                "instructions": "Effectuez le virement en USD vers ce compte Sogebank US et renseignez le numéro de référence.",
                "reference_placeholder": "Ex. SOG-US-77120",
                "sort_order": 4,
            },
            {
                "code": "unibank_us",
                "name": "Unibank US",
                "rate": Decimal("1.0000"),
                "currency": CurrencyCode.USD,
                "beneficiary": "PayFlow Store / ClairLivre SARL",
                "account_label": "Compte Unibank (Dollars US)",
                "account_value": "305-221490-4 (USD)",
                "instructions": "Transférez le montant exact en USD via Unibank Online ou en succursale puis indiquez la référence.",
                "reference_placeholder": "Ex. UNI-US-55012",
                "sort_order": 5,
            },
            {
                "code": "zelle_usd",
                "name": "ZELLE USD",
                "rate": Decimal("1.0000"),
                "currency": CurrencyCode.USD,
                "beneficiary": "ClairLivre Payments LLC",
                "account_label": "E-mail Zelle officiel",
                "account_value": "paiements@clairlivre-demo.com",
                "instructions": "Envoyez le montant exact en USD via Zelle et indiquez le code de confirmation Zelle.",
                "reference_placeholder": "Ex. ZEL-8841920",
                "sort_order": 6,
            },
        ]
        for data in payment_methods:
            PaymentMethodConfig.objects.update_or_create(code=data["code"], defaults=data)

        # 3. Catégories
        categories_data = [
            ("cat-info", "Informatique", "Ordinateurs portables et périphériques"),
            ("cat-tel", "Téléphonie", "Smartphones et accessoires mobiles"),
            ("cat-elec", "Électronique", "Audio, casques et équipements connectés"),
            ("cat-pos", "Matériel POS", "Terminaux de caisse, scanners, imprimantes et étiquettes"),
            ("cat-food", "Alimentation", "Produits de détail et épicerie avec EAN-13"),
        ]
        cats = {}
        for slug, name, desc in categories_data:
            obj, _ = Category.objects.update_or_create(
                id_slug=slug,
                defaults={"name": name, "description": desc},
            )
            cats[name] = obj

        # 4. Produits
        products_data = [
            {
                "external_id": "prod-laptop-14",
                "name": 'Ordinateur portable Pro 14"',
                "brand": "NovaTech",
                "category": cats["Informatique"],
                "price_usd": Decimal("500.00"),
                "cost_price_usd": Decimal("370.00"),
                "stock": 14,
                "min_stock": 5,
                "sku": "NT-LAP-14512",
                "manufacturer_barcode": "0840123456784",
                "internal_barcode": "2001000001421",
                "barcode_format": BarcodeFormat.EAN13,
                "description": 'Châssis aluminium 14", 16 Go RAM, SSD NVMe 512 Go et garantie atelier 2 ans.',
                "featured": True,
            },
            {
                "external_id": "prod-phone-ti",
                "name": "Smartphone Titanium 256 Go",
                "brand": "Aether Mobile",
                "category": cats["Téléphonie"],
                "price_usd": Decimal("690.00"),
                "cost_price_usd": Decimal("515.00"),
                "stock": 9,
                "min_stock": 5,
                "sku": "AE-PHN-256T",
                "manufacturer_barcode": "0194253401186",
                "internal_barcode": "2001000002565",
                "barcode_format": BarcodeFormat.EAN13,
                "description": 'Écran OLED 6,3" 120 Hz, double SIM, USB-C rapide et autonomie journée complète.',
                "featured": True,
            },
            {
                "external_id": "prod-anc-head",
                "name": "Casque audio sans fil ANC Studio",
                "brand": "Klangwerk",
                "category": cats["Électronique"],
                "price_usd": Decimal("149.00"),
                "cost_price_usd": Decimal("92.00"),
                "stock": 22,
                "min_stock": 6,
                "sku": "KW-AUD-900",
                "manufacturer_barcode": "4006381333931",
                "internal_barcode": "2001000009009",
                "barcode_format": BarcodeFormat.EAN13,
                "description": "Réduction active du bruit, coussinets cuir souple et 38 heures d'écoute Bluetooth 5.3.",
                "featured": True,
            },
            {
                "external_id": "prod-pos-term",
                "name": "Terminal Caisse Tactile POS",
                "brand": "ClairLivre Hardware",
                "category": cats["Matériel POS"],
                "price_usd": Decimal("380.00"),
                "cost_price_usd": Decimal("265.00"),
                "stock": 6,
                "min_stock": 8,
                "sku": "CL-POS-T15",
                "manufacturer_barcode": "5901234123457",
                "internal_barcode": "CL-POS-0015",
                "barcode_format": BarcodeFormat.CODE128,
                "description": 'Écran capacitif 15" double face avec lecteur NFC sans contact intégré pour comptoir.',
                "featured": True,
            },
            {
                "external_id": "prod-scan-2d",
                "name": "Lecteur code-barres sans fil 2D",
                "brand": "ClairLivre Hardware",
                "category": cats["Matériel POS"],
                "price_usd": Decimal("68.00"),
                "cost_price_usd": Decimal("38.00"),
                "stock": 19,
                "min_stock": 8,
                "sku": "CL-SCN-2D4",
                "manufacturer_barcode": "036000291452",
                "internal_barcode": "2002000000689",
                "barcode_format": BarcodeFormat.UPC,
                "description": "Douchette ergonomique USB & Bluetooth avec base de charge. Lit EAN-13, UPC-A, Code 128 et QR.",
                "featured": False,
            },
            {
                "external_id": "prod-coffee-ht",
                "name": "Café torréfié des montagnes (500 g)",
                "brand": "Maison Jacmel",
                "category": cats["Alimentation"],
                "price_usd": Decimal("12.50"),
                "cost_price_usd": Decimal("7.20"),
                "stock": 48,
                "min_stock": 12,
                "sku": "MJ-CAF-500G",
                "manufacturer_barcode": "3017620422003",
                "internal_barcode": "2003000005004",
                "barcode_format": BarcodeFormat.EAN13,
                "description": "Grains 100 % Arabica d'altitude, torréfaction artisanale moyenne, sachet refermable hermétique.",
                "featured": False,
            },
            {
                "external_id": "prod-printer-th",
                "name": "Imprimante thermique tickets 80 mm",
                "brand": "ClairLivre Hardware",
                "category": cats["Matériel POS"],
                "price_usd": Decimal("115.00"),
                "cost_price_usd": Decimal("72.00"),
                "stock": 4,
                "min_stock": 6,
                "sku": "CL-PRT-80E",
                "manufacturer_barcode": "6942001234562",
                "internal_barcode": "CL-PRT-80E",
                "barcode_format": BarcodeFormat.CODE128,
                "description": "Coupe-papier automatique, interface USB / Ethernet / RJ11 pour tiroir-caisse.",
                "featured": False,
            },
            {
                "external_id": "prod-label-pack",
                "name": "Lot 10 rouleaux étiquettes code-barres",
                "brand": "PrintPack Pro",
                "category": cats["Matériel POS"],
                "price_usd": Decimal("24.00"),
                "cost_price_usd": Decimal("13.00"),
                "stock": 35,
                "min_stock": 10,
                "sku": "PP-LBL-5030",
                "manufacturer_barcode": "012345678905",
                "internal_barcode": "10200000050305",
                "barcode_format": BarcodeFormat.ITF14,
                "description": "Étiquettes thermiques adhésives 50 x 30 mm compatibles imprimantes codes-barres standards.",
                "featured": False,
            },
        ]
        prods = {}
        for pdata in products_data:
            obj, _ = Product.objects.update_or_create(
                external_id=pdata["external_id"],
                defaults={**pdata, "published": True, "source": ProductSource.LOCAL},
            )
            prods[pdata["external_id"]] = obj

        # 5. Clients
        c1, _ = Customer.objects.update_or_create(
            email="jb.pierre@entreprise.ht",
            defaults={
                "name": "Jean-Baptiste Pierre",
                "phone": "+509 3612 4480",
                "city": "Port-au-Prince",
                "address": "Rue Panaméricaine #42, Pétion-Ville",
                "notes": "Client pro régulier · achats matériel POS",
            },
        )
        c2, _ = Customer.objects.update_or_create(
            email="mc.joseph@boutique-nord.ht",
            defaults={
                "name": "Marie-Chantal Joseph",
                "phone": "+509 4288 1903",
                "city": "Cap-Haïtien",
                "address": "Boulevard du Front de Mer",
                "notes": "Préfère les virements Sogebank US",
            },
        )
        c3, _ = Customer.objects.update_or_create(
            email="k.desir@gmail.com",
            defaults={
                "name": "Kervens Desir",
                "phone": "+509 3841 7721",
                "city": "Delmas",
                "address": "Delmas 33, Impasse des Lilas",
                "notes": "Paiements fréquents MonCash",
            },
        )

        # 6. Fournisseurs
        for sup in [
            {
                "name": "Caribbean Tech Distribution",
                "contact_name": "David Laurent",
                "phone": "+1 305 555 0194",
                "email": "sales@caribbeantech.example",
                "city": "Miami, FL",
                "specialty": "Ordinateurs, smartphones & audio",
            },
            {
                "name": "ClairLivre Hardware Import",
                "contact_name": "Nadine Charles",
                "phone": "+509 2813 4400",
                "email": "achats@clairlivre-hw.example",
                "city": "Port-au-Prince",
                "specialty": "Terminaux POS, imprimantes thermiques & scanners",
            },
            {
                "name": "Coopérative Caféière du Sud-Est",
                "contact_name": "Wilson Alexis",
                "phone": "+509 3490 2211",
                "email": "contact@cafe-jacmel.example",
                "city": "Jacmel",
                "specialty": "Café torréfié & produits artisanaux",
            },
        ]:
            Supplier.objects.update_or_create(name=sup["name"], defaults=sup)

        # 7. Codes promo
        PromoCode.objects.update_or_create(
            code="BIENVENUE10",
            defaults={
                "type": PromoType.PERCENT,
                "value": Decimal("10.00"),
                "min_order_usd": Decimal("50.00"),
                "active": True,
                "usage_count": 14,
                "description": "10 % de remise dès 50 USD d'achat",
            },
        )
        PromoCode.objects.update_or_create(
            code="POS25",
            defaults={
                "type": PromoType.FIXED,
                "value": Decimal("25.00"),
                "min_order_usd": Decimal("200.00"),
                "active": True,
                "usage_count": 6,
                "description": "25 USD offerts sur les commandes dès 200 USD",
            },
        )

        # 8. Commandes de démonstration (uniquement si absentes)
        if not Order.objects.filter(order_number="POS-2026-3219").exists():
            o1 = Order.objects.create(
                order_number="WEB-2026-4102",
                channel=OrderChannel.ECOMMERCE,
                customer=c1,
                customer_name=c1.name,
                customer_email=c1.email,
                delivery_mode=DeliveryMode.DELIVERY,
                shipping_address=c1.address,
                subtotal_usd=Decimal("500.00"),
                total_usd=Decimal("500.00"),
                status=OrderStatus.DELIVERED,
                created_at=_days_ago(5, 14),
            )
            OrderItem.objects.create(
                order=o1,
                product=prods["prod-laptop-14"],
                name=prods["prod-laptop-14"].name,
                quantity=1,
                unit_price_usd=Decimal("500.00"),
                barcode="0840123456784",
            )
            OrderPaymentLeg.objects.create(
                order=o1,
                method=PaymentMethodId.CARD,
                label="Carte Visa •••• 4242",
                amount_usd=Decimal("500.00"),
                currency=CurrencyCode.USD,
                amount_in_currency=Decimal("500.00"),
                reference="AUTH-901244",
            )

            o2 = Order.objects.create(
                order_number="POS-2026-3188",
                channel=OrderChannel.POS,
                customer=c3,
                customer_name=c3.name,
                subtotal_usd=Decimal("174.00"),
                total_usd=Decimal("174.00"),
                status=OrderStatus.PAID,
                created_at=_days_ago(4, 10),
            )
            OrderItem.objects.create(
                order=o2,
                product=prods["prod-anc-head"],
                name=prods["prod-anc-head"].name,
                quantity=1,
                unit_price_usd=Decimal("149.00"),
                barcode="4006381333931",
            )
            OrderItem.objects.create(
                order=o2,
                product=prods["prod-coffee-ht"],
                name=prods["prod-coffee-ht"].name,
                quantity=2,
                unit_price_usd=Decimal("12.50"),
                barcode="3017620422003",
            )
            OrderPaymentLeg.objects.create(
                order=o2,
                method=PaymentMethodId.CASH,
                label="Espèces (USD)",
                amount_usd=Decimal("100.00"),
                currency=CurrencyCode.USD,
                amount_in_currency=Decimal("100.00"),
                tendered_usd=Decimal("100.00"),
                change_usd=Decimal("0.00"),
                tendered_in_currency=Decimal("100.00"),
                change_in_currency=Decimal("0.00"),
            )
            OrderPaymentLeg.objects.create(
                order=o2,
                method=PaymentMethodId.MONCASH,
                label="Moncash",
                amount_usd=Decimal("74.00"),
                currency=CurrencyCode.HTG,
                amount_in_currency=Decimal("9879.00"),
                exchange_rate_used=Decimal("133.5000"),
                reference="MC-8840121",
            )

            o3 = Order.objects.create(
                order_number="WEB-2026-4190",
                channel=OrderChannel.ECOMMERCE,
                customer=c2,
                customer_name=c2.name,
                customer_email=c2.email,
                delivery_mode=DeliveryMode.DELIVERY,
                shipping_address="Boulevard du Front de Mer, Cap-Haïtien",
                promo_code="POS25",
                subtotal_usd=Decimal("448.00"),
                discount_usd=Decimal("25.00"),
                total_usd=Decimal("423.00"),
                status=OrderStatus.PENDING_VERIFICATION,
                created_at=_days_ago(2, 16),
            )
            OrderItem.objects.create(
                order=o3,
                product=prods["prod-pos-term"],
                name=prods["prod-pos-term"].name,
                quantity=1,
                unit_price_usd=Decimal("380.00"),
                barcode="5901234123457",
            )
            OrderItem.objects.create(
                order=o3,
                product=prods["prod-scan-2d"],
                name=prods["prod-scan-2d"].name,
                quantity=1,
                unit_price_usd=Decimal("68.00"),
                barcode="036000291452",
            )
            OrderPaymentLeg.objects.create(
                order=o3,
                method=PaymentMethodId.TRANSFER_SOGEBANK_US,
                label="Virement Sogebank US",
                amount_usd=Decimal("423.00"),
                currency=CurrencyCode.USD,
                amount_in_currency=Decimal("423.00"),
                reference="SOG-US-44102",
            )

            o4 = Order.objects.create(
                order_number="POS-2026-3204",
                channel=OrderChannel.POS,
                customer_name="Client comptoir",
                subtotal_usd=Decimal("690.00"),
                total_usd=Decimal("690.00"),
                status=OrderStatus.PENDING_VERIFICATION,
                created_at=_days_ago(1, 13),
            )
            OrderItem.objects.create(
                order=o4,
                product=prods["prod-phone-ti"],
                name=prods["prod-phone-ti"].name,
                quantity=1,
                unit_price_usd=Decimal("690.00"),
                barcode="0194253401186",
            )
            OrderPaymentLeg.objects.create(
                order=o4,
                method=PaymentMethodId.CHECK,
                label="Chèque Unibank",
                amount_usd=Decimal("690.00"),
                currency=CurrencyCode.USD,
                amount_in_currency=Decimal("690.00"),
                bank_name="Unibank",
                check_number="0004821",
            )

            o5 = Order.objects.create(
                order_number="POS-2026-3219",
                channel=OrderChannel.POS,
                customer=c1,
                customer_name=c1.name,
                subtotal_usd=Decimal("302.00"),
                total_usd=Decimal("302.00"),
                status=OrderStatus.PAID,
                created_at=_days_ago(0, 9),
            )
            OrderItem.objects.create(
                order=o5,
                product=prods["prod-printer-th"],
                name=prods["prod-printer-th"].name,
                quantity=2,
                unit_price_usd=Decimal("115.00"),
                barcode="6942001234562",
            )
            OrderItem.objects.create(
                order=o5,
                product=prods["prod-label-pack"],
                name=prods["prod-label-pack"].name,
                quantity=3,
                unit_price_usd=Decimal("24.00"),
                barcode="012345678905",
            )
            OrderPaymentLeg.objects.create(
                order=o5,
                method=PaymentMethodId.CASH,
                label="Espèces (USD)",
                amount_usd=Decimal("302.00"),
                currency=CurrencyCode.USD,
                amount_in_currency=Decimal("302.00"),
                tendered_usd=Decimal("320.00"),
                change_usd=Decimal("18.00"),
                tendered_in_currency=Decimal("320.00"),
                change_in_currency=Decimal("18.00"),
            )

        # 9. Mouvements de stock initiaux
        if not StockMovement.objects.exists():
            StockMovement.objects.bulk_create(
                [
                    StockMovement(
                        product=prods["prod-pos-term"],
                        product_name=prods["prod-pos-term"].name,
                        delta=10,
                        reason="Réception fournisseur",
                        reference="BL-CLH-2026-08",
                        created_at=_days_ago(6, 9),
                    ),
                    StockMovement(
                        product=prods["prod-laptop-14"],
                        product_name=prods["prod-laptop-14"].name,
                        delta=-1,
                        reason="Vente E-commerce",
                        reference="WEB-2026-4102",
                        created_at=_days_ago(5, 14),
                    ),
                    StockMovement(
                        product=prods["prod-printer-th"],
                        product_name=prods["prod-printer-th"].name,
                        delta=-2,
                        reason="Vente Caisse POS",
                        reference="POS-2026-3219",
                        created_at=_days_ago(0, 9),
                    ),
                ]
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Données initiales PayFlow chargées avec succès "
                "(6 méthodes de paiement, 5 catégories, 8 produits, 3 clients, 3 fournisseurs, 2 codes promo, 5 commandes)."
            )
        )
