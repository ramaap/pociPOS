"use client";

import React, { useState } from "react";
import type { OnlinePackagingDTO, PlatformDTO } from "@/lib/online/types";
import { useOnlineAdmin, inputCls, btnCls, btnGhostCls } from "./useOnlineAdmin";

interface Resp { packaging: OnlinePackagingDTO[]; rawMaterials: { id: string; name: string; unit: string }[]; platforms: PlatformDTO[]; }
const EMPTY = { id: "", rawMaterialId: "", platformId: "", quantity: "1", per: "order", unitCost: "" };

export default function OnlinePackagingManager() {
  const { data, error, busy, post } = useOnlineAdmin<Resp>("packaging");
  const [form, setForm] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const editing = !!form.id;
  const save = async () => { if (await post({ action: editing ? "update" : "create", ...form })) setForm(EMPTY); };
  const edit = (p: OnlinePackagingDTO) =>
    setForm({ id: p.id, rawMaterialId: p.rawMaterialId, platformId: p.platformId ?? "", quantity: String(p.quantity), per: p.per, unitCost: String(p.unitCost) });

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">Kemasan online</h3>
        <p className="text-xs text-slate-500">Bahan kemasan (plastik, sedotan) diambil dari master stok dan masuk HPP order online. Buat bahannya dulu di Stok.</p>
      </div>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Bahan</th><th>Platform</th><th>Qty</th><th>Biaya/unit</th><th>Aktif</th><th /></tr></thead>
        <tbody>
          {data?.packaging.map((p) => (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="py-2 font-bold">{p.rawMaterialName}</td>
              <td>{data.platforms.find((x) => x.id === p.platformId)?.name ?? "Semua"}</td>
              <td>{p.quantity} {p.unit} / {p.per === "order" ? "order" : "cup"}</td>
              <td>Rp {p.unitCost.toLocaleString("id-ID")}</td>
              <td><input type="checkbox" checked={p.isActive} disabled={busy} onChange={(e) => post({ action: "toggle", id: p.id, isActive: e.target.checked })} /></td>
              <td className="text-right space-x-1">
                <button className={btnGhostCls} onClick={() => edit(p)}>Edit</button>
                <button className={btnGhostCls} disabled={busy} onClick={() => confirm(`Hapus aturan ${p.rawMaterialName}?`) && post({ action: "delete", id: p.id })}>Hapus</button>
              </td>
            </tr>
          ))}
          {data?.packaging.length === 0 && <tr><td colSpan={6} className="py-3 text-xs text-slate-500">Belum ada aturan kemasan.</td></tr>}
        </tbody>
      </table>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <span className="text-sm font-bold">{editing ? "Edit aturan" : "Tambah aturan"}</span>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <label>Bahan
            <select className={inputCls} value={form.rawMaterialId} onChange={(e) => set("rawMaterialId", e.target.value)}>
              <option value="">Pilih bahan</option>
              {data?.rawMaterials.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
            </select></label>
          <label>Platform
            <select className={inputCls} value={form.platformId} onChange={(e) => set("platformId", e.target.value)}>
              <option value="">Semua platform</option>
              {data?.platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label>Per
            <select className={inputCls} value={form.per} onChange={(e) => set("per", e.target.value)}>
              <option value="order">Per order</option><option value="cup">Per cup</option>
            </select></label>
          <label>Qty<input className={inputCls} inputMode="decimal" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} /></label>
          <label>Biaya per unit (Rp)<input className={inputCls} inputMode="decimal" value={form.unitCost} onChange={(e) => set("unitCost", e.target.value)} /></label>
        </div>
        <div className="flex gap-2">
          <button className={btnCls} disabled={busy} onClick={save}>{editing ? "Simpan" : "Tambah"}</button>
          {editing && <button className={btnGhostCls} onClick={() => setForm(EMPTY)}>Batal</button>}
        </div>
      </div>
    </div>
  );
}
