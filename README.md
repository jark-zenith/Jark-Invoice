# Jark-Invoice

Jark-Invoice is a secure invoicing workspace for freelancers and small businesses. Phase One focuses on reliable billing fundamentals: authentication, business setup, client records, invoice creation, database-calculated totals, invoice status tracking, and print-ready PDF export.

## Stack
- React + TypeScript + Vite
- Supabase Auth and PostgreSQL with row-level security
- Render static-site hosting
- Browser print-to-PDF for invoice export

## Phase One workflows
1. Create an account or sign in with email and password.
2. Configure the business profile, default currency, invoice prefix, and payment instructions.
3. Create, edit, and archive client records.
4. Create invoice drafts with multiple line items, quantity, unit price, discount, and tax.
5. Let PostgreSQL calculate and persist invoice totals; browser calculations are estimates only.
6. Review invoice details, mark drafts as sent, record partial and full payments, and print/save invoice PDFs. Each invoice stores a snapshot of the sender and recipient details used at creation.
7. View dashboard totals for invoiced, outstanding, paid, and overdue records.

## Local setup
1. Install dependencies with npm install.
2. Copy .env.example to .env.
3. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the dedicated Jark-Invoice project.
4. Run npm run dev.

Only a publishable/anon key belongs in frontend configuration. Never expose a service-role or secret key.

## Database
- 0001_initial_schema.sql creates the owner-scoped tables, RLS policies, generated line calculations, and invoice total triggers.
- 0002_phase_one_api_permissions_and_snapshots.sql adds least-privilege Data API grants and immutable invoice party snapshot fields.
- Apply migrations only to a newly created, dedicated Jark-Invoice Supabase project. Never apply them to unrelated projects or Nyumba-Yetu.

All exposed tables have row-level security and owner-scoped policies. Invoice line totals and invoice aggregates are generated/recalculated in PostgreSQL. The browser is not the source of truth for stored totals.

## Render deployment
Deploy as a Render Static Site from the main branch:
- Build command: npm install && npm run build
- Publish directory: dist
- Environment variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

After deployment, configure the Supabase Auth site URL and redirect URLs to the Render origin.

## Scope boundaries
Phase One excludes payment processing, automated email delivery, tax/legal advice, multi-user teams, recurring invoices, and AI-generated accounting decisions. The app does not initiate transfers. Payment status changes are explicit user actions in the workspace.

## Security and data integrity
- Never use a Supabase service-role key in browser code.
- Keep client and invoice tables protected by RLS.
- Do not trust browser-calculated invoice totals.
- Archive clients rather than deleting records referenced by invoices.
- Do not seed fabricated financial records.
- Do not use existing production projects as the Jark-Invoice database.


## Render deployment

Jark-Invoice uses a Render-hosted Node API and PostgreSQL database. The API handles account registration/sign-in, owner-scoped data access, invoice calculations, and manual payment records. The frontend calls the API using `VITE_API_URL`.

The Render Blueprint is defined in `render.yaml`. It provisions or adopts the dedicated `jark-invoice-db` database, deploys `jark-invoice-api`, and configures the static frontend. The API creates its idempotent database schema at startup.

**Important:** the free Render PostgreSQL plan expires after 30 days. Export or upgrade the database before its expiry to avoid losing access to stored records. Do not store production financial records on the temporary free database without a backup/upgrade plan.
