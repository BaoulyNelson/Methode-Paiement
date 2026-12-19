"""Serializers DRF pour PayFlow Store, POS, Admin & Studio codes-barres."""

from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import serializers

from store.models import (
    BarcodeFormat,
    Category,
    CurrencyCode,
    Customer,
    DeliveryMode,
    Order,
    OrderItem,
    OrderPaymentLeg,
    OrderStatus,
    PaymentMethodConfig,
    PaymentMethodId,
    Product,
    PromoCode,
    StockMovement,
    StoreSettings,
    Supplier,
)
from store.permissions import get_user_role
from store.services.barcode_service import (
    generate_valid_barcode,
    normalize_and_validate_barcode,
)

User = get_user_model()


class UserSummarySerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "role"]

    def get_role(self, obj) -> str:
        return get_user_role(obj) or "customer"


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = [
            "id",
            "store_name",
            "tagline",
            "phone",
            "email",
            "address",
            "htg_rate",
            "default_tax_pct",
            "low_stock_default",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]


class PaymentMethodConfigSerializer(serializers.ModelSerializer):
    rate_label = serializers.CharField(read_only=True)

    class Meta:
        model = PaymentMethodConfig
        fields = [
            "id",
            "code",
            "name",
            "rate",
            "currency",
            "rate_label",
            "beneficiary",
            "account_label",
            "account_value",
            "instructions",
            "reference_placeholder",
            "active",
            "sort_order",
        ]


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "id_slug", "name", "description", "product_count", "created_at"]
        read_only_fields = ["id", "created_at"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    margin_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "external_id",
            "name",
            "brand",
            "category",
            "category_name",
            "price_usd",
            "cost_price_usd",
            "margin_usd",
            "stock",
            "min_stock",
            "is_low_stock",
            "published",
            "sku",
            "manufacturer_barcode",
            "internal_barcode",
            "barcode_format",
            "description",
            "image_url",
            "image_file",
            "featured",
            "source",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "margin_usd", "is_low_stock"]

    def validate(self, attrs):
        fmt = attrs.get(
            "barcode_format",
            self.instance.barcode_format if self.instance else BarcodeFormat.EAN13,
        )
        internal = attrs.get("internal_barcode")
        if internal:
            res = normalize_and_validate_barcode(internal, fmt)
            if not res["valid"]:
                raise serializers.ValidationError({"internal_barcode": res["error"]})
            attrs["internal_barcode"] = res["value"]
        elif not self.instance:
            attrs["internal_barcode"] = generate_valid_barcode(fmt)

        # Contrôle anti-doublon sur le code-barres fabricant
        mfg = attrs.get("manufacturer_barcode")
        if mfg:
            clean_mfg = mfg.strip()
            qs = Product.objects.filter(manufacturer_barcode__iexact=clean_mfg)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {
                        "manufacturer_barcode": (
                            "Un produit avec ce code-barres fabricant est déjà importé."
                        )
                    }
                )
            attrs["manufacturer_barcode"] = clean_mfg

        return attrs


class StockAdjustmentSerializer(serializers.Serializer):
    delta = serializers.IntegerField()
    reason = serializers.CharField(max_length=120, default="Ajustement manuel")
    reference = serializers.CharField(max_length=64, required=False, allow_blank=True)

    def validate_delta(self, value: int) -> int:
        if value == 0:
            raise serializers.ValidationError("L'ajustement de stock ne peut pas être égal à 0.")
        return value


class CustomerSerializer(serializers.ModelSerializer):
    orders_count = serializers.IntegerField(read_only=True, default=0)
    total_spent_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True, default=Decimal("0.00")
    )

    class Meta:
        model = Customer
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "city",
            "address",
            "notes",
            "orders_count",
            "total_spent_usd",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = [
            "id",
            "name",
            "contact_name",
            "phone",
            "email",
            "city",
            "specialty",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class StockMovementSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(
        source="created_by.username", read_only=True, default=None
    )

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "product",
            "product_name",
            "delta",
            "reason",
            "reference",
            "created_by",
            "created_by_name",
            "created_at",
        ]
        read_only_fields = ["id", "created_by", "created_by_name", "created_at"]


class PromoCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoCode
        fields = [
            "id",
            "code",
            "type",
            "value",
            "min_order_usd",
            "active",
            "usage_count",
            "description",
            "created_at",
        ]
        read_only_fields = ["id", "usage_count", "created_at"]


class PromoValidateInputSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40)
    subtotal_usd = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal("0"))


class OrderItemSerializer(serializers.ModelSerializer):
    line_total_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "name",
            "quantity",
            "unit_price_usd",
            "line_total_usd",
            "barcode",
        ]


class OrderPaymentLegSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderPaymentLeg
        fields = [
            "id",
            "method",
            "label",
            "amount_usd",
            "currency",
            "amount_in_currency",
            "exchange_rate_used",
            "reference",
            "bank_name",
            "check_number",
            "tendered_usd",
            "change_usd",
            "tendered_in_currency",
            "change_in_currency",
            "created_at",
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payments = OrderPaymentLegSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    total_received_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )
    total_change_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "channel",
            "customer",
            "customer_name",
            "customer_email",
            "customer_phone",
            "delivery_mode",
            "shipping_address",
            "promo_code",
            "subtotal_usd",
            "discount_usd",
            "tax_usd",
            "total_usd",
            "htg_rate_applied",
            "total_received_usd",
            "total_change_usd",
            "status",
            "status_label",
            "items",
            "payments",
            "created_at",
            "updated_at",
        ]


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderPaymentInputSerializer(serializers.Serializer):
    method = serializers.ChoiceField(choices=PaymentMethodId.choices)
    label = serializers.CharField(max_length=120, required=False, allow_blank=True)
    currency = serializers.ChoiceField(choices=CurrencyCode.choices, default=CurrencyCode.USD)
    amount_in_currency = serializers.DecimalField(
        max_digits=14, decimal_places=2, min_value=Decimal("0.01")
    )
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True)
    bank_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    check_number = serializers.CharField(max_length=64, required=False, allow_blank=True)
    tendered_in_currency = serializers.DecimalField(
        max_digits=14, decimal_places=2, required=False, allow_null=True, min_value=Decimal("0")
    )


class OrderCreateInputSerializer(serializers.Serializer):
    customer_id = serializers.IntegerField(required=False, allow_null=True)
    customer_name = serializers.CharField(max_length=140, required=False, default="Client comptoir")
    customer_email = serializers.EmailField(required=False, allow_blank=True, default="")
    customer_phone = serializers.CharField(max_length=40, required=False, allow_blank=True, default="")
    delivery_mode = serializers.ChoiceField(
        choices=DeliveryMode.choices, required=False, allow_blank=True, default=""
    )
    shipping_address = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    promo_code = serializers.CharField(max_length=40, required=False, allow_blank=True, default="")
    items = OrderItemInputSerializer(many=True, allow_empty=False)
    payments = OrderPaymentInputSerializer(many=True, allow_empty=False)


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=OrderStatus.choices)


class BarcodeGenerateInputSerializer(serializers.Serializer):
    format = serializers.ChoiceField(choices=BarcodeFormat.choices, default=BarcodeFormat.EAN13)
    prefix = serializers.CharField(max_length=6, required=False, default="200")


class BarcodeValidateInputSerializer(serializers.Serializer):
    value = serializers.CharField(max_length=64)
    format = serializers.ChoiceField(choices=BarcodeFormat.choices, default=BarcodeFormat.EAN13)
