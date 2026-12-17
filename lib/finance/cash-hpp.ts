// Sisa biang teh dibuang saat closing, dinilai Rp1,12/ml (termasuk air).
export const BIANG_WASTE_RP_PER_ML = 1.12;

// Kategori belanja yang biayanya sudah masuk HPP per cup (es batu, air galon, kemasan, gula).
// Tidak dihitung lagi di tabel kas harian supaya tidak dobel.
const HPP_COVERED_CATEGORIES = ["es_batu", "air_galon", "kemasan", "gula"];
export const isHppCoveredExpense = (category: string | null | undefined) =>
  HPP_COVERED_CATEGORIES.includes((category || "").replace(/^\[BANK\]\s*/i, "").trim().toLowerCase());
