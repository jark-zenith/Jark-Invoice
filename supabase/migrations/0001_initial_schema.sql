-- Jark-Invoice Phase 1 foundation
-- Review and apply to the dedicated Jark-Invoice Supabase project only.
-- Never run against unrelated projects or the Nyumba-Yetu project.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null,
  email text,
  phone text,
  address text,
  logo_url text,
  default_currency char(3) not null default 'KES',
  invoice_prefix text not null default 'INV',
  payment_instructions text,
  default_payment_terms text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint business_currency_format check (default_currency ~ '^[A-Z]{3}$'),
  constraint business_invoice_prefix_length check (char_length(invoice_prefix) between 1 and 12),
  constraint business_profiles_id_owner_unique unique (id, user_id)
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_profile_id uuid not null,
  client_name text not null,
  company_name text,
  email text,
  phone text,
  billing_address text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint clients_business_owner_fk foreign key (business_profile_id, user_id)
    references public.business_profiles(id, user_id) on delete cascade,
  constraint clients_id_owner_unique unique (id, user_id)
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_profile_id uuid not null,
  client_id uuid not null,
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date,
  currency char(3) not null,
  status text not null default 'draft',
  notes text,
  payment_instructions text,
  subtotal numeric(14,2) not null default 0,
  discount_total numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  amount_paid numeric(14,2) not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint invoices_business_owner_fk foreign key (business_profile_id, user_id)
    references public.business_profiles(id, user_id) on delete restrict,
  constraint invoices_client_owner_fk foreign key (client_id, user_id)
    references public.clients(id, user_id) on delete restrict,
  constraint invoices_number_per_user unique (user_id, invoice_number),
  constraint invoices_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint invoices_status_valid check (status in ('draft','sent','paid','overdue','cancelled')),
  constraint invoices_amounts_nonnegative check (
    subtotal >= 0 and discount_total >= 0 and tax_total >= 0 and total >= 0 and amount_paid >= 0
  ),
  constraint invoices_discount_not_above_subtotal check (discount_total <= subtotal),
  constraint invoices_paid_not_above_total check (amount_paid <= total),
  constraint invoices_due_after_issue check (due_date is null or due_date >= issue_date),
  constraint invoices_id_owner_unique unique (id, user_id)
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  invoice_id uuid not null,
  description text not null,
  quantity numeric(12,3) not null default 1,
  unit_price numeric(14,2) not null default 0,
  discount_rate numeric(7,4) not null default 0,
  tax_rate numeric(7,4) not null default 0,
  line_subtotal numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  line_discount numeric(14,2) generated always as (round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) stored,
  line_tax numeric(14,2) generated always as (
    round((round(quantity * unit_price, 2) - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) * tax_rate / 100, 2)
  ) stored,
  line_total numeric(14,2) generated always as (
    round(quantity * unit_price, 2)
    - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)
    + round((round(quantity * unit_price, 2) - round(round(quantity * unit_price, 2) * discount_rate / 100, 2)) * tax_rate / 100, 2)
  ) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint invoice_items_invoice_owner_fk foreign key (invoice_id, user_id)
    references public.invoices(id, user_id) on delete cascade,
  constraint invoice_items_quantity_positive check (quantity > 0),
  constraint invoice_items_unit_price_nonnegative check (unit_price >= 0),
  constraint invoice_items_discount_valid check (discount_rate between 0 and 100),
  constraint invoice_items_tax_nonnegative check (tax_rate >= 0)
);

create index if not exists clients_user_created_idx on public.clients(user_id, created_at desc);
create index if not exists invoices_user_issue_idx on public.invoices(user_id, issue_date desc);
create index if not exists invoices_user_status_idx on public.invoices(user_id, status);
create index if not exists invoice_items_invoice_idx on public.invoice_items(invoice_id, sort_order);

create or replace function public.recalculate_invoice_totals(target_invoice_id uuid, target_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.invoices i
  set subtotal = coalesce(x.subtotal, 0),
      discount_total = coalesce(x.discount_total, 0),
      tax_total = coalesce(x.tax_total, 0),
      total = coalesce(x.total, 0),
      updated_at = timezone('utc', now())
  from (
    select coalesce(sum(line_subtotal), 0) as subtotal,
           coalesce(sum(line_discount), 0) as discount_total,
           coalesce(sum(line_tax), 0) as tax_total,
           coalesce(sum(line_total), 0) as total
    from public.invoice_items
    where invoice_id = target_invoice_id and user_id = target_user_id
  ) x
  where i.id = target_invoice_id and i.user_id = target_user_id;
end;
$$;

create or replace function public.invoice_item_totals_trigger()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalculate_invoice_totals(old.invoice_id, old.user_id);
    return old;
  end if;

  perform public.recalculate_invoice_totals(new.invoice_id, new.user_id);

  if tg_op = 'UPDATE' and (old.invoice_id <> new.invoice_id or old.user_id <> new.user_id) then
    perform public.recalculate_invoice_totals(old.invoice_id, old.user_id);
  end if;

  return new;
end;
$$;

drop trigger if exists invoice_items_recalculate_totals on public.invoice_items;
create trigger invoice_items_recalculate_totals
after insert or update or delete on public.invoice_items
for each row execute function public.invoice_item_totals_trigger();

do $$
declare
  table_name text;
begin
  foreach table_name in array array['profiles','business_profiles','clients','invoices','invoice_items']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.business_profiles enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

create policy "Users can read their own profile" on public.profiles
for select to authenticated using (id = (select auth.uid()));
create policy "Users can insert their own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
create policy "Users can update their own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Users manage their business profile" on public.business_profiles
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their clients" on public.clients
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their invoices" on public.invoices
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their invoice items" on public.invoice_items
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
