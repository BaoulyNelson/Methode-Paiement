"""Vues REST API pour PayFlow Store, POS, Admin Back-Office & Studio codes-barres."""

from collections import defaultdict
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from store.models import (
    Category,
    Customer,
    Order,
    OrderChannel,
    OrderStatus,
    PaymentMethodConfig,
    Product,
    PromoCode,
    StockMovement,
    StoreSettings,
    Supplier,
    UserRole,
)
from store.permissions import (
    IsAdminOrReadOnly,
    IsAdminRole,
    IsCashierOrAdmin,
    get_user_role,
)
from store.serializers import (
    BarcodeGenerateInputSerializer,
    BarcodeValidateInputSerializer,
    CategorySerializer,
    CustomerSerializer,
    OrderCreateInputSerializer,
    OrderSerializer,
    OrderStatusUpdateSerializer,
    PaymentMethodConfigSerializer,
    ProductSerializer,
    PromoCodeSerializer,
    PromoValidateInputSerializer,
    StockAdjustmentSerializer,
    StockMovementSerializer,
    StoreSettingsSerializer,
    SupplierSerializer,
    UserSummarySerializer,
)
from store.services.barcode_service import (
    BARCODE_FORMATS_META,
    generate_valid_barcode,
    normalize_and_validate_barcode,
    render_barcode_bytes,
)
from store.services.csv_service import build_csv_response
from store.services.external_catalog import lookup_barcode_online, search_online_products
from store.services.order_service import (
    build_receipt_payload,
    create_order_with_payments,
    update_order_status_with_restock,
)


class PayFlowTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSummarySerializer(self.user).data
        return data


class PayFlowTokenObtainPairView(TokenObtainPairView):
    serializer_class = PayFlowTokenObtainPairSerializer


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(_request):
    return Response({"status": "ok", "service": "payflow-django-api"})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def current_user(request):
    return Response(UserSummarySerializer(request.user).data)


class StoreSettingsView(APIView):
    """Lecture publique (taux HTG, nom boutique) / mise à jour admin uniquement."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAdminRole()]

    def get(self, _request):
        settings_obj = StoreSettings.get_solo()
        return Response(StoreSettingsSerializer(settings_obj).data)

    def patch(self, request):
        settings_obj = StoreSettings.get_solo()
        serializer = StoreSettingsSerializer(settings_obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PaymentMethodConfigViewSet(viewsets.ModelViewSet):
    queryset = PaymentMethodConfig.objects.all()
    serializer_class = PaymentMethodConfigSerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "code"

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == "list" and get_user_role(self.request.user) != UserRole.ADMIN:
            return qs.filter(active=True)
        return qs


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.annotate(product_count=Count("products"))
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ["name", "description"]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category").all()
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ["category", "published", "featured", "barcode_format", "source"]
    search_fields = ["name", "brand", "sku", "manufacturer_barcode", "internal_barcode"]
    ordering_fields = ["name", "price_usd", "stock", "created_at"]

    def get_queryset(self):
        qs = super().get_queryset()
        role = get_user_role(self.request.user)
        is_staff_role = role in {UserRole.ADMIN, UserRole.CASHIER}
        if not is_staff_role:
            return qs.filter(published=True)
        include_hidden = self.request.query_params.get("include_hidden", "true") == "true"
        if not include_hidden:
            return qs.filter(published=True)
        return qs

    @action(detail=False, methods=["get"], url_path="by-barcode", permission_classes=[AllowAny])
    def by_barcode(self, request):
        """Recherche rapide POS acceptant un code brut ou le format « Nom — CODE »."""
        raw = (request.query_params.get("code") or "").strip()
        if not raw:
            return Response({"error": "Paramètre code requis."}, status=status.HTTP_400_BAD_REQUEST)
        code = raw.split("—")[-1].strip() if "—" in raw else raw
        qs = Product.objects.select_related("category")
        if get_user_role(request.user) not in {UserRole.ADMIN, UserRole.CASHIER}:
            qs = qs.filter(published=True)
        product = qs.filter(
            Q(manufacturer_barcode__iexact=code)
            | Q(internal_barcode__iexact=code)
            | Q(sku__iexact=code)
        ).first()
        if not product:
            return Response({"found": False, "product": None}, status=status.HTTP_404_NOT_FOUND)
        return Response({"found": True, "product": ProductSerializer(product).data})

    @action(
        detail=True,
        methods=["post"],
        url_path="adjust-stock",
        permission_classes=[IsCashierOrAdmin],
    )
    def adjust_stock(self, request, pk=None):
        serializer = StockAdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        delta = serializer.validated_data["delta"]
        reason = serializer.validated_data["reason"]
        reference = serializer.validated_data.get("reference", "")

        with transaction.atomic():
            product = Product.objects.select_for_update().get(pk=pk)
            new_stock = product.stock + delta
            if new_stock < 0:
                return Response(
                    {"error": f"Stock insuffisant (actuel : {product.stock})."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            product.stock = new_stock
            product.save(update_fields=["stock", "updated_at"])
            movement = StockMovement.objects.create(
                product=product,
                product_name=product.name,
                delta=delta,
                reason=reason,
                reference=reference,
                created_by=request.user,
            )
        return Response(
            {
                "product": ProductSerializer(product).data,
                "movement": StockMovementSerializer(movement).data,
            }
        )

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def duplicate(self, _request, pk=None):
        original = self.get_object()
        new_code = generate_valid_barcode(original.barcode_format)
        copy = Product.objects.create(
            name=f"{original.name} (copie)",
            brand=original.brand,
            category=original.category,
            price_usd=original.price_usd,
            cost_price_usd=original.cost_price_usd,
            stock=0,
            min_stock=original.min_stock,
            published=False,
            sku=f"{original.sku}-COPY-{new_code[-4:]}",
            manufacturer_barcode=None,
            internal_barcode=new_code,
            barcode_format=original.barcode_format,
            description=original.description,
            image_url=original.image_url,
            featured=False,
            source=original.source,
        )
        return Response(ProductSerializer(copy).data, status=status.HTTP_201_CREATED)

    @action(
        detail=False,
        methods=["get"],
        url_path="export-csv",
        permission_classes=[IsAdminRole],
    )
    def export_csv(self, _request):
        headers = [
            "ID",
            "Nom",
            "Marque",
            "Catégorie",
            "SKU",
            "Code fabricant",
            "Code interne",
            "Format",
            "Prix USD",
            "Coût USD",
            "Stock",
            "Seuil alerte",
            "Publié",
        ]
        rows = [
            [
                p.id,
                p.name,
                p.brand,
                p.category.name if p.category else "",
                p.sku,
                p.manufacturer_barcode or "",
                p.internal_barcode,
                p.barcode_format,
                p.price_usd,
                p.cost_price_usd if p.cost_price_usd is not None else "",
                p.stock,
                p.min_stock,
                "Oui" if p.published else "Non",
            ]
            for p in Product.objects.select_related("category").all()
        ]
        return build_csv_response("payflow-produits.csv", headers, rows)


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.annotate(
        orders_count=Count("orders"),
        total_spent_usd=Sum("orders__total_usd", filter=~Q(orders__status=OrderStatus.REFUNDED)),
    )
    serializer_class = CustomerSerializer
    permission_classes = [IsCashierOrAdmin]
    search_fields = ["name", "email", "phone", "city"]


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [IsAdminRole]
    search_fields = ["name", "contact_name", "city", "specialty"]


class StockMovementViewSet(viewsets.ModelViewSet):
    queryset = StockMovement.objects.select_related("product", "created_by").all()
    serializer_class = StockMovementSerializer
    permission_classes = [IsCashierOrAdmin]
    http_method_names = ["get", "post", "head", "options"]
    filterset_fields = ["product", "reason"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class PromoCodeViewSet(viewsets.ModelViewSet):
    queryset = PromoCode.objects.all()
    serializer_class = PromoCodeSerializer
    permission_classes = [IsAdminRole]

    @action(detail=False, methods=["post"], permission_classes=[AllowAny])
    def validate(self, request):
        serializer = PromoValidateInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data["code"].strip().upper()
        subtotal = serializer.validated_data["subtotal_usd"]

        promo = PromoCode.objects.filter(code=code, active=True).first()
        if not promo:
            return Response(
                {"valid": False, "error": "Code promo invalide ou expiré."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if subtotal < promo.min_order_usd:
            return Response(
                {
                    "valid": False,
                    "error": f"Minimum requis : {promo.min_order_usd:.2f} USD.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        discount = promo.compute_discount(subtotal)
        return Response(
            {
                "valid": True,
                "code": promo.code,
                "type": promo.type,
                "value": float(promo.value),
                "discount_usd": float(discount),
                "description": promo.description,
            }
        )


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Order.objects.prefetch_related("items", "payments").select_related("customer")
    serializer_class = OrderSerializer
    permission_classes = [IsCashierOrAdmin]
    filterset_fields = ["channel", "status"]
    search_fields = ["order_number", "customer_name", "customer_email", "promo_code"]

    @action(detail=False, methods=["post"], url_path="pos", permission_classes=[IsCashierOrAdmin])
    def create_pos_order(self, request):
        """Encaissement caisse POS (paiements multiples + monnaie rendue temps réel USD/HTG)."""
        serializer = OrderCreateInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        order = create_order_with_payments(
            channel=OrderChannel.POS,
            items_payload=data["items"],
            payments_payload=data["payments"],
            customer_id=data.get("customer_id"),
            customer_name=data.get("customer_name") or "Client comptoir",
            customer_email=data.get("customer_email", ""),
            customer_phone=data.get("customer_phone", ""),
            promo_code_str=data.get("promo_code", ""),
            cashier=request.user,
        )
        return Response(
            {
                "order": OrderSerializer(order).data,
                "receipt": build_receipt_payload(order),
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"], url_path="ecommerce", permission_classes=[AllowAny])
    def create_ecommerce_order(self, request):
        """Checkout boutique e-commerce public (tous montants recalculés côté serveur)."""
        serializer = OrderCreateInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        order = create_order_with_payments(
            channel=OrderChannel.ECOMMERCE,
            items_payload=data["items"],
            payments_payload=data["payments"],
            customer_id=data.get("customer_id"),
            customer_name=data.get("customer_name") or "Client web",
            customer_email=data.get("customer_email", ""),
            customer_phone=data.get("customer_phone", ""),
            delivery_mode=data.get("delivery_mode", ""),
            shipping_address=data.get("shipping_address", ""),
            promo_code_str=data.get("promo_code", ""),
            cashier=None,
        )
        return Response(
            {
                "order": OrderSerializer(order).data,
                "receipt": build_receipt_payload(order),
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="status", permission_classes=[IsAdminRole])
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_order_status_with_restock(
            order=order,
            new_status=serializer.validated_data["status"],
            actor=request.user,
        )
        return Response(OrderSerializer(updated).data)

    @action(detail=True, methods=["get"], url_path="receipt", permission_classes=[IsCashierOrAdmin])
    def receipt(self, _request, pk=None):
        order = self.get_object()
        return Response(build_receipt_payload(order))

    @action(detail=False, methods=["get"], url_path="export-csv", permission_classes=[IsAdminRole])
    def export_csv(self, _request):
        headers = [
            "Numéro",
            "Canal",
            "Date",
            "Client",
            "Statut",
            "Sous-total USD",
            "Remise USD",
            "Taxes USD",
            "Total USD",
            "Total reçu USD",
            "Monnaie rendue USD",
            "Code promo",
        ]
        rows = [
            [
                o.order_number,
                o.get_channel_display(),
                o.created_at.strftime("%Y-%m-%d %H:%M"),
                o.customer_name,
                o.get_status_display(),
                o.subtotal_usd,
                o.discount_usd,
                o.tax_usd,
                o.total_usd,
                o.total_received_usd,
                o.total_change_usd,
                o.promo_code,
            ]
            for o in self.get_queryset()
        ]
        return build_csv_response("payflow-commandes.csv", headers, rows)


@api_view(["GET"])
@permission_classes([IsCashierOrAdmin])
def online_product_search(request):
    """Proxy sécurisé DummyJSON + Open Food Facts avec détection des doublons."""
    raw_query = (request.query_params.get("q") or "").strip()
    if len(raw_query) < 2:
        return Response(
            {"error": "Veuillez saisir au moins 2 caractères."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(search_online_products(raw_query))


@api_view(["GET"])
@permission_classes([IsCashierOrAdmin])
def online_barcode_lookup(_request, code: str):
    """Recherche Open Food Facts par code-barres fabricant (8 à 14 chiffres)."""
    try:
        result = lookup_barcode_online(code)
    except ValueError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception:
        return Response(
            {"error": "Impossible de contacter le registre code-barres en ligne."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    return Response(result)


@api_view(["GET"])
@permission_classes([AllowAny])
def barcode_formats(_request):
    return Response({"formats": BARCODE_FORMATS_META})


@api_view(["POST"])
@permission_classes([IsCashierOrAdmin])
def barcode_generate(request):
    serializer = BarcodeGenerateInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    fmt = serializer.validated_data["format"]
    prefix = serializer.validated_data.get("prefix", "200")
    value = generate_valid_barcode(fmt, prefix=prefix)
    return Response({"format": fmt, "value": value})


@api_view(["POST"])
@permission_classes([IsCashierOrAdmin])
def barcode_validate(request):
    serializer = BarcodeValidateInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    result = normalize_and_validate_barcode(
        serializer.validated_data["value"],
        serializer.validated_data["format"],
    )
    return Response(result)


@api_view(["GET"])
@permission_classes([AllowAny])
def barcode_render(request):
    value = (request.query_params.get("value") or "").strip()
    fmt = (request.query_params.get("format") or "EAN13").strip().upper()
    output = (request.query_params.get("output") or "svg").strip().lower()
    if output not in {"svg", "png"}:
        output = "svg"
    try:
        content, content_type = render_barcode_bytes(value, fmt, output=output)
    except ValueError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    return HttpResponse(content, content_type=content_type)


@api_view(["GET"])
@permission_classes([IsAdminRole])
def dashboard_analytics(_request):
    """Agrégations KPI pour le tableau de bord Admin (CA, canaux, méthodes, alertes stock)."""
    active_orders = Order.objects.exclude(status=OrderStatus.REFUNDED).prefetch_related(
        "items", "payments"
    )
    revenue_usd = Decimal("0.00")
    ecommerce_revenue = Decimal("0.00")
    pos_revenue = Decimal("0.00")
    pending_count = Order.objects.filter(status=OrderStatus.PENDING_VERIFICATION).count()

    payment_breakdown: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    product_sales: dict[str, dict] = {}
    daily_sales: dict[str, dict] = {}

    today = timezone.localdate()
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        key = day.isoformat()
        daily_sales[key] = {"date": key, "ecommerce": 0.0, "pos": 0.0, "total": 0.0}

    for order in active_orders:
        revenue_usd += order.total_usd
        if order.channel == OrderChannel.ECOMMERCE:
            ecommerce_revenue += order.total_usd
        else:
            pos_revenue += order.total_usd

        day_key = timezone.localtime(order.created_at).date().isoformat()
        if day_key in daily_sales:
            daily_sales[day_key][order.channel] = round(
                daily_sales[day_key][order.channel] + float(order.total_usd), 2
            )
            daily_sales[day_key]["total"] = round(
                daily_sales[day_key]["total"] + float(order.total_usd), 2
            )

        for leg in order.payments.all():
            payment_breakdown[leg.method] += leg.amount_usd

        for item in order.items.all():
            entry = product_sales.setdefault(
                item.name, {"name": item.name, "units_sold": 0, "revenue_usd": Decimal("0.00")}
            )
            entry["units_sold"] += item.quantity
            entry["revenue_usd"] += item.line_total_usd

    low_stock_products = list(
        Product.objects.filter(stock__lte=F("min_stock"))
        .values("id", "name", "sku", "stock", "min_stock")
        .order_by("stock")[:10]
    )

    top_products = sorted(
        [
            {
                "name": entry["name"],
                "units_sold": entry["units_sold"],
                "revenue_usd": float(entry["revenue_usd"]),
            }
            for entry in product_sales.values()
        ],
        key=lambda x: x["revenue_usd"],
        reverse=True,
    )[:6]

    settings_obj = StoreSettings.get_solo()

    return Response(
        {
            "kpis": {
                "revenue_usd": float(revenue_usd),
                "revenue_htg": float((revenue_usd * settings_obj.htg_rate).quantize(Decimal("0.01"))),
                "orders_count": active_orders.count(),
                "pending_verification_count": pending_count,
                "ecommerce_revenue_usd": float(ecommerce_revenue),
                "pos_revenue_usd": float(pos_revenue),
                "average_ticket_usd": (
                    round(float(revenue_usd) / active_orders.count(), 2)
                    if active_orders.exists()
                    else 0.0
                ),
                "products_count": Product.objects.count(),
                "low_stock_count": len(low_stock_products),
                "customers_count": Customer.objects.count(),
            },
            "daily_sales": list(daily_sales.values()),
            "payment_breakdown": [
                {"method": method, "amount_usd": float(amount)}
                for method, amount in sorted(
                    payment_breakdown.items(), key=lambda x: x[1], reverse=True
                )
            ],
            "top_products": top_products,
            "low_stock_products": low_stock_products,
        }
    )
