// Prediksi omzet harian: rata-rata 7 hari buka terakhir x indeks hari. Pure: tanpa prisma/Date.now().
export const MIN_DAYS_SEASONALITY = 28;
export const TRAILING_OPEN_DAYS = 7;
export const BAND_WITHIN = 0.15;

export interface DayPoint { date: string; revenue: number; isClosed: boolean } // date YYYY-MM-DD WIB
export interface TxPoint { createdAt: Date | string; amount: number }
export interface WeekdayRow { weekday: number; avgRevenue: number; index: number; samples: number }
export interface HourRow { hour: number; revenue: number; txCount: number; sharePct: number; avgPerOpenDay: number }
export interface BacktestDay { date: string; predicted: number; actual: number; errorPct: number | null }
export interface BacktestResult {
  days: BacktestDay[];
  mape: number | null;
  biasPct: number | null;
  withinPct: number | null;
  sampleDays: number;
  zeroActualDays: number;
  bandStdDev: number | null;
}
export interface FuturePoint { date: string; predicted: number; lower: number; upper: number }
export interface ForecastDTO {
  method: "trailing7_open_avg_x_weekday";
  openDaysHistory: number;
  minDaysForSeasonality: 28;
  weekdayIndexApplied: boolean;
  insufficientData: boolean;
  seasonality: { weekday: WeekdayRow[]; hour: HourRow[] };
  accuracy: BacktestResult;
  future: FuturePoint[];
}

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

export function weekdayOf(date: string): number {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
}

const openOf = (h: DayPoint[]) => h.filter((d) => !d.isClosed);

export function weekdayIndex(history: DayPoint[]): WeekdayRow[] {
  const open = openOf(history);
  const applied = open.length >= MIN_DAYS_SEASONALITY;
  const overall = open.length ? sum(open.map((d) => d.revenue)) / open.length : 0;
  return Array.from({ length: 7 }, (_, weekday) => {
    const rows = open.filter((d) => weekdayOf(d.date) === weekday);
    const avgRevenue = rows.length ? Math.round(sum(rows.map((d) => d.revenue)) / rows.length) : 0;
    const index = applied && rows.length && overall > 0 ? avgRevenue / overall : 1;
    return { weekday, avgRevenue, index, samples: rows.length };
  });
}

export function predictDay(history: DayPoint[], date: string): number | null {
  const prior = history.filter((d) => d.date < date);
  const open = openOf(prior).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (open.length === 0) return null;
  const last = open.slice(-TRAILING_OPEN_DAYS);
  const base = sum(last.map((d) => d.revenue)) / last.length;
  return Math.round(base * weekdayIndex(prior)[weekdayOf(date)].index);
}

export function backtest(history: DayPoint[], today: string): BacktestResult {
  const days: BacktestDay[] = [];
  let zeroActualDays = 0;
  for (const d of history) {
    if (d.isClosed || d.date >= today) continue;
    const predicted = predictDay(history, d.date);
    if (predicted === null) continue;
    if (d.revenue > 0) days.push({ date: d.date, predicted, actual: d.revenue, errorPct: r1(((predicted - d.revenue) / d.revenue) * 100) });
    else { zeroActualDays++; days.push({ date: d.date, predicted, actual: 0, errorPct: null }); }
  }
  const s = days.filter((d) => d.actual > 0);
  if (s.length === 0) return { days, mape: null, biasPct: null, withinPct: null, sampleDays: 0, zeroActualDays, bandStdDev: null };
  const errs = s.map((d) => d.predicted - d.actual);
  const mean = sum(errs) / errs.length;
  const sd = Math.sqrt(sum(errs.map((e) => (e - mean) ** 2)) / errs.length);
  return {
    days,
    mape: r1(sum(s.map((d) => Math.abs(d.predicted - d.actual) / d.actual)) / s.length * 100),
    biasPct: r1(sum(errs) / sum(s.map((d) => d.actual)) * 100),
    withinPct: r1(s.filter((d) => Math.abs(d.predicted - d.actual) / d.actual <= BAND_WITHIN).length / s.length * 100),
    sampleDays: s.length,
    zeroActualDays,
    bandStdDev: s.length < 3 ? null : Math.round(sd),
  };
}

export function forecastAhead(
  history: DayPoint[],
  future: { date: string; isClosed: boolean }[],
  bandStdDev: number | null,
  n = 7,
): FuturePoint[] {
  const work = [...history];
  const out: FuturePoint[] = [];
  for (const f of future) {
    if (out.length >= n) break;
    if (f.isClosed) continue;
    const predicted = predictDay(work, f.date);
    if (predicted === null) break;
    work.push({ date: f.date, revenue: predicted, isClosed: false }); // prediksi masuk jendela hari berikutnya
    const sd = bandStdDev ?? 0;
    out.push({ date: f.date, predicted, lower: Math.max(0, predicted - sd), upper: predicted + sd });
  }
  return out;
}

const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" });

export function hourIndex(txs: TxPoint[], openDays: number): HourRow[] {
  const rev = Array(24).fill(0);
  const cnt = Array(24).fill(0);
  for (const t of txs) {
    const h = Number(hourFmt.format(new Date(t.createdAt))) % 24;
    rev[h] += t.amount;
    cnt[h]++;
  }
  const total = sum(rev);
  return rev.map((revenue, hour) => ({
    hour,
    revenue,
    txCount: cnt[hour],
    sharePct: total > 0 ? r1((revenue / total) * 100) : 0,
    avgPerOpenDay: openDays > 0 ? Math.round(revenue / openDays) : 0,
  }));
}

export function buildForecast(input: {
  history: DayPoint[];
  future: { date: string; isClosed: boolean }[];
  txs: TxPoint[];
  today: string;
}): ForecastDTO {
  const done = input.history.filter((d) => d.date < input.today); // hari ini belum lengkap
  const openDaysHistory = openOf(done).length;
  const accuracy = backtest(input.history, input.today);
  const applied = openDaysHistory >= MIN_DAYS_SEASONALITY;
  return {
    method: "trailing7_open_avg_x_weekday",
    openDaysHistory,
    minDaysForSeasonality: 28,
    weekdayIndexApplied: applied,
    insufficientData: !applied,
    seasonality: { weekday: weekdayIndex(done), hour: hourIndex(input.txs, openDaysHistory) },
    accuracy,
    future: forecastAhead(done, input.future, accuracy.bandStdDev),
  };
}
