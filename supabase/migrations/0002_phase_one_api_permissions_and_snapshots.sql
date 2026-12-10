-- Phase One API permissions and immutable invoice party details.
-- Apply only after 0001_initial_schema.sql on the dedicated Jark-Invoice project.

alter table public.invoices
  add column if not exists business_name_snapshot text,
  add column if not exists business_email_snapshot text,
  add column if not exists business_phone_snapshot text,
  add column if not exists business_address_snapshot text,
  add column if not exists client_name_snapshot text,
  add column if not exists client_company_snapshot text,
  add column if not exists client_email_snapshot text,
  add column if not exists client_address_snapshot text;

-- New Supabase projects no longer expose new public tables to the Data API
-- automatically. Grant only authenticated users; RLS still governs every row.
grant usage on schema public to authenticated;
revoke all on table public.profiles, public.business_profiles, public.clients,
  public.invoices, public.invoice_items from anon, public;
grant select, insert, update, delete on table public.profiles,
  public.business_profiles, public.clients, public.invoices,
  public.invoice_items to authenticated;

-- Internal trigger helpers are not RPC endpoints.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.invoice_item_totals_trigger() from public, anon, authenticated;
revoke execute on function public.recalculate_invoice_totals(uuid, uuid) from public, anon;
grant execute on function public.recalculate_invoice_totals(uuid, uuid) to authenticated;
