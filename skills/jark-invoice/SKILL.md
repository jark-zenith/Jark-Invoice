---
name: jark-invoice
description: Create, calculate, validate, and prepare professional invoices for freelancers and small businesses using user-provided business, client, line-item, tax, discount, payment, and due-date information. Use when an agent needs a standalone invoice workflow without connecting to the Jark-Invoice web application.
---

# Jark-Invoice — Standalone Agent Skill

## Purpose
Prepare accurate, professional invoices directly in the agent's working environment. This skill is an independent implementation of the invoicing workflow; it does not connect to or require the Jark-Invoice web application, its database, hosting, accounts, or credentials.

## Required behavior
1. Gather the issuer's legal/business name and contact details, client/bill-to details, invoice number, issue date, due date or payment terms, currency, line items, and any explicitly supplied tax, discount, and payment instructions.
2. Do not invent missing business/client identities, invoice numbers, dates, prices, tax rates, payment terms, bank details, or payment statuses. Ask for essential missing values. Optional fields may be omitted.
3. Preserve the currency specified by the user. Never silently convert currencies.
4. Treat discount and tax rates as percentages. Apply each line's discount before its tax. Do not assume a tax rate or determine tax treatment; ask the user for the applicable rate or use zero only when the user explicitly says no tax applies.
5. Run `scripts/invoice.py` against the invoice JSON before presenting totals. The script uses decimal arithmetic and rounds monetary amounts to two decimal places.
6. Present the subtotal, discounts, taxable amount, tax, invoice total, amount paid, and outstanding balance separately. Explain any discrepancy between user-provided totals and calculated totals.
7. Keep invoice statuses evidence-based:
   - `draft`: not confirmed as issued.
   - `sent`: only after the user confirms it was sent/issued.
   - `partial`: a user-confirmed payment is greater than zero but less than the total.
   - `paid`: user-confirmed payments equal or exceed the total.
   - `overdue`: an issued, unpaid/part-paid invoice has a due date before the current date.
   - `cancelled`: only when the user explicitly confirms cancellation.
8. Never claim an invoice was sent, a payment was received, or a transfer was made unless the user supplies verifiable evidence or explicitly confirms the event. This skill does not initiate payments, send email, or contact clients.
9. Generate a self-contained HTML invoice with `scripts/invoice.py --html output.html` when requested. The HTML contains no remote assets and can be opened or printed to PDF by the user's local environment.
10. Keep client financial data private. Do not upload it, transmit it, or send it to third parties.

## Input format
Use the JSON structure in `examples/sample-invoice.json` as a shape reference, not as real customer data. Replace all example values before creating an actual invoice. Each line item supports:
- `description` (required)
- `quantity` (required, positive)
- `unit_price` (required, non-negative)
- `discount_rate` (optional percentage, defaults to 0)
- `tax_rate` (optional percentage, defaults to 0 only if no tax is applicable or the user explicitly supplied zero)

Top-level fields include invoice number, dates, currency, issuer, client, payment terms/instructions, notes, and amount paid.

## Workflow
1. Confirm the source data and resolve missing or conflicting values.
2. Create a JSON input file in the agent's local working directory.
3. Run `python scripts/invoice.py path/to/invoice.json` to validate and calculate.
4. If an HTML deliverable is needed, run `python scripts/invoice.py path/to/invoice.json --html path/to/invoice.html`.
5. Review the generated invoice against the supplied source data before handing it over.
6. State clearly that the invoice is a draft unless the user has confirmed issuance.

## Scope and limitations
- This is an invoice preparation and record-keeping skill, not an accounting, tax, legal, or audit service.
- It does not process payments, verify bank transfers, send invoices, deliver automated reminders, sync records, or access the original Jark-Invoice account.
- It does not provide recurring billing, team workspaces, payment gateway integrations, or AI accounting decisions.
- It is local-first and has no network calls or third-party API dependencies.
- A generated HTML file is print-ready; PDF conversion depends on the user's local agent/runtime capabilities.
