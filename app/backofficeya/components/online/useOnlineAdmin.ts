"use client";

import { useCallback, useEffect, useState } from "react";

// GET + POST ke /api/admin/online/<resource>. post() reload data jika sukses.
export function useOnlineAdmin<T>(resource: "platforms" | "prices" | "promos" | "packaging" | "cancel") {
  const url = `/api/admin/online/${resource}`;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat");
    }
  }, [url]);

  useEffect(() => { reload(); }, [reload]);

  const post = useCallback(async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) { setError(json.error || "Gagal menyimpan"); return false; }
      await reload();
      return true;
    } catch {
      setError("Gagal menyimpan");
      return false;
    } finally {
      setBusy(false);
    }
  }, [url, reload]);

  return { data, error, busy, post };
}

export const inputCls = "w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
export const btnCls = "px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50";
export const btnGhostCls = "px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50";
