// Fallback target omzet harian per kedai buka (Rp) jika Outlet.target_revenue_daily null/<=0.
export const DEFAULT_DAILY_REVENUE_TARGET = 250000;

export function resolveDailyTarget(dbValue: number | null | undefined): number {
  return typeof dbValue === "number" && dbValue > 0 ? dbValue : DEFAULT_DAILY_REVENUE_TARGET;
}
