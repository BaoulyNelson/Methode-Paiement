"""Enregistrement Django Admin pour la gestion back-office rapide."""

from django.contrib import admin

from store.models import (
    Category,
    Customer,
    Order,
    OrderItem,
    OrderPaymentLeg,
    PaymentMethodConfig,
    Product,
    PromoCode,
    StockMovement,
    StoreSettings,
    Supplier,
    UserProfile,
)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "phone", "created_at")
    list_filter = ("role",)


@admin.register(StoreSettings)
class StoreSettingsAdmin(admin.ModelAdmin):
    list_display = ("store_name", "htg_rate", "default_tax_pct", "low_stock_default", "updated_at")


@admin.register(PaymentMethodConfig)
class PaymentMethodConfigAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "rate", "currency", "account_value", "active", "sort_order")
    list_filter = ("currency", "active")
    list_editable = ("active", "sort_order")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "id_slug", "created_at")
    search_fields = ("name",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "sku",
        "category",
        "price_usd",
        "stock",
        "min_stock",
        "barcode_format",
        "published",
    )
    list_filter = ("category", "published", "featured", "barcode_format", "source")
    search_fields = ("name", "brand", "sku", "manufacturer_barcode", "internal_barcode")


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "phone", "city", "created_at")
    search_fields = ("name", "email", "phone", "city")


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ("name", "contact_name", "phone", "city", "specialty")
    search_fields = ("name", "contact_name", "specialty")


@admin.register(PromoCode)
class PromoCodeAdmin(admin.ModelAdmin):
    list_display = ("code", "type", "value", "min_order_usd", "active", "usage_count")
    list_filter = ("type", "active")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("name", "barcode", "quantity", "unit_price_usd")


class OrderPaymentLegInline(admin.TabularInline):
    model = OrderPaymentLeg
    extra = 0
    readonly_fields = (
        "method",
        "label",
        "currency",
        "amount_in_currency",
        "amount_usd",
        "tendered_in_currency",
        "change_in_currency",
        "reference",
        "bank_name",
        "check_number",
    )


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "channel", "customer_name", "total_usd", "status", "created_at")
    list_filter = ("channel", "status")
    search_fields = ("order_number", "customer_name", "customer_email", "promo_code")
    inlines = [OrderItemInline, OrderPaymentLegInline]


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ("product_name", "delta", "reason", "reference", "created_at")
    list_filter = ("reason",)
    search_fields = ("product_name", "reference")
