import asyncio
import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.core.database import init_app_db, get_app_db
from app.core.security import hash_password, verify_password, create_access_token, decode_access_token
from app.main import app
from app.models.app_models import OsmCacheEntry


class TestMakonSenseCoreAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp_dir = tempfile.TemporaryDirectory()
        db_path = os.path.join(cls._tmp_dir.name, "test_makonsense.db")
        asyncio.run(init_app_db(f"sqlite+aiosqlite:///{db_path}"))
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls._tmp_dir.cleanup()

    def test_password_scrypt_and_jwt_roundtrip(self):
        pw = "SuperSecret123!"
        hashed = hash_password(pw)
        self.assertTrue(hashed.startswith("scrypt$"))
        self.assertTrue(verify_password(pw, hashed))
        self.assertFalse(verify_password("WrongPassword", hashed))

        tok = create_access_token("usr_test_123", {"role": "owner", "plan": "free"})
        decoded = decode_access_token(tok)
        self.assertIsNotNone(decoded)
        self.assertEqual(decoded["sub"], "usr_test_123")
        self.assertEqual(decoded["role"], "owner")

    def test_health_endpoint(self):
        res = self.client.get("/api/v1/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "healthy")
        self.assertIn("database", body)
        self.assertIn("osm_proxy_cache", body)

    def test_auth_locations_and_shareable_reports_e2e(self):
        # 1. Register user
        reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Azizbek Founder",
                "email_or_phone": "azizbek@makonsense.uz",
                "password": "password123",
                "business_category": "cafe",
            },
        )
        self.assertEqual(reg.status_code, 201, reg.text)
        reg_data = reg.json()
        token = reg_data["access_token"]
        self.assertEqual(reg_data["user"]["emailOrPhone"], "azizbek@makonsense.uz")
        self.assertEqual(reg_data["user"]["plan"], "free")

        # Duplicate registration -> 409 Conflict
        dup = self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Duplicate",
                "email_or_phone": "AZIZBEK@makonsense.uz",
                "password": "password123",
            },
        )
        self.assertEqual(dup.status_code, 409)

        # Wrong password -> 401
        bad_login = self.client.post(
            "/api/v1/auth/login",
            json={"email_or_phone": "azizbek@makonsense.uz", "password": "wrongpassword"},
        )
        self.assertEqual(bad_login.status_code, 401)

        # Valid login -> 200
        good_login = self.client.post(
            "/api/v1/auth/login",
            json={"email_or_phone": "azizbek@makonsense.uz", "password": "password123"},
        )
        self.assertEqual(good_login.status_code, 200)

        headers = {"Authorization": f"Bearer {token}"}

        # /auth/me
        me = self.client.get("/api/v1/auth/me", headers=headers)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["name"], "Azizbek Founder")

        # 2. Saved locations CRUD (unauthenticated blocked with 401)
        unauth_loc = self.client.get("/api/v1/locations")
        self.assertEqual(unauth_loc.status_code, 401)

        save_res = self.client.post(
            "/api/v1/locations",
            headers=headers,
            json={
                "name": "Amir Temur Xiyoboni",
                "district": "Mirobod tumani",
                "coordinates": {"latitude": 41.3120, "longitude": 69.2800},
                "category": "cafe",
                "radiusMeters": 500,
                "score": 88.4,
                "status": "YUQORI SALOHIYAT",
            },
        )
        self.assertEqual(save_res.status_code, 201, save_res.text)
        loc_id = save_res.json()["id"]

        list_res = self.client.get("/api/v1/locations", headers=headers)
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.json()), 1)
        self.assertEqual(list_res.json()[0]["id"], loc_id)

        del_res = self.client.delete(f"/api/v1/locations/{loc_id}", headers=headers)
        self.assertEqual(del_res.status_code, 204)

        # 3. Generate & persist shareable Audit Report
        report_res = self.client.post(
            "/api/v1/reports/audit",
            headers=headers,
            json={
                "latitude": 41.3120,
                "longitude": 69.2800,
                "business_category": "cafe",
                "business_name": "Amir Temur Specialty Coffee",
                "radius_meters": 500,
            },
        )
        self.assertEqual(report_res.status_code, 200, report_res.text)
        report_data = report_res.json()
        report_id = report_data["report_id"]
        self.assertTrue(report_id.startswith("MKN-"))
        self.assertEqual(report_data["share_path"], f"/report/{report_id}")

        # Public retrieval without auth token -> 200
        public_res = self.client.get(f"/api/v1/reports/{report_id}")
        self.assertEqual(public_res.status_code, 200)
        self.assertEqual(public_res.json()["business_name"], "Amir Temur Specialty Coffee")

        # User's report history
        my_reports = self.client.get("/api/v1/reports", headers=headers)
        self.assertEqual(my_reports.status_code, 200)
        self.assertGreaterEqual(len(my_reports.json()), 1)

        # Unknown report -> 404
        missing_res = self.client.get("/api/v1/reports/MKN-DOESNOTEXIST")
        self.assertEqual(missing_res.status_code, 404)

    def test_osm_proxy_serves_from_db_cache(self):
        async def seed_cache():
            async for db in get_app_db():
                db.add(
                    OsmCacheEntry(
                        cache_key="rev:41.3120:69.2800",
                        endpoint_type="reverse",
                        payload_json=json.dumps(
                            {
                                "name": "Amir Temur Xiyoboni",
                                "address": {
                                    "road": "Amir Temur shoh ko'chasi",
                                    "city_district": "Yunusobod tumani",
                                    "city": "Toshkent",
                                },
                            }
                        ),
                        expires_at=datetime.now(timezone.utc) + timedelta(hours=12),
                    )
                )
                await db.commit()
                break

        asyncio.run(seed_cache())
        res = self.client.get("/api/v1/spatial/reverse?lat=41.3120&lon=69.2800")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["cached"])
        self.assertEqual(body["data"]["name"], "Amir Temur Xiyoboni")

    def test_leads_and_billing_checkout_upgrade_e2e(self):
        # 1. Submit B2B Demo lead (public endpoint)
        lead_res = self.client.post(
            "/api/v1/leads",
            json={
                "name": "Sardor Retail",
                "phone": "+998 90 555 44 33",
                "company_name": "Sardor Coffee Chain",
                "business_category": "cafe",
                "city": "Toshkent",
                "plan_interest": "pro_annual",
                "message": "3 ta yangi filial uchun tahlil kerak",
            },
        )
        self.assertEqual(lead_res.status_code, 201, lead_res.text)
        self.assertTrue(lead_res.json()["id"].startswith("LD-"))

        # 2. Fetch pricing catalog
        plans_res = self.client.get("/api/v1/billing/plans")
        self.assertEqual(plans_res.status_code, 200)
        plan_ids = [p["id"] for p in plans_res.json()]
        self.assertIn("audit_single", plan_ids)
        self.assertIn("pro_monthly", plan_ids)
        self.assertIn("pro_annual", plan_ids)

        # 3. Register a fresh user, create Click order for Pro Monthly, confirm -> user plan upgrades to PRO
        reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Pro Buyer",
                "email_or_phone": "+998907778899",
                "password": "password123",
            },
        )
        self.assertEqual(reg.status_code, 201)
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Invalid provider rejected with 400
        bad_order = self.client.post(
            "/api/v1/billing/checkout",
            headers=headers,
            json={"plan_id": "pro_monthly", "provider": "crypto"},
        )
        self.assertEqual(bad_order.status_code, 400)

        # Valid Click checkout order
        order_res = self.client.post(
            "/api/v1/billing/checkout",
            headers=headers,
            json={"plan_id": "pro_monthly", "provider": "click"},
        )
        self.assertEqual(order_res.status_code, 201, order_res.text)
        order_id = order_res.json()["order_id"]
        self.assertTrue(order_id.startswith("ORD-"))
        self.assertEqual(order_res.json()["status"], "pending")

        # Confirm order -> upgrades user to pro
        confirm_res = self.client.post(
            f"/api/v1/billing/orders/{order_id}/confirm",
            headers=headers,
        )
        self.assertEqual(confirm_res.status_code, 200, confirm_res.text)
        self.assertEqual(confirm_res.json()["status"], "paid")
        self.assertEqual(confirm_res.json()["active_user_plan"], "pro")

        # Verify /auth/me reflects upgraded PRO plan
        me = self.client.get("/api/v1/auth/me", headers=headers)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["plan"], "pro")

        # Verify order history & leads list
        orders = self.client.get("/api/v1/billing/orders", headers=headers)
        self.assertEqual(orders.status_code, 200)
        self.assertEqual(len(orders.json()), 1)
        self.assertEqual(orders.json()[0]["status"], "paid")

        leads_list = self.client.get("/api/v1/leads", headers=headers)
        self.assertEqual(leads_list.status_code, 200)
        self.assertGreaterEqual(len(leads_list.json()), 1)

    def test_makon_ai_strategic_consultant(self):
        ctx = {
            "location_label": "Amir Temur Xiyoboni",
            "district_name": "Mirobod tumani",
            "business_category": "cafe",
            "makon_score": 87.5,
            "status": "YUQORI SALOHIYAT",
            "transit_score": 95.0,
            "anchor_score": 84.0,
            "competition_score": 52.0,
            "residential_score": 76.0,
            "huff_market_share_percent": 58,
            "break_even_daily_customers": 54,
            "daily_foot_traffic": 16800,
            "monthly_revenue_min_usd": 19000,
            "monthly_revenue_max_usd": 27000,
            "estimated_rent_sqm_usd": 36,
            "competitors": [{"name": "Safia Cafe", "distance_meters": 140}],
        }

        rent_q = self.client.post(
            "/api/v1/ai/consult",
            json={
                "question": "Ijara egasi bilan qancha narxga savdolashishim kerak?",
                "location_context": ctx,
                "history": [],
            },
        )
        self.assertEqual(rent_q.status_code, 200, rent_q.text)
        body = rent_q.json()
        self.assertIn("Amir Temur Xiyoboni", body["answer"])
        self.assertIn("$36", body["answer"])
        self.assertTrue(len(body["suggested_followups"]) >= 2)

        comp_q = self.client.post(
            "/api/v1/ai/consult",
            json={
                "question": "Yaqin raqobatchilarni qanday yengish mumkin?",
                "location_context": ctx,
                "history": [{"role": "user", "content": "Salom"}],
            },
        )
        self.assertEqual(comp_q.status_code, 200)
        self.assertIn("Safia Cafe", comp_q.json()["answer"])


if __name__ == "__main__":
    unittest.main()
