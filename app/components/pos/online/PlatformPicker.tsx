import React from "react";
import type { PlatformDTO } from "@/lib/online/types";

interface Props {
  platforms: PlatformDTO[];
  missingByPlatform: Record<string, number>;
  onPick: (p: PlatformDTO) => void;
}

const PlatformPicker = React.memo(function PlatformPicker({ platforms, missingByPlatform, onPick }: Props) {
  if (platforms.length === 0) {
    return <p className="text-sm font-bold text-slate-500 py-6">Belum ada platform aktif. Atur di backoffice.</p>;
  }
  return (
    <div className="grid gap-2">
      {platforms.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onPick(p)}
          className="flex items-center gap-3 p-4 rounded-2xl border-2 border-slate-200 hover:border-violet-500 bg-white text-left cursor-pointer"
        >
          {p.logoUrl && <img src={p.logoUrl} alt="" loading="lazy" className="w-10 h-10 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
          <span className="font-black text-lg text-slate-900 flex-1">{p.name}</span>
          {missingByPlatform[p.id] > 0 && (
            <span className="text-[11px] font-bold text-rose-600">{missingByPlatform[p.id]} menu belum ada harga online</span>
          )}
        </button>
      ))}
    </div>
  );
});

export default PlatformPicker;
