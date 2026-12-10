# Jark-Invoice

A modern, straightforward invoice management platform for freelancers and small businesses.

> **Project status:** Planning / Phase 1 not yet started  
> **Repository:** `jark-zenith/Jark-Invoice`

## 1. Project overview

Jark-Invoice is intended to help independent professionals and small businesses create professional invoices, manage client information, track payment statuses, and keep their billing records organised.

The product will begin as a browser-based web application. Its first priority is to deliver a dependable invoice workflow: set up a business profile, add clients, create an invoice, calculate its totals accurately, preview it, and export it as a PDF.

The experience should be approachable for someone issuing their first invoice while still being useful for a freelancer or small business managing recurring client work.

### Product vision

Build a reliable, accessible invoicing tool that makes creating and managing professional invoices simple, clear, and efficient.

### Intended users

- **Freelancers:** independent developers, designers, consultants, creatives, and other service providers.
- **Small businesses:** small teams and owner-operated businesses that need a simple way to bill customers and organise invoice records.

### Product principles

- Simple workflows and a clean, responsive interface.
- Accurate, transparent invoice calculations.
- Professional documents that can be branded and shared.
- Secure separation of each user's business and invoice data.
- Useful core features before adding unnecessary complexity.
- Clear documentation and maintainable implementation.

## 2. Core product capabilities

The planned product is organised around these capabilities:

### A. Accounts and business profiles

- User registration, sign-in, sign-out, and password recovery.
- A business profile with business name, contact details, address, logo, and preferred currency.
- Profile settings for invoice defaults and branding.
- Secure access so users can only access their own records.

### B. Client management

- Create, view, edit, and archive client records.
- Store client name, business name where applicable, email, phone, and billing address.
- Select an existing client when preparing an invoice.
- View invoices associated with a client.

### C. Invoice creation

- Generate a unique invoice number.
- Set issue date and due date.
- Select or enter client details.
- Add multiple line items with descriptions, quantities, and unit prices.
- Support subtotal, configurable tax, discounts, and final total.
- Select a currency.
- Add notes, payment instructions, and terms.
- Save an invoice as a draft before finalising it.

### D. Invoice preview and PDF export

- Preview the invoice before export.
- Produce a clean, print-ready PDF.
- Include business and client details, line items, totals, dates, and payment information.
- Apply the selected business branding and invoice template.
- Download and print the finished invoice.

### E. Invoice management

- View an invoice list with useful summary information.
- Search and filter invoices.
- Open and review invoice details.
- Edit drafts and duplicate an existing invoice.
- Track statuses such as Draft, Sent, Paid, and Overdue.
- Allow the user to update payment status manually in the initial release.

### F. Dashboard

- Show invoice totals and counts.
- Show outstanding and paid amounts.
- Surface recent invoices and upcoming or overdue items.
- Provide clear shortcuts to create an invoice or manage clients.

## 3. Development roadmap

The roadmap describes the intended full product direction. Features are planned, not implemented, unless explicitly marked otherwise in future project updates.

### Phase 1 — Foundation and working MVP

**Goal:** establish the application foundation and deliver the first complete, usable invoice workflow.

Phase 1 work:

1. **Project setup**
   - Create the React, TypeScript, and Vite application.
   - Establish a consistent folder structure and coding conventions.
   - Configure environment variables and local development instructions.
   - Add basic linting, formatting, and build checks.

2. **Interface foundation**
   - Create a responsive application layout and navigation.
   - Build the initial dashboard shell.
   - Establish reusable buttons, form fields, dialogs, tables, and feedback states.
   - Design loading, empty, success, and error states.

3. **Database and security foundation**
   - Set up the Supabase project and PostgreSQL schema.
   - Define user profiles, business profiles, clients, invoices, and invoice line items.
   - Add ownership relationships and Row Level Security policies.
   - Ensure users cannot read or modify another user's business records.
   - Keep secrets and privileged credentials out of client-side code.

4. **Authentication and onboarding**
   - Implement registration, sign-in, sign-out, and password recovery.
   - Create the first-time business profile setup flow.
   - Protect authenticated application routes.

5. **Client management**
   - Implement create, view, edit, and archive client workflows.
   - Validate required client information.
   - Persist client records securely.

6. **Invoice engine**
   - Implement invoice creation and draft saving.
   - Support multiple invoice line items.
   - Calculate subtotals, taxes, discounts, and totals consistently.
   - Generate unique invoice numbers and handle issue and due dates.
   - Validate inputs and prevent invalid or inconsistent totals.

7. **Invoice document**
   - Build an invoice preview.
   - Implement the first professional invoice template.
   - Generate and download a print-ready PDF.
   - Include business details, client details, line items, totals, and payment notes.

8. **Basic invoice management**
   - List and view saved invoices.
   - Open and edit drafts.
   - Duplicate invoices.
   - Support manual status updates for Draft, Sent, and Paid.
   - Derive or update overdue status using due dates and payment status.

9. **Quality checks and deployment**
   - Test authentication, data ownership, client workflows, invoice calculations, and PDF output.
   - Test responsive layouts and common error cases.
   - Document setup, environment variables, database migrations, and deployment.
   - Deploy a working MVP to a suitable hosting platform.

**Phase 1 completion criteria**

Phase 1 is complete when a new user can register, configure a business profile, add a client, create and save an invoice with multiple line items, preview it, download a correct PDF, and return later to manage that invoice. Data must remain private to the owning user, and the production build must deploy successfully.

### Phase 2 — Complete invoicing experience

- Multiple professional invoice templates.
- More flexible branding and logo controls.
- Improved client history and invoice search/filtering.
- Better dashboard summaries and reporting.
- Invoice editing rules and clearer status history.
- Optional email-ready invoice sharing workflow.
- Improved accessibility and mobile usability.

### Phase 3 — Business operations and reliability

- Recurring invoice support.
- Expense records and basic business reporting, if validated by user needs.
- Exportable invoice records.
- More advanced tax and currency configuration.
- Audit-friendly activity history and stronger operational monitoring.
- Backup, recovery, and data-retention procedures.
- Performance and security hardening.

### Phase 4 — Integration-ready platform

- Define and document a secure application API.
- Add scoped authentication and authorisation for integrations.
- Provide endpoints for creating, retrieving, and managing invoices and clients.
- Add validation, rate limits, logging, and clear API error responses.
- Create integration documentation and test coverage.
- Keep integration access separate from normal user sessions.

### Phase 5 — Intelligent workflows

- Explore optional AI-assisted invoice drafting from natural-language instructions.
- Allow users to review and approve generated invoice details before saving.
- Add assisted extraction of invoice details from supplied text or documents where appropriate.
- Keep calculations deterministic and auditable; AI must not be the source of truth for monetary totals.
- Make automated actions explicit and permission-controlled.

## 4. Proposed technology direction

The initial implementation is expected to use:

| Area | Proposed technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling and UI | Responsive component-based design system |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Data security | PostgreSQL Row Level Security |
| Document generation | A suitable PDF generation library |
| Hosting | Render or another suitable web hosting provider |
| Version control | Git and GitHub |

Technology choices may be adjusted when implementation requirements are validated. Avoid adding services or dependencies without a clear product need.

## 5. Initial data model

The database is expected to include these core entities:

- **profiles** — application user identity and account-level settings.
- **business_profiles** — business name, contact information, address, logo, currency, and invoice defaults.
- **clients** — customer and billing details, owned by a user or business profile.
- **invoices** — invoice number, client reference, dates, currency, status, notes, and calculated totals.
- **invoice_items** — descriptions, quantities, unit prices, tax/discount inputs, and line totals belonging to an invoice.

The final schema must define appropriate constraints, indexes, timestamps, relationships, and Row Level Security policies. Monetary values should use appropriate fixed-precision numeric types rather than floating-point storage.

## 6. Important product rules

- Invoice totals must be calculated by application logic using decimal-safe arithmetic.
- The server/database must not blindly trust totals supplied by the browser.
- Each invoice must belong to the correct user/business and reference a valid client.
- Invoice numbers must be unique within the intended numbering scope.
- Currency must be stored with each invoice so historical documents remain interpretable.
- Changes to business profile details should not unexpectedly rewrite previously issued invoice documents.
- Sensitive credentials must be stored in environment variables or managed secrets.
- User data must be protected by database policies as well as frontend route checks.

## 7. Out of scope for the first MVP

To keep the first release achievable, Phase 1 will not depend on:

- Online payment processing or automatic collection of customer payments.
- Bank or mobile-money integrations.
- Subscription billing for Jark-Invoice itself.
- Complex accounting, payroll, or inventory management.
- Multi-company teams and granular staff permissions.
- AI-generated invoices or autonomous actions.
- A native Android or iOS application.

These may be considered later if user feedback and product priorities justify them.

## 8. Suggested repository structure

The exact structure can evolve, but the application should keep its responsibilities separated. A possible starting point:

```text
Jark-Invoice/
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── business/
│   │   ├── clients/
│   │   └── invoices/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── styles/
├── supabase/
│   └── migrations/
├── tests/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## 9. Definition of a successful first release

Jark-Invoice's first release should prove one thing exceptionally well: a user can go from an empty account to a correct, professional invoice PDF without confusion.

The release should be considered ready for initial users only after:

- The complete core workflow works from registration to PDF download.
- Invoice calculations pass automated tests, including tax and discount cases.
- Data access controls have been tested across separate user accounts.
- PDF layout is readable on screen and on paper.
- The application works on common mobile and desktop screen sizes.
- Setup and deployment instructions are complete.
- Known limitations are documented honestly.

## 10. Current project status

| Area | Status |
|---|---|
| Product concept | Defined in this document |
| Repository | Created; implementation not started |
| Application scaffold | Not started |
| Database and security | Not started |
| Authentication | Not started |
| Client management | Not started |
| Invoice creation and calculations | Not started |
| PDF generation | Not started |
| Deployment | Not started |

**Immediate next step:** begin Phase 1 with the application scaffold, UI foundation, Supabase schema, and security model. Build incrementally, verify each part, and update this README as implementation progress is made.

---

Jark-Invoice is intended to grow into a dependable invoicing product. The first milestone is not feature volume; it is a secure, accurate, end-to-end invoice workflow.
