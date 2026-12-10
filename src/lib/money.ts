/**
 * Money helpers use integer minor units (cents) to avoid floating-point
 * arithmetic in client-side previews. Persisted totals must be recalculated
 * and validated by trusted server/database logic.
 */
export function toMinorUnits(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round((value + Number.EPSILON) * 100)
}

export function fromMinorUnits(value: number): number {
  return value / 100
}

export function formatMoney(value: number, currency = 'KES', locale = 'en-KE'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function calculateLineTotal(
  quantity: number,
  unitPrice: number,
  discountRate = 0,
  taxRate = 0,
): number {
  const subtotal = toMinorUnits(quantity * unitPrice)
  const discount = Math.round(subtotal * Math.min(Math.max(discountRate, 0), 100) / 100)
  const taxable = subtotal - discount
  const tax = Math.round(taxable * Math.max(taxRate, 0) / 100)
  return fromMinorUnits(taxable + tax)
}