#!/usr/bin/env python3
"""Validate and calculate an invoice using Python's Decimal arithmetic.

Usage:
  python scripts/invoice.py examples/sample-invoice.json
  python scripts/invoice.py invoice.json --html invoice.html
  cat invoice.json | python scripts/invoice.py -
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path

CENT = Decimal("0.01")


def money(value: object, field: str) -> Decimal:
    try:
        result = Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        raise ValueError(f"{field} must be a valid number") from None
    if not result.is_finite():
        raise ValueError(f"{field} must be finite")
    return result


def rounded(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def required_text(data: dict, field: str) -> str:
    value = str(data.get(field, "")).strip()
    if not value:
        raise ValueError(f"Missing required field: {field}")
    return value


def calculate(data: dict) -> dict:
    if not isinstance(data, dict):
        raise ValueError("Invoice input must be a JSON object")

    number = required_text(data, "invoice_number")
    currency = required_text(data, "currency").upper()
    if not re.fullmatch(r"[A-Z]{3}", currency):
        raise ValueError("currency must be a three-letter ISO-style code, e.g. KES or USD")

    issuer = data.get("issuer") or {}
    client = data.get("client") or {}
    if not isinstance(issuer, dict) or not isinstance(client, dict):
        raise ValueError("issuer and client must be JSON objects")
    required_text(issuer, "name")
    required_text(client, "name")

    items = data.get("items")
    if not isinstance(items, list) or not items:
        raise ValueError("At least one invoice line item is required")

    calculated_items = []
    subtotal = Decimal("0")
    discount_total = Decimal("0")
    tax_total = Decimal("0")
    for index, item in enumerate(items, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"Item {index} must be an object")
        description = required_text(item, "description")
        quantity = money(item.get("quantity"), f"items[{index}].quantity")
        unit_price = money(item.get("unit_price"), f"items[{index}].unit_price")
        discount_rate = money(item.get("discount_rate", 0), f"items[{index}].discount_rate")
        if "tax_rate" not in item:
            raise ValueError(f"Item {index} tax_rate must be supplied; use 0 only when the user confirms no tax applies")
        tax_rate = money(item.get("tax_rate"), f"items[{index}].tax_rate")
        if quantity <= 0:
            raise ValueError(f"Item {index} quantity must be greater than zero")
        if unit_price < 0:
            raise ValueError(f"Item {index} unit_price cannot be negative")
        if discount_rate < 0 or discount_rate > 100:
            raise ValueError(f"Item {index} discount_rate must be between 0 and 100")
        if tax_rate < 0:
            raise ValueError(f"Item {index} tax_rate cannot be negative")

        line_subtotal = rounded(quantity * unit_price)
        line_discount = rounded(line_subtotal * discount_rate / Decimal("100"))
        taxable = line_subtotal - line_discount
        line_tax = rounded(taxable * tax_rate / Decimal("100"))
        line_total = taxable + line_tax
        subtotal += line_subtotal
        discount_total += line_discount
        tax_total += line_tax
        calculated_items.append({
            "description": description,
            "quantity": str(quantity),
            "unit_price": str(rounded(unit_price)),
            "discount_rate": str(discount_rate),
            "tax_rate": str(tax_rate),
            "subtotal": str(line_subtotal),
            "discount": str(line_discount),
            "taxable_amount": str(taxable),
            "tax": str(line_tax),
            "total": str(line_total),
        })

    total = rounded(subtotal - discount_total + tax_total)
    amount_paid = rounded(money(data.get("amount_paid", 0), "amount_paid"))
    if amount_paid < 0:
        raise ValueError("amount_paid cannot be negative")
    outstanding = rounded(total - amount_paid)
    if outstanding < 0:
        raise ValueError("amount_paid exceeds the invoice total; verify the supplied payment data")

    status = str(data.get("status", "draft")).strip().lower()
    allowed = {"draft", "sent", "partial", "paid", "overdue", "cancelled"}
    if status not in allowed:
        raise ValueError("status must be draft, sent, partial, paid, overdue, or cancelled")

    due_date = str(data.get("due_date", "")).strip()
    if due_date:
        try:
            due = date.fromisoformat(due_date)
        except ValueError:
            raise ValueError("due_date must use YYYY-MM-DD") from None
        today = date.today()
        if status not in {"cancelled", "draft"} and outstanding > 0 and due < today:
            status = "overdue"
        elif status not in {"cancelled", "draft"} and total > 0 and amount_paid >= total:
            status = "paid"
        elif status not in {"cancelled", "draft"} and amount_paid > 0:
            status = "partial"

    return {
        "invoice_number": number,
        "currency": currency,
        "issuer": issuer,
        "client": client,
        "issue_date": data.get("issue_date", ""),
        "due_date": due_date,
        "payment_terms": data.get("payment_terms", ""),
        "payment_instructions": data.get("payment_instructions", ""),
        "notes": data.get("notes", ""),
        "items": calculated_items,
        "subtotal": str(rounded(subtotal)),
        "discount_total": str(rounded(discount_total)),
        "tax_total": str(rounded(tax_total)),
        "total": str(total),
        "amount_paid": str(amount_paid),
        "outstanding": str(outstanding),
        "status": status,
    }


def render_html(result: dict) -> str:
    esc = lambda value: html.escape(str(value or ""))
    currency = esc(result["currency"])
    rows = []
    for item in result["items"]:
        rows.append(
            "<tr><td>" + esc(item["description"]) + "</td>"
            "<td class='num'>" + esc(item["quantity"]) + "</td>"
            "<td class='num'>" + esc(item["unit_price"]) + "</td>"
            "<td class='num'>" + esc(item["discount"]) + "</td>"
            "<td class='num'>" + esc(item["tax"]) + "</td>"
            "<td class='num'>" + esc(item["total"]) + "</td></tr>"
        )
    issuer, client = result["issuer"], result["client"]
    return """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Invoice """ + esc(result["invoice_number"]) + """</title>
<style>
:root{font-family:Arial,Helvetica,sans-serif;color:#172033;background:#f4f6f9}
body{margin:0;padding:32px}.sheet{max-width:900px;margin:auto;background:#fff;padding:48px;box-shadow:0 8px 30px #17203312}
header,.parties,.totals{display:flex;justify-content:space-between;gap:32px}h1{font-size:34px;margin:0 0 8px}
.muted{color:#657187}.parties{margin:42px 0}.parties section{flex:1}h2{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#657187}
table{width:100%;border-collapse:collapse;margin:24px 0}th,td{padding:12px 8px;border-bottom:1px solid #e5e9ef;text-align:left}
th{font-size:11px;color:#657187;text-transform:uppercase}.num{text-align:right;font-variant-numeric:tabular-nums}
.totals{justify-content:flex-end}.totals table{width:340px;margin-top:8px}.grand{font-size:20px;font-weight:bold}
footer{margin-top:40px;border-top:1px solid #e5e9ef;padding-top:20px;white-space:pre-wrap}
@media print{body{background:#fff;padding:0}.sheet{box-shadow:none;padding:24px;max-width:none}}
</style></head><body><main class="sheet">
<header><div><h1>INVOICE</h1><div class="muted">""" + esc(result["status"].upper()) + """</div></div>
<div style="text-align:right"><strong>""" + esc(issuer.get("name")) + """</strong><br>""" + esc(issuer.get("email")) + """<br>""" + esc(issuer.get("phone")) + """<br>""" + esc(issuer.get("address")) + """</div></header>
<div style="text-align:right;margin-top:24px"><strong>""" + esc(result["invoice_number"]) + """</strong><br>Issued: """ + esc(result["issue_date"]) + """<br>Due: """ + esc(result["due_date"]) + """</div>
<div class="parties"><section><h2>Bill to</h2><strong>""" + esc(client.get("name")) + """</strong><br>""" + esc(client.get("company")) + """<br>""" + esc(client.get("email")) + """<br>""" + esc(client.get("address")) + """</section>
<section><h2>Payment terms</h2>""" + esc(result["payment_terms"]) + """</section></div>
<table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Discount</th><th class="num">Tax</th><th class="num">Line total</th></tr></thead>
<tbody>""" + "".join(rows) + """</tbody></table>
<div class="totals"><table>
<tr><td>Subtotal</td><td class="num">""" + currency + " " + esc(result["subtotal"]) + """</td></tr>
<tr><td>Discounts</td><td class="num">""" + currency + " " + esc(result["discount_total"]) + """</td></tr>
<tr><td>Tax</td><td class="num">""" + currency + " " + esc(result["tax_total"]) + """</td></tr>
<tr class="grand"><td>Total</td><td class="num">""" + currency + " " + esc(result["total"]) + """</td></tr>
<tr><td>Amount paid</td><td class="num">""" + currency + " " + esc(result["amount_paid"]) + """</td></tr>
<tr><td><strong>Balance due</strong></td><td class="num"><strong>""" + currency + " " + esc(result["outstanding"]) + """</strong></td></tr>
</table></div>
<footer>""" + esc(result["payment_instructions"]) + (("\n\n" + esc(result["notes"])) if result["notes"] else "") + """</footer>
</main></body></html>"""


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate and calculate an invoice JSON document.")
    parser.add_argument("input", help="JSON file path or - to read JSON from stdin")
    parser.add_argument("--html", dest="html_path", help="Optional path for a self-contained printable HTML invoice")
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        result = calculate(json.loads(raw))
        if args.html_path:
            Path(args.html_path).write_text(render_html(result), encoding="utf-8")
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return 0
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(json.dumps({"error": str(exc)}, indent=2), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
