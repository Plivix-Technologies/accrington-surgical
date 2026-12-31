export interface BulkDiscountTier {
  minQty: number;
  label: string;
  discountPercent: number;
  unitPriceMinor: number;
}

const DEFAULT_BULK_BRACKETS = [
  { minQty: 3, label: '3+', discountPercent: 10 },
  { minQty: 10, label: '10+', discountPercent: 15 },
  { minQty: 25, label: '25+', discountPercent: 20 },
] as const;

export function getBulkTiers(basePriceMinor: number): BulkDiscountTier[] {
  return DEFAULT_BULK_BRACKETS.map((tier) => ({
    minQty: tier.minQty,
    label: tier.label,
    discountPercent: tier.discountPercent,
    unitPriceMinor: Math.max(1, Math.round(basePriceMinor * (1 - tier.discountPercent / 100))),
  }));
}

export function getAppliedBulkTier(
  quantity: number,
  basePriceMinor: number
): BulkDiscountTier | null {
  const tiers = getBulkTiers(basePriceMinor);
  let applied: BulkDiscountTier | null = null;
  for (const tier of tiers) {
    if (quantity >= tier.minQty) {
      applied = tier;
    }
  }
  return applied;
}

export function getLowestBulkUnitPriceMinor(basePriceMinor: number): number {
  const tiers = getBulkTiers(basePriceMinor);
  return tiers[tiers.length - 1]?.unitPriceMinor ?? basePriceMinor;
}
