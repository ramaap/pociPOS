"use client";

import React from "react";
import { Banknote, Bluetooth, CheckCircle2, Printer } from "lucide-react";
import { ReceiptData, isAndroidDevice } from "@/lib/escpos-printer";
import { formatRupiah } from "./types";
import OnlineReceiptPreview from "./online/OnlineReceiptPreview";
import { isOnlineReceipt } from "@/lib/receipt/online-receipt";

interface ReceiptPreviewModalProps {
  completedReceipt: ReceiptData | null;
  printStatusMessage: { type: "success" | "warning" | "error"; text: string } | null;
  formatProductName: (name: string) => string;
  isPrintingBt: boolean;
  onPrintReceipt: (forcePair?: boolean, forceCom?: boolean) => void;
  onFinishTransaction: () => void;
  autoCloseSeconds: number | null;
  isTimerPaused: boolean;
  onToggleTimerPaused: () => void;
  autoPrintReceipt: boolean;
  onToggleAutoPrint: () => void;
  onTriggerCashDrawerOnly: () => void;
}

export default function ReceiptPreviewModal({
  completedReceipt,
  printStatusMessage,
  formatProductName,
  isPrintingBt,
  onPrintReceipt,
  onFinishTransaction,
  autoCloseSeconds,
  isTimerPaused,
  onToggleTimerPaused,
  autoPrintReceipt,
  onToggleAutoPrint,
  onTriggerCashDrawerOnly,
}: ReceiptPreviewModalProps) {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="py-1 space-y-4 flex-1 overflow-y-auto px-1">
        {/* Header Status */}
        <div className="text-center">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Pembayaran Berhasil!</h3>
          <p className="text-xs font-semibold text-emerald-700">
            {completedReceipt?.outletName} ({completedReceipt?.outletCode})
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {completedReceipt?.isOffline
              ? "⚡ Transaksi tersimpan ke antrean offline lokal."
              : "✓ Stok BOM bahan baku kedai dipotong secara real-time."}
          </p>
        </div>

        {/* Status Pesan Cetak Bluetooth / Warning / Error */}
        {printStatusMessage && (
          <div
            className={`p-2.5 rounded-xl text-xs font-semibold text-left flex items-start gap-2 shadow-sm ${
              printStatusMessage.type === "warning"
                ? "bg-amber-50 text-amber-900 border border-amber-300"
                : printStatusMessage.type === "error"
                ? "bg-rose-50 text-rose-800 border border-rose-200"
                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
            }`}
          >
            <span className="text-sm shrink-0">
              {printStatusMessage.type === "warning"
                ? "⚠️"
                : printStatusMessage.type === "error"
                ? "❌"
                : "✓"}
            </span>
            <span className="leading-tight pt-0.5">{printStatusMessage.text}</span>
          </div>
        )}

        {/* Preview Kertas Struk Thermal (58mm POS Style) */}
        {completedReceipt && isOnlineReceipt(completedReceipt) ? (
          <OnlineReceiptPreview receipt={completedReceipt} formatProductName={formatProductName} />
        ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-4 text-left font-mono text-[11px] text-slate-800 shadow-inner relative select-none">
          <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold tracking-wider font-sans uppercase">
            Preview 58mm
          </div>

          <div className="text-center pb-2 border-b border-dashed border-slate-300">
            <img
              src="/logo-struk-128.png"
              alt="Logo Teh Poci"
              className="w-16 h-16 mx-auto mb-1.5 object-contain"
            />
            <p className="font-black text-base text-slate-900 tracking-wide">Teh Poci</p>
            <p className="text-[10px] text-slate-500">Teh Asli, Segar &amp; Nikmat</p>
            <p className="text-[10px] text-slate-700 font-bold mt-1">
              {completedReceipt?.outletName}
            </p>
            {completedReceipt?.outletAddress && (
              <p className="text-[9px] text-slate-500">{completedReceipt.outletAddress}</p>
            )}
          </div>

          <div className="py-2 border-b border-dashed border-slate-300 text-[10px] space-y-0.5 text-slate-600">
            <div className="flex justify-between">
              <span>No. Nota:</span>
              <span className="font-bold text-slate-900">{completedReceipt?.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span>Waktu:</span>
              <span>
                {completedReceipt &&
                  new Date(completedReceipt.timestamp).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}{" "}
                {completedReceipt &&
                  new Date(completedReceipt.timestamp).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Kasir:</span>
              <span>POS Booth Terminal</span>
            </div>
          </div>

          {/* Items List */}
          <div className="py-2 border-b border-dashed border-slate-300 space-y-1.5">
            {completedReceipt?.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="font-bold text-slate-900">{formatProductName(item.name)}</div>
                {item.notes && (
                  <div className="text-[10px] text-amber-900 font-sans italic bg-amber-50 px-1 py-0.5 rounded border border-amber-200/60">
                    * Catatan: {item.notes}
                  </div>
                )}
                <div className="flex justify-between text-slate-600 text-[10px]">
                  <span>
                    {item.quantity} x {formatRupiah(item.price)}
                  </span>
                  <span className="font-bold text-slate-800">{formatRupiah(item.subtotal)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="py-2 space-y-1 text-slate-700">
            <div className="flex justify-between font-black text-xs text-slate-950 pt-0.5">
              <span>TOTAL AKHIR:</span>
              <span>{formatRupiah(completedReceipt?.totalAmount || 0)}</span>
            </div>
            <div className="flex justify-between text-[10px]">
              <span>METODE BAYAR:</span>
              <span className="font-bold text-emerald-800">
                {completedReceipt?.paymentMethod} (LUNAS)
              </span>
            </div>
            {completedReceipt?.paymentMethod === "Cash" &&
              completedReceipt?.cashReceived !== undefined && (
                <>
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>UANG DITERIMA:</span>
                    <span className="font-bold text-slate-800">
                      {formatRupiah(completedReceipt.cashReceived)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                    <span>KEMBALIAN:</span>
                    <span className="font-black text-xs font-mono text-emerald-800">
                      {formatRupiah(completedReceipt.cashChange ?? 0)}
                    </span>
                  </div>
                </>
              )}
            {completedReceipt?.isOffline && (
              <div className="flex justify-between text-[10px] text-amber-700 font-bold">
                <span>STATUS:</span>
                <span>[TERCATAT OFFLINE]</span>
              </div>
            )}

            {/* Bagian Voucher Promo Klaim Nanti (Opsi C: Kupon Struk) */}
            {completedReceipt?.promoVoucher && (
              <div className="my-2 p-2.5 bg-amber-50 border-2 border-dashed border-amber-400 rounded-xl space-y-1 text-center">
                <div className="text-[9px] font-black uppercase text-amber-800 tracking-wider">
                  🎟️ VOUCHER KLAIM PROMO KEDAI
                </div>
                {(completedReceipt.promoVoucher.codes ?? [completedReceipt.promoVoucher.code]).map((c) => (
                  <div key={c} className="font-mono text-sm font-black text-amber-950 tracking-wider">
                    {c}
                  </div>
                ))}
                <div className="text-[10px] font-extrabold text-slate-800">
                  {completedReceipt.promoVoucher.title}
                </div>
                <div className="text-[8px] text-slate-600">
                  Berlaku s/d: {completedReceipt.promoVoucher.validUntil} (3 Hari)
                </div>
                <div className="pt-1 mt-1 border-t border-dashed border-amber-300">
                  <p className="text-[8px] font-black text-amber-900 tracking-wide uppercase">
                    ⚠️ Hanya Berlaku di Kedai Ini:
                  </p>
                  <p className="text-[9.5px] font-black text-emerald-950">
                    {completedReceipt.promoVoucher.outletName || completedReceipt.outletName}
                  </p>
                  {(completedReceipt.promoVoucher.outletAddress ||
                    completedReceipt.outletAddress) && (
                    <p className="text-[8px] text-slate-600 leading-tight mt-0.5">
                      {completedReceipt.promoVoucher.outletAddress ||
                        completedReceipt.outletAddress}
                    </p>
                  )}
                </div>
                <div className="text-[8px] text-amber-900 italic pt-0.5 border-t border-dashed border-amber-200">
                  Tunjukkan struk ini pada kasir saat kunjungan berikutnya untuk klaim
                </div>
              </div>
            )}
          </div>

          {/* Footer Struk */}
          <div className="pt-2 border-t border-dashed border-slate-300 text-center text-[9px] text-slate-500 space-y-0.5">
            <p className="font-medium">Terima Kasih Atas Kunjungan Anda! ^_^</p>
            <p className="text-[8px] text-slate-400">Follow IG: @yatehpoci</p>
          </div>
        </div>
        )}
      </div>

      {/* Sticky Footer: Tombol Aksi Cetak Tunggal & Transaksi Baru Otomatis */}
      <div className="shrink-0 space-y-2 pt-3 mt-3 border-t border-slate-100 bg-white">
        <button
          type="button"
          onClick={() => onPrintReceipt(false)}
          disabled={isPrintingBt}
          className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:bg-slate-300 text-white font-extrabold rounded-xl shadow text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>{isPrintingBt ? "Menghubungkan Printer..." : "Cetak Struk (Thermal 58mm)"}</span>
        </button>

        <button
          type="button"
          onClick={onFinishTransaction}
          className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold rounded-xl shadow-sm text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Transaksi Baru Sekarang
            {autoCloseSeconds !== null && !isTimerPaused && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-slate-700 text-emerald-300 text-[10px] font-mono">
                {autoCloseSeconds}s
              </span>
            )}
          </span>
        </button>

        {/* Pengaturan Mini: Auto-Cetak, Jeda Hitung Mundur, dan Pair BT */}
        <div className="flex items-center justify-between pt-1 px-1 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            {autoCloseSeconds !== null && (
              <button
                type="button"
                onClick={onToggleTimerPaused}
                className="text-slate-500 hover:text-slate-800 underline font-medium transition cursor-pointer"
              >
                {isTimerPaused ? "▶ Lanjutkan Timer" : `⏸ Tahan (${autoCloseSeconds}s)`}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 cursor-pointer select-none font-medium hover:text-slate-700">
              <input
                type="checkbox"
                checked={autoPrintReceipt}
                onChange={onToggleAutoPrint}
                className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span>Auto-Cetak</span>
            </label>

            <button
              type="button"
              onClick={() => onPrintReceipt(true, false)}
              className="text-slate-500 hover:text-emerald-700 flex items-center gap-1 font-medium transition cursor-pointer"
              title="Hubungkan printer via Web Bluetooth (BLE)"
            >
              <Bluetooth className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>Pair BT</span>
            </button>

            {completedReceipt?.paymentMethod === "Cash" && (
              <button
                type="button"
                onClick={onTriggerCashDrawerOnly}
                className="text-amber-700 hover:text-amber-900 flex items-center gap-1 font-bold transition cursor-pointer"
                title="Kirim perintah buka laci kasir (ESC p) lewat printer thermal"
              >
                <Banknote className="w-3 h-3 shrink-0" />
                <span>Buka Laci</span>
              </button>
            )}

            {!isAndroidDevice() && (
              <button
                type="button"
                onClick={() => onPrintReceipt(false, true)}
                className="text-slate-500 hover:text-blue-700 flex items-center gap-1 font-medium transition cursor-pointer"
                title="Hubungkan printer Bluetooth Classic / USB lewat Port COM Windows (misal COM7)"
              >
                <Printer className="w-3 h-3 text-blue-600 shrink-0" />
                <span>Port COM</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
