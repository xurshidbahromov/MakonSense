#!/usr/bin/env python3
"""
MakonSense — Overture Maps -> PostGIS Spatial ETL Pipeline (Uzbekistan & Central Asia)

Streams real commercial POIs directly from Overture Maps public S3 GeoParquet via DuckDB
(no 100GB full-planet download required — bbox predicate pushdown fetches only the target city),
maps Overture taxonomy to MakonSense categories, and idempotently upserts into PostGIS `pois`.

Usage:
  pip install duckdb psycopg2-binary
  python backend/scripts/ingest_overture_uz.py --city tashkent --min-confidence 0.55
  python backend/scripts/ingest_overture_uz.py --city tashkent --dry-run --export-geojson tashkent_overture.geojson
  python backend/scripts/ingest_overture_uz.py --city uzbekistan --release 2026-02-18.0
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

# (min_lon, min_lat, max_lon, max_lat)
CITY_BBOXES: Dict[str, Tuple[float, float, float, float]] = {
    "tashkent": (69.12, 41.16, 69.42, 41.42),
    "samarkand": (66.85, 39.58, 67.08, 39.73),
    "bukhara": (64.34, 39.71, 64.50, 39.83),
    "fergana": (71.71, 40.32, 71.87, 40.44),
    "andijan": (72.26, 40.72, 72.42, 40.84),
    "namangan": (71.58, 40.94, 71.75, 41.06),
    "almaty": (76.78, 43.16, 77.08, 43.36),
    "uzbekistan": (55.90, 37.10, 73.20, 45.60),
}

DEFAULT_OVERTURE_RELEASE = "2026-02-18.0"

# Maps Overture Maps primary/alternate categories into MakonSense canonical categories
OVERTURE_CATEGORY_MAP: Dict[str, str] = {
    # HoReCa / Cafe
    "cafe": "cafe",
    "coffee_shop": "cafe",
    "tea_room": "cafe",
    "bakery": "cafe",
    "pastry_shop": "cafe",
    "restaurant": "cafe",
    "fast_food_restaurant": "cafe",
    "pizza_restaurant": "cafe",
    "burger_restaurant": "cafe",
    "dessert_shop": "cafe",
    "ice_cream_shop": "cafe",
    "bar": "cafe",
    "food_court": "cafe",
    # Pharmacy & Healthcare retail
    "pharmacy": "pharmacy",
    "drugstore": "pharmacy",
    "medical_supply": "pharmacy",
    "optician": "pharmacy",
    # Supermarket / Grocery
    "supermarket": "supermarket",
    "grocery_store": "supermarket",
    "convenience_store": "supermarket",
    "hypermarket": "supermarket",
    "organic_grocery_store": "supermarket",
    "butcher_shop": "supermarket",
    "fruits_and_vegetables": "supermarket",
    # Education / Training
    "school": "school",
    "elementary_school": "school",
    "high_school": "school",
    "preschool": "school",
    "kindergarten": "school",
    "language_school": "school",
    "tutoring_center": "school",
    "educational_services": "school",
    "training_center": "school",
    # Retail
    "clothing_store": "retail",
    "shoe_store": "retail",
    "fashion_accessories_store": "retail",
    "electronics": "retail",
    "mobile_phone_store": "retail",
    "computer_store": "retail",
    "cosmetics_and_beauty_supply": "retail",
    "perfume_store": "retail",
    "jewelry_store": "retail",
    "furniture_store": "retail",
    "hardware_store": "retail",
    "book_store": "retail",
    "sporting_goods": "retail",
    "toy_store": "retail",
    "flower_shop": "retail",
    "department_store": "retail",
    "gift_shop": "retail",
    # Major Anchors
    "shopping_center": "mall",
    "shopping_mall": "mall",
    "outlet_store": "mall",
    "bazaar": "bazaar",
    "farmers_market": "bazaar",
    "flea_market": "bazaar",
    "public_market": "bazaar",
    "college_university": "university",
    "university": "university",
    "hospital": "hospital",
    "medical_center": "hospital",
    "clinic": "hospital",
    "bank": "business",
    "coworking_space": "business",
    "office_building": "business",
    "park": "park",
    "stadium": "park",
}


def map_overture_category(
    primary: Optional[str], alternates: Optional[Iterable[str]] = None
) -> Optional[str]:
    """Maps Overture category taxonomy to MakonSense canonical category (or None if irrelevant)."""
    candidates: List[str] = []
    if primary:
        candidates.append(primary.strip().lower())
    if alternates:
        for alt in alternates:
            if alt:
                candidates.append(str(alt).strip().lower())

    for cat in candidates:
        if cat in OVERTURE_CATEGORY_MAP:
            return OVERTURE_CATEGORY_MAP[cat]
        # Substring fallbacks for niche Overture labels (e.g. "turkish_restaurant", "specialty_coffee")
        if any(k in cat for k in ("coffee", "cafe", "bakery", "restaurant", "pizza", "burger")):
            return "cafe"
        if any(k in cat for k in ("pharmacy", "drugstore", "apothecary")):
            return "pharmacy"
        if any(k in cat for k in ("supermarket", "grocery", "convenience")):
            return "supermarket"
        if any(k in cat for k in ("university", "college")):
            return "university"
        if any(k in cat for k in ("school", "academy", "kindergarten", "tutoring")):
            return "school"
        if any(k in cat for k in ("shopping_mall", "shopping_center")):
            return "mall"
        if any(k in cat for k in ("store", "shop", "boutique", "showroom")):
            return "retail"
    return None


def stable_overture_id(overture_id: str) -> int:
    """
    Deterministic signed 64-bit integer ID in the 9e12..9.9e12 band so Overture records
    never collide with OpenStreetMap IDs and repeated ETL runs upsert idempotently.
    """
    digest = hashlib.sha256(f"overture:{overture_id}".encode("utf-8")).digest()
    val = int.from_bytes(digest[:6], "big") % 900_000_000_000
    return 9_000_000_000_000 + val


def build_overture_sql(
    release: str,
    bbox: Tuple[float, float, float, float],
    min_confidence: float = 0.55,
    limit: Optional[int] = None,
) -> str:
    min_lon, min_lat, max_lon, max_lat = bbox
    s3_path = f"s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*"
    limit_clause = f"LIMIT {int(limit)}" if limit and limit > 0 else ""
    return f"""
        SELECT
            id AS overture_id,
            names.primary AS primary_name,
            categories.primary AS primary_category,
            categories.alternate AS alternate_categories,
            brand.names.primary AS brand_name,
            addresses[1].freeform AS street_address,
            confidence,
            ST_X(geometry) AS lon,
            ST_Y(geometry) AS lat
        FROM read_parquet('{s3_path}', filename=false, hive_partitioning=1)
        WHERE bbox.xmin BETWEEN {min_lon} AND {max_lon}
          AND bbox.ymin BETWEEN {min_lat} AND {max_lat}
          AND confidence >= {float(min_confidence):.2f}
          AND names.primary IS NOT NULL
        {limit_clause}
    """.strip()


def fetch_overture_rows(
    release: str,
    bbox: Tuple[float, float, float, float],
    min_confidence: float,
    limit: Optional[int] = None,
) -> List[Dict[str, Any]]:
    try:
        import duckdb  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "DuckDB topilmadi. O‘rnatish uchun: pip install duckdb"
        ) from exc

    con = duckdb.connect(database=":memory:")
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute("INSTALL spatial; LOAD spatial;")
    con.execute("SET s3_region='us-west-2';")

    query = build_overture_sql(release, bbox, min_confidence, limit)
    rows = con.execute(query).fetchall()
    mapped: List[Dict[str, Any]] = []

    for row in rows:
        overture_id, name, primary_cat, alt_cats, brand, address, conf, lon, lat = row
        makon_cat = map_overture_category(primary_cat, alt_cats)
        if not makon_cat or lon is None or lat is None:
            continue
        mapped.append(
            {
                "osm_id": stable_overture_id(str(overture_id)),
                "overture_id": str(overture_id),
                "name": str(name).strip()[:250],
                "category": makon_cat,
                "sub_category": str(primary_cat or "")[:95],
                "brand": (str(brand).strip()[:95] if brand else None),
                "address": (str(address).strip()[:300] if address else None),
                "confidence": round(float(conf or 0.0), 3),
                "lon": float(lon),
                "lat": float(lat),
            }
        )

    return mapped


def upsert_rows_to_postgis(rows: List[Dict[str, Any]], db_url: str) -> int:
    try:
        import psycopg2  # type: ignore
        from psycopg2.extras import execute_values  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "psycopg2 topilmadi. O‘rnatish uchun: pip install psycopg2-binary"
        ) from exc

    if not rows:
        return 0

    conn = psycopg2.connect(db_url)
    try:
        with conn.cursor() as cur:
            values = [
                (
                    r["osm_id"],
                    r["name"],
                    r["category"],
                    r["sub_category"],
                    r["brand"],
                    r["address"],
                    r["lon"],
                    r["lat"],
                )
                for r in rows
            ]
            sql = """
                INSERT INTO pois (osm_id, name, category, sub_category, brand, address, geom)
                VALUES %s
                ON CONFLICT (osm_id) DO UPDATE SET
                    name = EXCLUDED.name,
                    category = EXCLUDED.category,
                    sub_category = EXCLUDED.sub_category,
                    brand = COALESCE(EXCLUDED.brand, pois.brand),
                    address = COALESCE(EXCLUDED.address, pois.address),
                    geom = EXCLUDED.geom
            """
            execute_values(
                cur,
                sql,
                values,
                template="(%s, %s, %s, %s, %s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326))",
                page_size=500,
            )
        conn.commit()
        return len(rows)
    finally:
        conn.close()


def export_rows_to_geojson(rows: List[Dict[str, Any]], out_path: Path) -> None:
    fc = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [r["lon"], r["lat"]]},
                "properties": {
                    "id": r["osm_id"],
                    "overture_id": r["overture_id"],
                    "name": r["name"],
                    "category": r["category"],
                    "sub_category": r["sub_category"],
                    "brand": r["brand"],
                    "address": r["address"],
                    "confidence": r["confidence"],
                    "source": "overture_maps",
                },
            }
            for r in rows
        ],
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(fc, ensure_ascii=False), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Ingest Overture Maps Places into MakonSense PostGIS database."
    )
    parser.add_argument(
        "--city",
        choices=sorted(CITY_BBOXES.keys()),
        default="tashkent",
        help="Target city or country bounding box (default: tashkent)",
    )
    parser.add_argument(
        "--release",
        default=DEFAULT_OVERTURE_RELEASE,
        help=f"Overture Maps S3 release tag (default: {DEFAULT_OVERTURE_RELEASE})",
    )
    parser.add_argument(
        "--min-confidence",
        type=float,
        default=0.55,
        help="Minimum Overture existence confidence (0.0-1.0, default: 0.55)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Optional max raw rows to fetch (useful for quick smoke tests)",
    )
    parser.add_argument(
        "--db-url",
        default=os.getenv(
            "SYNC_DATABASE_URL",
            "postgresql://makon_admin:makon_secure_password@localhost:5432/makonsense_db",
        ),
        help="PostgreSQL/PostGIS connection URL",
    )
    parser.add_argument(
        "--export-geojson",
        default=None,
        help="Optional file path to export mapped POIs as GeoJSON",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Fetch and map POIs without writing to PostGIS",
    )
    args = parser.parse_args()

    bbox = CITY_BBOXES[args.city]
    print(f"==> Overture Maps ({args.release}) -> {args.city} bbox={bbox} min_conf={args.min_confidence}")
    rows = fetch_overture_rows(args.release, bbox, args.min_confidence, args.limit)

    by_cat: Dict[str, int] = {}
    for r in rows:
        by_cat[r["category"]] = by_cat.get(r["category"], 0) + 1

    print(f"==> Mapped {len(rows)} MakonSense POIs: {by_cat}")

    if args.export_geojson:
        out_path = Path(args.export_geojson)
        export_rows_to_geojson(rows, out_path)
        print(f"==> Exported GeoJSON: {out_path}")

    if args.dry_run:
        print("==> Dry run complete (PostGIS untouched).")
        return 0

    upserted = upsert_rows_to_postgis(rows, args.db_url)
    print(f"==> Successfully upserted {upserted} Overture POIs into PostGIS `pois` table.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
