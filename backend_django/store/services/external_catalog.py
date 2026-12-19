"""Proxy sécurisé de recherche produits en ligne (DummyJSON + Open Food Facts)."""

import re
from urllib.parse import urlparse

from django.conf import settings
import httpx

from store.models import Product
from store.services.barcode_service import detect_barcode_format

ALLOWED_EXTERNAL_HOSTS = {"dummyjson.com", "world.openfoodfacts.org"}
USER_AGENT = "PayFlowLabStore/1.0 (https://payflow.demo)"


def _safe_image_url(raw: object) -> str | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    try:
        parsed = urlparse(raw.strip())
    except ValueError:
        return None
    if parsed.scheme in {"https", "http"} and parsed.netloc:
        return parsed.geturl()
    return None


def _map_category_to_french(raw: str) -> str:
    norm = (raw or "").lower()
    if any(k in norm for k in ("laptop", "computer", "tablet")):
        return "Informatique"
    if any(k in norm for k in ("phone", "smart", "mobile")):
        return "Téléphonie"
    if any(k in norm for k in ("audio", "headphone", "electronic")):
        return "Électronique"
    if any(k in norm for k in ("beverage", "drink", "soda", "water", "juice", "coffee")):
        return "Boissons"
    if any(k in norm for k in ("food", "snack", "chocolate", "grocery", "cereal")):
        return "Alimentation"
    if any(k in norm for k in ("beauty", "fragrance", "skin", "cosmetic")):
        return "Beauté & Soin"
    if any(k in norm for k in ("watch", "shirt", "shoe", "bag", "fashion")):
        return "Mode & Accessoires"
    if any(k in norm for k in ("home", "furniture", "kitchen")):
        return "Maison"
    return "Catalogue général"


def _fetch_json_allowlisted(url: str, params: dict | None = None) -> dict:
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_EXTERNAL_HOSTS:
        raise ValueError("Hôte externe non autorisé.")

    timeout = getattr(settings, "EXTERNAL_LOOKUP_TIMEOUT_SECONDS", 6.0)
    with httpx.Client(
        timeout=timeout,
        follow_redirects=False,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    ) as client:
        response = client.get(url, params=params)
        response.raise_for_status()
        data = response.json()
        return data if isinstance(data, dict) else {}


def _attach_duplicate_flags(suggestions: list[dict]) -> list[dict]:
    """Marque chaque suggestion avec `already_imported` si le code-barres ou nom existe déjà."""
    existing_rows = Product.objects.values(
        "id", "name", "manufacturer_barcode", "internal_barcode"
    )
    by_barcode: dict[str, int] = {}
    by_name: dict[str, int] = {}
    for row in existing_rows:
        if row["manufacturer_barcode"]:
            by_barcode[row["manufacturer_barcode"].strip().lower()] = row["id"]
        if row["internal_barcode"]:
            by_barcode[row["internal_barcode"].strip().lower()] = row["id"]
        by_name[row["name"].strip().lower()] = row["id"]

    enriched = []
    for item in suggestions:
        code_key = (item.get("manufacturer_barcode") or "").strip().lower()
        name_key = (item.get("name") or "").strip().lower()
        matched_id = by_barcode.get(code_key) if code_key else None
        if matched_id is None and name_key:
            matched_id = by_name.get(name_key)
        enriched.append(
            {
                **item,
                "already_imported": matched_id is not None,
                "existing_product_id": matched_id,
            }
        )
    return enriched


def _search_dummyjson(query: str) -> list[dict]:
    data = _fetch_json_allowlisted(
        "https://dummyjson.com/products/search",
        params={"q": query, "limit": 8},
    )
    products = data.get("products")
    if not isinstance(products, list):
        return []

    results = []
    for p in products:
        if not isinstance(p, dict):
            continue
        title = str(p.get("title") or "").strip()
        if not title:
            continue
        meta = p.get("meta") if isinstance(p.get("meta"), dict) else {}
        raw_barcode = str(meta.get("barcode") or "").strip()
        raw_price = p.get("price")
        price_val = float(raw_price) if isinstance(raw_price, (int, float)) else None
        raw_desc = str(p.get("description") or "").strip()
        results.append(
            {
                "id": f"dj-{p.get('id', title)}",
                "source": "DummyJSON",
                "name": title,
                "brand": str(p.get("brand") or "").strip() or "Marque diverse",
                "category": _map_category_to_french(str(p.get("category") or "")),
                "description": (
                    raw_desc[:180]
                    if raw_desc
                    else "Article importé depuis le catalogue en ligne DummyJSON."
                ),
                "estimated_price_usd": price_val,
                "manufacturer_barcode": raw_barcode or None,
                "barcode_format": detect_barcode_format(raw_barcode) if raw_barcode else "EAN13",
                "image_url": _safe_image_url(p.get("thumbnail")),
                "sku": str(p.get("sku") or "").strip() or None,
            }
        )
    return results


def _search_openfoodfacts(query: str) -> list[dict]:
    data = _fetch_json_allowlisted(
        "https://world.openfoodfacts.org/cgi/search.pl",
        params={
            "search_terms": query,
            "search_simple": 1,
            "action": "process",
            "json": 1,
            "page_size": 8,
            "fields": "code,product_name,brands,categories,image_front_small_url,image_front_url,quantity",
        },
    )
    products = data.get("products")
    if not isinstance(products, list):
        return []

    results = []
    for p in products:
        if not isinstance(p, dict):
            continue
        name = str(p.get("product_name") or "").strip()
        if not name:
            continue
        code = re.sub(r"\D", "", str(p.get("code") or ""))
        raw_brand = str(p.get("brands") or "").split(",")[0].strip()
        raw_qty = str(p.get("quantity") or "").strip()
        raw_cat = str(p.get("categories") or "").split(",")[0].strip()
        results.append(
            {
                "id": f"off-{code or name}",
                "source": "Open Food Facts",
                "name": f"{name} ({raw_qty})" if raw_qty else name,
                "brand": raw_brand or "Fabricant enregistré",
                "category": _map_category_to_french(raw_cat or "Alimentation"),
                "description": (
                    f"Conditionnement : {raw_qty}. Code-barres fabricant vérifié Open Food Facts."
                    if raw_qty
                    else "Fiche article et code-barres fabricant issus d’Open Food Facts."
                ),
                "estimated_price_usd": None,
                "manufacturer_barcode": code or None,
                "barcode_format": detect_barcode_format(code) if code else "EAN13",
                "image_url": _safe_image_url(
                    p.get("image_front_small_url") or p.get("image_front_url")
                ),
                "sku": None,
            }
        )
    return results


def search_online_products(raw_query: str) -> dict:
    query = raw_query.strip()[:80]
    suggestions: list[dict] = []
    sources: list[str] = []
    warnings: list[str] = []

    try:
        suggestions.extend(_search_dummyjson(query))
        sources.append("DummyJSON")
    except Exception:
        warnings.append("DummyJSON indisponible")

    try:
        suggestions.extend(_search_openfoodfacts(query))
        sources.append("Open Food Facts")
    except Exception:
        warnings.append("Open Food Facts indisponible")

    seen: set[str] = set()
    unique: list[dict] = []
    for item in suggestions:
        key = f"{item['name'].lower()}|{item.get('manufacturer_barcode') or ''}"
        if key in seen:
            continue
        seen.add(key)
        unique.append(item)

    return {
        "query": query,
        "suggestions": _attach_duplicate_flags(unique[:14]),
        "sources": sources,
        "warnings": warnings,
    }


def lookup_barcode_online(raw_code: str) -> dict:
    clean_code = re.sub(r"\D", "", raw_code or "")
    if not (8 <= len(clean_code) <= 14):
        raise ValueError("Code-barres invalide (8 à 14 chiffres requis).")

    data = _fetch_json_allowlisted(
        f"https://world.openfoodfacts.org/api/v2/product/{clean_code}.json",
        params={
            "fields": "code,product_name,brands,categories,image_front_small_url,image_front_url,quantity"
        },
    )
    product = data.get("product")
    if data.get("status") == 1 and isinstance(product, dict) and product.get("product_name"):
        raw_brand = str(product.get("brands") or "").split(",")[0].strip()
        raw_qty = str(product.get("quantity") or "").strip()
        raw_cat = str(product.get("categories") or "").split(",")[0].strip()
        name = str(product["product_name"]).strip()
        item = {
            "id": f"off-{clean_code}",
            "source": "Open Food Facts",
            "name": f"{name} ({raw_qty})" if raw_qty else name,
            "brand": raw_brand or "Fabricant enregistré",
            "category": _map_category_to_french(raw_cat or "Alimentation"),
            "description": (
                f"Conditionnement : {raw_qty}. Trouvé par code-barres fabricant."
                if raw_qty
                else "Article trouvé via le code-barres fabricant."
            ),
            "estimated_price_usd": None,
            "manufacturer_barcode": clean_code,
            "barcode_format": detect_barcode_format(clean_code),
            "image_url": _safe_image_url(
                product.get("image_front_small_url") or product.get("image_front_url")
            ),
            "sku": None,
        }
        enriched = _attach_duplicate_flags([item])[0]
        return {"found": True, "product": enriched}

    return {"found": False, "product": None}
