/**
 * Strict integer minor-unit monetary utilities.
 * Never use floating-point arithmetic for subtotal, shipping, VAT, or order totals.
 */

export type DisplayCurrency = 'GBP' | 'EUR' | 'USD' | 'AUD';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);

/**
 * Indicative integer basis-point display rates relative to GBP (10000 = 1.0000).
 * Used strictly for storefront display estimation; checkout settles in server-verified currency.
 */
const INDICATIVE_RATE_BPS_FROM_GBP: Record<DisplayCurrency, number> = {
  GBP: 10000,
  EUR: 11850,
  USD: 12750,
  AUD: 19400,
};

export function getCurrencyMinorDecimals(currencyCode: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currencyCode.toUpperCase()) ? 0 : 2;
}

export function convertMinorForDisplay(
  amountMinorGbp: number | null | undefined,
  targetCurrency: DisplayCurrency
): number | null {
  if (amountMinorGbp === null || amountMinorGbp === undefined || !Number.isInteger(amountMinorGbp)) {
    return null;
  }
  const rateBps = INDICATIVE_RATE_BPS_FROM_GBP[targetCurrency] || 10000;
  return Math.round((amountMinorGbp * rateBps) / 10000);
}

export function formatMinorMoney(
  amountMinor: number | null | undefined,
  currencyCode = 'GBP'
): string {
  if (amountMinor === null || amountMinor === undefined || !Number.isInteger(amountMinor)) {
    return 'Quote on request';
  }
  const code = currencyCode.toUpperCase();
  const decimals = getCurrencyMinorDecimals(code);
  const divisor = Math.pow(10, decimals);
  const major = amountMinor / divisor;

  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(decimals)}`;
  }
}

export function formatDisplayMoney(
  amountMinorGbp: number | null | undefined,
  displayCurrency: DisplayCurrency = 'GBP'
): string {
  if (amountMinorGbp === null || amountMinorGbp === undefined) {
    return 'Quote on request';
  }
  const converted = convertMinorForDisplay(amountMinorGbp, displayCurrency);
  return formatMinorMoney(converted, displayCurrency);
}

/**
 * Computes integer line total in minor units safely.
 */
export function multiplyMinor(unitPriceMinor: number, quantity: number): number {
  if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 0) {
    throw new Error('Invalid minor unit price');
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Invalid quantity');
  }
  const result = unitPriceMinor * quantity;
  if (!Number.isSafeInteger(result)) {
    throw new Error('Monetary overflow');
  }
  return result;
}

/**
 * Computes basis-point tax (e.g., 2000 bps = 20.00% UK VAT) using integer rounding.
 */
export function calculateTaxMinor(taxableMinor: number, rateBps: number): number {
  if (!Number.isSafeInteger(taxableMinor) || taxableMinor < 0) {
    throw new Error('Invalid taxable amount');
  }
  if (!Number.isSafeInteger(rateBps) || rateBps < 0 || rateBps > 5000) {
    throw new Error('Invalid tax rate basis points');
  }
  return Math.round((taxableMinor * rateBps) / 10000);
}
