const DAY_MS = 86400000;

// Jendela chart harian: jumlah hari + hari terakhir. "yesterday" berakhir kemarin, "all" mulai dari launch.
// shortcut: custom range (startDate/endDate) tetap berakhir di `now`, upgrade bila UI rentang kustom dibuat.
export function timelineWindow(period: string, periodDays: number, now: Date, launchStart: Date) {
  const days =
    period === "today" || period === "yesterday" ? 1
    : period === "7d" ? 7
    : period === "30d" ? 30
    : period === "all" ? Math.max(1, Math.ceil((now.getTime() - launchStart.getTime()) / DAY_MS))
    : periodDays;
  return { days, end: period === "yesterday" ? new Date(now.getTime() - DAY_MS) : now };
}
