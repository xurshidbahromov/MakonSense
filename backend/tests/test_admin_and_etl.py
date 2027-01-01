import asyncio
import importlib.util
import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.database import init_app_db
from app.main import app


def _load_overture_module():
    script_path = Path(__file__).resolve().parents[1] / "scripts" / "ingest_overture_uz.py"
    spec = importlib.util.spec_from_file_location("ingest_overture_uz", script_path)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class TestFounderAdminAndOvertureETL(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp_dir = tempfile.TemporaryDirectory()
        db_path = os.path.join(cls._tmp_dir.name, "test_admin.db")
        asyncio.run(init_app_db(f"sqlite+aiosqlite:///{db_path}"))
        cls._orig_admins = settings.ADMIN_IDENTIFIERS
        settings.ADMIN_IDENTIFIERS = "founder@makonsense.uz"
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        settings.ADMIN_IDENTIFIERS = cls._orig_admins
        cls._tmp_dir.cleanup()

    def test_admin_rbac_and_full_operations_workflow(self):
        # 1. Register regular non-admin user -> blocked from /api/v1/admin/* with 403
        u_reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Regular User",
                "email_or_phone": "user@example.uz",
                "password": "password123",
            },
        )
        self.assertEqual(u_reg.status_code, 201, u_reg.text)
        user_id = u_reg.json()["user"]["id"]
        user_headers = {"Authorization": f"Bearer {u_reg.json()['access_token']}"}
        self.assertFalse(u_reg.json()["user"]["isAdmin"])

        blocked = self.client.get("/api/v1/admin/overview", headers=user_headers)
        self.assertEqual(blocked.status_code, 403)

        # Create a lead & pending invoice order as regular user
        lead_res = self.client.post(
            "/api/v1/leads",
            json={
                "name": "Dilshod Bakery",
                "phone": "+998901112233",
                "company_name": "Dilshod Bakery Chain",
                "business_category": "cafe",
                "city": "Toshkent",
                "plan_interest": "pro_monthly",
            },
        )
        self.assertEqual(lead_res.status_code, 201)
        lead_id = lead_res.json()["id"]

        order_res = self.client.post(
            "/api/v1/billing/checkout",
            headers=user_headers,
            json={"plan_id": "pro_monthly", "provider": "invoice"},
        )
        self.assertEqual(order_res.status_code, 201)
        order_id = order_res.json()["order_id"]

        # 2. Register Founder Admin (matches ADMIN_IDENTIFIERS)
        a_reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Founder Admin",
                "email_or_phone": "founder@makonsense.uz",
                "password": "password123",
            },
        )
        self.assertEqual(a_reg.status_code, 201, a_reg.text)
        self.assertTrue(a_reg.json()["user"]["isAdmin"])
        admin_headers = {"Authorization": f"Bearer {a_reg.json()['access_token']}"}

        # Overview KPIs
        ov = self.client.get("/api/v1/admin/overview", headers=admin_headers)
        self.assertEqual(ov.status_code, 200, ov.text)
        kpis = ov.json()["kpis"]
        self.assertGreaterEqual(kpis["total_users"], 2)
        self.assertGreaterEqual(kpis["new_leads"], 1)
        self.assertGreaterEqual(kpis["pending_orders"], 1)

        # Update Lead status -> pilot
        lp = self.client.patch(
            f"/api/v1/admin/leads/{lead_id}",
            headers=admin_headers,
            json={"status": "pilot"},
        )
        self.assertEqual(lp.status_code, 200)
        self.assertEqual(lp.json()["status"], "pilot")

        # Mark bank-invoice order as paid -> auto-upgrades regular user to PRO
        paid = self.client.post(
            f"/api/v1/admin/orders/{order_id}/mark-paid",
            headers=admin_headers,
        )
        self.assertEqual(paid.status_code, 200, paid.text)
        self.assertEqual(paid.json()["status"], "paid")
        self.assertEqual(paid.json()["upgraded_user_plan"], "pro")

        # Manually upgrade/downgrade user plan for pilot management
        up = self.client.patch(
            f"/api/v1/admin/users/{user_id}/plan",
            headers=admin_headers,
            json={"plan": "enterprise"},
        )
        self.assertEqual(up.status_code, 200)
        self.assertEqual(up.json()["plan"], "enterprise")

    def test_overture_etl_taxonomy_and_idempotent_ids(self):
        etl = _load_overture_module()

        self.assertEqual(etl.map_overture_category("coffee_shop"), "cafe")
        self.assertEqual(etl.map_overture_category("pharmacy"), "pharmacy")
        self.assertEqual(etl.map_overture_category("convenience_store"), "supermarket")
        self.assertEqual(etl.map_overture_category("language_school"), "school")
        self.assertEqual(etl.map_overture_category("clothing_store"), "retail")
        self.assertEqual(etl.map_overture_category("shopping_mall"), "mall")
        self.assertEqual(etl.map_overture_category("unknown_cat", ["specialty_coffee"]), "cafe")
        self.assertIsNone(etl.map_overture_category("cemetery"))

        id1 = etl.stable_overture_id("08f2a100-abc-123")
        id2 = etl.stable_overture_id("08f2a100-abc-123")
        self.assertEqual(id1, id2)
        self.assertGreaterEqual(id1, 9_000_000_000_000)

        sql = etl.build_overture_sql("2026-02-18.0", etl.CITY_BBOXES["tashkent"], 0.6, 100)
        self.assertIn("overturemaps-us-west-2/release/2026-02-18.0", sql)
        self.assertIn("LIMIT 100", sql)


if __name__ == "__main__":
    unittest.main()
