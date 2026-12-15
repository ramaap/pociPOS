import { TrendingUp, Layers, Coffee, Store, Ticket, type LucideIcon } from "lucide-react";

export type AdminTabKey = "keuangan" | "stok" | "menu" | "kedai" | "pemasaran";
export type LegacyTab = "financial" | "stocks" | "outlets" | "master_menus" | "outlet_menus" | "vouchers" | "purchase_orders" | "social_media" | "settings" | "online";
export type OnlineKey = "platform" | "price" | "promo" | "packaging" | "orders";
export type FinanceModule = "forecast" | "cashflow" | "profitability" | "balancesheet" | "expenses" | "ledger" | "online";
export interface AdminView { key: string; label: string; legacyTab: LegacyTab | null; financeModule?: FinanceModule; onlineKey?: OnlineKey; enabled: boolean; }
export interface AdminNavTab { key: AdminTabKey; label: string; icon: LucideIcon; views: AdminView[]; }

// Views with legacyTab null are built in O2/O5; enabled:false keeps them hidden.
export const ADMIN_NAV: AdminNavTab[] = [
  { key: "keuangan", label: "Keuangan", icon: TrendingUp, views: [
    { key: "ringkasan", label: "Ringkasan", legacyTab: "financial", financeModule: "forecast", enabled: true },
    { key: "arus_kas", label: "Arus kas", legacyTab: "financial", financeModule: "cashflow", enabled: true },
    { key: "laba_hpp", label: "Laba & HPP", legacyTab: "financial", financeModule: "profitability", enabled: true },
    { key: "neraca", label: "Neraca", legacyTab: "financial", financeModule: "balancesheet", enabled: true },
    { key: "biaya", label: "Biaya", legacyTab: "financial", financeModule: "expenses", enabled: true },
    { key: "audit", label: "Audit transaksi", legacyTab: "financial", financeModule: "ledger", enabled: true },
    { key: "penjualan_online", label: "Penjualan online", legacyTab: "financial", financeModule: "online", enabled: true },
  ] },
  { key: "stok", label: "Stok", icon: Layers, views: [
    { key: "stok_closing", label: "Stok & closing", legacyTab: "stocks", enabled: true },
    { key: "po", label: "PO & prediksi", legacyTab: "purchase_orders", enabled: true },
  ] },
  { key: "menu", label: "Menu", icon: Coffee, views: [
    { key: "master_menu", label: "Master menu", legacyTab: "master_menus", enabled: true },
    { key: "menu_kedai", label: "Menu per kedai", legacyTab: "outlet_menus", enabled: true },
    { key: "harga_online", label: "Harga online", legacyTab: "online", onlineKey: "price", enabled: true },
    { key: "kemasan_online", label: "Kemasan online", legacyTab: "online", onlineKey: "packaging", enabled: true },
    { key: "batal_online", label: "Batalkan pesanan online", legacyTab: "online", onlineKey: "orders", enabled: true },
  ] },
  { key: "kedai", label: "Kedai", icon: Store, views: [
    { key: "cabang", label: "Cabang kedai", legacyTab: "outlets", enabled: true },
    { key: "platform_online", label: "Platform online", legacyTab: "online", onlineKey: "platform", enabled: true },
    { key: "pengaturan", label: "Pengaturan", legacyTab: "settings", enabled: true },
  ] },
  { key: "pemasaran", label: "Pemasaran", icon: Ticket, views: [
    { key: "voucher", label: "Voucher & promo kedai", legacyTab: "vouchers", enabled: true },
    { key: "promo_online", label: "Promo online", legacyTab: "online", onlineKey: "promo", enabled: true },
    { key: "sosmed", label: "Konten sosmed", legacyTab: "social_media", enabled: true },
  ] },
];

export function findViewByLegacy(tab: LegacyTab, fm?: FinanceModule, ok?: OnlineKey): { tab: AdminTabKey; view: AdminView } {
  for (const t of ADMIN_NAV) {
    const view = t.views.find((v) => v.legacyTab === tab && (tab !== "financial" || v.financeModule === (fm ?? "forecast")) && (tab !== "online" || v.onlineKey === ok));
    if (view) return { tab: t.key, view };
  }
  return { tab: "keuangan", view: ADMIN_NAV[0].views[0] };
}
