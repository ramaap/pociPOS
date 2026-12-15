"use client";

import React, { useState } from "react";
import type { OnlinePromoDTO, PlatformDTO } from "@/lib/online/types";
import { useOnlineAdmin, inputCls, btnCls, btnGhostCls } from "./useOnlineAdmin";

interface Resp { promos: OnlinePromoDTO[]; platforms: PlatformDTO[]; products: { id: string; name: string }[]; }
const EMPTY = { id: "", name: "", platformId: "", productId: "", discountType: "percent", discountValue: "", minQty: "1", startAt: "", endAt: "" };

export default function OnlinePromoManager() {
  const { data, error, busy, post } = useOnlineAdmin<Resp>("promos");
  const [form, setForm] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const editing = !!form.id;
  const save = async () => {
    const body = { ...form, startAt: form.startAt && new Date(form.startAt).toISOString(), endAt: form.endAt && new Date(form.endAt).toISOString() };
    if (await post({ action: editing ? "update" : "create", ...body })) setForm(EMPTY);
  };
  const edit = (p: OnlinePromoDTO) =>
    setForm({ id: p.id, name: p.name, platformId: p.platformId ?? "", productId: p.productId ?? "", discountType: p.discountType, discountValue: String(p.discountValue), minQty: String(p.minQty),
      startAt: p.startAt ? toLocalInput(p.startAt) : "", endAt: p.endAt ? toLocalInput(p.endAt) : "" });
  const nameOf = (list: { id: string; name: string }[] | undefined, id: string | null, all: string) => list?.find((x) => x.id === id)?.name ?? all;

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">Promo online</h3>
        <p className="text-xs text-slate-500">Terpisah dari promo kedai. Satu promo terbaik per baris, tidak bertumpuk.</p>
      </div>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Promo</th><th>Platform</th><th>Produk</th><th>Diskon</th><th>Aktif</th><th /></tr></thead>
        <tbody>
          {data?.promos.map((p) => (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="py-2 font-bold">{p.name}{p.minQty > 1 && <span className="text-xs text-slate-400"> (min {p.minQty})</span>}</td>
              <td>{nameOf(data.platforms, p.platformId, "Semua")}</td>
              <td>{nameOf(data.products, p.productId, "Semua")}</td>
              <td>{p.discountType === "percent" ? `${p.discountValue}%` : `Rp ${p.discountValue.toLocaleString("id-ID")}`}</td>
              <td><input type="checkbox" checked={p.isActive} disabled={busy} onChange={(e) => post({ action: "toggle", id: p.id, isActive: e.target.checked })} /></td>
              <td className="text-right space-x-1">
                <button className={btnGhostCls} onClick={() => edit(p)}>Edit</button>
                <button className={btnGhostCls} disabled={busy} onClick={() => confirm(`Hapus promo ${p.name}?`) && post({ action: "delete", id: p.id })}>Hapus</button>
              </td>
            </tr>
          ))}
          {data?.promos.length === 0 && <tr><td colSpan={6} className="py-3 text-xs text-slate-500">Belum ada promo online.</td></tr>}
        </tbody>
      </table>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <span className="text-sm font-bold">{editing ? "Edit promo" : "Tambah promo"}</span>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <label>Nama<input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label>Platform
            <select className={inputCls} value={form.platformId} onChange={(e) => set("platformId", e.target.value)}>
              <option value="">Semua platform</option>
              {data?.platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label>Produk
            <select className={inputCls} value={form.productId} onChange={(e) => set("productId", e.target.value)}>
              <option value="">Semua produk</option>
              {data?.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label>Tipe
            <select className={inputCls} value={form.discountType} onChange={(e) => set("discountType", e.target.value)}>
              <option value="percent">Persen (%)</option><option value="amount">Nominal (Rp per cup)</option>
            </select></label>
          <label>Nilai<input className={inputCls} inputMode="decimal" value={form.discountValue} onChange={(e) => set("discountValue", e.target.value)} /></label>
          <label>Min qty<input className={inputCls} inputMode="numeric" value={form.minQty} onChange={(e) => set("minQty", e.target.value)} /></label>
          <label>Mulai<input type="datetime-local" className={inputCls} value={form.startAt} onChange={(e) => set("startAt", e.target.value)} /></label>
          <label>Selesai<input type="datetime-local" className={inputCls} value={form.endAt} onChange={(e) => set("endAt", e.target.value)} /></label>
        </div>
        <div className="flex gap-2">
          <button className={btnCls} disabled={busy} onClick={save}>{editing ? "Simpan" : "Tambah"}</button>
          {editing && <button className={btnGhostCls} onClick={() => setForm(EMPTY)}>Batal</button>}
        </div>
      </div>
    </div>
  );
}

// ISO (UTC) -> nilai datetime-local di zona waktu browser.
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
