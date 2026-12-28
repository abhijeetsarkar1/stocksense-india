/**
 * Central cache and tier configuration.
 * Keep maxCachedStocks at 10 for the free tier so Supabase storage stays tiny
 * and evicts the oldest searched stock using FIFO.
 */
export interface TierCacheLimits {
  maxCachedStocks: number;
  priceTtlMinutes: number;
  fundamentalsTtlHours: number;
  newsTtlHours: number;
}

export const FREE_TIER_CACHE: TierCacheLimits = {
  maxCachedStocks: 10,
  priceTtlMinutes: 15,
  fundamentalsTtlHours: 24,
  newsTtlHours: 6,
};

export function getCacheLimitsForTier(tier: "free" | "pro" = "free"): TierCacheLimits {
  if (tier === "pro") {
    return {
      maxCachedStocks: 100,
      priceTtlMinutes: 5,
      fundamentalsTtlHours: 12,
      newsTtlHours: 2,
    };
  }
  return FREE_TIER_CACHE;
}