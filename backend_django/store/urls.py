"""Routes REST de l'application PayFlow Store & POS."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from store import views

router = DefaultRouter()
router.register(r"payment-methods", views.PaymentMethodConfigViewSet, basename="payment-method")
router.register(r"categories", views.CategoryViewSet, basename="category")
router.register(r"products", views.ProductViewSet, basename="product")
router.register(r"customers", views.CustomerViewSet, basename="customer")
router.register(r"suppliers", views.SupplierViewSet, basename="supplier")
router.register(r"stock-movements", views.StockMovementViewSet, basename="stock-movement")
router.register(r"promos", views.PromoCodeViewSet, basename="promo")
router.register(r"orders", views.OrderViewSet, basename="order")

urlpatterns = [
    path("health/", views.health_check, name="health"),
    # Authentification JWT
    path("auth/token/", views.PayFlowTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/me/", views.current_user, name="current_user"),
    # Paramètres globaux
    path("settings/", views.StoreSettingsView.as_view(), name="store_settings"),
    # Recherche catalogue en ligne (DummyJSON + Open Food Facts)
    path("online/search/", views.online_product_search, name="online_product_search"),
    path("online/barcode/<str:code>/", views.online_barcode_lookup, name="online_barcode_lookup"),
    # Studio codes-barres (multi-formats & clé GS1)
    path("barcodes/formats/", views.barcode_formats, name="barcode_formats"),
    path("barcodes/generate/", views.barcode_generate, name="barcode_generate"),
    path("barcodes/validate/", views.barcode_validate, name="barcode_validate"),
    path("barcodes/render/", views.barcode_render, name="barcode_render"),
    # Tableau de bord analytique Admin
    path("dashboard/analytics/", views.dashboard_analytics, name="dashboard_analytics"),
    # CRUD ViewSets
    path("", include(router.urls)),
]
