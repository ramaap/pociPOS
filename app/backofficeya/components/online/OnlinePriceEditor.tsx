"use client";

import React, { useState } from "react";
import type { PlatformDTO, OnlinePriceMap } from "@/lib/online/types";
import { useOnlineAdmin, inputCls, btnCls } from "./useOnlineAdmin";

interface Resp { prices: OnlinePriceMap; products: { id: string; name: string; price: number; category: string }[]; platforms: PlatformDTO[]; }

export default function OnlinePriceEditor() {
  const { data, error, busy, post } = useOnlineAdmin<Resp>("prices");
  const [edits, setEdits] = useState<Record<string, string>>({}); // key `${productId}|${platformId}`
  const [msg, setMsg] = useState("");

  if (!data) return <p className="text-xs text-slate-500">{error ?? "Memuat..."}</p>;
  const key = (p: string, pl: string) => `${p}|${pl}`;
  const cell = (p: string, pl: string) => edits[key(p, pl)] ?? (data.prices[pl]?.[p] != null ? String(data.prices[pl][p]) : "");

  const save = async () => {
    const items = Object.entries(edits)
      .filter(([, v]) => v.trim() !== "")
      .map(([k, v]) => { const [productId, platformId] = k.split("|"); return { productId, platformId, price: Number(v) }; });
    if (!items.length) return setMsg("Tidak ada perubahan");
    if (await post({ action: "upsert_many", items })) { setEdits({}); setMsg("Tersimpan"); } else setMsg("");
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Harga online</h3>
          <p className="text-xs text-slate-500">Satu harga per produk per platform. Sel kosong = belum diatur (tidak bisa dijual online).</p>
        </div>
        <button className={btnCls} disabled={busy} onClick={save}>Simpan semua</button>
      </div>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}
      {data.platforms.length === 0 ? (
        <p className="text-xs text-slate-500">Belum ada platform aktif. Tambah di Kedai &gt; Platform online.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500">
              <th className="py-1">Produk</th><th>Harga offline</th>
              {data.platforms.map((pl) => <th key={pl.id}>{pl.name}</th>)}
            </tr></thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="py-1.5 font-semibold">{p.name}</td>
                  <td className="text-slate-500">{p.price.toLocaleString("id-ID")}</td>
                  {data.platforms.map((pl) => {
                    const v = cell(p.id, pl.id);
                    return (
                      <td key={pl.id} className="pr-2">
                        <input className={`${inputCls} ${v === "" ? "bg-amber-50 border-amber-300" : ""}`} inputMode="numeric" placeholder="belum diatur"
                          value={v} onChange={(e) => setEdits((s) => ({ ...s, [key(p.id, pl.id)]: e.target.value }))} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
