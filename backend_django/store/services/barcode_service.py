"""Génération, validation GS1 et rendu SVG/PNG des codes-barres."""

from io import BytesIO
import re
import secrets

import barcode
from barcode.writer import ImageWriter, SVGWriter

from store.models import BarcodeFormat

BARCODE_FORMATS_META = [
    {
        "id": BarcodeFormat.EAN13,
        "label": "EAN-13",
        "short_desc": "13 chiffres · Clé GS1 auto",
        "usage": "Standard international grande distribution & commerce de détail",
        "example": "5901234123457",
        "rule": "Saisissez 12 ou 13 chiffres (la 13e clé de contrôle est calculée automatiquement).",
    },
    {
        "id": BarcodeFormat.UPC,
        "label": "UPC-A",
        "short_desc": "12 chiffres · Amérique du Nord",
        "usage": "Standard produits importés États-Unis / Canada / Haïti",
        "example": "036000291452",
        "rule": "Saisissez 11 ou 12 chiffres (la 12e clé de contrôle est calculée automatiquement).",
    },
    {
        "id": BarcodeFormat.EAN8,
        "label": "EAN-8",
        "short_desc": "8 chiffres · Petit format",
        "usage": "Petits emballages, accessoires, cosmétiques compacts",
        "example": "96385074",
        "rule": "Saisissez 7 ou 8 chiffres (la 8e clé de contrôle est calculée automatiquement).",
    },
    {
        "id": BarcodeFormat.CODE128,
        "label": "CODE 128",
        "short_desc": "Alphanumérique universel",
        "usage": "Étiquettes internes magasin, SKU, numéros de série et tickets POS",
        "example": "PL-TECH-00142",
        "rule": "Lettres ASCII, chiffres et tirets (2 à 28 caractères).",
    },
    {
        "id": BarcodeFormat.CODE39,
        "label": "CODE 39",
        "short_desc": "Majuscules & chiffres",
        "usage": "Entrepôts, logistique, inventaire matériel et industrie",
        "example": "INV-2026-08",
        "rule": "Lettres majuscules A-Z, chiffres 0-9 et symboles - . $ / + %.",
    },
    {
        "id": BarcodeFormat.ITF14,
        "label": "ITF-14",
        "short_desc": "14 chiffres · Cartons & lots",
        "usage": "Unités logistiques, cartons grossistes et palettes",
        "example": "10012345678902",
        "rule": "Saisissez 13 ou 14 chiffres (la 14e clé de contrôle est calculée automatiquement).",
    },
]

PYTHON_BARCODE_CLASS_MAP = {
    BarcodeFormat.EAN13: "ean13",
    BarcodeFormat.EAN8: "ean8",
    BarcodeFormat.UPC: "upca",
    BarcodeFormat.CODE128: "code128",
    BarcodeFormat.CODE39: "code39",
    BarcodeFormat.ITF14: "itf",
}


def compute_gs1_check_digit(digits: str) -> str:
    """Calcul officiel de la clé de contrôle GS1 Modulo-10 (EAN-13, EAN-8, UPC-A, ITF-14)."""
    total = 0
    for idx, ch in enumerate(reversed(digits)):
        num = int(ch)
        total += num * 3 if idx % 2 == 0 else num
    mod = total % 10
    return str(0 if mod == 0 else 10 - mod)


def detect_barcode_format(code: str) -> str:
    clean = code.strip()
    if re.fullmatch(r"\d{13}", clean):
        return BarcodeFormat.EAN13
    if re.fullmatch(r"\d{12}", clean):
        return BarcodeFormat.UPC
    if re.fullmatch(r"\d{8}", clean):
        return BarcodeFormat.EAN8
    if re.fullmatch(r"\d{14}", clean):
        return BarcodeFormat.ITF14
    return BarcodeFormat.CODE128


def normalize_and_validate_barcode(raw: str, fmt: str) -> dict:
    trimmed = (raw or "").strip()
    if not trimmed:
        return {
            "valid": False,
            "value": "",
            "error": "Saisissez un code ou générez-en un automatiquement.",
            "auto_check_digit": False,
        }

    numeric_lengths = {
        BarcodeFormat.EAN13: (12, 13, "EAN-13"),
        BarcodeFormat.UPC: (11, 12, "UPC-A"),
        BarcodeFormat.EAN8: (7, 8, "EAN-8"),
        BarcodeFormat.ITF14: (13, 14, "ITF-14"),
    }

    if fmt in numeric_lengths:
        base_len, full_len, label = numeric_lengths[fmt]
        digits = re.sub(r"\D", "", trimmed)
        if len(digits) == base_len:
            value = digits + compute_gs1_check_digit(digits)
            return {"valid": True, "value": value, "auto_check_digit": True}
        if len(digits) == full_len:
            expected = compute_gs1_check_digit(digits[:base_len])
            final_value = digits[:base_len] + expected
            return {
                "valid": True,
                "value": final_value,
                "auto_check_digit": expected != digits[base_len],
            }
        return {
            "valid": False,
            "value": digits,
            "error": f"{label} requiert {base_len} ou {full_len} chiffres.",
            "auto_check_digit": False,
        }

    if fmt == BarcodeFormat.CODE39:
        upper = trimmed.upper()
        if not re.fullmatch(r"[A-Z0-9\-. $/+%]+", upper):
            return {
                "valid": False,
                "value": upper,
                "error": "CODE 39 accepte uniquement A-Z, 0-9 et - . $ / + %.",
                "auto_check_digit": False,
            }
        return {"valid": True, "value": upper[:24], "auto_check_digit": False}

    # CODE128
    if not re.fullmatch(r"[\x20-\x7E]+", trimmed):
        return {
            "valid": False,
            "value": trimmed,
            "error": "CODE 128 accepte uniquement les caractères ASCII standards.",
            "auto_check_digit": False,
        }
    return {"valid": True, "value": trimmed[:28], "auto_check_digit": False}


def _random_digits(count: int) -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(count))


def generate_valid_barcode(fmt: str, prefix: str = "200") -> str:
    """Génère un code-barres conforme GS1 / ASCII selon le format demandé."""
    if fmt == BarcodeFormat.EAN13:
        clean_prefix = re.sub(r"\D", "", prefix)[:3] or "200"
        base = clean_prefix.ljust(3, "0") + _random_digits(9)
        return base + compute_gs1_check_digit(base)
    if fmt == BarcodeFormat.UPC:
        base = "0" + _random_digits(10)
        return base + compute_gs1_check_digit(base)
    if fmt == BarcodeFormat.EAN8:
        base = "20" + _random_digits(5)
        return base + compute_gs1_check_digit(base)
    if fmt == BarcodeFormat.ITF14:
        base = "10200" + _random_digits(8)
        return base + compute_gs1_check_digit(base)
    if fmt == BarcodeFormat.CODE39:
        return f"POS-{_random_digits(5)}"
    return f"PL-{_random_digits(4)}-{_random_digits(4)}"


def render_barcode_bytes(value: str, fmt: str, output: str = "svg") -> tuple[bytes, str]:
    """Rend un code-barres validé en SVG ou PNG."""
    result = normalize_and_validate_barcode(value, fmt)
    if not result["valid"]:
        raise ValueError(result["error"])

    final_value = result["value"]
    class_name = PYTHON_BARCODE_CLASS_MAP.get(fmt, "code128")
    barcode_cls = barcode.get_barcode_class(class_name)

    buf = BytesIO()
    if output == "png":
        writer = ImageWriter()
        instance = (
            barcode_cls(final_value, writer=writer, add_checksum=False)
            if fmt == BarcodeFormat.CODE39
            else barcode_cls(final_value, writer=writer)
        )
        instance.write(buf, options={"write_text": True, "module_height": 15.0, "font_size": 10})
        return buf.getvalue(), "image/png"

    writer = SVGWriter()
    instance = (
        barcode_cls(final_value, writer=writer, add_checksum=False)
        if fmt == BarcodeFormat.CODE39
        else barcode_cls(final_value, writer=writer)
    )
    instance.write(buf, options={"write_text": True, "module_height": 15.0, "font_size": 10})
    return buf.getvalue(), "image/svg+xml"
