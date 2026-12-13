// Helper hari tutup mingguan per kedai. Semua perhitungan hari/tanggal memakai WIB (UTC+7, tanpa DST).
// closedDays: array angka hari, 0=Minggu .. 6=Sabtu (contoh [1] = Senin tutup).

export const WEEKDAY_LABELS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function parseClosedDays(raw: unknown): number[] {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    try {
      arr = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  const set = new Set<number>();
  for (const v of arr) {
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 6) set.add(v);
  }
  return Array.from(set).sort((a, b) => a - b);
}

/** Tanggal WIB format YYYY-MM-DD */
export function wibDateStr(d: Date = new Date()): string {
  return new Date(d.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** Hari dalam seminggu (WIB), 0=Minggu..6=Sabtu. Input Date atau string YYYY-MM-DD. */
export function wibWeekday(d: Date | string): number {
  if (typeof d === "string") {
    const [y, m, day] = d.slice(0, 10).split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  }
  return new Date(d.getTime() + WIB_OFFSET_MS).getUTCDay();
}

export function isClosedOn(dateOrStr: Date | string, closedDays: number[]): boolean {
  return closedDays.includes(wibWeekday(dateOrStr));
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** month: 1..12 */
export function getClosedDatesInMonth(year: number, month: number, closedDays: number[]): string[] {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = 1; d <= days; d++) {
    const s = `${year}-${pad2(month)}-${pad2(d)}`;
    if (isClosedOn(s, closedDays)) out.push(s);
  }
  return out;
}

/** Jumlah hari buka dalam bulan (month: 1..12). 0 jika semua hari tutup. */
export function getOpenDaysInMonth(year: number, month: number, closedDays: number[]): number {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return days - getClosedDatesInMonth(year, month, closedDays).length;
}

/** Porsi harian biaya bulanan: 0 jika tutup, selain itu bulanan / jumlah hari buka (tidak dibulatkan). */
export function dailyShareForDate(monthly: number, dateStr: string, closedDays: number[]): number {
  if (isClosedOn(dateStr, closedDays)) return 0;
  const [y, m] = dateStr.split("-").map(Number);
  const open = getOpenDaysInMonth(y, m, closedDays);
  if (open <= 0) return 0;
  return monthly / open;
}

/** Hari yang tutup di SEMUA daftar (irisan). Daftar kosong -> []. */
export function intersectClosedDays(lists: number[][]): number[] {
  if (lists.length === 0) return [];
  return lists[0].filter((d) => lists.every((l) => l.includes(d)));
}
