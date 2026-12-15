"use client";

import React, { useState } from "react";
import type { PlatformDTO } from "@/lib/online/types";
import { useOnlineAdmin, inputCls, btnCls, btnGhostCls } from "./useOnlineAdmin";

const PRESETS = [{ code: "gofood", name: "GoFood" }, { code: "grabfood", name: "GrabFood" }, { code: "shopeefood", name: "ShopeeFood" }];
const EMPTY = { id: "", code: "", name: "", cutPercent: "", cutFixed: "", logoUrl: "", sortOrder: "0" };

export default function PlatformManager() {
  const { data, error, busy, post } = useOnlineAdmin<{ platforms: PlatformDTO[] }>("platforms");
  const [form, setForm] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const editing = !!form.id;

  const save = async () => {
    const ok = await post({ action: editing ? "update" : "create", ...form });
    if (ok) setForm(EMPTY);
  };
  const edit = (p: PlatformDTO) =>
    setForm({ id: p.id, code: p.code, name: p.name, cutPercent: String(p.cutPercent), cutFixed: String(p.cutFixed), logoUrl: p.logoUrl ?? "", sortOrder: String(p.sortOrder) });

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">Platform online</h3>
        <p className="text-xs text-slate-500">Perubahan tarif hanya berlaku untuk order baru; order lama pakai snapshot.</p>
      </div>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Platform</th><th>Potongan</th><th>Aktif</th><th /></tr></thead>
        <tbody>
          {data?.platforms.map((p) => (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="py-2 flex items-center gap-2">
                {p.logoUrl && <img src={p.logoUrl} alt="" className="h-6 w-6 object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />}
                <span className="font-bold">{p.name}</span> <span className="text-xs text-slate-400">{p.code}</span>
              </td>
              <td>{p.cutPercent}% + Rp {p.cutFixed.toLocaleString("id-ID")}</td>
              <td><input type="checkbox" checked={p.isActive} disabled={busy} onChange={(e) => post({ action: "toggle", id: p.id, isActive: e.target.checked })} /></td>
              <td className="text-right"><button className={btnGhostCls} onClick={() => edit(p)}>Edit</button></td>
            </tr>
          ))}
          {data?.platforms.length === 0 && <tr><td colSpan={4} className="py-3 text-xs text-slate-500">Belum ada platform. Tambah di bawah.</td></tr>}
        </tbody>
      </table>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold">{editing ? `Edit ${form.name}` : "Tambah platform"}</span>
          {!editing && PRESETS.map((p) => (
            <button key={p.code} className={btnGhostCls} onClick={() => setForm({ ...EMPTY, code: p.code, name: p.name, logoUrl: `/platforms/${p.code}.png` })}>{p.name}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <label>Kode (huruf kecil)<input className={inputCls} value={form.code} disabled={editing} onChange={(e) => set("code", e.target.value)} /></label>
          <label>Nama<input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label>Logo (URL)<input className={inputCls} value={form.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} /></label>
          <label>Potongan %<input className={inputCls} inputMode="decimal" value={form.cutPercent} onChange={(e) => set("cutPercent", e.target.value)} /></label>
          <label>Potongan tetap / order (Rp)<input className={inputCls} inputMode="numeric" value={form.cutFixed} onChange={(e) => set("cutFixed", e.target.value)} /></label>
          <label>Urutan<input className={inputCls} inputMode="numeric" value={form.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} /></label>
        </div>
        <div className="flex gap-2">
          <button className={btnCls} disabled={busy} onClick={save}>{editing ? "Simpan" : "Tambah"}</button>
          {editing && <button className={btnGhostCls} onClick={() => setForm(EMPTY)}>Batal</button>}
        </div>
      </div>
    </div>
  );
}
