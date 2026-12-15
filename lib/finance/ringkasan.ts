export interface RingkasanDaily { date: string; label: string; revenue: number; target: number; isClosed: boolean }

export interface RingkasanDTO {
  omzet: { value: number; target: number; progressPct: number };
  labaBersih: { value: number; isProfit: boolean; hpp: number; beban: number };
  kas: { total: number; bankQris: number; petiCash: number };
  cup: { total: number; nota: number; gratis: number };
  headline: { tone: "rugi" | "untung"; amount: number; cupsPerOpenDay: number | null; text: string };
  openDays: number;
  daily: RingkasanDaily[];
}

export interface RingkasanInput {
  totalRevenue: number;
  totalHPP: number;
  totalExpenses: number;
  totalCups: number;
  paidCups: number;
  freeCups: number;
  nota: number;
  targetTotal: number;
  openDays: number;
  cashPosition: { totalKas: number; kasDiBank: number; kasDiPetiCash: number };
  timeline: RingkasanDaily[];
}

export const formatRp = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export function buildRingkasan(i: RingkasanInput): RingkasanDTO {
  const hpp = Math.round(i.totalHPP);
  const laba = Math.round(i.totalRevenue - i.totalHPP - i.totalExpenses);
  // Margin kotor per cup berbayar: berapa cup per hari buka agar beban tertutup.
  const contribution = i.paidCups > 0 ? (i.totalRevenue - i.totalHPP) / i.paidCups : 0;
  const cupsPerOpenDay =
    i.paidCups > 0 && i.openDays > 0 && contribution > 0 ? Math.ceil(i.totalExpenses / contribution / i.openDays) : null;
  const tone = laba < 0 ? "rugi" : "untung";
  const amount = Math.abs(laba);
  const text =
    `${tone === "rugi" ? "Rugi" : "Untung"} ${formatRp(amount)} periode ini. ` +
    (cupsPerOpenDay === null ? "Margin per cup belum positif." : `Perlu ~${cupsPerOpenDay} cup per hari buka untuk balik modal.`);

  return {
    omzet: {
      value: i.totalRevenue,
      target: i.targetTotal,
      progressPct: i.targetTotal > 0 ? Math.round((i.totalRevenue / i.targetTotal) * 100) : 0,
    },
    labaBersih: { value: laba, isProfit: laba >= 0, hpp, beban: i.totalExpenses },
    kas: { total: i.cashPosition.totalKas, bankQris: i.cashPosition.kasDiBank, petiCash: i.cashPosition.kasDiPetiCash },
    cup: { total: i.totalCups, nota: i.nota, gratis: i.freeCups },
    headline: { tone, amount, cupsPerOpenDay, text },
    openDays: i.openDays,
    daily: i.timeline.map(({ date, label, revenue, target, isClosed }) => ({ date, label, revenue, target, isClosed })),
  };
}
