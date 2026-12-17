import assert from "node:assert/strict";
import { isHppCoveredExpense } from "../lib/finance/cash-hpp";

let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; console.log("ok -", name); };

t("kategori di HPP", () => {
  for (const c of ["es_batu", "[BANK] es_batu", "air_galon", "kemasan", "[BANK] kemasan", "gula"]) assert.equal(isHppCoveredExpense(c), true, c);
});
t("kategori lain tetap dihitung", () => {
  for (const c of ["lainnya", "gas", "sewa", "", null, undefined]) assert.equal(isHppCoveredExpense(c), false, String(c));
});

console.log(`${n} tests passed`);
