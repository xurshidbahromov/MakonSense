import asyncio
import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.core.database import get_app_db, init_app_db
from app.main import app
from app.models.app_models import OsmCacheEntry


class TestMakonSenseSpatialAndAIV2(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp_dir = tempfile.TemporaryDirectory()
        db_path = os.path.join(cls._tmp_dir.name, "test_makonsense_v2.db")
        asyncio.run(init_app_db(f"sqlite+aiosqlite:///{db_path}"))
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls._tmp_dir.cleanup()

    def test_isochrone_serves_cached_osrm_and_fallback_polygon(self):
        # 1. Seed a cached OSRM road-network isochrone and confirm cache hit
        async def seed_iso():
            async for db in get_app_db():
                db.add(
                    OsmCacheEntry(
                        cache_key="iso:foot:41.3120:69.2800:500",
                        endpoint_type="isochrone",
                        payload_json=json.dumps(
                            {
                                "source": "osrm_foot_network",
                                "walking_minutes": 6,
                                "feature": {
                                    "type": "Feature",
                                    "geometry": {
                                        "type": "Polygon",
                                        "coordinates": [
                                            [
                                                [69.280, 41.316],
                                                [69.285, 41.312],
                                                [69.280, 41.308],
                                                [69.275, 41.312],
                                                [69.280, 41.316],
                                            ]
                                        ],
                                    },
                                    "properties": {"walkingMinutes": 6, "source": "osrm_foot_network"},
                                },
                            }
                        ),
                        expires_at=datetime.now(timezone.utc) + timedelta(hours=12),
                    )
                )
                await db.commit()
                break

        asyncio.run(seed_iso())
        res = self.client.post(
            "/api/v1/spatial/isochrone",
            json={"latitude": 41.3120, "longitude": 69.2800, "radius_meters": 500, "profile": "foot"},
        )
        self.assertEqual(res.status_code, 200, res.text)
        body = res.json()
        self.assertTrue(body["cached"])
        self.assertEqual(body["source"], "osrm_foot_network")
        self.assertEqual(body["feature"]["geometry"]["type"], "Polygon")

        # 2. Uncached coordinate gracefully returns valid Polygon (OSRM or urban_grid_model)
        res2 = self.client.post(
            "/api/v1/spatial/isochrone",
            json={"latitude": 41.2981, "longitude": 69.2783, "radius_meters": 300, "profile": "foot"},
        )
        self.assertEqual(res2.status_code, 200, res2.text)
        body2 = res2.json()
        self.assertIn(body2["source"], ("osrm_foot_network", "urban_grid_model"))
        self.assertEqual(body2["feature"]["geometry"]["type"], "Polygon")
        self.assertGreaterEqual(len(body2["feature"]["geometry"]["coordinates"][0]), 16)

    def test_agentic_city_spot_finder_uzbek_and_russian(self):
        # Uzbek query with district + metro + category constraints
        res_uz = self.client.post(
            "/api/v1/ai/find-spots",
            json={
                "query": "Chilonzor va Yunusobodda metroga 300m ichida dorixona uchun TOP nuqtalar",
                "default_category": "cafe",
                "radius_meters": 500,
                "limit": 5,
            },
        )
        self.assertEqual(res_uz.status_code, 200, res_uz.text)
        body_uz = res_uz.json()
        self.assertEqual(body_uz["detected_category"], "pharmacy")
        self.assertGreaterEqual(len(body_uz["spots"]), 2)
        for spot in body_uz["spots"]:
            self.assertTrue(
                "chilonzor" in spot["district"].lower() or "yunusobod" in spot["district"].lower(),
                f"Unexpected district returned: {spot['district']}",
            )

        # Russian query with budget rent + low competition constraints
        res_ru = self.client.post(
            "/api/v1/ai/find-spots",
            json={
                "query": "недорогая аренда до $22 и мало конкурентов для кофейни",
                "default_category": "retail",
                "radius_meters": 500,
                "limit": 4,
            },
        )
        self.assertEqual(res_ru.status_code, 200, res_ru.text)
        body_ru = res_ru.json()
        self.assertEqual(body_ru["detected_category"], "cafe")
        self.assertGreaterEqual(len(body_ru["spots"]), 2)
        self.assertTrue(all(s["estimated_rent_sqm_usd"] <= 25 for s in body_ru["spots"]))

    def test_storefront_vision_audit_honest_checklist_mode(self):
        res = self.client.post(
            "/api/v1/ai/vision-audit",
            json={
                "notes": "Burchak 1-qavat bino, metroga yaqin",
                "location_context": {
                    "location_label": "Oybek & Mirabad Avenue",
                    "district_name": "Mirobod tumani",
                    "transit_score": 92,
                    "anchor_score": 88,
                    "parking_spots_count": 2,
                    "bus_stops_count": 4,
                },
            },
        )
        self.assertEqual(res.status_code, 200, res.text)
        body = res.json()
        self.assertGreaterEqual(body["overall_score"], 50)
        self.assertLessEqual(body["overall_score"], 100)
        self.assertFalse(body["vision_active"])
        self.assertGreaterEqual(len(body["strengths"]), 1)
        self.assertGreaterEqual(len(body["action_items"]), 2)


if __name__ == "__main__":
    unittest.main()
