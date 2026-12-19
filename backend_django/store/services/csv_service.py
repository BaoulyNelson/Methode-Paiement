"""Export CSV UTF-8 BOM protégé contre l'injection de formules tableur."""

import csv
from io import StringIO

from django.http import HttpResponse


def _sanitize_cell(value: object) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


def build_csv_response(filename: str, headers: list[str], rows: list[list[object]]) -> HttpResponse:
    buffer = StringIO()
    # BOM UTF-8 pour ouverture correcte des accents dans Excel
    buffer.write("\ufeff")
    writer = csv.writer(buffer, delimiter=";")
    writer.writerow(headers)
    for row in rows:
        writer.writerow([_sanitize_cell(cell) for cell in row])

    response = HttpResponse(buffer.getvalue(), content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response
