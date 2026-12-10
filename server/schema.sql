CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name text NOT NULL,
  email text,
  phone text,
  address text,
  logo_url text,
  default_currency char(3) NOT NULL DEFAULT 'KES' CHECK (default_currency ~ '^[A-Z]{3}$'),
  invoice_prefix text NOT NULL DEFAULT 'INV' CHECK (char_length(invoice_prefix) BETWEEN 1 AND 12),
  payment_instructions text,
  default_payment_terms text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(id, user_id)
);

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_profile_id uuid NOT NULL,
  client_name text NOT NULL,
  company_name text,
  email text,
  phone text,
  billing_address text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(id, user_id),
  FOREIGN KEY (business_profile_id, user_id) REFERENCES business_profiles(id, user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_profile_id uuid NOT NULL,
  client_id uuid NOT NULL,
  invoice_number text NOT NULL,
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','cancelled')),
  notes text,
  payment_instructions text,
  business_name_snapshot text,
  business_email_snapshot text,
  business_phone_snapshot text,
  business_address_snapshot text,
  client_name_snapshot text,
  client_company_snapshot text,
  client_email_snapshot text,
  client_address_snapshot text,
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount_total numeric(14,2) NOT NULL DEFAULT 0,
  tax_total numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  amount_paid numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, invoice_number),
  UNIQUE(id, user_id),
  FOREIGN KEY (business_profile_id, user_id) REFERENCES business_profiles(id, user_id) ON DELETE RESTRICT,
  FOREIGN KEY (client_id, user_id) REFERENCES clients(id, user_id) ON DELETE RESTRICT,
  CHECK (subtotal >= 0 AND discount_total >= 0 AND tax_total >= 0 AND total >= 0 AND amount_paid >= 0),
  CHECK (discount_total <= subtotal),
  CHECK (amount_paid <= total),
  CHECK (due_date IS NULL OR due_date >= issue_date)
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL,
  description text NOT NULL,
  quantity numeric(12,3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric(14,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  discount_rate numeric(7,4) NOT NULL DEFAULT 0 CHECK (discount_rate BETWEEN 0 AND 100),
  tax_rate numeric(7,4) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0),
  line_subtotal numeric(14,2) GENERATED ALWAYS AS (round(quantity * unit_price, 2)) STORED,
  line_discount numeric(14,2) GENERATED ALWAYS AS (round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) STORED,
  line_tax numeric(14,2) GENERATED ALWAYS AS (round((round(quantity * unit_price, 2) - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) * tax_rate / 100, 2)) STORED,
  line_total numeric(14,2) GENERATED ALWAYS AS (
    round(quantity * unit_price, 2)
    - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)
    + round((round(quantity * unit_price, 2) - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) * tax_rate / 100, 2)
  ) STORED,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (invoice_id, user_id) REFERENCES invoices(id, user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  notes text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (invoice_id, user_id) REFERENCES invoices(id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS clients_user_created_idx ON clients(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS invoices_user_issue_idx ON invoices(user_id, issue_date DESC);
CREATE INDEX IF NOT EXISTS invoices_user_status_idx ON invoices(user_id, status);
CREATE INDEX IF NOT EXISTS invoice_items_invoice_idx ON invoice_items(invoice_id, sort_order);
CREATE INDEX IF NOT EXISTS payments_invoice_idx ON payment_records(invoice_id, recorded_at DESC);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE OR REPLACE FUNCTION recalculate_invoice_totals() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_id uuid; target_user uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN target_id := OLD.invoice_id; target_user := OLD.user_id;
  ELSE target_id := NEW.invoice_id; target_user := NEW.user_id; END IF;
  UPDATE invoices i
  SET subtotal = x.subtotal, discount_total = x.discount_total, tax_total = x.tax_total,
      total = x.total, updated_at = now()
  FROM (
    SELECT COALESCE(sum(line_subtotal),0) AS subtotal,
           COALESCE(sum(line_discount),0) AS discount_total,
           COALESCE(sum(line_tax),0) AS tax_total,
           COALESCE(sum(line_total),0) AS total
    FROM invoice_items WHERE invoice_id = target_id AND user_id = target_user
  ) x
  WHERE i.id = target_id AND i.user_id = target_user;
  IF TG_OP = 'UPDATE' AND (OLD.invoice_id <> NEW.invoice_id OR OLD.user_id <> NEW.user_id) THEN
    UPDATE invoices i
    SET subtotal = x.subtotal, discount_total = x.discount_total, tax_total = x.tax_total,
        total = x.total, updated_at = now()
    FROM (
      SELECT COALESCE(sum(line_subtotal),0) AS subtotal,
             COALESCE(sum(line_discount),0) AS discount_total,
             COALESCE(sum(line_tax),0) AS tax_total,
             COALESCE(sum(line_total),0) AS total
      FROM invoice_items WHERE invoice_id = OLD.invoice_id AND user_id = OLD.user_id
    ) x
    WHERE i.id = OLD.invoice_id AND i.user_id = OLD.user_id;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END; $$;

DROP TRIGGER IF EXISTS invoice_items_recalculate_totals ON invoice_items;
CREATE TRIGGER invoice_items_recalculate_totals AFTER INSERT OR UPDATE OR DELETE ON invoice_items
FOR EACH ROW EXECUTE FUNCTION recalculate_invoice_totals();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','business_profiles','clients','invoices','invoice_items']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON %I', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;
