# Jark-Invoice Agent Skill Package

This folder contains a marketplace-ready, standalone agent skill derived from the invoicing workflows documented in the Jark-Invoice repository.

## Contents
- `SKILL.md` — agent instructions, workflow, guardrails, and scope.
- `scripts/invoice.py` — dependency-free invoice validation, Decimal calculations, and optional printable HTML output.
- `examples/sample-invoice.json` — input shape reference with conspicuous placeholders; not a real invoice.

## Run locally
```bash
python scripts/invoice.py examples/sample-invoice.json
python scripts/invoice.py path/to/your-invoice.json --html invoice.html
```

The sample file is deliberately incomplete placeholder data and must be replaced before producing a real invoice. Python 3 standard library only; no network access, API keys, account, server, or external package is required.

## Agensi fit
The package follows the founder's stated requirement that a skill must work independently and contain its own instructions and scripts. It does not call the Jark-Invoice app, Render, PostgreSQL, Supabase, or any account controlled by the developer.

The creator retains ownership of the underlying Jark-Invoice application and this skill package. Any Agensi marketplace submission remains subject to Agensi's current terms and its non-exclusive licence and buyer personal-use restrictions. This package does not itself grant buyers resale or redistribution rights.

## Verified feature alignment
The parent application documents business profiles, client records, invoice drafts with multiple line items, quantities, unit prices, discounts and taxes, database-calculated totals, invoice status tracking, manual partial/full payment recording, dashboard summaries, and print-to-PDF workflow. The standalone skill reproduces a local invoice preparation/calculation workflow; it does not claim to reproduce the app's accounts, hosted database, dashboard, or persistence.

## Important limitations
- No payment processing, transfers, email delivery, reminders, online sync, or client communication.
- No tax-rate assumptions, tax/legal advice, or automated accounting decisions.
- No external URLs or remote assets are embedded in the generated invoice HTML.
- Monetary calculations use two decimal places. Confirm currency-specific rounding rules before using currencies with different minor-unit conventions.
- Generated HTML can be printed to PDF by the user's local browser/runtime; the script itself does not claim to generate a binary PDF.
