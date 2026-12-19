"""Modèles relationnels PayFlow Store (E-commerce, Caisse POS, Admin & Codes-barres)."""

from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class UserRole(models.TextChoices):
    ADMIN = "admin", "Administrateur"
    CASHIER = "cashier", "Caissier POS"
    CUSTOMER = "customer", "Client"


class UserProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.CUSTOMER,
    )
    phone = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Profil utilisateur"
        verbose_name_plural = "Profils utilisateurs"

    def __str__(self) -> str:
        return f"{self.user.username} ({self.get_role_display()})"


class BarcodeFormat(models.TextChoices):
    CODE128 = "CODE128", "CODE 128"
    EAN13 = "EAN13", "EAN-13"
    EAN8 = "EAN8", "EAN-8"
    UPC = "UPC", "UPC-A"
    CODE39 = "CODE39", "CODE 39"
    ITF14 = "ITF14", "ITF-14"


class ProductSource(models.TextChoices):
    LOCAL = "Catalogue local", "Catalogue local"
    DUMMYJSON = "DummyJSON", "DummyJSON"
    OPEN_FOOD_FACTS = "Open Food Facts", "Open Food Facts"
    MANUAL = "Manuel", "Manuel"


class CurrencyCode(models.TextChoices):
    USD = "USD", "USD"
    HTG = "HTG", "HTG"


class PromoType(models.TextChoices):
    PERCENT = "percent", "Pourcentage (%)"
    FIXED = "fixed", "Montant fixe (USD)"


class OrderChannel(models.TextChoices):
    ECOMMERCE = "ecommerce", "E-commerce"
    POS = "pos", "Caisse POS"


class DeliveryMode(models.TextChoices):
    DELIVERY = "delivery", "Livraison"
    PICKUP = "pickup", "Retrait en magasin"


class OrderStatus(models.TextChoices):
    PENDING_VERIFICATION = "pending_verification", "À vérifier"
    PAID = "paid", "Payée"
    PREPARING = "preparing", "En préparation"
    DELIVERED = "delivered", "Livrée"
    REFUNDED = "refunded", "Remboursée"


class PaymentMethodId(models.TextChoices):
    CASH = "cash", "Espèces"
    CARD = "card", "Carte bancaire / TPE"
    TRANSFER_SOGEBANK_GDS = "transfer_sogebank_gds", "Virement Sogebank GDS"
    TRANSFER_SOGEBANK_US = "transfer_sogebank_us", "Virement Sogebank US"
    TRANSFER_UNIBANK_US = "transfer_unibank_us", "Virement Unibank US"
    TRANSFER_ZELLE = "transfer_zelle", "Zelle USD"
    CHECK = "check", "Chèque"
    MONCASH = "moncash", "MonCash"
    NATCASH = "natcash", "NatCash"


class StoreSettings(models.Model):
    """Paramètres globaux du magasin (singleton pk=1)."""

    store_name = models.CharField(max_length=120, default="PayFlow Store")
    tagline = models.CharField(
        max_length=255,
        default="Électronique, matériel POS & commerce connecté",
    )
    phone = models.CharField(max_length=40, default="+509 3700 4512")
    email = models.EmailField(default="contact@payflow-store.ht")
    address = models.CharField(max_length=255, default="Pétion-Ville, Port-au-Prince, Haïti")
    htg_rate = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("133.5000"),
        validators=[MinValueValidator(Decimal("1.0000"))],
    )
    default_tax_pct = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00")), MaxValueValidator(Decimal("100.00"))],
    )
    low_stock_default = models.PositiveIntegerField(default=8)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Paramètres du magasin"
        verbose_name_plural = "Paramètres du magasin"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_solo(cls) -> "StoreSettings":
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self) -> str:
        return self.store_name


class PaymentMethodConfig(models.Model):
    """Configuration des moyens de paiement locaux & internationaux (taux USD/HTG)."""

    code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=80)
    rate = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("1.0000"),
        validators=[MinValueValidator(Decimal("0.0001"))],
    )
    currency = models.CharField(
        max_length=3,
        choices=CurrencyCode.choices,
        default=CurrencyCode.USD,
    )
    beneficiary = models.CharField(max_length=120)
    account_label = models.CharField(max_length=120)
    account_value = models.CharField(max_length=120)
    instructions = models.TextField(blank=True)
    reference_placeholder = models.CharField(max_length=80, blank=True)
    active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name = "Méthode de paiement"
        verbose_name_plural = "Méthodes de paiement"

    @property
    def rate_label(self) -> str:
        return f"1 USD = {self.rate:.2f} {self.currency}"

    def __str__(self) -> str:
        return f"{self.name} ({self.rate_label})"


class Category(models.Model):
    id_slug = models.SlugField(max_length=64, unique=True, blank=True)
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Catégorie"
        verbose_name_plural = "Catégories"

    def __str__(self) -> str:
        return self.name


class Product(models.Model):
    external_id = models.CharField(max_length=64, unique=True, blank=True)
    name = models.CharField(max_length=180, db_index=True)
    brand = models.CharField(max_length=120, blank=True, default="Marque diverse")
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="products",
    )
    price_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    cost_price_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    stock = models.IntegerField(default=0, validators=[MinValueValidator(0)])
    min_stock = models.PositiveIntegerField(default=5)
    published = models.BooleanField(default=True, db_index=True)
    sku = models.CharField(max_length=64, unique=True)
    manufacturer_barcode = models.CharField(
        max_length=64,
        blank=True,
        null=True,
        db_index=True,
    )
    internal_barcode = models.CharField(max_length=64, unique=True, db_index=True)
    barcode_format = models.CharField(
        max_length=12,
        choices=BarcodeFormat.choices,
        default=BarcodeFormat.EAN13,
    )
    description = models.TextField(blank=True)
    image_url = models.URLField(max_length=500, blank=True, null=True)
    image_file = models.ImageField(upload_to="products/", blank=True, null=True)
    featured = models.BooleanField(default=False)
    source = models.CharField(
        max_length=32,
        choices=ProductSource.choices,
        default=ProductSource.MANUAL,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "name"]
        verbose_name = "Produit"
        verbose_name_plural = "Produits"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(stock__gte=0),
                name="product_stock_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(price_usd__gte=0),
                name="product_price_non_negative",
            ),
        ]

    @property
    def margin_usd(self) -> Decimal | None:
        if self.cost_price_usd is None:
            return None
        return (self.price_usd - self.cost_price_usd).quantize(Decimal("0.01"))

    @property
    def is_low_stock(self) -> bool:
        return self.stock <= self.min_stock

    def __str__(self) -> str:
        return f"{self.name} ({self.sku})"


class Customer(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="customer_record",
    )
    name = models.CharField(max_length=140, db_index=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    city = models.CharField(max_length=100, blank=True)
    address = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Client"
        verbose_name_plural = "Clients"

    def __str__(self) -> str:
        return self.name


class Supplier(models.Model):
    name = models.CharField(max_length=150)
    contact_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    specialty = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Fournisseur"
        verbose_name_plural = "Fournisseurs"

    def __str__(self) -> str:
        return self.name


class PromoCode(models.Model):
    code = models.CharField(max_length=40, unique=True, db_index=True)
    type = models.CharField(
        max_length=16,
        choices=PromoType.choices,
        default=PromoType.PERCENT,
    )
    value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    min_order_usd = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    active = models.BooleanField(default=True)
    usage_count = models.PositiveIntegerField(default=0)
    description = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["code"]
        verbose_name = "Code promo"
        verbose_name_plural = "Codes promo"

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def compute_discount(self, subtotal_usd: Decimal) -> Decimal:
        if not self.active or subtotal_usd < self.min_order_usd:
            return Decimal("0.00")
        if self.type == PromoType.PERCENT:
            discount = (subtotal_usd * self.value / Decimal("100")).quantize(Decimal("0.01"))
        else:
            discount = self.value.quantize(Decimal("0.01"))
        return min(discount, subtotal_usd)

    def __str__(self) -> str:
        return f"{self.code} ({self.get_type_display()}: {self.value})"


class Order(models.Model):
    order_number = models.CharField(max_length=32, unique=True, db_index=True)
    channel = models.CharField(
        max_length=16,
        choices=OrderChannel.choices,
        default=OrderChannel.POS,
        db_index=True,
    )
    cashier = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="processed_orders",
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    customer_name = models.CharField(max_length=140, default="Client comptoir")
    customer_email = models.EmailField(blank=True)
    customer_phone = models.CharField(max_length=40, blank=True)
    delivery_mode = models.CharField(
        max_length=16,
        choices=DeliveryMode.choices,
        blank=True,
    )
    shipping_address = models.CharField(max_length=255, blank=True)
    promo_code = models.CharField(max_length=40, blank=True)
    subtotal_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    discount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    tax_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    htg_rate_applied = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("133.5000"),
    )
    status = models.CharField(
        max_length=24,
        choices=OrderStatus.choices,
        default=OrderStatus.PAID,
        db_index=True,
    )
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Commande"
        verbose_name_plural = "Commandes"

    @property
    def total_received_usd(self) -> Decimal:
        total = Decimal("0.00")
        for leg in self.payments.all():
            if leg.method == PaymentMethodId.CASH and leg.tendered_usd is not None:
                total += leg.tendered_usd
            else:
                total += leg.amount_usd
        return total.quantize(Decimal("0.01"))

    @property
    def total_change_usd(self) -> Decimal:
        total = Decimal("0.00")
        for leg in self.payments.all():
            if leg.method == PaymentMethodId.CASH and leg.change_usd is not None:
                total += leg.change_usd
        return total.quantize(Decimal("0.01"))

    def __str__(self) -> str:
        return f"{self.order_number} — {self.total_usd} USD ({self.get_status_display()})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
    )
    name = models.CharField(max_length=180)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    unit_price_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    barcode = models.CharField(max_length=64, blank=True)

    class Meta:
        verbose_name = "Ligne de commande"
        verbose_name_plural = "Lignes de commande"

    @property
    def line_total_usd(self) -> Decimal:
        return (self.unit_price_usd * self.quantity).quantize(Decimal("0.01"))

    def __str__(self) -> str:
        return f"{self.quantity}x {self.name}"


class OrderPaymentLeg(models.Model):
    """Règlement unitaire (supporte paiements fractionnés + monnaie rendue exacte USD/HTG)."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payments")
    method = models.CharField(max_length=32, choices=PaymentMethodId.choices)
    label = models.CharField(max_length=120)
    amount_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    currency = models.CharField(
        max_length=3,
        choices=CurrencyCode.choices,
        default=CurrencyCode.USD,
    )
    amount_in_currency = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    exchange_rate_used = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("1.0000"),
    )
    reference = models.CharField(max_length=100, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    check_number = models.CharField(max_length=64, blank=True)
    # Champs exacts pour le suivi temps réel et les tickets de caisse espèces
    tendered_usd = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    change_usd = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    tendered_in_currency = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )
    change_in_currency = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name = "Règlement"
        verbose_name_plural = "Règlements"

    def __str__(self) -> str:
        return f"{self.label} — {self.amount_in_currency} {self.currency}"


class StockMovement(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="stock_movements",
    )
    product_name = models.CharField(max_length=180)
    delta = models.IntegerField()
    reason = models.CharField(max_length=120)
    reference = models.CharField(max_length=64, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="stock_movements",
    )
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Mouvement de stock"
        verbose_name_plural = "Mouvements de stock"

    def __str__(self) -> str:
        sign = "+" if self.delta > 0 else ""
        return f"{self.product_name} ({sign}{self.delta}) — {self.reason}"
