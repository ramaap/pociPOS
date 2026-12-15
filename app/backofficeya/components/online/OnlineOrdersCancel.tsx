"use client";

import React, { useState } from "react";
import { useOnlineAdmin, btnGhostCls } from "./useOnlineAdmin";

interface Order {
  id: string;
  created_at: string;
  platform_name: string | null;
  platform_order_id: string | null;
  total_amount: number;
  status: string;
  cancel_reason: string | null;
  outlet: { name: string };
}

// Hanya owner yang membatalkan; karyawan lapor ke owner. Stok tetap terpotong (waste).
export default function OnlineOrdersCancel() {
  const { data, error, busy, post } = useOnlineAdmin<{ orders: Order[] }>("cancel");
  const [target, setTarget] = useState<Order | null>(null);
  const [reason, setReason] = useState("");

  const confirm = async () => {
    if (!target || !reason.trim()) return;
    if (await post({ transactionId: target.id, reason })) { setTarget(null); setReason(""); }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">Pesanan dibatalkan jadi waste: stok tetap terpotong, tidak masuk omzet.</p>
      {error && <p className="text-xs text-rose-600">{error}</p>}
      <div className="bg-white border border-slate-200 rounded-xl divide-y">
        {(data?.orders ?? []).map((o) => (
          <div key={o.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <div>
              <div className="font-bold">{o.platform_name ?? "Online"} #{o.platform_order_id ?? "-"} · Rp {o.total_amount.toLocaleString("id-ID")}</div>
              <div className="text-xs text-slate-500">
                {o.outlet.name} · {new Date(o.created_at).toLocaleString("id-ID")}
                {o.status === "cancelled" && ` · BATAL: ${o.cancel_reason ?? ""}`}
              </div>
            </div>
            {o.status === "completed" && <button className={btnGhostCls} onClick={() => { setTarget(o); setReason(""); }}>Batalkan</button>}
          </div>
        ))}
        {data && data.orders.length === 0 && <p className="p-3 text-xs text-slate-500">Belum ada pesanan online.</p>}
      </div>
      {target && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-4 w-full max-w-sm space-y-3">
            <p className="font-bold text-sm">Batalkan {target.platform_name} #{target.platform_order_id}?</p>
            <p className="text-xs text-slate-500">Tidak bisa dibatalkan balik. Stok tidak dikembalikan.</p>
            <input className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm" placeholder="Alasan (wajib)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button className={btnGhostCls} onClick={() => setTarget(null)}>Kembali</button>
              <button className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white disabled:opacity-50" disabled={busy || !reason.trim()} onClick={confirm}>Ya, batalkan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
