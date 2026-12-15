"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";

interface Props {
  onOpenBackup: () => void;
  onOpenChangePin: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const ITEM = "block w-full text-left px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition";

function AdminOverflowMenu({ onOpenBackup, onOpenChangePin, onOpenSettings, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        title="Menu lainnya"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-48 py-1 rounded-xl bg-slate-800 border border-slate-700 shadow-xl z-40">
          <button className={ITEM} onClick={run(onOpenBackup)}>Backup database</button>
          <Link href="/" className={ITEM} onClick={() => setOpen(false)}>Terminal POS</Link>
          <Link href="/download" className={ITEM} onClick={() => setOpen(false)}>Unduh APK</Link>
          <button className={ITEM} onClick={run(onOpenChangePin)}>Ganti PIN</button>
          <button className={ITEM} onClick={run(onOpenSettings)}>Pengaturan</button>
          <button className={`${ITEM} text-rose-300`} onClick={run(onLogout)}>Keluar</button>
        </div>
      )}
    </div>
  );
}

export default React.memo(AdminOverflowMenu);
