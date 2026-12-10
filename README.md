# Jark-Invoice

A modern, straightforward invoice management platform for freelancers and small businesses.

> **Project status:** Phase 1 foundation started. The initial React/TypeScript/Vite application shell and first database migration are in place. Authentication, live database provisioning, client persistence, invoice workflows, PDF export, and deployment remain pending.
>
> **Repository:** `jark-zenith/Jark-Invoice`

## Product goal

Jark-Invoice helps independent professionals and small businesses create professional invoices, manage client information, track payment statuses, and keep billing records organised.

The first release is a browser-based application. Its priority is a dependable end-to-end workflow: configure a business profile, add a client, create an invoice, calculate totals accurately, preview it, and export a print-ready PDF.

## Product principles

- Simple workflows and a clean, responsive interface.
- Accurate, transparent invoice calculations.
- Professional documents with configurable business branding.
- Strict separation of each user's business and invoice data.
- Useful core functionality before unnecessary complexity.
- Maintainable implementation and clear documentation.

## Phase 1 — Foundation and working MVP

1. **Project setup:** React, TypeScript, Vite, linting/build checks, and environment configuration.
2. **Interface foundation:** responsive application shell, navigation, dashboard, reusable UI patterns, and loading/empty/error states.
3. **Database and security:** Supabase schema, ownership relationships, and Row Level Security.
4. **Authentication and onboarding:** registration, sign-in/out, recovery, protected routes, and first business profile.
5. **Client management:** create, view, edit, archive, validate, and securely persist client records.
6. **Invoice engine:** drafts, unique invoice numbers, multiple line items, decimal-safe calculations, dates, discounts, taxes, and validation.
7. **Invoice document:** preview, professional template, and print-ready PDF export.
8. **Basic management:** invoice list, detail view, draft editing/duplication, manual status updates, and overdue derivation.
9. **Quality and deployment:** test auth, data ownership, calculations, PDF output, responsive layouts, environment setup, migrations, and production deployment.

### Phase 1 completion criteria

A new user can register, configure a business, add a client, create and save an invoice with multiple items, preview it, download a correct PDF, and return later to manage it. Data must remain private to the owning user.

## Current implementation

| Area | Status |
|---|---|
| React + TypeScript + Vite foundation | Started |
| Responsive dashboard and navigation shell | Started |
| Money calculation helper | Started |
| Initial Supabase schema and RLS migration | Prepared; not applied |
| Supabase project provisioning and connection | Pending |
| Authentication and onboarding | Pending |
| Client management | Pending |
| Invoice creation and persistence | Pending |
| Invoice preview and PDF export | Pending |
| Invoice management and dashboard data | Pending |
| Automated tests and deployment | Pending |

The current dashboard uses empty states and zero-value summaries. It does not contain fabricated clients, invoices, or payment records. The business profile screen is a setup placeholder and does not save information yet.

## Technology direction

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Responsive component-based CSS |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Data security | PostgreSQL Row Level Security |
| Document generation | PDF library to be selected and tested |
| Hosting | Render or another suitable web host |
| Version control | Git and GitHub |

Technology choices may be adjusted when implementation requirements are validated. Avoid adding dependencies without a clear product need.

## Data model

The initial migration defines:

- `profiles`: authenticated user profile.
- `business_profiles`: business identity, branding, currency, and invoice defaults.
- `clients`: customer and billing details.
- `invoices`: invoice identity, dates, currency, status, and totals.
- `invoice_items`: descriptions, quantities, prices, discounts, tax rates, and generated line totals.

The migration uses fixed-precision numeric values, ownership-aware foreign keys, indexes, and Row Level Security policies. Invoice totals are recalculated from persisted line items by database logic.

## Important implementation rules

- Monetary calculations must use decimal-safe arithmetic; do not rely on binary floating-point totals.
- The database must not blindly trust totals supplied by the browser.
- Every invoice belongs to one user/business and references a valid client owned by that user.
- Invoice numbers must be unique within the user's numbering scope.
- Currency must be stored on each invoice so historical documents remain interpretable.
- Business profile edits must not silently rewrite previously issued invoice documents.
- Keep secrets out of client-side code. Only public Supabase URL and anon/publishable key belong in frontend environment variables; privileged keys must remain server-side.
- Enforce data access through database policies as well as frontend route checks.
- Do not apply migrations to unrelated Supabase projects. In particular, never use the Nyumba-Yetu project for Jark-Invoice.
- Do not invent clients, invoices, amounts, payment statuses, or business details.

## Out of scope for the first MVP

- Online payment processing or automatic collection.
- Bank or mobile-money integrations.
- Subscription billing for Jark-Invoice.
- Complex accounting, payroll, or inventory.
- Multi-company teams and granular staff permissions.
- AI-generated invoices or autonomous actions.
- Native Android/iOS applications.

These may be considered later based on validated user needs.

## Later phases

**Phase 2 — Complete invoicing experience:** multiple templates, advanced branding, client history, better search/filtering, richer reporting, invoice editing rules, and optional email-ready sharing.

**Phase 3 — Business operations:** recurring invoices, validated expense records, exportable records, audit-friendly activity history, backup/recovery, and stronger operational monitoring.

**Phase 4 — Integration-ready platform:** secure API, scoped authorization, validation, rate limits, logging, and integration documentation.

**Phase 5 — Intelligent workflows:** optional AI-assisted drafting and document extraction, always reviewed and approved by the user. Monetary calculations remain deterministic and auditable.

---

Build incrementally. Verify each layer before moving to the next, and keep this README aligned with the actual implementation rather than the roadmap.
