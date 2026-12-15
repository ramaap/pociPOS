// Struk online (O4): ID order besar di atas, tanpa laci kasir/Diterima/Kembali/voucher walk-in. Potongan platform TIDAK pernah dicetak.
import { RECEIPT_LOGO_HEIGHT, RECEIPT_LOGO_RASTER_B64, RECEIPT_LOGO_WIDTH_BYTES } from "../receipt-logo";
import type { ReceiptData } from "../escpos-printer";
import type { LogoRaster } from "../online/platform-logo-raster";

export const isOnlineReceipt = (d: ReceiptData): d is ReceiptData & { online: NonNullable<ReceiptData["online"]> } =>
  d.paymentMethod === "Online" && !!d.online;

const W = 32;
const row = (l: string, r: string) => l + " ".repeat(Math.max(1, W - l.length - r.length)) + r;
const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const when = (ts: string) => {
  const d = new Date(ts);
  return `${d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" })} ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
};

export const onlineReceiptText = (d: ReceiptData & { online: NonNullable<ReceiptData["online"]> }): string => {
  const name = d.online.platformName.toUpperCase();
  const lines = [
    `#${d.online.orderId}`, "            Teh Poci            ", name, `PESANAN ONLINE - ${name}`,
    d.outletName.substring(0, W), d.outletAddress ? d.outletAddress.substring(0, W) : "",
    `No. Nota : ${d.orderId}`, `Waktu    : ${when(d.timestamp)}`, "-".repeat(W),
  ];
  d.items.forEach((i) => {
    lines.push(i.name.substring(0, W));
    if (i.notes) lines.push(` * Note: ${i.notes}`.substring(0, W));
    lines.push(row(` ${i.quantity}x @${i.price.toLocaleString("id-ID")}`, rp(i.subtotal)));
  });
  lines.push("=".repeat(W), row("TOTAL AKHIR", rp(d.totalAmount)), row("DIBAYAR VIA", name), row("STATUS", "LUNAS"));
  if (d.isOffline) lines.push(row("MODE", "[TERCATAT OFFLINE]"));
  lines.push("-".repeat(W), "  Terima Kasih Atas Kunjungan   ", "   Follow IG: @yatehpoci        ", "\n\n\n");
  return lines.filter(Boolean).join("\n");
};

/** Bytes struk online. platformLogo null -> nama platform bold ukuran 2x. */
export const onlineEscPosBytes = (
  d: ReceiptData & { online: NonNullable<ReceiptData["online"]> },
  platformLogo: LogoRaster | null
): Uint8Array => {
  const enc = new TextEncoder();
  const b: number[] = [];
  const t = (s: string) => b.push(...enc.encode(s));
  const name = d.online.platformName.toUpperCase();
  const dash = "-".repeat(W) + "\n";

  b.push(0x1b, 0x40, 0x1b, 0x61, 0x01); // ESC @, center. Tanpa drawer kick.
  b.push(0x1b, 0x45, 0x01, 0x1d, 0x21, 0x33); // bold, 4x
  t(`#${d.online.orderId}\n`);
  b.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00);

  if (typeof window !== "undefined") {
    try {
      const raw = window.atob(RECEIPT_LOGO_RASTER_B64);
      b.push(0x1d, 0x76, 0x30, 0x00, RECEIPT_LOGO_WIDTH_BYTES & 0xff, RECEIPT_LOGO_WIDTH_BYTES >> 8, RECEIPT_LOGO_HEIGHT & 0xff, RECEIPT_LOGO_HEIGHT >> 8);
      for (let i = 0; i < raw.length; i++) b.push(raw.charCodeAt(i));
      b.push(0x0a);
    } catch {}
  }
  if (platformLogo) {
    b.push(0x1d, 0x76, 0x30, 0x00, platformLogo.widthBytes & 0xff, platformLogo.widthBytes >> 8, platformLogo.height & 0xff, platformLogo.height >> 8, ...platformLogo.data, 0x0a);
  } else {
    b.push(0x1b, 0x45, 0x01, 0x1d, 0x21, 0x11);
    t(name + "\n");
    b.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00);
  }

  b.push(0x1b, 0x45, 0x01);
  t(`PESANAN ONLINE - ${name}\n`);
  b.push(0x1b, 0x45, 0x00);
  t(d.outletName + "\n");
  if (d.outletAddress) t(d.outletAddress + "\n");
  t(dash);
  b.push(0x1b, 0x61, 0x00);
  t(`Nota : ${d.orderId}\nWaktu: ${when(d.timestamp)}\n` + dash);
  d.items.forEach((i) => {
    t(`${i.name}\n`);
    if (i.notes) t(`  * Note: ${i.notes}\n`);
    t(row(` ${i.quantity}x @${i.price.toLocaleString("id-ID")}`, rp(i.subtotal)) + "\n");
  });
  t("=".repeat(W) + "\n");
  b.push(0x1b, 0x45, 0x01);
  t(row("TOTAL AKHIR", rp(d.totalAmount)) + "\n");
  b.push(0x1b, 0x45, 0x00);
  t(row("DIBAYAR VIA", name) + "\n" + row("STATUS", "LUNAS") + "\n");
  if (d.isOffline) t(row("CATATAN", "[OFFLINE SYNC]") + "\n");
  t(dash);
  b.push(0x1b, 0x61, 0x01);
  t("Terima Kasih Atas Kunjungan Anda!\nFollow IG: @yatehpoci\n");
  b.push(0x0a, 0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x41, 0x10); // feed + partial cut (sama dengan struk biasa)
  return new Uint8Array(b);
};
