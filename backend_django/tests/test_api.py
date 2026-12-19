"""Tests API PayFlow Store & POS (RBAC, espèces/monnaie rendue, stock, promos, codes-barres)."""

from decimal import Decimal
import secrets

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from store.models import (
    BarcodeFormat,
    Category,
    OrderStatus,
    Product,
    PromoCode,
    PromoType,
    StoreSettings,
    UserProfile,
    UserRole,
)
from store.services.barcode_service import compute_gs1_check_digit, normalize_and_validate_barcode

User = get_user_model()


class PayFlowBackendTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        StoreSettings.get_solo()
        self.category = Category.objects.create(id_slug="cat-pos", name="Matériel POS")
        self.product = Product.objects.create(
            external_id="prod-test-1",
            name="Lecteur code-barres 2D",
            brand="ClairLivre",
            category=self.category,
            price_usd=Decimal("100.00"),
            cost_price_usd=Decimal("60.00"),
            stock=10,
            min_stock=2,
            sku="TEST-SCAN-01",
            manufacturer_barcode="036000291452",
            internal_barcode="2001000000018",
            barcode_format=BarcodeFormat.EAN13,
        )
        self.promo = PromoCode.objects.create(
            code="BIENVENUE10",
            type=PromoType.PERCENT,
            value=Decimal("10.00"),
            min_order_usd=Decimal("50.00"),
            active=True,
        )
        self.admin_password = secrets.token_urlsafe(12)
        self.admin_user = User.objects.create_user(
            username="admin_test",
            email="admin@example.test",
            password=self.admin_password,
            is_staff=True,
        )
        UserProfile.objects.create(user=self.admin_user, role=UserRole.ADMIN)

    def _auth_admin(self):
        res = self.client.post(
            "/api/auth/token/",
            {"username": "admin_test", "password": self.admin_password},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        token = res.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_health_and_public_catalog(self):
        self.assertEqual(self.client.get("/api/health/").status_code, 200)
        catalog = self.client.get("/api/products/")
        self.assertEqual(catalog.status_code, 200)
        self.assertEqual(catalog.data["count"], 1)

    def test_admin_endpoints_require_auth(self):
        self.assertEqual(self.client.get("/api/dashboard/analytics/").status_code, 401)
        self.assertEqual(self.client.post("/api/products/", {}, format="json").status_code, 401)

    def test_pos_scan_accepts_name_and_code_format(self):
        res = self.client.get(
            "/api/products/by-barcode/",
            {"code": "Lecteur code-barres 2D — 036000291452"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["found"])
        self.assertEqual(res.data["product"]["id"], self.product.id)

    def test_pos_cash_checkout_returns_exact_change_and_decrements_stock(self):
        self._auth_admin()
        res = self.client.post(
            "/api/orders/pos/",
            {
                "customer_name": "Client comptoir",
                "promo_code": "BIENVENUE10",
                "items": [{"product_id": self.product.id, "quantity": 1}],
                "payments": [
                    {
                        "method": "cash",
                        "label": "Espèces (USD)",
                        "currency": "USD",
                        "amount_in_currency": 90,
                        "tendered_in_currency": 100,
                    }
                ],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        receipt = res.data["receipt"]
        self.assertEqual(receipt["totals"]["total_usd"], 90.0)
        self.assertEqual(receipt["totals"]["total_received_usd"], 100.0)
        self.assertEqual(receipt["totals"]["total_change_usd"], 10.0)
        self.assertEqual(receipt["payments"][0]["tendered_in_currency"], 100.0)
        self.assertEqual(receipt["payments"][0]["change_in_currency"], 10.0)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 9)

        # Remboursement -> réintégration automatique du stock
        order_id = res.data["order"]["id"]
        refund_res = self.client.post(
            f"/api/orders/{order_id}/status/",
            {"status": OrderStatus.REFUNDED},
            format="json",
        )
        self.assertEqual(refund_res.status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_duplicate_manufacturer_barcode_rejected(self):
        self._auth_admin()
        res = self.client.post(
            "/api/products/",
            {
                "name": "Doublon test",
                "sku": "TEST-DUP-01",
                "price_usd": "50.00",
                "stock": 5,
                "manufacturer_barcode": "036000291452",
                "barcode_format": "UPC",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("manufacturer_barcode", res.data)

    def test_barcode_gs1_validation(self):
        self.assertEqual(compute_gs1_check_digit("590123412345"), "7")
        check = normalize_and_validate_barcode("590123412345", BarcodeFormat.EAN13)
        self.assertTrue(check["valid"])
        self.assertEqual(check["value"], "5901234123457")
        self.assertTrue(check["auto_check_digit"])
