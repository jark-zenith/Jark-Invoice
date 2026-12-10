# Jark-Invoice

Jark-Invoice is a full-stack invoicing workspace for freelancers and small businesses. Phase One covers secure account access, business setup, client records, invoice drafting, server-calculated totals, payment recording, and print-ready invoice PDFs.

## Stack

- React 19, TypeScript, and Vite frontend
- Node.js and Express API
- Render-managed PostgreSQL
- bcrypt password hashing and signed bearer-token sessions
- Render Static Site + Web Service + PostgreSQL

## Phase One workflows

1. Register or sign in with email and password.
2. Configure the business profile, default currency, invoice prefix, and payment instructions.
3. Create, edit, and archive client records.
4. Create invoice drafts with multiple line items, quantities, unit prices, discounts, and tax rates.
5. Calculate and persist invoice totals in PostgreSQL; browser calculations are previews only.
6. Review invoice details, mark drafts as sent, record partial or full payments, and print/save invoice PDFs.
7. Preserve sender and recipient snapshots on each invoice so later profile edits do not rewrite historical invoices.
8. View dashboard totals for invoiced, outstanding, paid, and overdue records.

Payment recording is a manual bookkeeping action. Jark-Invoice does not process card, bank, or mobile-money payments and does not initiate transfers.

## Local development

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL` to a local PostgreSQL connection string.
4. Set `JWT_SECRET` to a long random secret and `CLIENT_ORIGIN` to `http://localhost:5173`.
5. Set `VITE_API_URL=http://localhost:10000`.
6. Run `npm start` in one terminal and `npm run dev` in another.

The API creates its schema idempotently at startup from `server/schema.sql`.

## Render deployment

The root `render.yaml` Blueprint defines the complete Render stack:

- `jark-invoice-db`: dedicated PostgreSQL database in Frankfurt.
- `jark-invoice-api`: Node/Express API with a health check at `/api/health`.
- `jark-invoice`: Vite static frontend configured with `VITE_API_URL`.

Render supplies `DATABASE_URL` from the database resource and generates `JWT_SECRET`. Keep both values in Render's environment settings; never put them in frontend code or commit them to GitHub.

**Free database warning:** Render's free PostgreSQL database expires after 30 days. This instance currently expires on **9 January 2027**. Upgrade it or export and migrate the data before expiry. Do not rely on the temporary free database as long-term production storage.

## Security and data integrity

- Passwords are hashed with bcrypt; passwords are never stored in plaintext.
- Every data request is authenticated and scoped to the signed-in user's ID.
- SQL values are parameterized and writable columns are allow-listed.
- Invoice totals are generated/recalculated by PostgreSQL.
- Invoice party snapshots preserve the details shown when an invoice was created.
- Payment records are appended when the recorded paid amount increases.
- No sample clients, invoices, or financial transactions are seeded.

## Scope boundaries

Phase One excludes payment processing, automated email delivery, tax/legal advice, multi-user teams, recurring invoices, file/object storage, and AI-generated accounting decisions.
