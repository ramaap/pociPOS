import assert from "node:assert/strict";
import { weekdayOf, weekdayIndex, predictDay, backtest, forecastAhead, hourIndex, buildForecast, type DayPoint } from "../lib/finance/forecast";

const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const series = (start: string, n: number, rev: (i: number, date: string) => number, closedWd: number[] = []): DayPoint[] =>
  Array.from({ length: n }, (_, i) => {
    const date = addDays(start, i);
    const isClosed = closedWd.includes(weekdayOf(date));
    return { date, revenue: isClosed ? 0 : rev(i, date), isClosed };
  });

let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; console.log("ok -", name); };

t("weekdayOf", () => assert.equal(weekdayOf("2026-12-07"), 1));

t("predictDay excludes closed, averages available, null when none", () => {
  const h = series("2026-12-01", 10, () => 100, [1]); // Senin tutup
  assert.equal(predictDay(h, "2026-12-11"), 100);
  assert.equal(predictDay(series("2026-12-01", 3, () => 60), "2026-12-04"), 60);
  assert.equal(predictDay([], "2026-12-04"), null);
});

t("no leak", () => {
  const h = series("2026-12-01", 10, (i) => 100 + i);
  const a = predictDay(h, "2026-12-08");
  h[7] = { ...h[7], revenue: 99999 }; // 2026-12-08 sendiri
  assert.equal(predictDay(h, "2026-12-08"), a);
});

t("weekday index gate 27 vs 28", () => {
  const rev = (_: number, d: string) => (weekdayOf(d) === 0 || weekdayOf(d) === 6 ? 200 : 100);
  const h28 = series("2026-12-01", 28, rev);
  const h27 = h28.slice(0, 27);
  assert.ok(weekdayIndex(h27).every((r) => r.index === 1));
  const w = weekdayIndex(h28);
  assert.ok(w[0].index > 1 && w[2].index < 1);
});

t("backtest constant series", () => {
  const h = series("2026-12-01", 10, () => 100);
  const b = backtest(h, "2026-12-10");
  assert.equal(b.mape, 0); assert.equal(b.biasPct, 0); assert.equal(b.withinPct, 100); assert.equal(b.bandStdDev, 0);
  assert.ok(b.days.every((d) => d.date < "2026-12-10"));
});

t("backtest zero actual", () => {
  const h = series("2026-12-01", 6, (i) => (i === 4 ? 0 : 100));
  const b = backtest(h, "2026-12-07");
  assert.equal(b.zeroActualDays, 1);
  assert.equal(b.sampleDays, b.days.length - 1);
});

t("forecastAhead", () => {
  const h = series("2026-12-01", 10, () => 100);
  const fut = Array.from({ length: 14 }, (_, i) => { const date = addDays("2026-12-11", i); return { date, isClosed: weekdayOf(date) === 1 }; });
  const f = forecastAhead(h, fut, 30);
  assert.equal(f.length, 7);
  assert.ok(f.every((p) => !fut.find((x) => x.date === p.date)!.isClosed && p.lower >= 0));
  const g = forecastAhead(h, fut, null);
  assert.ok(g.every((p) => p.lower === p.predicted && p.upper === p.predicted));
  assert.ok(forecastAhead(h, fut, 500).every((p) => p.lower >= 0));
});

t("hourIndex", () => {
  const h = hourIndex([{ createdAt: "2026-12-06T17:30:00Z", amount: 100 }, { createdAt: "2026-12-06T03:00:00Z", amount: 300 }], 1);
  assert.equal(h[0].txCount, 1);
  assert.equal(h[10].revenue, 300);
  assert.ok(Math.abs(h.reduce((s, r) => s + r.sharePct, 0) - 100) <= 0.1);
});

t("empty history no throw", () => {
  const d = buildForecast({ history: [], future: [], txs: [], today: "2026-12-16" });
  assert.deepEqual(d.future, []);
  assert.deepEqual(d.accuracy.days, []);
  assert.equal(d.seasonality.weekday.length, 7);
});

console.log(`${n} passed`);
