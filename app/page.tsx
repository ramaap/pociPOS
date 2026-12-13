"use client";

import React, { useState, useEffect, useTransition, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { isClosedOn, parseClosedDays } from "@/lib/closed-days";
import { ProductGrid } from "@/app/components/pos/ProductGrid";
import { CartPanel } from "@/app/components/pos/CartPanel";
import { StockAlertBanners } from "@/app/components/pos/StockAlertBanners";
import { PosHeader, PosStatusStrip } from "@/app/components/pos/PosHeader";
import type { ProductAvailability } from "@/app/components/pos/types";

const ExpenseModal = dynamic(() => import("@/app/components/pos/ExpenseModal"), { ssr: false });
const OpeningShiftModal = dynamic(() => import("@/app/components/pos/OpeningShiftModal"), { ssr: false });
const BrewPremixModal = dynamic(() => import("@/app/components/pos/BrewPremixModal"), { ssr: false });
const SugarSopModal = dynamic(() => import("@/app/components/pos/SugarSopModal"), { ssr: false });
const LocalHistoryModal = dynamic(() => import("@/app/components/pos/LocalHistoryModal"), { ssr: false });
const ReceiptPreviewModal = dynamic(() => import("@/app/components/pos/ReceiptPreviewModal"), { ssr: false });
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Banknote,
  Wifi,
  WifiOff,
  RefreshCw,
  ClipboardList,
  ShieldAlert,
  CheckCircle2,
  Layers,
  Sparkles,
  Droplets,
  Search,
  Store,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Lock,
  Printer,
  Bluetooth,
  FileText,
  X,
  Receipt,
  Flame,
  Coins,
  Target,
  Trophy,
  Dices,
  Smile,
  TrendingUp,
  Sunrise,
  AlertTriangle,
  AlertCircle,
  Delete,
  ShieldCheck,
  KeyRound,
  Sliders,
  Download,
  Smartphone,
} from "lucide-react";
import {
  getPendingTransactions,
  saveOfflineTransaction,
  syncPendingTransactions,
  removePendingTransaction,
} from "@/lib/offline-sync";
import {
  ReceiptData,
  bluetoothPrinter,
  serialPrinter,
  encodeReceiptBase64,
  encodeCashDrawerKickBase64,
  isAndroidDevice,
  printReceiptViaRawBT,
  openCashDrawerViaRawBT,
  printReceiptViaBrowser,
} from "@/lib/escpos-printer";

interface Outlet {
  id: string;
  code: string;
  name: string;
  address?: string;
  target_cups?: number;
  initial_cash?: number;
  closedDays?: string;
  shift_status?: "open" | "closed";
  last_opened_at?: string;
  last_closed_at?: string;
}

interface BOMRecipe {
  quantity: number;
  raw_material: {
    id: string;
    name: string;
    unit: string;
  };
}

interface Product {
  id: string;
  name: string;
  price: number;
  active_status: boolean;
  total_sold?: number;
  is_available?: boolean;
  outletProducts?: { is_available: boolean; outlet_id?: string }[];
  recipes: BOMRecipe[];
}

export interface SugarBreakdown {
  normal: number;
  less: number;
  tawar: number;
}

interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  sugarLevel: "normal" | "less" | "tawar";
  sugarBreakdown?: SugarBreakdown;
  notes?: string;
  isPromoFree?: boolean;
  isPromoVoucher?: boolean;
  isRedeemedVoucher?: boolean;
  voucherCode?: string;
  voucherExpiresAt?: string;
}

interface RawMaterialStock {
  id: string;
  name: string;
  unit: string;
  current_stock: number;
}

interface FlavorMeta {
  baseName: string;
  category: "original" | "milky" | "fruity" | "topping";
  circleBg: string;
  badgeBg: string;
  badgeText: string;
  icon: string;
  imageUrl?: string;
  isNew?: boolean;
}

const FLAVOR_METAS: Record<string, FlavorMeta> = {
  "Jasmine Poci Iced Tea": { baseName: "Jasmine Poci Iced Tea", category: "original", circleBg: "bg-emerald-600", badgeBg: "bg-emerald-100", badgeText: "text-emerald-800", icon: "🍃", imageUrl: "/images/products/jasmine.jpg" },
  "Vanilla Poci Iced Tea": { baseName: "Vanilla Poci Iced Tea", category: "original", circleBg: "bg-pink-700", badgeBg: "bg-pink-100", badgeText: "text-pink-800", icon: "🌼", imageUrl: "/images/products/milk_tea.jpg" },
  "Thai Iced Tea": { baseName: "Thai Iced Tea", category: "milky", circleBg: "bg-orange-600", badgeBg: "bg-orange-100", badgeText: "text-orange-800", icon: "🧋", imageUrl: "/images/products/thai_tea.jpg" },
  "Milk Iced Tea": { baseName: "Milk Iced Tea", category: "milky", circleBg: "bg-amber-500", badgeBg: "bg-amber-100", badgeText: "text-amber-900", icon: "🥛", imageUrl: "/images/products/milk_tea.jpg" },
  "Chocolate Iced Tea": { baseName: "Chocolate Iced Tea", category: "milky", circleBg: "bg-amber-950", badgeBg: "bg-stone-200", badgeText: "text-stone-900", icon: "🍫", imageUrl: "/images/products/chocolate.jpg" },
  "Lychee Iced Tea": { baseName: "Lychee Iced Tea", category: "fruity", circleBg: "bg-pink-500", badgeBg: "bg-pink-100", badgeText: "text-pink-800", icon: "🍒", imageUrl: "/images/products/lychee.jpg" },
  "Cappuccino Iced Tea": { baseName: "Cappuccino Iced Tea", category: "milky", circleBg: "bg-amber-800", badgeBg: "bg-amber-100", badgeText: "text-amber-900", icon: "☕", imageUrl: "/images/products/cappuccino.jpg" },
  "Guava Iced Tea": { baseName: "Guava Iced Tea", category: "fruity", circleBg: "bg-rose-500", badgeBg: "bg-rose-100", badgeText: "text-rose-800", icon: "🍈", imageUrl: "/images/products/lychee.jpg" },
  "Mango Iced Tea": { baseName: "Mango Iced Tea", category: "fruity", circleBg: "bg-emerald-500", badgeBg: "bg-amber-100", badgeText: "text-amber-900", icon: "🥭", imageUrl: "/images/products/mango.jpg" },
  "Blackcurrant Iced Tea": { baseName: "Blackcurrant Iced Tea", category: "fruity", circleBg: "bg-indigo-600", badgeBg: "bg-indigo-100", badgeText: "text-indigo-900", icon: "🍇", imageUrl: "/images/products/blackcurrant.jpg" },
  "Apple Iced Tea": { baseName: "Apple Iced Tea", category: "fruity", circleBg: "bg-red-600", badgeBg: "bg-red-100", badgeText: "text-red-900", icon: "🍎", imageUrl: "/images/products/apple.jpg" },
  "Orange Iced Tea": { baseName: "Orange Iced Tea", category: "fruity", circleBg: "bg-orange-500", badgeBg: "bg-orange-100", badgeText: "text-orange-900", icon: "🍊", imageUrl: "/images/products/orange.jpg" },
  "Lemon Honey Iced Tea": { baseName: "Lemon Honey Iced Tea", category: "fruity", circleBg: "bg-yellow-500", badgeBg: "bg-yellow-100", badgeText: "text-yellow-900", icon: "🍋", imageUrl: "/images/products/lemon_honey.jpg" },
  // 5 Varian Baru Vendor Resmi Es Teh Poci
  "Matcha Iced Tea": { baseName: "Matcha Iced Tea", category: "milky", circleBg: "bg-emerald-700", badgeBg: "bg-emerald-100", badgeText: "text-emerald-900", icon: "🍵", imageUrl: "/images/products/matcha.jpg" },
  "Matcha Latte": { baseName: "Matcha Latte", category: "milky", circleBg: "bg-emerald-700", badgeBg: "bg-emerald-100", badgeText: "text-emerald-900", icon: "🍵", imageUrl: "/images/products/matcha.jpg" },
  "Matcha Latte Iced Tea": { baseName: "Matcha Latte Iced Tea", category: "milky", circleBg: "bg-emerald-700", badgeBg: "bg-emerald-100", badgeText: "text-emerald-900", icon: "🍵", imageUrl: "/images/products/matcha.jpg" },
  "Aren Latte Iced Tea": { baseName: "Aren Latte Iced Tea", category: "milky", circleBg: "bg-amber-800", badgeBg: "bg-amber-100", badgeText: "text-amber-900", icon: "☕", imageUrl: "/images/products/aren_latte.jpg" },
  "Coconut Latte Iced Tea": { baseName: "Coconut Latte Iced Tea", category: "milky", circleBg: "bg-teal-700", badgeBg: "bg-teal-100", badgeText: "text-teal-900", icon: "🥥", imageUrl: "/images/products/coconut_latte.jpg" },
  "Teh Tarik Gula Aren": { baseName: "Teh Tarik Gula Aren", category: "milky", circleBg: "bg-amber-900", badgeBg: "bg-amber-100", badgeText: "text-amber-950", icon: "🧋", imageUrl: "/images/products/teh_tarik_gula_aren.jpg" },
  "Teh Krampul Selasih": { baseName: "Teh Krampul Selasih", category: "fruity", circleBg: "bg-lime-600", badgeBg: "bg-lime-100", badgeText: "text-lime-900", icon: "🍹", imageUrl: "/images/products/teh_krampul_selasih.jpg" },
};

export default function PosTerminalPage() {
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [selectedOutletId, setSelectedOutletId] = useState<string>("");

  const [products, setProducts] = useState<Product[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterialStock[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncErrorMessage, setSyncErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMobileOperasionalOpen, setIsMobileOperasionalOpen] = useState<boolean>(false);

  // Target & Realisasi Penjualan Cup Harian
  const [todayCupsSold, setTodayCupsSold] = useState<number>(0);
  // Uang Cash (Tunai) Masuk dari Penjualan Hari Ini
  const [todayCashIn, setTodayCashIn] = useState<number>(0);
  const [isLocalHistoryOpen, setIsLocalHistoryOpen] = useState<boolean>(false);

  interface LocalSaleRecord {
    orderId: string;
    offlineId: string;
    timestamp: string;
    items: Array<{ name: string; quantity: number; price: number; subtotal: number }>;
    totalAmount: number;
    paymentMethod: "Cash" | "QRIS";
  }

  const getLocalSaleHistory = (outletId: string): LocalSaleRecord[] => {
    if (typeof window === "undefined" || !outletId) return [];
    try {
      const raw = localStorage.getItem(`poci_local_sales_history_${outletId}`);
      if (!raw) return [];
      const parsed: LocalSaleRecord[] = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveLocalSaleHistory = (outletId: string, record: LocalSaleRecord) => {
    if (typeof window === "undefined" || !outletId) return;
    try {
      const existing = getLocalSaleHistory(outletId).filter((r) => r.offlineId !== record.offlineId);
      const updated = [record, ...existing].slice(0, 200);
      localStorage.setItem(`poci_local_sales_history_${outletId}`, JSON.stringify(updated));
    } catch {}
  };

  // Pantun Semangat Gemini AI (Update Otomatis Tiap 15 Menit)
  const [pantunText, setPantunText] = useState<string>("");
  const [isPantunLoading, setIsPantunLoading] = useState<boolean>(false);
  const [isPantunCollapsed, setIsPantunCollapsed] = useState<boolean>(false);

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [stockAlertMessage, setStockAlertMessage] = useState<string | null>(null);

  // Kode Diskon & Promo (Beli 2 Varian Rasa Gratis 1 Ori Jumbo)
  const [promoCodeInput, setPromoCodeInput] = useState<string>("");
  const [isPromoApplied, setIsPromoApplied] = useState<boolean>(false);
  const [promoMessage, setPromoMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [redeemedVoucherCode, setRedeemedVoucherCode] = useState<string | null>(null);

  // Kampanye Promo Beli 2 Gratis 1 (Diatur Waktu & Status Terbatas oleh Admin)
  const [promoCampaign, setPromoCampaign] = useState<{
    id?: string;
    name?: string;
    is_active?: boolean;
    start_at?: string | null;
    end_at?: string | null;
    min_flavored_qty?: number;
    free_product_name?: string;
    target_outlet_id?: string | null;
    isCurrentlyActive?: boolean;
    status?: "active" | "scheduled" | "expired" | "inactive" | "outlet_not_targeted";
  }>({
    is_active: true,
    isCurrentlyActive: true,
    status: "active",
    min_flavored_qty: 2,
    free_product_name: "Jasmine Poci Iced Tea (Jumbo)",
  });

  // Kampanye Promo Beli Fruit Tea Tebus Murah Es Teh Jumbo Rp 4.000
  const [fruitTebusPromo, setFruitTebusPromo] = useState<{
    isCurrentlyActive?: boolean;
    status?: string;
  }>({
    isCurrentlyActive: true,
    status: "active",
  });

  const [isSimulationMode, setIsSimulationMode] = useState<boolean>(false);
  const [showSimulationButton, setShowSimulationButton] = useState<boolean>(false);
  const [isLiteMode, setIsLiteMode] = useState<boolean>(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("poci_lite_mode");
      if (saved === "false") {
        setIsLiteMode(false);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  const toggleLiteMode = () => {
    setIsLiteMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("poci_lite_mode", next ? "true" : "false");
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
      return next;
    });
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("simulasi") === "1") {
        setShowSimulationButton(true);
      }
    }
  }, []);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<"QRIS" | "Cash">("QRIS");
  const [cashReceivedInput, setCashReceivedInput] = useState<string>("");
  const [isProcessing, startTransition] = useTransition();
  const [checkoutSuccess, setCheckoutSuccess] = useState<boolean>(false);
  const [lastDeductions, setLastDeductions] = useState<any[]>([]);

  // Thermal Receipt Printing State
  const [completedReceipt, setCompletedReceipt] = useState<ReceiptData | null>(null);
  const [isPrintingBt, setIsPrintingBt] = useState<boolean>(false);
  const [printStatusMessage, setPrintStatusMessage] = useState<{
    text: string;
    type: "success" | "warning" | "error";
  } | null>(null);

  // Auto-Print & Auto-Close Timer State (default false agar desktop tanpa printer tidak memblokir UI)
  const [autoPrintReceipt, setAutoPrintReceipt] = useState<boolean>(false);
  const [autoCloseSeconds, setAutoCloseSeconds] = useState<number | null>(null);
  const [isTimerPaused, setIsTimerPaused] = useState<boolean>(false);
  const [orderPrepOverlayReceipt, setOrderPrepOverlayReceipt] = useState<ReceiptData | null>(null);

  // Helper untuk menyimpan/membersihkan landing page racikan pesanan ke storage agar tahan crash WebView
  const updateOrderPrepOverlay = (receipt: ReceiptData | null) => {
    setOrderPrepOverlayReceipt(receipt);
    try {
      if (receipt) {
        localStorage.setItem("poci_order_prep_overlay", JSON.stringify(receipt));
      } else {
        localStorage.removeItem("poci_order_prep_overlay");
      }
    } catch {}
  };

  // Restore orderPrepOverlay dari localStorage saat page reload / restart dari crash & registrasi Service Worker offline cache
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    try {
      const savedOverlay = localStorage.getItem("poci_order_prep_overlay");
      if (savedOverlay) {
        const parsed = JSON.parse(savedOverlay);
        if (parsed && parsed.orderId) {
          setOrderPrepOverlayReceipt(parsed);
        }
      }
    } catch {}
  }, []);

  // Draft Cart persistence per outlet
  const isInitialCartLoadRef = useRef(false);

  useEffect(() => {
    if (!selectedOutletId) return;
    try {
      const saved = localStorage.getItem(`poci_draft_cart_${selectedOutletId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCart(parsed);
        }
      }
    } catch {}
    isInitialCartLoadRef.current = true;
  }, [selectedOutletId]);

  useEffect(() => {
    if (!selectedOutletId || !isInitialCartLoadRef.current) return;
    try {
      if (cart.length > 0) {
        localStorage.setItem(`poci_draft_cart_${selectedOutletId}`, JSON.stringify(cart));
      } else {
        localStorage.removeItem(`poci_draft_cart_${selectedOutletId}`);
      }
    } catch {}
  }, [cart, selectedOutletId]);

  useEffect(() => {
    setIsPantunCollapsed(localStorage.getItem("poci_pantun_collapsed") === "true");
    const savedAutoPrint = localStorage.getItem("poci_autoprint_receipt");
    if (savedAutoPrint !== null) {
      setAutoPrintReceipt(savedAutoPrint === "true");
    } else {
      setAutoPrintReceipt(isAndroidDevice());
    }
  }, []);

  const toggleAutoPrint = () => {
    setAutoPrintReceipt((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("poci_autoprint_receipt", String(next));
      }
      return next;
    });
  };

  // ================= RE-BREWING & DISPENSER TEH (WATER BARREL 8L) STATE =================
  const [isBrewAlertDismissed, setIsBrewAlertDismissed] = useState<boolean>(false);
  const [isBrewModalOpen, setIsBrewModalOpen] = useState<boolean>(false);
  const [brewSuccessToast, setBrewSuccessToast] = useState<string | null>(null);

  // Notifikasi nada lembut (chime) menggunakan Web Audio API tanpa perlu file eksternal
  const playBrewAlertChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.45);
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 600);
    } catch {}
  };

  // Helper kalkulasi penggunaan cairan teh per cup: Reguler = 180 ml, Jumbo = 200 ml, Topping = 0 ml
  // Catatan: Item bertanda isPromoVoucher tidak memotong cairan teh saat ini karena dicetak jadi voucher klaim nanti.
  const isNonTeaBeverage = (name: string) => {
    const pName = name.toLowerCase();
    return (
      pName.includes("topping") ||
      pName.includes("aren latte") ||
      pName.includes("coconut latte") ||
      pName.includes("kopi") ||
      pName.includes("coffee")
    );
  };

  // Aturan jenis premix sama dengan /api/checkout: non-teh -> null, nama "jasmine" -> jasmine, sisanya vanilla
  type PremixType = "jasmine" | "vanilla";
  const getPremixType = (name: string): PremixType | null =>
    isNonTeaBeverage(name) ? null : name.toLowerCase().includes("jasmine") ? "jasmine" : "vanilla";

  const premixMlPerCup = (name: string) => (name.toLowerCase().includes("reguler") ? 180 : 200);

  const calculateCartPremixMl = (items: CartItem[], type: PremixType) =>
    items.reduce(
      (sum, item) =>
        item.isPromoVoucher || getPremixType(item.product.name) !== type
          ? sum
          : sum + premixMlPerCup(item.product.name) * item.quantity,
      0
    );

  // Baris stok premix kedai (tidak ada baris = tidak ada gate untuk jenis tsb)
  const getPremixMaterial = (type: PremixType) =>
    rawMaterials.find((m) => m.name.toLowerCase().includes("larutan premix " + type));

  // Potong premix di layar saat transaksi selesai (online: loadData() lalu menimpa dengan nilai server)
  const deductPremixForCart = (cartItems: CartItem[]) => {
    const used = {
      jasmine: calculateCartPremixMl(cartItems, "jasmine"),
      vanilla: calculateCartPremixMl(cartItems, "vanilla"),
    };
    if (used.jasmine + used.vanilla <= 0 || !selectedOutletId) return;
    setRawMaterials((prev) => {
      const next = prev.map((m) => {
        const n = m.name.toLowerCase();
        const ml = n.includes("larutan premix jasmine") ? used.jasmine : n.includes("larutan premix vanilla") ? used.vanilla : 0;
        return ml > 0 ? { ...m, current_stock: Math.max(0, m.current_stock - ml) } : m;
      });
      localStorage.setItem("cached_poci_materials_" + selectedOutletId, JSON.stringify(next));
      return next;
    });
  };

  const [brewTeaType, setBrewTeaType] = useState<"jasmine" | "vanilla">("jasmine");
  const [isBrewingTea, setIsBrewingTea] = useState<boolean>(false);

  // Handler isi ulang / reset batch seduhan (default 8.000 ml = 8 Liter -> potong 4 sachet Teh Jumbo)
  const handleRefillBrewBatch = async (addedBrewMl: number) => {
    let deductInfo = "";

    if (addedBrewMl > 0 && selectedOutletId) {
      setIsBrewingTea(true);
      try {
        const res = await fetch("/api/tea-brew", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            outletId: selectedOutletId,
            teaType: brewTeaType,
            brewMl: addedBrewMl,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setRawMaterials((prev) =>
            prev.map((m) =>
              m.id === data.rawMaterialId ? { ...m, current_stock: data.remainingSachets } : m
            )
          );
          // Premix +addedBrewMl di layar; baris baru (di-upsert API) -> ambil ulang dari server
          const premixMat = getPremixMaterial(brewTeaType);
          if (premixMat) {
            setRawMaterials((prev) =>
              prev.map((m) => (m.id === premixMat.id ? { ...m, current_stock: m.current_stock + addedBrewMl } : m))
            );
          } else {
            loadData(selectedOutletId);
          }
          deductInfo = ` (Potong -${data.sachetsDeducted} sachet ${data.rawMaterialName}, sisa: ${data.remainingSachets} sachet)`;
        }
      } catch (err) {
        console.error("Gagal memotong stok sachet teh:", err);
      } finally {
        setIsBrewingTea(false);
      }
    }

    setIsBrewAlertDismissed(false);
    setIsBrewModalOpen(false);
    setBrewSuccessToast(
      `✅ +${(addedBrewMl / 1000).toFixed(1)}L premix ${brewTeaType === "vanilla" ? "Vanilla" : "Jasmine"} siap disajikan!${deductInfo}`
    );
    setTimeout(() => setBrewSuccessToast(null), 5000);
  };

  // ================= RE-BREWING & STOK GULA CAIR (SIMPLE SYRUP) STATE =================
  const [isSugarAlertDismissed, setIsSugarAlertDismissed] = useState<boolean>(false);
  const [isSugarModalOpen, setIsSugarModalOpen] = useState<boolean>(false);
  const [customSugarInput, setCustomSugarInput] = useState<string>("1000");
  const [sugarSuccessToast, setSugarSuccessToast] = useState<string | null>(null);
  const [isSugarRefilling, setIsSugarRefilling] = useState<boolean>(false);

  // Modal Konfirmasi Masak Gula (+1L dsb) & Audit Log
  const [isSugarConfirmModalOpen, setIsSugarConfirmModalOpen] = useState<boolean>(false);
  const [sugarRefillPendingAmount, setSugarRefillPendingAmount] = useState<number>(1000);
  const [sugarRefillNotes, setSugarRefillNotes] = useState<string>("");

  const promptSugarRefillConfirm = (amount: number) => {
    setSugarRefillPendingAmount(amount);
    setSugarRefillNotes("");
    setIsSugarConfirmModalOpen(true);
  };

  // Modal Konfirmasi Selesai Brew Teh (8L)
  const [isBrewConfirmModalOpen, setIsBrewConfirmModalOpen] = useState<boolean>(false);

  // Penguncian Outlet Per Perangkat & Modal PIN Admin
  const [isOutletPinModalOpen, setIsOutletPinModalOpen] = useState<boolean>(false);
  const [outletPinInput, setOutletPinInput] = useState<string>("");
  const [outletPinError, setOutletPinError] = useState<string | null>(null);
  const [isOutletPinVerified, setIsOutletPinVerified] = useState<boolean>(false);
  const [tempSwitchOutletId, setTempSwitchOutletId] = useState<string>("");

  const handleVerifyOutletPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setOutletPinError(null);
    try {
      const res = await fetch("/api/admin/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", pin: outletPinInput }),
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        setIsOutletPinVerified(true);
      } else {
        setOutletPinError(data.error || "PIN Admin salah.");
      }
    } catch {
      setOutletPinError("Gagal memverifikasi PIN Admin.");
    }
  };

  const handleApplyLockedOutletSwitch = () => {
    if (tempSwitchOutletId && tempSwitchOutletId !== selectedOutletId) {
      localStorage.setItem("poci_locked_outlet_id", tempSwitchOutletId);
      handleOutletChange(tempSwitchOutletId);
    }
    setIsOutletPinModalOpen(false);
    setIsOutletPinVerified(false);
    setOutletPinInput("");
  };

  const handleRefillSugarBatch = async (amount = 1000, notes?: string) => {
    if (!selectedOutletId) return;
    setIsSugarRefilling(true);
    try {
      const res = await fetch("/api/sugar-refill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outletId: selectedOutletId,
          addedMl: amount,
          type: "brew",
          notes: notes || `Selesai masak sirup gula di kedai (+${amount} ml)`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRawMaterials((prev) =>
          prev.map((m) => {
            if (m.id === data.rawMaterialId) {
              return { ...m, current_stock: data.current_stock };
            }
            if (
              data.gulaPasirRemaining !== undefined &&
              (m.name.toLowerCase().includes("gula pasir") || m.id === data.gulaPasirRawMaterialId)
            ) {
              return { ...m, current_stock: data.gulaPasirRemaining };
            }
            return m;
          })
        );
        setIsSugarAlertDismissed(false);
        setIsSugarModalOpen(false);
        setSugarSuccessToast(
          `✅ Cairan gula berhasil diisi ulang: +${(amount / 1000).toFixed(1)}L (${amount.toLocaleString("id-ID")} ml). ${
            data.gulaPasirDeducted ? `Stok Gula Pasir terpotong -${(data.gulaPasirDeducted / 1000).toFixed(1)} kg. ` : ""
          }Total stok sirup: ${(data.current_stock / 1000).toFixed(2)}L (~${Math.floor(data.current_stock / 40)} cup Jumbo)!`
        );
        setTimeout(() => setSugarSuccessToast(null), 5000);
      } else {
        alert(data.error || "Gagal mengisi ulang stok gula.");
      }
    } catch (err) {
      console.error("Gagal refill gula:", err);
      alert("Terjadi kesalahan koneksi saat refill gula.");
    } finally {
      setIsSugarRefilling(false);
    }
  };

  const handleSetSugarStock = async (exactMl: number) => {
    if (!selectedOutletId) return;
    setIsSugarRefilling(true);
    try {
      const res = await fetch("/api/sugar-refill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outletId: selectedOutletId,
          setMl: exactMl,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRawMaterials((prev) =>
          prev.map((m) =>
            m.id === data.rawMaterialId ? { ...m, current_stock: data.current_stock } : m
          )
        );
        setIsSugarAlertDismissed(false);
        setIsSugarModalOpen(false);
        setSugarSuccessToast(
          `✅ Stok cairan gula diatur: ${(data.current_stock / 1000).toFixed(2)}L (${data.current_stock.toLocaleString("id-ID")} ml, ~${Math.floor(data.current_stock / 40)} cup Jumbo)!`
        );
        setTimeout(() => setSugarSuccessToast(null), 5000);
      } else {
        alert(data.error || "Gagal menyimpan stok gula.");
      }
    } catch (err) {
      console.error("Gagal set stok gula:", err);
      alert("Terjadi kesalahan koneksi.");
    } finally {
      setIsSugarRefilling(false);
    }
  };

  // Mobile / Tablet Bottom Bar Cart & Drawer State
  const [isMobileCartOpen, setIsMobileCartOpen] = useState<boolean>(false);
  const [splitSugarItemIds, setSplitSugarItemIds] = useState<Set<string>>(new Set());

  // Helper Pemformatan Angka Titik & Keypad Numerik Kasir Tunai
  const formatNumberWithDots = (val: number | string) => {
    const digits = String(val).replace(/\D/g, "");
    if (!digits) return "";
    return Number(digits).toLocaleString("id-ID");
  };

  const getCashReceivedNum = (val: string) => {
    return Number(val.replace(/\D/g, "")) || 0;
  };

  const handleNumpadDigit = (digit: string) => {
    setCashReceivedInput((prev) => {
      const rawDigits = prev.replace(/\D/g, "");
      if (digit === "000") {
        if (!rawDigits || rawDigits === "0") return "";
        return formatNumberWithDots(rawDigits + "000");
      }
      if (rawDigits === "0" || !rawDigits) {
        return formatNumberWithDots(digit);
      }
      const next = rawDigits + digit;
      if (next.length > 9) return prev;
      return formatNumberWithDots(next);
    });
  };

  const handleNumpadBackspace = () => {
    setCashReceivedInput((prev) => {
      const rawDigits = prev.replace(/\D/g, "");
      if (rawDigits.length <= 1) return "";
      return formatNumberWithDots(rawDigits.slice(0, -1));
    });
  };

  const handleNumpadClear = () => {
    setCashReceivedInput("");
  };

  const fetchPantun = async (forceRefresh = false) => {
    setIsPantunLoading(true);
    try {
      const activeOutlet = outlets.find((o) => o.id === selectedOutletId) || outlets[0];
      const outletName = activeOutlet?.name || "Kedai Teh Poci";
      const target = activeOutlet?.target_cups || 100;
      const sold = todayCupsSold || 0;
      const url = `/api/gemini/pantun?outletName=${encodeURIComponent(outletName)}&target=${target}&sold=${sold}${
        forceRefresh ? "&refresh=true" : ""
      }`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.pantun) {
          setPantunText(json.pantun);
          if (selectedOutletId) {
            localStorage.setItem("cached_poci_pantun_" + selectedOutletId, json.pantun);
          }
        }
      }
    } catch (err) {
      console.error("Gagal mengambil pantun Gemini:", err);
    } finally {
      setIsPantunLoading(false);
    }
  };

  useEffect(() => {
    if (selectedOutletId) {
      try {
        const cached = localStorage.getItem("cached_poci_pantun_" + selectedOutletId);
        if (cached) setPantunText(cached);
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
      if (!isLiteMode) {
        fetchPantun();
      }

      setIsBrewAlertDismissed(false);
    }

    if (isLiteMode) {
      return;
    }

    // Auto-update pantun berima setiap 15 menit sekali (15 * 60 * 1000 ms)
    const timer = setInterval(() => {
      fetchPantun();
    }, 15 * 60 * 1000);

    return () => clearInterval(timer);
  }, [selectedOutletId, isLiteMode]);

  // ================= OPENING KEDAI / BUKA SHIFT STATE =================
  const [isOpeningModalOpen, setIsOpeningModalOpen] = useState<boolean>(false);
  const [openingCashFloat, setOpeningCashFloat] = useState<number>(0);
  const [openingStockValues, setOpeningStockValues] = useState<Record<string, number>>({});
  const [openingAddedSugarMl, setOpeningAddedSugarMl] = useState<number>(0);
  const [openingBroughtJasmineMl, setOpeningBroughtJasmineMl] = useState<number>(0);
  const [openingBroughtVanillaMl, setOpeningBroughtVanillaMl] = useState<number>(0);
  const [openingDeductMasterJasmineSachet, setOpeningDeductMasterJasmineSachet] = useState<number>(0);
  const [openingDeductMasterVanillaSachet, setOpeningDeductMasterVanillaSachet] = useState<number>(0);
  const [openingLoading, setOpeningLoading] = useState<boolean>(false);
  const [openingMessage, setOpeningMessage] = useState<string | null>(null);
  const [closedDayPin, setClosedDayPin] = useState<string>("");
  const [needClosedDayPin, setNeedClosedDayPin] = useState<boolean>(false);

  const openOpeningModal = (targetOutletId?: string) => {
    const activeId = targetOutletId || selectedOutletId;
    const currentOutlet = outlets.find((o) => o.id === activeId);
    setOpeningCashFloat(currentOutlet?.initial_cash || 0);
    setOpeningAddedSugarMl(0);
    setOpeningBroughtJasmineMl(0);
    setOpeningBroughtVanillaMl(0);
    setOpeningDeductMasterJasmineSachet(0);
    setOpeningDeductMasterVanillaSachet(0);

    const initialStocks: Record<string, number> = {};
    rawMaterials.forEach((rm) => {
      const lower = rm.name.toLowerCase();
      if (lower.includes("kantong teh") || lower.includes("krampul selasih")) return;
      initialStocks[rm.id] = rm.current_stock || 0;
    });
    setOpeningStockValues(initialStocks);
    setOpeningMessage(null);
    setClosedDayPin("");
    setNeedClosedDayPin(false);
    setIsOpeningModalOpen(true);
  };

  const handleSaveOpening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOutletId) return;

    const cashNum = Number(openingCashFloat);
    if (isNaN(cashNum) || cashNum < 0) {
      setOpeningMessage("❌ Nominal uang cash yang dibawa harus berupa angka 0 atau lebih.");
      return;
    }

    setOpeningLoading(true);
    setOpeningMessage(null);

    try {
      const stocksPayload = Object.entries(openingStockValues).map(([raw_material_id, current_stock]) => ({
        raw_material_id,
        current_stock: Number(current_stock) || 0,
      }));

      const res = await fetch("/api/opening", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outlet_id: selectedOutletId,
          cash_float: cashNum,
          stocks: stocksPayload,
          added_sugar_brought_ml: Number(openingAddedSugarMl) || 0,
          added_jasmine_tea_ml: Number(openingBroughtJasmineMl) || 0,
          added_vanilla_tea_ml: Number(openingBroughtVanillaMl) || 0,
          deduct_master_jasmine_sachet: Number(openingDeductMasterJasmineSachet) || 0,
          deduct_master_vanilla_sachet: Number(openingDeductMasterVanillaSachet) || 0,
          ...(closedDayPin ? { owner_pin: closedDayPin } : {}),
        }),
      });

      const resJson = await res.json();
      if (res.ok) {
        try {
          localStorage.removeItem(`poci_local_sales_history_${selectedOutletId}`);
        } catch {}
        setOpeningMessage("✅ " + resJson.message);
        loadData(selectedOutletId);
        try {
          localStorage.setItem("poci_sync_event", String(Date.now()));
          const ch = new BroadcastChannel("poci_pos_sync");
          ch.postMessage({ type: "SHIFT_OPENING_COMPLETED", timestamp: Date.now() });
          ch.close();
        } catch {}
        setTimeout(() => {
          setIsOpeningModalOpen(false);
          setOpeningMessage(null);
        }, 1200);
      } else {
        if (resJson.code === "OUTLET_CLOSED_TODAY" && (res.status === 403 || res.status === 401)) {
          setNeedClosedDayPin(true);
          setClosedDayPin("");
        }
        setOpeningMessage("❌ " + (resJson.error || "Gagal membuka shift kedai"));
      }
    } catch {
      setOpeningMessage("❌ Terjadi gangguan jaringan.");
    } finally {
      setOpeningLoading(false);
    }
  };

  // ================= EXPENSE / PENGELUARAN KASIR STATE =================
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState<boolean>(false);
  const [expenseCategory, setExpenseCategory] = useState<string>("es_batu");
  const [expenseDescription, setExpenseDescription] = useState<string>("Beli Es Batu Kristal");
  const [expenseAmount, setExpenseAmount] = useState<string>("");
  const [expenseLoading, setExpenseLoading] = useState<boolean>(false);
  const [expenseMessage, setExpenseMessage] = useState<string | null>(null);
  const [todayExpenses, setTodayExpenses] = useState<any[]>([]);
  const [todayExpenseTotal, setTodayExpenseTotal] = useState<number>(0);

  const loadTodayExpenses = async (outletId = selectedOutletId) => {
    if (!outletId) return;
    try {
      const res = await fetch(`/api/expenses?outletId=${outletId}&period=today`);
      if (res.ok) {
        const json = await res.json();
        setTodayExpenses(json.expenses || []);
        const total = json.totalAmount || 0;
        setTodayExpenseTotal(total);
        localStorage.setItem("cached_poci_today_expense_" + outletId, String(total));
      }
    } catch (err) {
      console.error("Gagal memuat pengeluaran hari ini", err);
      const cached = localStorage.getItem("cached_poci_today_expense_" + outletId);
      if (cached) setTodayExpenseTotal(Number(cached) || 0);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseDescription.trim()) {
      setExpenseMessage("Deskripsi pengeluaran wajib diisi.");
      return;
    }
    const amountNum = Number(expenseAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setExpenseMessage("Nominal biaya harus berupa angka lebih dari 0.");
      return;
    }

    setExpenseLoading(true);
    setExpenseMessage(null);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outletId: selectedOutletId,
          category: expenseCategory,
          description: expenseDescription.trim(),
          amount: amountNum,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setExpenseAmount("");
        setExpenseMessage(`✅ ${json.message}`);
        setTodayExpenseTotal((prev) => prev + amountNum);
        loadTodayExpenses(selectedOutletId);
        loadData(selectedOutletId);
        try {
          localStorage.setItem("poci_sync_event", String(Date.now()));
          const ch = new BroadcastChannel("poci_pos_sync");
          ch.postMessage({ type: "EXPENSE_CREATED", timestamp: Date.now() });
          ch.close();
        } catch {}
        setTimeout(() => {
          setExpenseMessage(null);
        }, 3500);
      } else {
        setExpenseMessage(`❌ ${json.error || "Gagal mencatat pengeluaran"}`);
      }
    } catch (err: any) {
      setExpenseMessage(`❌ ${err?.message || "Gagal menghubungi server"}`);
    } finally {
      setExpenseLoading(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm("Hapus catatan pengeluaran ini?")) return;
    try {
      const res = await fetch(`/api/expenses?id=${expenseId}`, { method: "DELETE" });
      if (res.ok) {
        loadTodayExpenses(selectedOutletId);
        loadData(selectedOutletId);
        try {
          localStorage.setItem("poci_sync_event", String(Date.now()));
          const ch = new BroadcastChannel("poci_pos_sync");
          ch.postMessage({ type: "EXPENSE_DELETED", timestamp: Date.now() });
          ch.close();
        } catch {}
      }
    } catch (err) {
      console.error("Gagal menghapus pengeluaran", err);
    }
  };

  // Load Data Outlet & Produk
  const loadData = async (targetOutletId?: string) => {
    try {
      const activeId = targetOutletId || selectedOutletId;
      const url = activeId ? `/api/products?outletId=${activeId}` : "/api/products";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const validOutlets: Outlet[] = data.outlets || [];
        setOutlets(validOutlets);
        const validProducts: Product[] = data.products || [];
        setProducts(validProducts);
        // Otomatis bersihkan keranjang dari produk yang sudah dihapus/dinonaktifkan
        if (validProducts.length > 0) {
          const activeIdSet = new Set(validProducts.map((p) => p.id));
          setCart((prev) => prev.filter((item) => activeIdSet.has(item.product.id)));
        }
        setRawMaterials(data.rawMaterials || []);
        if (data.promoCampaign) {
          setPromoCampaign(data.promoCampaign);
        }
        if (data.fruitTebusPromo) {
          setFruitTebusPromo(data.fruitTebusPromo);
        }

        // Validasi outlet: Pastikan outlet terpilih ada di daftar outlet aktif
        const lockedId = typeof window !== "undefined" ? localStorage.getItem("poci_locked_outlet_id") : null;
        const savedId = typeof window !== "undefined" ? localStorage.getItem("poci_selected_outlet_id") : null;
        const preferredId = targetOutletId || lockedId || savedId || activeId;

        const matchingOutlet = validOutlets.find(
          (o) => o.id === preferredId || o.id === data.selectedOutletId
        );
        const finalOutletId = matchingOutlet ? matchingOutlet.id : validOutlets[0]?.id || "";

        setSelectedOutletId(finalOutletId);
        if (finalOutletId) {
          localStorage.setItem("poci_selected_outlet_id", finalOutletId);
          if (!localStorage.getItem("poci_locked_outlet_id")) {
            localStorage.setItem("poci_locked_outlet_id", finalOutletId);
          }
          loadTodayExpenses(finalOutletId);
        }

        if (typeof data.todayCupsSold === "number") {
          setTodayCupsSold(data.todayCupsSold);
          localStorage.setItem("cached_poci_today_cups_" + finalOutletId, String(data.todayCupsSold));
        }

        if (typeof data.todayCashIn === "number") {
          setTodayCashIn(data.todayCashIn);
          localStorage.setItem("cached_poci_today_cash_in_" + finalOutletId, String(data.todayCashIn));
        }

        if (typeof data.todayExpenseTotal === "number") {
          setTodayExpenseTotal(data.todayExpenseTotal);
          localStorage.setItem("cached_poci_today_expense_" + finalOutletId, String(data.todayExpenseTotal));
        }

        localStorage.setItem("cached_poci_products", JSON.stringify(data.products));
        localStorage.setItem("cached_poci_materials_" + finalOutletId, JSON.stringify(data.rawMaterials));
        localStorage.setItem("cached_poci_outlets", JSON.stringify(data.outlets));
      }
    } catch {
      const cachedOutlets = localStorage.getItem("cached_poci_outlets");
      const cachedProds = localStorage.getItem("cached_poci_products");
      const savedOutletId =
        (typeof window !== "undefined"
          ? localStorage.getItem("poci_locked_outlet_id") || localStorage.getItem("poci_selected_outlet_id")
          : "") || "";
      const cachedMats = localStorage.getItem("cached_poci_materials_" + savedOutletId);
      const cachedCups = localStorage.getItem("cached_poci_today_cups_" + savedOutletId);
      const cachedCashIn = localStorage.getItem("cached_poci_today_cash_in_" + savedOutletId);

      if (cachedOutlets) setOutlets(JSON.parse(cachedOutlets));
      if (cachedProds) setProducts(JSON.parse(cachedProds));
      if (cachedMats) setRawMaterials(JSON.parse(cachedMats));
      if (cachedCups) setTodayCupsSold(Number(cachedCups) || 0);
      if (cachedCashIn) setTodayCashIn(Number(cachedCashIn) || 0);
      if (savedOutletId) {
        setSelectedOutletId(savedOutletId);
        loadTodayExpenses(savedOutletId);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOutletChange = (newOutletId: string) => {
    setSelectedOutletId(newOutletId);
    localStorage.setItem("poci_selected_outlet_id", newOutletId);
    localStorage.setItem("poci_locked_outlet_id", newOutletId);
    setCart([]); // Reset keranjang ketika berpindah kedai
    setLoading(true);
    loadData(newOutletId);
    loadTodayExpenses(newOutletId);
  };

  const handleSync = async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);
    try {
      const { syncedCount } = await syncPendingTransactions();
      const pending = getPendingTransactions();
      setPendingSyncCount(pending.length);
      if (pending.length > 0 && pending[0].lastError) {
        setSyncErrorMessage(pending[0].lastError);
      } else {
        setSyncErrorMessage(null);
      }
      if (syncedCount > 0) {
        loadData();
      }
    } catch (e: any) {
      setSyncErrorMessage(e?.message || "Gagal sinkronisasi");
    } finally {
      setIsSyncing(false);
    }
  };

  // Auto-retry sync setiap 30 detik jika ada transaksi offline yang tertunda
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== "undefined" && navigator.onLine && getPendingTransactions().length > 0) {
        handleSync();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [isSyncing]);

  useEffect(() => {
    const savedOutlet =
      (typeof window !== "undefined"
        ? localStorage.getItem("poci_locked_outlet_id") || localStorage.getItem("poci_selected_outlet_id")
        : "") || "";
    loadData(savedOutlet);
    setPendingSyncCount(getPendingTransactions().length);

    const updateOnline = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (online) handleSync();
    };

    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    setIsOnline(navigator.onLine);

    // Sinkronisasi data real-time antar-tab/jendela browser (POS & Admin)
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel("poci_pos_sync");
      ch.onmessage = () => {
        loadData();
        loadTodayExpenses();
      };
    } catch {}

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === "poci_sync_event") {
        loadData();
        loadTodayExpenses();
      }
    };
    window.addEventListener("storage", handleStorageSync);

    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("storage", handleStorageSync);
      ch?.close();
    };
  }, []);

  // Group flavors
  const groupedFlavors = useMemo(() => {
    const map = new Map<
      string,
      {
        baseName: string;
        meta: FlavorMeta;
        reguler?: Product;
        jumbo?: Product;
        single?: Product;
        totalSold: number;
      }
    >();

    for (const p of products) {
      const isReg = /\((reguler|regular)\)/i.test(p.name);
      const isJum = /\(jumbo\)/i.test(p.name);

      let baseName = p.name
        .replace(/\s*[\(\[]?(reguler|regular|jumbo)[\)\]]?/gi, "")
        .trim();
      if (!baseName) baseName = p.name.trim();

      const meta = FLAVOR_METAS[baseName] || {
        baseName,
        category: ((p as any).category as any) || "fruity",
        circleBg: "bg-emerald-600",
        badgeBg: "bg-emerald-100",
        badgeText: "text-emerald-800",
        icon: "🥤",
      };

      if (!map.has(baseName)) {
        map.set(baseName, { baseName, meta, totalSold: 0 });
      }

      const entry = map.get(baseName)!;
      entry.totalSold += p.total_sold || 0;

      if (isReg) {
        entry.reguler = p;
      } else if (isJum) {
        entry.jumbo = p;
      } else {
        // Cek berdasarkan bahan cup jika tidak ada kata reguler/jumbo di nama
        const hasRegCup = p.recipes?.some((r) => r.raw_material?.name?.toLowerCase().includes("reguler"));
        const hasJumboCup = p.recipes?.some((r) => r.raw_material?.name?.toLowerCase().includes("jumbo"));

        if (hasRegCup && !entry.reguler) {
          entry.reguler = p;
        } else if (hasJumboCup && !entry.jumbo) {
          entry.jumbo = p;
        } else if (!entry.reguler) {
          entry.reguler = p;
        } else if (!entry.jumbo) {
          entry.jumbo = p;
        } else {
          entry.single = p;
        }
      }
    }

    const items = Array.from(map.values());

    // SORTING ORDER SESUAI PERMINTAAN OWNER:
    // 1. Jasmine tea paling atas
    // 2. Di bawah jasmine tea, tarik menu minuman paling laku (berdasarkan record transaksi penjualan)
    items.sort((a, b) => {
      const isJasmineA = a.baseName.toLowerCase().includes("jasmine");
      const isJasmineB = b.baseName.toLowerCase().includes("jasmine");

      // Rule 1: Jasmine tea selalu nomor 1 di paling atas
      if (isJasmineA && !isJasmineB) return -1;
      if (!isJasmineA && isJasmineB) return 1;

      // Rule 2: Di bawah Jasmine tea, urutkan berdasarkan kuantitas penjualan tertinggi
      if (b.totalSold !== a.totalSold) {
        return b.totalSold - a.totalSold;
      }

      // Fallback: Urutkan secara alfabetis jika jumlah penjualan sama
      return a.baseName.localeCompare(b.baseName);
    });

    return items;
  }, [products]);

  const filteredFlavors = useMemo(() => {
    return groupedFlavors.filter((item) => {
      const matchCat = activeCategory === "all" || item.meta.category === activeCategory;
      const matchSearch = item.baseName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [groupedFlavors, activeCategory, searchQuery]);

  // Hitung pemakaian bahan di keranjang saat ini (termasuk porsi gula cair)
  const cartMaterialUsage = useMemo(() => {
    const usage = new Map<string, number>();
    for (const item of cart) {
      if (item.isPromoVoucher) continue; // Item voucher tidak memotong stok bahan fisik saat ini
      for (const recipe of item.product.recipes) {
        const matId = recipe.raw_material.id;
        const matNameLower = recipe.raw_material.name.toLowerCase();
        let qtyPerCup = recipe.quantity;

        // Potong stok gula cair sesuai opsi level gula: Full (Jumbo 50ml, Reguler 40ml), Less (20ml), Tawar (0ml)
        if (matNameLower.includes("gula")) {
          if (item.sugarLevel === "tawar") {
            qtyPerCup = 0;
          } else if (item.sugarLevel === "less") {
            qtyPerCup = 20;
          }
        }

        const currentQty = usage.get(matId) || 0;
        usage.set(matId, currentQty + qtyPerCup * item.quantity);
      }
    }
    return usage;
  }, [cart]);

  // Validasi Stok Ketat Sesuai Kedai
  const checkCanAddProduct = useCallback((
    product: Product,
    delta: number = 1,
    sugarLevel: "normal" | "less" | "tawar" = "normal"
  ): { canAdd: boolean; reason?: string } => {
    if (isSimulationMode) {
      return { canAdd: true };
    }
    if (currentOutletObj?.shift_status === "closed") {
      return { canAdd: false, reason: "Shift kedai masih tutup. Silakan klik 'Opening Shift' terlebih dahulu." };
    }

    if (!product) {
      return { canAdd: false, reason: "Data produk tidak ditemukan." };
    }

    // 0. Cek Status Aktif & Ketersediaan Produk di Kedai Ini
    if (product.active_status === false) {
      return { canAdd: false, reason: `Menu "${product.name}" sedang dinonaktifkan di master menu.` };
    }

    if (product.outletProducts && product.outletProducts.length > 0 && !product.outletProducts[0].is_available) {
      return { canAdd: false, reason: `Menu "${product.name}" dinonaktifkan di kedai ini.` };
    }

    // 1. Cek Ketersediaan Cairan Teh di Dispenser Barrel (Reguler: 180 ml, Jumbo / Varian: 200 ml, Topping & Menu Kopi: 0 ml)
    const premixType = getPremixType(product.name);
    const premixMat = premixType ? getPremixMaterial(premixType) : undefined;
    if (premixType && premixMat) {
      const additionalTeaNeeded = premixMlPerCup(product.name) * delta;
      const remainingTeaDispenser = Math.max(0, premixMat.current_stock) - calculateCartPremixMl(cart, premixType);

      if (remainingTeaDispenser < additionalTeaNeeded) {
        const sisaTeh = Math.max(0, Math.round(remainingTeaDispenser));
        return {
          canAdd: false,
          reason: `Larutan Premix ${premixType === "vanilla" ? "Vanilla" : "Jasmine"} kurang! Sisa: ${sisaTeh} ml (butuh ${additionalTeaNeeded} ml). Silakan Selesai Brew teh ${premixType}.`,
        };
      }
    }

    // 2. Cek Ketersediaan Bahan Baku Resep (Cup, Gula Pasir/Cair, Perisa Bubuk, dsb)
    if (!product.recipes || product.recipes.length === 0) {
      return { canAdd: false, reason: `Resep bahan baku untuk "${product.name}" belum disetting oleh Admin.` };
    }

    for (const recipe of product.recipes) {
      const matId = recipe.raw_material?.id;
      const material = rawMaterials.find((m) => m.id === matId);
      const matNameLower = (recipe.raw_material?.name || "").toLowerCase();

      // Jangan jadikan Kantong Teh / Premix Teh sebagai acuan disable pada kasir
      if (
        matNameLower.includes("kantong teh") ||
        matNameLower.includes("teh jasmine") ||
        matNameLower.includes("teh vanilla") ||
        matNameLower.includes("tea premix") ||
        matNameLower.includes("teh seduh") ||
        matNameLower.includes("liquid tea")
      ) {
        continue;
      }

      if (!material) {
        return {
          canAdd: false,
          reason: `Bahan "${recipe.raw_material?.name || "baku"}" untuk menu "${product.name}" belum terdaftar di kedai ini!`,
        };
      }

      let neededPerCup = recipe.quantity;
      if (matNameLower.includes("gula")) {
        if (sugarLevel === "tawar") neededPerCup = 0;
        else if (sugarLevel === "less") neededPerCup = 20;
      }

      const currentUsedInCart = cartMaterialUsage.get(matId) || 0;
      const additionalNeeded = neededPerCup * delta;
      const totalWillBeUsed = currentUsedInCart + additionalNeeded;

      if (material.current_stock - totalWillBeUsed < 0) {
        const sisaTersedia = Math.max(0, Math.round(material.current_stock - currentUsedInCart));
        if (matNameLower.includes("cup")) {
          return { canAdd: false, reason: `Stok ${material.name} di kedai ini habis! Sisa: ${sisaTersedia} pcs.` };
        } else if (matNameLower.includes("gula")) {
          return { canAdd: false, reason: `Stok Gula Cair di kedai ini tidak cukup! Sisa: ${sisaTersedia} ml.` };
        } else {
          return { canAdd: false, reason: `Stok ${material.name} kedai ini tidak cukup! Sisa: ${sisaTersedia} ${material.unit}.` };
        }
      }
    }
    return { canAdd: true };
  }, [isSimulationMode, outlets, selectedOutletId, rawMaterials, cart, cartMaterialUsage]);

  const productAvailabilityMap = useMemo(() => {
    const map = new Map<string, ProductAvailability>();
    for (const p of products) {
      map.set(p.id, checkCanAddProduct(p, 1));
    }
    return map;
  }, [products, rawMaterials, cart, outlets, selectedOutletId, isSimulationMode, checkCanAddProduct]);

  // Cek apakah produk merupakan teh varian rasa (buah/milky) - bukan Jasmine & Topping
  const isFlavoredTea = (p: Product) => {
    const name = p.name.toLowerCase();
    return !name.includes("jasmine") && !name.includes("topping");
  };

  // Total teh varian rasa berbayar di keranjang
  const flavoredTeaCount = useMemo(() => {
    return cart
      .filter((i) => !i.isPromoFree && isFlavoredTea(i.product))
      .reduce((sum, i) => sum + i.quantity, 0);
  }, [cart]);

  // Promo Fruit Tea Tebus Murah Es Teh Jumbo (Rp 4.000)
  const isFruitTea = (p: Product) => {
    const lower = p.name.toLowerCase();
    return (
      lower.includes("apple") ||
      lower.includes("blackcurrant") ||
      lower.includes("mango") ||
      lower.includes("orange") ||
      lower.includes("guava") ||
      lower.includes("lychee") ||
      lower.includes("lemon honey") ||
      lower.includes("krampul")
    );
  };

  const isEsTehJumbo = (p: Product) => {
    const lower = p.name.toLowerCase();
    return lower.includes("jasmine") && lower.includes("jumbo");
  };

  const isFruitTebusActive =
    fruitTebusPromo?.isCurrentlyActive !== false &&
    fruitTebusPromo?.status !== "inactive" &&
    fruitTebusPromo?.status !== "expired" &&
    fruitTebusPromo?.status !== "scheduled" &&
    fruitTebusPromo?.status !== "outlet_not_targeted";

  const hasFruitTeaInCart = useMemo(() => {
    return cart.some((i) => !i.isPromoFree && i.quantity > 0 && isFruitTea(i.product));
  }, [cart]);

  const tebusDiscountTargetId = useMemo(() => {
    if (!isFruitTebusActive || !hasFruitTeaInCart) return null;
    return cart.find((i) => !i.isPromoFree && i.quantity > 0 && isEsTehJumbo(i.product))?.id ?? null;
  }, [cart, isFruitTebusActive, hasFruitTeaInCart]);

  const getEffectiveItemPrice = (item: { id?: string; product: Product; isPromoFree?: boolean }) => {
    if (item.isPromoFree) return 0;
    if (tebusDiscountTargetId && item.id === tebusDiscountTargetId && isEsTehJumbo(item.product)) {
      return 4000;
    }
    return item.product.price;
  };

  const getItemSubtotal = (item: { id?: string; product: Product; quantity: number; isPromoFree?: boolean }) => {
    if (item.isPromoFree) return 0;
    if (tebusDiscountTargetId && item.id === tebusDiscountTargetId && isEsTehJumbo(item.product)) {
      return 4000 + Math.max(0, item.quantity - 1) * item.product.price;
    }
    return item.product.price * item.quantity;
  };

  const addToCart = useCallback((product: Product, sugarLevel: "normal" | "less" | "tawar" = "normal") => {
    if (!isSimulationMode) {
      const check = checkCanAddProduct(product, 1, sugarLevel);
      if (!check.canAdd) {
        setStockAlertMessage(check.reason || "Stok bahan baku kedai tidak mencukupi!");
        setTimeout(() => setStockAlertMessage(null), 3500);
        return;
      }
    }

    setStockAlertMessage(null);
    setCart((prev) => {
      // Untuk topping: item tanpa level gula
      if (product.name.includes("Topping")) {
        const existingIndex = prev.findIndex(
          (item) => item.product.id === product.id && !item.isPromoFree
        );
        if (existingIndex > -1) {
          return prev.map((item, idx) =>
            idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        const newItem: CartItem = {
          id: `${product.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          product,
          quantity: 1,
          sugarLevel: "normal",
          notes: "",
          isPromoFree: false,
        };
        return [...prev, newItem];
      }

      // Untuk minuman teh: gabung dalam 1 kartu per varian produk dengan sugarBreakdown (Opsi B)
      const existingIndex = prev.findIndex(
        (item) => item.product.id === product.id && !item.isPromoFree
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) => {
          if (idx !== existingIndex) return item;
          const currentBreakdown: SugarBreakdown = item.sugarBreakdown || {
            normal: item.sugarLevel === "normal" ? item.quantity : 0,
            less: item.sugarLevel === "less" ? item.quantity : 0,
            tawar: item.sugarLevel === "tawar" ? item.quantity : 0,
          };
          const nextBreakdown: SugarBreakdown = {
            ...currentBreakdown,
            [sugarLevel]: currentBreakdown[sugarLevel] + 1,
          };
          const nextTotal = nextBreakdown.normal + nextBreakdown.less + nextBreakdown.tawar;
          return {
            ...item,
            quantity: nextTotal,
            sugarBreakdown: nextBreakdown,
            sugarLevel:
              nextBreakdown.tawar > 0 && nextBreakdown.normal === 0 && nextBreakdown.less === 0
                ? "tawar"
                : nextBreakdown.less > 0 && nextBreakdown.normal === 0 && nextBreakdown.tawar === 0
                ? "less"
                : "normal",
          };
        });
      }

      const newItem: CartItem = {
        id: `${product.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        product,
        quantity: 1,
        sugarBreakdown: {
          normal: sugarLevel === "normal" ? 1 : 0,
          less: sugarLevel === "less" ? 1 : 0,
          tawar: sugarLevel === "tawar" ? 1 : 0,
        },
        sugarLevel,
        notes: "",
        isPromoFree: false,
      };
      return [...prev, newItem];
    });
  }, [isSimulationMode, checkCanAddProduct]);

  const updateSugarBreakdown = useCallback((
    cartId: string,
    level: "normal" | "less" | "tawar",
    delta: number
  ) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== cartId) return item;

        const totalQty = item.quantity;
        const currentBreakdown: SugarBreakdown = {
          normal: item.sugarBreakdown?.normal ?? (item.sugarLevel === "normal" ? totalQty : 0),
          less: item.sugarBreakdown?.less ?? (item.sugarLevel === "less" ? totalQty : 0),
          tawar: item.sugarBreakdown?.tawar ?? (item.sugarLevel === "tawar" ? totalQty : 0),
        };

        // Pastikan jumlah alokasi sama persis dengan total kuantitas item
        const sum = currentBreakdown.normal + currentBreakdown.less + currentBreakdown.tawar;
        if (sum !== totalQty) {
          currentBreakdown.normal = Math.max(0, totalQty - currentBreakdown.less - currentBreakdown.tawar);
        }

        const nextBreakdown = { ...currentBreakdown };

        if (delta > 0) {
          if (level === "less") {
            // Kurangi dari normal terlebih dahulu agar total item di cart tidak bertambah
            if (nextBreakdown.normal > 0) {
              nextBreakdown.normal -= 1;
              nextBreakdown.less += 1;
            } else if (nextBreakdown.tawar > 0) {
              nextBreakdown.tawar -= 1;
              nextBreakdown.less += 1;
            }
          } else if (level === "tawar") {
            // Kurangi dari normal terlebih dahulu agar total item di cart tidak bertambah
            if (nextBreakdown.normal > 0) {
              nextBreakdown.normal -= 1;
              nextBreakdown.tawar += 1;
            } else if (nextBreakdown.less > 0) {
              nextBreakdown.less -= 1;
              nextBreakdown.tawar += 1;
            }
          } else if (level === "normal") {
            // Tambah porsi normal, ambil dari less atau tawar
            if (nextBreakdown.less > 0) {
              nextBreakdown.less -= 1;
              nextBreakdown.normal += 1;
            } else if (nextBreakdown.tawar > 0) {
              nextBreakdown.tawar -= 1;
              nextBreakdown.normal += 1;
            }
          }
        } else if (delta < 0) {
          if (level === "less") {
            // Kurangi less, kembalikan ke porsi normal
            if (nextBreakdown.less > 0) {
              nextBreakdown.less -= 1;
              nextBreakdown.normal += 1;
            }
          } else if (level === "tawar") {
            // Kurangi tawar, kembalikan ke porsi normal
            if (nextBreakdown.tawar > 0) {
              nextBreakdown.tawar -= 1;
              nextBreakdown.normal += 1;
            }
          } else if (level === "normal") {
            // Kurangi normal, alihkan ke less jika ada
            if (nextBreakdown.normal > 0) {
              nextBreakdown.normal -= 1;
              nextBreakdown.less += 1;
            }
          }
        }

        const sugarLevel =
          nextBreakdown.tawar > 0 && nextBreakdown.normal === 0 && nextBreakdown.less === 0
            ? "tawar"
            : nextBreakdown.less > 0 && nextBreakdown.normal === 0 && nextBreakdown.tawar === 0
            ? "less"
            : "normal";

        return {
          ...item,
          quantity: totalQty, // Tetap sama persis, tidak bertambah di keranjang
          sugarBreakdown: nextBreakdown,
          sugarLevel,
        };
      })
    );
  }, []);

  const setSingleSugarLevel = useCallback((cartId: string, level: "normal" | "less" | "tawar") => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== cartId) return item;
        return {
          ...item,
          sugarLevel: level,
          sugarBreakdown: {
            normal: level === "normal" ? item.quantity : 0,
            less: level === "less" ? item.quantity : 0,
            tawar: level === "tawar" ? item.quantity : 0,
          },
        };
      })
    );
  }, []);

  const updateSugarLevel = useCallback((cartId: string, level: "normal" | "less" | "tawar") => {
    setSingleSugarLevel(cartId, level);
  }, [setSingleSugarLevel]);

  const updateItemNotes = useCallback((cartId: string, notes: string) => {
    setCart((prev) =>
      prev.map((item) => (item.id === cartId ? { ...item, notes } : item))
    );
  }, []);

  const removeFromCart = useCallback((cartId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== cartId));
  }, []);

  const handleToggleSplitSugar = useCallback((cartId: string, split: boolean) => {
    setSplitSugarItemIds((prev) => {
      const next = new Set(prev);
      if (split) next.add(cartId);
      else next.delete(cartId);
      return next;
    });
  }, []);

  const updateQuantity = useCallback((cartId: string, delta: number) => {
    const targetCartItem = cart.find((i) => i.id === cartId);
    if (!targetCartItem) return;

    if (delta > 0) {
      const check = checkCanAddProduct(targetCartItem.product, delta, targetCartItem.sugarLevel);
      if (!check.canAdd) {
        setStockAlertMessage(check.reason || "Stok kedai tidak mencukupi!");
        setTimeout(() => setStockAlertMessage(null), 3500);
        return;
      }
    } else {
      if (targetCartItem.isRedeemedVoucher || targetCartItem.voucherCode === redeemedVoucherCode) {
        if (targetCartItem.quantity + delta <= 0) {
          setRedeemedVoucherCode(null);
        }
      }
    }

    setStockAlertMessage(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== cartId) return item;
          if (item.sugarBreakdown) {
            const b = { ...item.sugarBreakdown };
            if (delta > 0) {
              const currentLvl = item.sugarLevel || "normal";
              b[currentLvl] = (b[currentLvl] || 0) + delta;
            } else {
              let toReduce = Math.abs(delta);
              if (b.normal >= toReduce) {
                b.normal -= toReduce;
                toReduce = 0;
              } else {
                toReduce -= b.normal;
                b.normal = 0;
              }
              if (toReduce > 0 && b.less >= toReduce) {
                b.less -= toReduce;
                toReduce = 0;
              } else if (toReduce > 0) {
                toReduce -= b.less;
                b.less = 0;
              }
              if (toReduce > 0 && b.tawar >= toReduce) {
                b.tawar -= toReduce;
                toReduce = 0;
              } else if (toReduce > 0) {
                toReduce -= b.tawar;
                b.tawar = 0;
              }
            }
            const nextTotal = b.normal + b.less + b.tawar;
            if (nextTotal <= 0) return null;
            return {
              ...item,
              quantity: nextTotal,
              sugarBreakdown: b,
            };
          }

          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        })
        .filter(Boolean) as CartItem[]
    );
  }, [cart, checkCanAddProduct, redeemedVoucherCode]);

  // Helper untuk memecah cart item dengan variasi level gula menjadi rincian terpisah di struk / checkout
  const getExpandedCartItems = (items: CartItem[]) => {
    const result: {
      product: Product;
      quantity: number;
      sugarLevel: "normal" | "less" | "tawar";
      notes?: string;
      isPromoFree?: boolean;
      isPromoVoucher?: boolean;
      isRedeemedVoucher?: boolean;
      voucherCode?: string;
    }[] = [];

    items.forEach((item) => {
      if (item.product.name.includes("Topping") || !item.sugarBreakdown) {
        result.push({
          product: item.product,
          quantity: item.quantity,
          sugarLevel: item.sugarLevel || "normal",
          notes: item.notes,
          isPromoFree: item.isPromoFree,
          isPromoVoucher: item.isPromoVoucher,
          isRedeemedVoucher: item.isRedeemedVoucher,
          voucherCode: item.voucherCode,
        });
      } else {
        const { normal, less, tawar } = item.sugarBreakdown;
        if (normal > 0) {
          result.push({
            product: item.product,
            quantity: normal,
            sugarLevel: "normal",
            notes: item.notes,
            isPromoFree: item.isPromoFree,
            isPromoVoucher: item.isPromoVoucher,
            isRedeemedVoucher: item.isRedeemedVoucher,
            voucherCode: item.voucherCode,
          });
        }
        if (less > 0) {
          result.push({
            product: item.product,
            quantity: less,
            sugarLevel: "less",
            notes: item.notes,
            isPromoFree: item.isPromoFree,
            isPromoVoucher: item.isPromoVoucher,
            isRedeemedVoucher: item.isRedeemedVoucher,
            voucherCode: item.voucherCode,
          });
        }
        if (tawar > 0) {
          result.push({
            product: item.product,
            quantity: tawar,
            sugarLevel: "tawar",
            notes: item.notes,
            isPromoFree: item.isPromoFree,
            isPromoVoucher: item.isPromoVoucher,
            isRedeemedVoucher: item.isRedeemedVoucher,
            voucherCode: item.voucherCode,
          });
        }
      }
    });

    return result;
  };

  // Handler Diskon / Promo: Beli minimal 2 varian rasa -> Dapat 1 Ori Jumbo Gratis, atau Tukar Voucher Struk
  const handleApplyPromoCode = async (customCode?: string) => {
    let code = (customCode || promoCodeInput).trim().toUpperCase();
    if (!code && !customCode) {
      setPromoMessage({ type: "error", text: "Silakan masukkan kode diskon atau kode voucher struk." });
      setTimeout(() => setPromoMessage(null), 3500);
      return;
    }

    if (code.startsWith("POC-")) {
      code = `VCR-${code}`;
    }

    // A. Penukaran Voucher Klaim Struk (format sederhana huruf & angka, atau legacy VCR-POC-XXXXX)
    if (code.startsWith("VCR-") || /^[A-Z0-9]{5,12}$/.test(code)) {
      if (redeemedVoucherCode) {
        setPromoMessage({
          type: "error",
          text: `Voucher ${redeemedVoucherCode} sudah terpasang di keranjang ini. Selesaikan transaksi sebelum menukar voucher berikutnya.`,
        });
        setTimeout(() => setPromoMessage(null), 4000);
        return;
      }

      try {
        const res = await fetch(`/api/vouchers?code=${encodeURIComponent(code)}`);
        const data = await res.json();
        if (!res.ok || !data.valid) {
          setPromoMessage({
            type: "error",
            text: data.error || "Kode voucher tidak valid atau sudah kedaluwarsa.",
          });
          setTimeout(() => setPromoMessage(null), 4500);
          return;
        }

        const targetProductName = data.voucher?.productName;
        const targetProduct = targetProductName
          ? products.find((p) => p.name.toLowerCase() === targetProductName.toLowerCase()) ||
            products.find((p) => p.name.toLowerCase().includes("jasmine") && p.name.toLowerCase().includes("jumbo")) ||
            products[0]
          : products.find((p) => p.name.toLowerCase().includes("jasmine") && p.name.toLowerCase().includes("jumbo")) ||
            products[0];

        if (!targetProduct) {
          setPromoMessage({ type: "error", text: "Menu Teh Poci Ori Jumbo tidak ditemukan di katalog." });
          setTimeout(() => setPromoMessage(null), 3500);
          return;
        }

        // Cek ketersediaan bahan kedai untuk menukar voucher secara fisik sekarang
        const check = checkCanAddProduct(targetProduct, 1, "normal");
        if (!check.canAdd) {
          setPromoMessage({
            type: "error",
            text: check.reason || "Stok bahan kedai belum mencukupi untuk menukar voucher fisik sekarang!",
          });
          setTimeout(() => setPromoMessage(null), 4500);
          return;
        }

        setCart((prev) => {
          const voucherItem: CartItem = {
            id: `redeemed_vcr_${Date.now()}`,
            product: targetProduct,
            quantity: 1,
            sugarLevel: "normal",
            isPromoFree: true,
            isPromoVoucher: false, // Disajikan fisik langsung sekarang
            isRedeemedVoucher: true,
            voucherCode: code,
            notes: `Klaim Voucher: ${code}`,
          };
          return [...prev, voucherItem];
        });

        setRedeemedVoucherCode(code);
        setPromoCodeInput("");
        setPromoMessage({
          type: "success",
          text: `🎉 Voucher ${code} Berhasil Ditukarkan! 1 ${targetProduct.name} Gratis telah ditambahkan ke keranjang.`,
        });
        setTimeout(() => setPromoMessage(null), 4500);
        return;
      } catch (err: any) {
        setPromoMessage({ type: "error", text: "Gagal memverifikasi voucher: " + err.message });
        setTimeout(() => setPromoMessage(null), 3500);
        return;
      }
    }

    // B. Kode Promo Diskon Biasa
    if (flavoredTeaCount < 2) {
      setPromoMessage({
        type: "error",
        text: `Kode diskon membutuhkan minimal 2 Teh Varian Rasa di keranjang (saat ini: ${flavoredTeaCount} cup).`,
      });
      setTimeout(() => setPromoMessage(null), 4500);
      return;
    }

    // Cari produk Jasmine Poci Iced Tea (Jumbo)
    const oriJumbo = products.find(
      (p) => p.name.toLowerCase().includes("jasmine") && p.name.toLowerCase().includes("jumbo")
    );

    if (!oriJumbo) {
      setPromoMessage({ type: "error", text: "Menu Teh Poci Ori Jumbo tidak ditemukan di katalog." });
      setTimeout(() => setPromoMessage(null), 3500);
      return;
    }

    const check = checkCanAddProduct(oriJumbo, 1, "normal");
    if (!check.canAdd) {
      setPromoMessage({
        type: "error",
        text: check.reason || "Stok bahan (Cup Jumbo / Gula) untuk bonus tidak mencukupi di kedai ini!",
      });
      setTimeout(() => setPromoMessage(null), 4000);
      return;
    }

    setCart((prev) => {
      const existingPromo = prev.find((i) => i.isPromoFree);
      if (existingPromo) return prev;
      const promoItem: CartItem = {
        id: `promo_ori_${Date.now()}`,
        product: oriJumbo,
        quantity: 1,
        sugarLevel: "normal",
        isPromoFree: true,
      };
      return [...prev, promoItem];
    });

    setIsPromoApplied(true);
    setPromoCodeInput("");
    setPromoMessage({
      type: "success",
      text: "🎉 Promo Berhasil! 1 Teh Poci Ori Jumbo GRATIS telah ditambahkan ke keranjang.",
    });
    setTimeout(() => setPromoMessage(null), 4000);
  };

  const generateSimpleVoucherCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  };

  // Toggle antara "Sajikan Fisik Sekarang" vs "Cetak Jadi Voucher di Struk" (Opsi C)
  const togglePromoVoucherMode = (cartId: string) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== cartId) return item;
        const nextIsVoucher = !item.isPromoVoucher;
        const code = item.voucherCode || generateSimpleVoucherCode();
        const expiry = item.voucherExpiresAt || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        return {
          ...item,
          isPromoVoucher: nextIsVoucher,
          voucherCode: nextIsVoucher ? code : undefined,
          voucherExpiresAt: nextIsVoucher ? expiry : undefined,
          notes: nextIsVoucher
            ? "Voucher Struk (Klaim Kunjungan Berikutnya - Stok Seduhan Habis)"
            : "Bonus Promo Otomatis",
        };
      })
    );
  };

  // Promo Otomatis: Beli 2 Varian Rasa Gratis 1 Ori Jumbo (Kelipatan Otomatis)
  // Opsi C: Jika stok teh dispenser/gula/cup kurang, otomatis beralih ke mode Voucher Struk (Klaim Nanti)
  useEffect(() => {
    // Evaluasi apakah kampanye promo sedang aktif dan dalam batas waktu yang ditentukan admin
    const isCampaignActive =
      promoCampaign.isCurrentlyActive !== false &&
      promoCampaign.status !== "inactive" &&
      promoCampaign.status !== "expired" &&
      promoCampaign.status !== "scheduled" &&
      promoCampaign.status !== "outlet_not_targeted";

    const minQty = promoCampaign.min_flavored_qty || 2;
    const eligiblePromoQty = isCampaignActive ? Math.floor(flavoredTeaCount / minQty) : 0;

    setCart((prev) => {
      const existingPromoItem = prev.find((i) => i.isPromoFree && !i.isRedeemedVoucher);

      if (eligiblePromoQty > 0) {
        const oriJumbo = products.find(
          (p) => p.name.toLowerCase().includes("jasmine") && p.name.toLowerCase().includes("jumbo")
        );
        if (!oriJumbo) return prev;

        // Hitung ketersediaan bahan di kedai untuk menyajikan bonus fisik sekarang
        const nonPromoItems = prev.filter((i) => !i.isPromoFree || i.isRedeemedVoucher);
        // Bonus = Ori Jumbo (jasmine) -> cek premix Jasmine saja; tanpa baris premix = tidak ada gate
        const jasmineMat = getPremixMaterial("jasmine");
        const availableTeaForBonus = jasmineMat
          ? Math.max(0, Math.max(0, jasmineMat.current_stock) - calculateCartPremixMl(nonPromoItems, "jasmine"))
          : Infinity;

        const cupJumboMat = rawMaterials.find((m) => m.name === "Cup Jumbo");
        const gulaCairMat = rawMaterials.find(
          (m) => m.name.toLowerCase().includes("gula cair") || m.name.toLowerCase() === "gula"
        );

        let nonPromoCupUsed = 0;
        let nonPromoGulaUsed = 0;
        for (const item of nonPromoItems) {
          for (const r of item.product.recipes) {
            if (r.raw_material.name === "Cup Jumbo") {
              nonPromoCupUsed += r.quantity * item.quantity;
            }
            if (r.raw_material.name.toLowerCase().includes("gula")) {
              const perCupSugar = item.sugarLevel === "tawar" ? 0 : item.sugarLevel === "less" ? 20 : r.quantity;
              nonPromoGulaUsed += perCupSugar * item.quantity;
            }
          }
        }

        const availableCupForBonus = (cupJumboMat?.current_stock || 0) - nonPromoCupUsed;
        const availableGulaForBonus = (gulaCairMat?.current_stock || 0) - nonPromoGulaUsed;

        const requiredTeaForBonus = eligiblePromoQty * 200;
        const requiredGulaForBonus = eligiblePromoQty * 50;
        const requiredCupForBonus = eligiblePromoQty;

        const canServePhysically =
          availableTeaForBonus >= requiredTeaForBonus &&
          availableGulaForBonus >= requiredGulaForBonus &&
          availableCupForBonus >= requiredCupForBonus;

        const isVoucherMode = !canServePhysically;
        const voucherCode = existingPromoItem?.voucherCode || generateSimpleVoucherCode();
        const voucherExpiresAt = existingPromoItem?.voucherExpiresAt || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

        if (!existingPromoItem) {
          setIsPromoApplied(true);
          return [
            ...prev,
            {
              id: `promo_ori_${Date.now()}`,
              product: oriJumbo,
              quantity: eligiblePromoQty,
              sugarLevel: "normal",
              isPromoFree: true,
              isRedeemedVoucher: false,
              isPromoVoucher: isVoucherMode,
              voucherCode: isVoucherMode ? voucherCode : undefined,
              voucherExpiresAt: isVoucherMode ? voucherExpiresAt : undefined,
              notes: isVoucherMode
                ? "Voucher Struk (Klaim Kunjungan Berikutnya - Stok Seduhan Habis)"
                : "Bonus Promo Otomatis",
            },
          ];
        }

        // Jika item promo sudah ada, update quantity dan pertahankan/sesuaikan mode voucher
        const nextIsVoucher = existingPromoItem.isPromoVoucher !== undefined ? existingPromoItem.isPromoVoucher : isVoucherMode;
        return prev.map((item) =>
          item.isPromoFree && !item.isRedeemedVoucher
            ? {
                ...item,
                quantity: eligiblePromoQty,
                isPromoVoucher: nextIsVoucher,
                voucherCode: nextIsVoucher ? (item.voucherCode || voucherCode) : undefined,
                voucherExpiresAt: nextIsVoucher ? (item.voucherExpiresAt || voucherExpiresAt) : undefined,
                notes: nextIsVoucher
                  ? "Voucher Struk (Klaim Kunjungan Berikutnya - Stok Seduhan Habis)"
                  : "Bonus Promo Otomatis",
              }
            : item
        );
      } else {
        if (existingPromoItem) {
          setIsPromoApplied(false);
          return prev.filter((i) => !(i.isPromoFree && !i.isRedeemedVoucher));
        }
        return prev;
      }
    });
  }, [flavoredTeaCount, products, rawMaterials, promoCampaign]);

  const clearCart = useCallback(() => {
    setCart([]);
    setIsPromoApplied(false);
    setPromoMessage(null);
    setRedeemedVoucherCode(null);
    setIsMobileCartOpen(false);
  }, []);

  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => {
      return sum + getItemSubtotal(item);
    }, 0);
  }, [cart, tebusDiscountTargetId]);

  const totalCupsCount = useMemo(() => {
    return cart.reduce(
      (sum, item) => (!item.product.name.includes("Topping") ? sum + item.quantity : sum),
      0
    );
  }, [cart]);

  const handlePayCash = useCallback(() => {
    setPaymentMethod("Cash");
    setCashReceivedInput(formatNumberWithDots(totalAmount));
    setIsCheckoutModalOpen(true);
  }, [totalAmount]);

  const handlePayQris = useCallback(() => {
    setPaymentMethod("QRIS");
    setIsCheckoutModalOpen(true);
  }, []);

  const handleApplyPromoClick = useCallback(() => {
    handleApplyPromoCode();
  }, [handleApplyPromoCode]);

  const handleExecuteCheckout = async () => {
    if (isSimulationMode) {
      alert("Mode Simulasi aktif: transaksi tidak disimpan ke database atau memotong stok.");
      return;
    }
    if (cart.length === 0 || !selectedOutletId) return;

    // Safety check stok Larutan Premix per jenis (tanpa baris premix = tidak dicek)
    for (const type of ["jasmine", "vanilla"] as const) {
      const mat = getPremixMaterial(type);
      const needed = calculateCartPremixMl(cart, type);
      const stock = Math.max(0, mat?.current_stock || 0);
      if (mat && needed > stock) {
        alert(
          `Pesanan tidak dapat diproses karena Larutan Premix ${type === "vanilla" ? "Vanilla" : "Jasmine"} tidak mencukupi!\nButuh: ${needed} ml, Sisa: ${stock} ml.\nSilakan Selesai Brew teh ${type} terlebih dahulu.`
        );
        return;
      }
    }

    // Persiapkan data struk nota thermal sebelum cart dikosongkan
    const orderNumber = `#POC-${Date.now().toString().slice(-6)}`;
    const currentOutlet = outlets.find((o) => o.id === selectedOutletId);

    const rawCash = getCashReceivedNum(cashReceivedInput);
    const receivedNum = paymentMethod === "Cash"
      ? (rawCash || totalAmount)
      : undefined;
    const changeNum = (receivedNum !== undefined && receivedNum >= totalAmount)
      ? (receivedNum - totalAmount)
      : (receivedNum !== undefined ? 0 : undefined);

    const expandedCart = getExpandedCartItems(cart);

    // Deteksi jika ada item voucher promo (Opsi C: Kupon Struk)
    const voucherCartItem = cart.find((i) => i.isPromoVoucher);
    const promoVoucherData = voucherCartItem
      ? {
          code: voucherCartItem.voucherCode || generateSimpleVoucherCode(),
          title: "Gratis 1 Teh Poci Ori Jumbo",
          validUntil: voucherCartItem.voucherExpiresAt
            ? new Date(voucherCartItem.voucherExpiresAt).toLocaleDateString("id-ID")
            : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString("id-ID"),
          reason: "Klaim promo di struk (stok seduh habis)",
          outletName: currentOutlet?.name || "Es Teh Poci",
          outletAddress: currentOutlet?.address || undefined,
        }
      : undefined;

    const receiptToPrint: ReceiptData = {
      orderId: orderNumber,
      outletName: currentOutlet?.name || "Es Teh Poci",
      outletCode: currentOutlet?.code || "OUT-01",
      outletAddress: currentOutlet?.address || "Booth Minimarket",
      items: (() => {
        let tebusApplied = false;
        return expandedCart.flatMap((i) => {
          const sugarLabel =
            i.product.name.includes("Topping")
              ? ""
              : i.sugarLevel === "tawar"
              ? " (Tawar)"
              : i.sugarLevel === "less"
              ? " (Less Sugar)"
              : "";
          const isTebusTarget =
            !tebusApplied &&
            !i.isPromoFree &&
            isFruitTebusActive &&
            hasFruitTeaInCart &&
            isEsTehJumbo(i.product);
          if (isTebusTarget) tebusApplied = true;
          if (isTebusTarget && i.quantity > 1) {
            return [
              {
                name: `${formatProductName(i.product.name)}${sugarLabel} [TEBUS MURAH]`,
                quantity: 1,
                price: 4000,
                subtotal: 4000,
                notes: i.notes?.trim() || undefined,
              },
              {
                name: `${formatProductName(i.product.name)}${sugarLabel}`,
                quantity: i.quantity - 1,
                price: i.product.price,
                subtotal: (i.quantity - 1) * i.product.price,
                notes: i.notes?.trim() || undefined,
              },
            ];
          }
          const promoLabel = i.isPromoVoucher
            ? " [VOUCHER STRUK]"
            : i.isPromoFree
            ? " [PROMO GRATIS]"
            : isTebusTarget
            ? " [TEBUS MURAH]"
            : "";
          const effectivePrice = i.isPromoFree ? 0 : isTebusTarget ? 4000 : i.product.price;
          return [{
            name: `${formatProductName(i.product.name)}${sugarLabel}${promoLabel}`,
            quantity: i.quantity,
            price: effectivePrice,
            subtotal: i.quantity * effectivePrice,
            notes: i.notes?.trim() || undefined,
          }];
        });
      })(),
      totalAmount,
      paymentMethod,
      cashReceived: receivedNum,
      cashChange: changeNum,
      timestamp: new Date().toISOString(),
      isOffline: !isOnline,
      promoVoucher: promoVoucherData,
    };

    startTransition(async () => {
      const targetEligibleCups = expandedCart
        .filter((i) => !i.isPromoFree && !i.isPromoVoucher && (i.product?.price || 0) > 0)
        .reduce((acc, curr) => acc + curr.quantity, 0);

      const payloadItems = (() => {
        let tebusApplied = false;
        return expandedCart.flatMap((i) => {
          const isTebusTarget =
            !tebusApplied &&
            !i.isPromoFree &&
            isFruitTebusActive &&
            hasFruitTeaInCart &&
            isEsTehJumbo(i.product);
          if (isTebusTarget) tebusApplied = true;
          if (isTebusTarget && i.quantity > 1) {
            return [
              {
                productId: i.product.id,
                quantity: 1,
                sugarLevel: i.sugarLevel || "normal",
                notes: i.notes?.trim() || undefined,
                unitPrice: 4000,
                isPromoFree: false,
                isPromoVoucher: false,
                voucherCode: i.voucherCode,
              },
              {
                productId: i.product.id,
                quantity: i.quantity - 1,
                sugarLevel: i.sugarLevel || "normal",
                notes: i.notes?.trim() || undefined,
                unitPrice: i.product.price,
                isPromoFree: false,
                isPromoVoucher: false,
                voucherCode: i.voucherCode,
              },
            ];
          }
          return [{
            productId: i.product.id,
            quantity: i.quantity,
            sugarLevel: i.sugarLevel || "normal",
            notes: i.notes?.trim() || undefined,
            unitPrice: i.isPromoFree ? 0 : isTebusTarget ? 4000 : i.product.price,
            isPromoFree: !!i.isPromoFree,
            isPromoVoucher: !!i.isPromoVoucher,
            voucherCode: i.voucherCode,
          }];
        });
      })();

      const issuedVouchers = cart
        .filter((i) => i.isPromoVoucher && i.voucherCode)
        .map((v) => ({
          code: v.voucherCode!,
          productName: v.product.name,
          expiresAt: v.voucherExpiresAt || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
          notes: `Voucher promo order ${orderNumber}`,
        }));

      // WRITE-AHEAD PERSISTENCE:
      // Simpan langsung ke antrean offline sebelum network call untuk menjamin zero data loss
      const txOfflineId = `tx_${selectedOutletId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const offlineItems = (() => {
        let tebusApplied = false;
        return expandedCart.flatMap((i) => {
          const sugarLabel =
            i.product.name.includes("Topping")
              ? ""
              : i.sugarLevel === "tawar"
              ? " (Tawar)"
              : i.sugarLevel === "less"
              ? " (Less Sugar)"
              : "";
          const isTebusTarget =
            !tebusApplied &&
            !i.isPromoFree &&
            isFruitTebusActive &&
            hasFruitTeaInCart &&
            isEsTehJumbo(i.product);
          if (isTebusTarget) tebusApplied = true;
          if (isTebusTarget && i.quantity > 1) {
            return [
              {
                productId: i.product.id,
                productName: `${formatProductName(i.product.name)}${sugarLabel} [TEBUS MURAH]`,
                quantity: 1,
                price: 4000,
                sugarLevel: i.sugarLevel || "normal",
                isPromoFree: false,
                isPromoVoucher: false,
                voucherCode: i.voucherCode,
                notes: i.notes?.trim() || undefined,
              },
              {
                productId: i.product.id,
                productName: `${formatProductName(i.product.name)}${sugarLabel}`,
                quantity: i.quantity - 1,
                price: i.product.price,
                sugarLevel: i.sugarLevel || "normal",
                isPromoFree: false,
                isPromoVoucher: false,
                voucherCode: i.voucherCode,
                notes: i.notes?.trim() || undefined,
              },
            ];
          }
          const promoLabel = i.isPromoVoucher
            ? " [VOUCHER STRUK]"
            : i.isPromoFree
            ? " [PROMO GRATIS]"
            : isTebusTarget
            ? " [TEBUS MURAH]"
            : "";
          const effectivePrice = i.isPromoFree ? 0 : isTebusTarget ? 4000 : i.product.price;
          return [{
            productId: i.product.id,
            productName: `${formatProductName(i.product.name)}${sugarLabel}${promoLabel}`,
            quantity: i.quantity,
            price: effectivePrice,
            sugarLevel: i.sugarLevel || "normal",
            isPromoFree: !!i.isPromoFree,
            isPromoVoucher: !!i.isPromoVoucher,
            voucherCode: i.voucherCode,
            notes: i.notes?.trim() || undefined,
          }];
        });
      })();

      saveOfflineTransaction({
        offlineId: txOfflineId,
        outletId: selectedOutletId,
        items: offlineItems,
        paymentMethod,
        totalAmount,
        issuedVouchers: issuedVouchers.length > 0 ? issuedVouchers : undefined,
        redeemedVoucherCode: redeemedVoucherCode || undefined,
        notes: `Order ${orderNumber}`,
      }, txOfflineId);

      // Hapus draft keranjang aktif karena transaksi sudah tersimpan di queue
      localStorage.removeItem(`poci_draft_cart_${selectedOutletId}`);

      const applyLocalSuccessState = (isOfflineMode: boolean, deductions: any[] = []) => {
        if (paymentMethod === "Cash") {
          setTodayCashIn((prev) => {
            const updated = prev + totalAmount;
            localStorage.setItem("cached_poci_today_cash_in_" + selectedOutletId, String(updated));
            return updated;
          });
        }
        deductPremixForCart(cart);
        setTodayCupsSold((prev) => {
          const updated = prev + targetEligibleCups;
          localStorage.setItem("cached_poci_today_cups_" + selectedOutletId, String(updated));
          return updated;
        });
        saveLocalSaleHistory(selectedOutletId, {
          orderId: receiptToPrint.orderId,
          offlineId: txOfflineId,
          timestamp: receiptToPrint.timestamp,
          items: receiptToPrint.items.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            price: it.price,
            subtotal: it.subtotal,
          })),
          totalAmount: receiptToPrint.totalAmount,
          paymentMethod: receiptToPrint.paymentMethod,
        });
        setPendingSyncCount(getPendingTransactions().length);
        setLastDeductions(deductions);
        setCompletedReceipt({
          ...receiptToPrint,
          isOffline: isOfflineMode,
        });
        setCheckoutSuccess(true);
        setAutoCloseSeconds(5);
        setIsTimerPaused(false);
        setCart([]);
        setIsPromoApplied(false);
        setPromoMessage(null);
        setRedeemedVoucherCode(null);
        setIsMobileCartOpen(false);
      };

      if (!isOnline) {
        applyLocalSuccessState(true);
        return;
      }

      // AbortController dengan batas timeout 8.000 ms agar kasir tidak terhenti saat koneksi hang
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            outletId: selectedOutletId,
            items: payloadItems,
            paymentMethod,
            issuedVouchers: issuedVouchers.length > 0 ? issuedVouchers : undefined,
            redeemedVoucherCode: redeemedVoucherCode || undefined,
            offlineId: txOfflineId,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = await res.json();
          if (data?.success || data?.synced) {
            // Berhasil tersinkron dan terkonfirmasi JSON -> baru hapus dari antrean offline
            removePendingTransaction(txOfflineId);
            applyLocalSuccessState(false, data.inventoryDeductions || []);
            loadData();
            try {
              localStorage.setItem("poci_sync_event", String(Date.now()));
              const ch = new BroadcastChannel("poci_pos_sync");
              ch.postMessage({ type: "TRANSACTION_COMPLETED", timestamp: Date.now() });
              ch.close();
            } catch {}
          } else {
            applyLocalSuccessState(true);
          }
        } else if (res.status >= 500 || res.status === 401 || res.status === 403 || !contentType.includes("application/json")) {
          // Server 5xx, sesi auth/gate habis, atau redirect HTML Cloudflare -> Transaksi tetap aman di antrean offline
          console.warn("Checkout fallback to offline queue, status:", res.status);
          applyLocalSuccessState(true);
        } else {
          // Client error valid (400, 422, stok kurang, dll) -> Batalkan antrean offline dan tampilkan error
          const data = await res.json();
          removePendingTransaction(txOfflineId);
          saveLocalSaleHistory(selectedOutletId, {
          orderId: receiptToPrint.orderId,
          offlineId: txOfflineId,
          timestamp: receiptToPrint.timestamp,
          items: receiptToPrint.items.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            price: it.price,
            subtotal: it.subtotal,
          })),
          totalAmount: receiptToPrint.totalAmount,
          paymentMethod: receiptToPrint.paymentMethod,
        });
        setPendingSyncCount(getPendingTransactions().length);
          const errMsg = data.error || "Gagal checkout transaksi.";
          if (data.problematicProductIds && Array.isArray(data.problematicProductIds) && data.problematicProductIds.length > 0) {
            const shouldRemove = confirm(
              `${errMsg}\n\nApakah Anda ingin langsung menghapus produk yang bermasalah tersebut dari keranjang pesanan?`
            );
            if (shouldRemove) {
              setCart((prev) => prev.filter((item) => !data.problematicProductIds.includes(item.product.id)));
            }
          } else {
            alert(errMsg);
          }
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        // Timeout atau koneksi putus -> Transaksi sudah ada di antrean offline, lanjut cetak nota offline
        console.warn("Network request failed or timed out, keeping in offline queue:", err);
        applyLocalSuccessState(true);
      }
    });
  };

  // Print handler cerdas: Web Serial (COM Port SPP), Web Bluetooth (BLE), RawBT (Android APK), atau Browser Print fallback
  const handlePrintReceipt = async (forceBluetoothPrompt = false, forceSerialPrompt = false) => {
    if (!completedReceipt) return;

    // Hentikan timer auto-close sementara hanya saat proses pairing / dialog manual berjalan
    if (forceBluetoothPrompt || forceSerialPrompt) {
      setIsTimerPaused(true);
    }

    // 1. Prioritas Port COM Server Windows (jika diaktifkan atau dipilih untuk EPPOS RPPO2N COM7)
    const savedComPort = typeof window !== "undefined" ? localStorage.getItem("poci_laptop_com_port") : null;
    if (!isAndroidDevice() && (forceSerialPrompt || savedComPort)) {
      const targetPort = savedComPort || "COM7";
      setIsPrintingBt(true);
      setPrintStatusMessage(null);
      try {
        const escposBase64 = encodeReceiptBase64(completedReceipt);
        const res = await fetch("/api/print/com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ port: targetPort, escposBase64 }),
        });
        const resData = await res.json();
        if (!res.ok) {
          throw new Error(resData.error || `Gagal cetak ke ${targetPort}`);
        }
        if (typeof window !== "undefined") {
          localStorage.setItem("poci_laptop_com_port", targetPort);
        }
        setPrintStatusMessage({
          text: `Struk berhasil dicetak ke Printer ${targetPort}!`,
          type: "success",
        });
        setTimeout(() => {
          handleFinishTransaction();
        }, 1200);
        return;
      } catch (err: any) {
        setPrintStatusMessage({
          text: err?.message || `Gagal cetak ke ${targetPort}. Pastikan printer menyala.`,
          type: "error",
        });
        return;
      } finally {
        setIsPrintingBt(false);
      }
    }

    if (bluetoothPrinter.isConnected() || forceBluetoothPrompt) {
      if (!bluetoothPrinter.isSupported()) {
        if (isAndroidDevice()) {
          const sent = printReceiptViaRawBT(completedReceipt);
          setPrintStatusMessage({
            text: sent
              ? "Mengirim struk ke RawBT Printer (Android)..."
              : "Gagal membuka RawBT. Pastikan aplikasi RawBT terpasang.",
            type: sent ? "success" : "warning",
          });
          setTimeout(() => setPrintStatusMessage(null), 4000);
          return;
        }
        setPrintStatusMessage({
          text: "Web Bluetooth tidak aktif di URL ini. Buka via http://localhost:3000 atau https://kasir.ya-kasir-tehpoci.my.id di Chrome.",
          type: "error",
        });
        return;
      }

      setIsPrintingBt(true);
      setPrintStatusMessage(null);
      try {
        await bluetoothPrinter.print(completedReceipt);
        setPrintStatusMessage({
          text: `Struk berhasil dicetak ke ${bluetoothPrinter.getDeviceName() || "Printer Bluetooth"}!`,
          type: "success",
        });
        setTimeout(() => {
          handleFinishTransaction();
        }, 1200);
        return;
      } catch (err: any) {
        const isCancelled =
          err?.name === "BluetoothUserCancelledError" ||
          err?.name === "NotFoundError" ||
          err?.message?.toLowerCase().includes("cancel") ||
          err?.message?.toLowerCase().includes("batal") ||
          err?.message?.toLowerCase().includes("user selected no device");

        if (isCancelled) {
          setPrintStatusMessage({
            text: "Pencarian printer Bluetooth dibatalkan oleh kasir.",
            type: "warning",
          });
          setTimeout(() => setPrintStatusMessage(null), 3000);
          return;
        } else if (isAndroidDevice()) {
          printReceiptViaRawBT(completedReceipt);
          setPrintStatusMessage({
            text: "Mengalihkan cetak ke aplikasi RawBT Android...",
            type: "warning",
          });
        } else if (forceBluetoothPrompt) {
          setPrintStatusMessage({
            text: `Gagal koneksi Bluetooth: ${err?.message || "Perangkat tidak mendukung BLE / tidak ditemukan"}. Jika printer Bluetooth Classic, pasang via COM Port Windows atau kabel USB.`,
            type: "error",
          });
        } else {
          setPrintStatusMessage({
            text: `Bluetooth gagal (${err?.message || "tidak terhubung"}). Membuka dialog cetak browser...`,
            type: "warning",
          });
          setTimeout(() => {
            printReceiptViaBrowser();
          }, 300);
        }
      } finally {
        setIsPrintingBt(false);
      }
    } else if (isAndroidDevice()) {
      // Perangkat Android (Huawei APK / Tablet): langsung kirim ESC/POS ke RawBT Print Service
      const sent = printReceiptViaRawBT(completedReceipt);
      setPrintStatusMessage({
        text: sent
          ? "Struk dikirim ke RawBT Printer!"
          : "Pastikan aplikasi RawBT Print Service terpasang di Android.",
        type: sent ? "success" : "warning",
      });
      if (sent) {
        setIsTimerPaused(false);
        setAutoCloseSeconds(2);
        // Tutup popup otomatis begitu selesai dari RawBT atau setelah 1.8 detik
        const closeOnReturn = () => {
          if (document.visibilityState === "visible") {
            document.removeEventListener("visibilitychange", closeOnReturn);
            window.removeEventListener("focus", closeOnReturn);
            setTimeout(() => handleFinishTransaction(), 300);
          }
        };
        document.addEventListener("visibilitychange", closeOnReturn);
        window.addEventListener("focus", closeOnReturn);
        setTimeout(() => {
          document.removeEventListener("visibilitychange", closeOnReturn);
          window.removeEventListener("focus", closeOnReturn);
          handleFinishTransaction();
        }, 2000);
      }
    } else {
      // Laptop/Desktop tanpa koneksi Bluetooth: gunakan dialog print browser
      printReceiptViaBrowser();
      setTimeout(() => {
        handleFinishTransaction();
      }, 1000);
    }
  };

  const handlePrintBrowser = () => {
    handlePrintReceipt(false);
  };

  const handlePrintBluetooth = async () => {
    handlePrintReceipt(true);
  };

  // Auto-close modal struk setelah checkout sukses (countdown 5 detik)
  useEffect(() => {
    if (!checkoutSuccess || autoCloseSeconds === null || isTimerPaused) return;

    if (autoCloseSeconds <= 0) {
      handleFinishTransaction();
      return;
    }

    const timer = setTimeout(() => {
      setAutoCloseSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearTimeout(timer);
  }, [checkoutSuccess, autoCloseSeconds, isTimerPaused]);

  // Memicu pembukaan Cash Drawer saja (tanpa cetak kertas) untuk pembayaran tunai
  const triggerCashDrawerOnly = async () => {
    try {
      const savedComPort = typeof window !== "undefined" ? localStorage.getItem("poci_laptop_com_port") : null;
      if (!isAndroidDevice() && savedComPort) {
        const res = await fetch("/api/print/com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ port: savedComPort, escposBase64: encodeCashDrawerKickBase64() }),
        });
        if (res.ok) {
          setPrintStatusMessage({ text: `Laci kasir dibuka melalui ${savedComPort}.`, type: "success" });
        }
        return;
      }
      if (bluetoothPrinter.isConnected()) {
        await bluetoothPrinter.openCashDrawer();
        setPrintStatusMessage({ text: "Laci kasir dibuka via Bluetooth!", type: "success" });
        return;
      }
      if (isAndroidDevice()) {
        const opened = openCashDrawerViaRawBT();
        if (opened) {
          setPrintStatusMessage({ text: "Perintah buka laci kasir dikirim ke RawBT.", type: "success" });
        }
      }
    } catch (err: any) {
      console.warn("Gagal memicu buka laci kasir:", err);
    }
  };

  // Auto-print saat transaksi berhasil (hanya jika toggle aktif DAN ada printer hardware/RawBT terhubung)
  // Jika Auto-Cetak nonaktif namun pembayaran Cash, tetap picu pembukaan Cash Drawer saja tanpa cetak kertas
  useEffect(() => {
    if (!checkoutSuccess || !completedReceipt) return;
    const hasThermalTarget =
      isAndroidDevice() ||
      bluetoothPrinter.isConnected() ||
      Boolean(typeof window !== "undefined" && localStorage.getItem("poci_laptop_com_port"));
    if (!hasThermalTarget) return;

    if (autoPrintReceipt) {
      const timer = setTimeout(() => {
        handlePrintReceipt(false);
      }, 500);
      return () => clearTimeout(timer);
    }

    if (completedReceipt.paymentMethod === "Cash") {
      const timer = setTimeout(() => {
        triggerCashDrawerOnly();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [checkoutSuccess, completedReceipt, autoPrintReceipt]);

  const handleFinishTransaction = () => {
    if (completedReceipt) {
      updateOrderPrepOverlay(completedReceipt);
    }
    setIsCheckoutModalOpen(false);
    setCheckoutSuccess(false);
    setCompletedReceipt(null);
    setCashReceivedInput("");
    setLastDeductions([]);
    setPrintStatusMessage(null);
    setIsMobileCartOpen(false); // Tutup accordion cart secara default setelah transaksi selesai
    setAutoCloseSeconds(null);
    setIsTimerPaused(false);
  };

  const renderPromoFulfillmentControls = (item: CartItem) => {
    if (!item.isPromoFree) return null;
    if (item.isRedeemedVoucher) {
      return (
        <div className="mt-1.5 p-1.5 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-950 flex items-center justify-between gap-2">
          <span className="truncate">🎟️ Kode: <strong>{item.voucherCode}</strong></span>
          <span className="text-emerald-700 font-bold shrink-0">🥤 Disajikan Fisik</span>
        </div>
      );
    }
    if (item.isPromoVoucher) {
      return (
        <div className="mt-1.5 p-1.5 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 flex items-center justify-between gap-2">
          <span className="truncate">🎟️ Kode: <strong>{item.voucherCode}</strong> (Struk)</span>
          <button
            type="button"
            onClick={() => togglePromoVoucherMode(item.id)}
            className="text-emerald-700 font-extrabold underline shrink-0 hover:text-emerald-900 cursor-pointer"
          >
            Sajikan Fisik?
          </button>
        </div>
      );
    }
    return (
      <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-800 gap-2">
        <span>🥤 Disajikan fisik sekarang</span>
        <button
          type="button"
          onClick={() => togglePromoVoucherMode(item.id)}
          className="text-amber-800 font-extrabold underline shrink-0 hover:text-amber-950 cursor-pointer"
        >
          Ubah Jadi Voucher?
        </button>
      </div>
    );
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Helper untuk menghilangkan label (JUMBO) pada varian rasa di kasir FE
  const formatProductName = (name: string) => {
    if (!name) return "";
    if (name.toLowerCase().includes("jasmine")) return name;
    return name.replace(/\s*[\(\[]?(jumbo|reguler|regular)[\)\]]?/gi, "").trim();
  };

  const cupRegMaterial = rawMaterials.find((m) => m.name === "Cup Reguler");
  const cupJumboMaterial = rawMaterials.find((m) => m.name === "Cup Jumbo");
  const teaPremixMaterial = rawMaterials.find((m) => m.name === "Kantong Teh" || m.name === "Liquid Tea Premix");
  const gulaCairMaterial = rawMaterials.find(
    (m) => m.name === "Gula Cair" || (m.name.toLowerCase().includes("gula cair") || (m.name.toLowerCase() === "gula" && !m.name.toLowerCase().includes("pasir")))
  );
  const gulaPasirMaterial = rawMaterials.find((m) => m.name.toLowerCase().includes("gula pasir"));
  const currentGulaInCart = gulaCairMaterial ? (cartMaterialUsage.get(gulaCairMaterial.id) || 0) : 0;
  const availableGulaStockMl = Math.max(0, (gulaCairMaterial?.current_stock || 0) - currentGulaInCart);
  // 1 Minuman Jumbo Normal = 50 ml Gula Cair
  const gulaJumboCupsLeft = Math.floor(availableGulaStockMl / 50);
  const isGulaLow = Boolean(gulaCairMaterial && gulaJumboCupsLeft <= 6); // Alert jika sisa <= 6 minuman jumbo normal
  const isGulaCritical = Boolean(gulaCairMaterial && gulaJumboCupsLeft <= 2); // Kritis jika sisa 0 - 2 cup

  // Stok Gula Pasir di Kedai (dalam gram, 1 kg = 1000 gr)
  const availableGulaPasirStockGram = Math.max(0, gulaPasirMaterial?.current_stock || 0);
  const gulaPasirBatchesLeft = Math.floor(availableGulaPasirStockGram / 1000);
  const isGulaPasirLow = Boolean(gulaPasirMaterial && availableGulaPasirStockGram < 3000); // Alert jika < 3 kg
  const isGulaPasirEmpty = Boolean(gulaPasirMaterial && availableGulaPasirStockGram < 1000); // Kritis jika < 1 kg

  // Stok Larutan Premix (Jasmine & Vanilla) dari database BoothStock
  const premixJasmineMaterial = rawMaterials.find((m) => m.name.toLowerCase().includes("larutan premix jasmine"));
  const premixVanillaMaterial = rawMaterials.find((m) => m.name.toLowerCase().includes("larutan premix vanilla"));
  const premixJasmineMl = Math.max(0, premixJasmineMaterial?.current_stock || 0);
  const premixVanillaMl = Math.max(0, premixVanillaMaterial?.current_stock || 0);
  const totalPremixMl = premixJasmineMl + premixVanillaMl;

  // Alert premix per jenis (hanya jenis yang punya baris stok), reaktif terhadap isi keranjang aktif
  const premixAlerts = useMemo(() => {
    return (
      [
        { type: "jasmine", label: "Premix Jasmine", mat: premixJasmineMaterial },
        { type: "vanilla", label: "Premix Vanilla", mat: premixVanillaMaterial },
      ] as const
    ).flatMap(({ type, label, mat }) => {
      if (!mat) return [];
      const availableMl = Math.max(0, Math.max(0, mat.current_stock) - calculateCartPremixMl(cart, type));
      return [
        {
          type,
          label,
          availableMl,
          jumboLeft: Math.floor(availableMl / 200),
          regulerLeft: Math.floor(availableMl / 180),
          isLow: availableMl <= 3000 && availableMl > 1500,
          isCritical: availableMl <= 1500,
        },
      ];
    });
  }, [premixJasmineMaterial, premixVanillaMaterial, cart]);

  const handleDismissStockAlert = useCallback(() => setStockAlertMessage(null), []);
  const handleDismissBrewSuccess = useCallback(() => setBrewSuccessToast(null), []);
  const handleDismissSugarSuccess = useCallback(() => setSugarSuccessToast(null), []);
  const handleDismissBrewAlert = useCallback(() => setIsBrewAlertDismissed(true), []);
  const handleDismissSugarAlert = useCallback(() => setIsSugarAlertDismissed(true), []);
  const handleOpenBrewConfirm = useCallback((type: "jasmine" | "vanilla") => {
    setBrewTeaType(type);
    setIsBrewConfirmModalOpen(true);
  }, []);
  const handleOpenBrewModal = useCallback(() => setIsBrewModalOpen(true), []);
  const handleOpenSugarModal = useCallback(() => setIsSugarModalOpen(true), []);
  const isTeaLow = premixAlerts.some((a) => a.isLow);
  const isTeaCritical = premixAlerts.some((a) => a.isCritical);
  const currentOutletObj = outlets.find((o) => o.id === selectedOutletId) || outlets[0];
  const isShiftClosed = !isSimulationMode && currentOutletObj?.shift_status === "closed";
  const isClosedTodayOutlet = isClosedOn(new Date(), parseClosedDays(currentOutletObj?.closedDays));
  const dailyTargetCups = currentOutletObj?.target_cups || 100;
  const initialCash = isShiftClosed ? 0 : (currentOutletObj?.initial_cash || 0);
  const currentCashBalance = isShiftClosed ? 0 : Math.max(0, initialCash + todayCashIn - todayExpenseTotal);

  // Notifikasi chime otomatis saat stok gula pertama kali menyentuh zona reminder (<= 6 cup)
  const prevGulaLowRef = useRef<boolean>(false);
  useEffect(() => {
    if (isGulaLow && !prevGulaLowRef.current) {
      playBrewAlertChime();
      setIsSugarAlertDismissed(false);
    }
    prevGulaLowRef.current = isGulaLow;
  }, [isGulaLow]);

  // Notifikasi chime & buka alert otomatis saat sisa teh dispenser menyentuh zona reminder / kritis
  const prevTeaLowRef = useRef<boolean>(false);
  useEffect(() => {
    if ((isTeaLow || isTeaCritical) && !prevTeaLowRef.current) {
      playBrewAlertChime();
      setIsBrewAlertDismissed(false);
    }
    prevTeaLowRef.current = isTeaLow || isTeaCritical;
  }, [isTeaLow, isTeaCritical]);

  const prevTeaCriticalRef = useRef<boolean>(false);
  useEffect(() => {
    if (isTeaCritical && !prevTeaCriticalRef.current) {
      setIsBrewAlertDismissed(false);
    }
    prevTeaCriticalRef.current = isTeaCritical;
  }, [isTeaCritical]);

  const handleToggleMobileOperasional = useCallback(() => {
    setIsMobileOperasionalOpen((prev) => !prev);
  }, []);
  const handleCloseMobileOperasional = useCallback(() => {
    setIsMobileOperasionalOpen(false);
  }, []);
  const handleOpenOutletPinModal = useCallback(() => {
    setOutletPinInput("");
    setOutletPinError(null);
    setIsOutletPinVerified(false);
    setTempSwitchOutletId(selectedOutletId);
    setIsOutletPinModalOpen(true);
  }, [selectedOutletId]);
  const handleOpenOpeningModal = useCallback(() => {
    openOpeningModal();
  }, [outlets, selectedOutletId, rawMaterials]);
  const handleOpenExpenseModal = useCallback(() => {
    setExpenseMessage(null);
    setIsExpenseModalOpen(true);
    loadTodayExpenses();
  }, [selectedOutletId]);
  const handleToggleSimulationMode = useCallback(() => {
    setIsSimulationMode((prev) => {
      const next = !prev;
      if (!next) setCart([]);
      return next;
    });
  }, []);
  const handleToggleLiteMode = useCallback(() => {
    toggleLiteMode();
  }, []);
  const handleOpenLocalHistory = useCallback(() => setIsLocalHistoryOpen(true), []);
  const handleRefreshPantun = useCallback(() => {
    fetchPantun(true);
  }, [outlets, selectedOutletId, todayCupsSold]);
  const handleTogglePantunCollapsed = useCallback(() => {
    setIsPantunCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("poci_pantun_collapsed", String(next));
      } catch {}
      return next;
    });
  }, []);

  return (
    <div className={`min-h-screen bg-slate-100 flex flex-col ${isLiteMode ? "lite-mode" : ""}`}>
      {/* Top Navbar & Offline Sync Banner */}
      <PosHeader
        currentOutletObj={currentOutletObj}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        isSyncing={isSyncing}
        syncErrorMessage={syncErrorMessage}
        onSync={handleSync}
        isMobileOperasionalOpen={isMobileOperasionalOpen}
        onToggleMobileOperasional={handleToggleMobileOperasional}
        onCloseMobileOperasional={handleCloseMobileOperasional}
        onOpenOutletPinModal={handleOpenOutletPinModal}
        onOpenOpeningModal={handleOpenOpeningModal}
        onOpenExpenseModal={handleOpenExpenseModal}
        showSimulationButton={showSimulationButton}
        isSimulationMode={isSimulationMode}
        onToggleSimulationMode={handleToggleSimulationMode}
        isLiteMode={isLiteMode}
        onToggleLiteMode={handleToggleLiteMode}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-2.5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 pb-28 lg:pb-6">
        {/* Left Column: Menu Catalog */}
        <div className="lg:col-span-8 flex flex-col space-y-3 sm:space-y-4">
          <PosStatusStrip
            outletName={currentOutletObj?.name}
            isShiftClosed={isShiftClosed}
            isServerShiftClosed={currentOutletObj?.shift_status === "closed"}
            onOpenOpeningModal={handleOpenOpeningModal}
            onOpenBrewModal={handleOpenBrewModal}
            onOpenSugarModal={handleOpenSugarModal}
            onOpenLocalHistory={handleOpenLocalHistory}
            onOpenExpenseModal={handleOpenExpenseModal}
            premixJasmineMl={premixJasmineMl}
            premixVanillaMl={premixVanillaMl}
            totalPremixMl={totalPremixMl}
            availableGulaStockMl={availableGulaStockMl}
            isGulaLow={isGulaLow}
            isGulaCritical={isGulaCritical}
            todayCupsSold={todayCupsSold}
            dailyTargetCups={dailyTargetCups}
            initialCash={initialCash}
            todayCashIn={todayCashIn}
            todayExpenseTotal={todayExpenseTotal}
            currentCashBalance={currentCashBalance}
            pantunText={pantunText}
            isPantunLoading={isPantunLoading}
            isPantunCollapsed={isPantunCollapsed}
            onRefreshPantun={handleRefreshPantun}
            onTogglePantunCollapsed={handleTogglePantunCollapsed}
          />

          <StockAlertBanners
            stockAlertMessage={stockAlertMessage}
            onDismissStockAlert={handleDismissStockAlert}
            brewSuccessToast={brewSuccessToast}
            onDismissBrewSuccess={handleDismissBrewSuccess}
            sugarSuccessToast={sugarSuccessToast}
            onDismissSugarSuccess={handleDismissSugarSuccess}
            isBrewAlertDismissed={isBrewAlertDismissed}
            onDismissBrewAlert={handleDismissBrewAlert}
            premixAlerts={premixAlerts}
            onOpenBrewConfirm={handleOpenBrewConfirm}
            onOpenBrewModal={handleOpenBrewModal}
            isSugarAlertDismissed={isSugarAlertDismissed}
            onDismissSugarAlert={handleDismissSugarAlert}
            isGulaLow={isGulaLow}
            isGulaCritical={isGulaCritical}
            availableGulaStockMl={availableGulaStockMl}
            gulaJumboCupsLeft={gulaJumboCupsLeft}
            isSugarRefilling={isSugarRefilling}
            onPromptSugarRefill={promptSugarRefillConfirm}
            onOpenSugarModal={handleOpenSugarModal}
          />

          <ProductGrid
            loading={loading}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            groupedFlavors={groupedFlavors}
            filteredFlavors={filteredFlavors}
            availabilityMap={productAvailabilityMap}
            isShiftClosed={isShiftClosed}
            onAddToCart={addToCart}
          />
        </div>
{/* Right Column: Active Cart & Checkout (Desktop Only - Fit 800px+ Viewport Without Clipping) */}
        <CartPanel
          outletCode={currentOutletObj?.code}
          cart={cart}
          splitSugarItemIds={splitSugarItemIds}
          onToggleSplitSugar={handleToggleSplitSugar}
          onClearCart={clearCart}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeFromCart}
          onUpdateSugarBreakdown={updateSugarBreakdown}
          onSetSingleSugarLevel={setSingleSugarLevel}
          onUpdateItemNotes={updateItemNotes}
          formatProductName={formatProductName}
          getEffectiveItemPrice={getEffectiveItemPrice}
          renderPromoFulfillmentControls={renderPromoFulfillmentControls}
          isPromoApplied={isPromoApplied}
          promoCampaign={promoCampaign}
          flavoredTeaCount={flavoredTeaCount}
          isFruitTebusActive={isFruitTebusActive}
          hasFruitTeaInCart={hasFruitTeaInCart}
          isEsTehJumbo={isEsTehJumbo}
          promoCodeInput={promoCodeInput}
          onPromoCodeInputChange={setPromoCodeInput}
          onApplyPromoCode={handleApplyPromoClick}
          promoMessage={promoMessage}
          totalCupsCount={totalCupsCount}
          totalAmount={totalAmount}
          onPayCash={handlePayCash}
          onPayQris={handlePayQris}
        />
      </main>

      {/* Mobile / Tablet (< lg) Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-sm p-2.5 sm:p-3 block lg:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Sisi Kiri: Ringkasan Keranjang & Pemicu Drawer */}
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(!isMobileCartOpen)}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer active:scale-95 transition"
          >
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <ShoppingBag className="w-5 h-5" />
              </div>
              {totalCupsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow">
                  {totalCupsCount}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 font-mono font-black text-sm sm:text-base text-slate-900">
                <span>{formatRupiah(totalAmount)}</span>
                <ChevronUp
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    isMobileCartOpen ? "rotate-180" : ""
                  }`}
                />
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">
                {totalCupsCount > 0
                  ? `${totalCupsCount} cup · Ketuk lihat rincian`
                  : "Keranjang kosong · Sentuh menu"}
              </p>
            </div>
          </button>

          {/* Sisi Kanan: Tombol Aksi Cepat Bayar Tunai & QRIS */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                setPaymentMethod("Cash");
                setCashReceivedInput(formatNumberWithDots(totalAmount));
                setIsCheckoutModalOpen(true);
              }}
              className="px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <Banknote className="w-4 h-4 text-emerald-400" />
              <span>Tunai</span>
            </button>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                setPaymentMethod("QRIS");
                setIsCheckoutModalOpen(true);
              }}
              className="px-3 sm:px-4 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <QrCode className="w-4 h-4 text-white" />
              <span>QRIS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Bottom Sheet Drawer (Hanya Muncul saat Diklik) */}
      {isMobileCartOpen && (
        <div className="fixed inset-0 z-50 block lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileCartOpen(false)}
            className="absolute inset-0 bg-slate-950/75 transition-opacity animate-in fade-in"
          />

          {/* Drawer Container */}
          <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-sm border-t border-slate-200 max-h-[85vh] flex flex-col">
            {/* Drawer Header */}
            <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-700" />
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Pesanan Aktif ({currentOutletObj?.code})
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                  {totalCupsCount} cup
                </span>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer mr-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Kosongkan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Drawer Body (Items List) */}
            <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-2.5">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <ShoppingBag className="w-10 h-10 mx-auto stroke-1 text-slate-300 mb-1.5" />
                  <p className="text-sm font-bold text-slate-600">Keranjang masih kosong</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sentuh menu minuman atau masukkan voucher di bawah
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const b = item.sugarBreakdown || {
                    normal: item.sugarLevel === "normal" ? item.quantity : 0,
                    less: item.sugarLevel === "less" ? item.quantity : 0,
                    tawar: item.sugarLevel === "tawar" ? item.quantity : 0,
                  };
                  const isMixed = [b.normal, b.less, b.tawar].filter((v) => v > 0).length > 1;
                  const showStepper = isMixed || splitSugarItemIds.has(item.id);

                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-2"
                    >
                      {/* Baris 1: Nama Produk & Stepper Qty */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                              {formatProductName(item.product.name)}
                            </h4>
                            {item.isRedeemedVoucher ? (
                              <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-emerald-700 text-white shrink-0">
                                🎟️ KLAIM VOUCHER
                              </span>
                            ) : item.isPromoVoucher ? (
                              <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-amber-600 text-white shrink-0">
                                🎟️ VOUCHER STRUK
                              </span>
                            ) : item.isPromoFree ? (
                              <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-amber-500 text-white shrink-0">
                                PROMO GRATIS
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[11px] font-mono mt-0.5">
                            {item.isPromoFree ? (
                              <>
                                <span className="line-through text-slate-400 mr-1 text-[11px]">{formatRupiah(item.product.price)}</span>
                                <span className="text-emerald-700 font-black">
                                  {item.isPromoVoucher ? "Rp 0 (VOUCHER)" : item.isRedeemedVoucher ? "Rp 0 (KLAIM)" : "Rp 0 (GRATIS)"}
                                </span>
                              </>
                            ) : getEffectiveItemPrice(item) < item.product.price ? (
                              item.quantity > 1 ? (
                                <span className="text-amber-700 font-black">
                                  1x {formatRupiah(4000)} (TEBUS MURAH) + {item.quantity - 1}x {formatRupiah(item.product.price)}
                                </span>
                              ) : (
                                <>
                                  <span className="line-through text-slate-400 mr-1 text-[11px]">{formatRupiah(item.product.price)}</span>
                                  <span className="text-amber-700 font-black">{formatRupiah(getEffectiveItemPrice(item))} (TEBUS MURAH)</span>
                                </>
                              )
                            ) : (
                              <span className="text-emerald-700 font-semibold">{formatRupiah(item.product.price)}</span>
                            )}
                          </div>
                          {renderPromoFulfillmentControls(item)}
                        </div>

                        {/* Stepper Jumlah Cup & Tombol Hapus */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-6 h-6 rounded flex items-center justify-center bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 active:scale-90 transition font-black cursor-pointer shadow-2xs"
                            >
                              <Minus className="w-3 h-3 stroke-[2.5]" />
                            </button>
                            <span className="w-5 text-center font-mono font-black text-xs text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.isPromoFree}
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-6 h-6 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white active:scale-90 transition font-black cursor-pointer shadow-2xs disabled:opacity-40"
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((i) => i.id !== item.id))}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Baris 2: Pemilih Level Gula (termasuk bonus promo fisik) */}
                      {!item.product.name.includes("Topping") && !item.isPromoVoucher && (
                        <div className="pt-1.5 border-t border-slate-100">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-600 font-bold">Porsi Gula:</span>
                            {showStepper ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSplitSugarItemIds((prev) => {
                                    const next = new Set(prev);
                                    next.delete(item.id);
                                    return next;
                                  });
                                  setSingleSugarLevel(item.id, item.sugarLevel || "normal");
                                }}
                                className="text-xs text-slate-600 hover:text-slate-800 font-extrabold underline cursor-pointer"
                              >
                                Samakan Semua
                              </button>
                            ) : item.quantity > 1 ? (
                              <button
                                type="button"
                                onClick={() => setSplitSugarItemIds((prev) => new Set(prev).add(item.id))}
                                className="text-xs text-emerald-700 hover:text-emerald-900 font-extrabold underline cursor-pointer"
                              >
                                + Bagi Porsi?
                              </button>
                            ) : null}
                          </div>

                          {showStepper ? (
                            /* Multi-Counter Stepper untuk Porsi Campur */
                            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                              {/* Normal */}
                              <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.normal > 0 ? "bg-white border-emerald-300 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                                <span className={`text-[10px] font-black leading-tight ${b.normal > 0 ? "text-emerald-800" : "text-slate-500"}`}>Normal</span>
                                <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">{item.product.name.toLowerCase().includes("reguler") ? "40ml" : "50ml"}</span>
                                <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                                  <button
                                    type="button"
                                    disabled={b.normal === 0}
                                    onClick={() => updateSugarBreakdown(item.id, "normal", -1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                  <span className={`font-mono font-black text-xs ${b.normal > 0 ? "text-emerald-700" : "text-slate-400"}`}>{b.normal}</span>
                                  <button
                                    type="button"
                                    disabled={b.normal >= item.quantity || (b.less === 0 && b.tawar === 0)}
                                    onClick={() => updateSugarBreakdown(item.id, "normal", 1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                </div>
                              </div>
                              {/* Less */}
                              <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.less > 0 ? "bg-white border-amber-300 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                                <span className={`text-[10px] font-black leading-tight ${b.less > 0 ? "text-amber-800" : "text-slate-500"}`}>Less</span>
                                <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">20ml</span>
                                <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                                  <button
                                    type="button"
                                    disabled={b.less === 0}
                                    onClick={() => updateSugarBreakdown(item.id, "less", -1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                  <span className={`font-mono font-black text-xs ${b.less > 0 ? "text-amber-700" : "text-slate-400"}`}>{b.less}</span>
                                  <button
                                    type="button"
                                    disabled={b.less >= item.quantity || (b.normal === 0 && b.tawar === 0)}
                                    onClick={() => updateSugarBreakdown(item.id, "less", 1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-amber-500 hover:bg-amber-600 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                </div>
                              </div>
                              {/* Tawar */}
                              <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.tawar > 0 ? "bg-white border-slate-400 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                                <span className={`text-[10px] font-black leading-tight ${b.tawar > 0 ? "text-slate-900" : "text-slate-500"}`}>Tawar</span>
                                <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">0ml</span>
                                <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                                  <button
                                    type="button"
                                    disabled={b.tawar === 0}
                                    onClick={() => updateSugarBreakdown(item.id, "tawar", -1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                  <span className={`font-mono font-black text-xs ${b.tawar > 0 ? "text-slate-900" : "text-slate-400"}`}>{b.tawar}</span>
                                  <button
                                    type="button"
                                    disabled={b.tawar >= item.quantity || (b.normal === 0 && b.less === 0)}
                                    onClick={() => updateSugarBreakdown(item.id, "tawar", 1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-slate-700 hover:bg-slate-800 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Segmented 1-Row Toggle Ringkas */
                            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                              <button
                                type="button"
                                onClick={() => setSingleSugarLevel(item.id, "normal")}
                                className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                                  item.sugarLevel === "normal"
                                    ? "bg-white text-emerald-800 shadow-2xs border border-emerald-300 font-black"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                <span>Normal</span>
                                <span className="text-[8.5px] opacity-70 font-mono">{item.product.name.toLowerCase().includes("reguler") ? "40ml" : "50ml"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSingleSugarLevel(item.id, "less")}
                                className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                                  item.sugarLevel === "less"
                                    ? "bg-white text-amber-800 shadow-2xs border border-amber-300 font-black"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                <span>Less</span>
                                <span className="text-[8.5px] opacity-70 font-mono">20ml</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSingleSugarLevel(item.id, "tawar")}
                                className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                                  item.sugarLevel === "tawar"
                                    ? "bg-white text-slate-900 shadow-2xs border border-slate-400 font-black"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                <span>Tawar</span>
                                <span className="text-[8.5px] opacity-70 font-mono">0ml</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Baris 3: Catatan Khusus */}
                      {!item.isPromoFree && (
                        <div className="pt-1">
                          <input
                            type="text"
                            placeholder="Catatan khusus (cth: es sedikit, pisah cup)..."
                            value={item.notes || ""}
                            onChange={(e) => updateItemNotes(item.id, e.target.value)}
                            className="w-full px-2 py-1 text-[10px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Drawer Footer (Promo + Checkout) */}
            <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-slate-50/80 shrink-0 space-y-2.5">
              {/* Promo input row */}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Kode Diskon / Voucher (cth: A7K9P2)"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyPromoCode();
                    }
                  }}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg uppercase font-mono font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleApplyPromoCode()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
                >
                  Terapkan
                </button>
              </div>
              {promoMessage && (
                <p className={`text-[10px] font-bold ${promoMessage.type === "success" ? "text-emerald-700" : "text-rose-600"}`}>
                  {promoMessage.text}
                </p>
              )}

              {/* Total Tagihan */}
              <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                <span className="text-xs text-slate-600 font-semibold">
                  Total ({totalCupsCount} cup):
                </span>
                <span className="text-lg font-black text-emerald-800 font-mono">
                  {formatRupiah(totalAmount)}
                </span>
              </div>

              {/* Tombol Bayar */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={() => {
                    setIsMobileCartOpen(false);
                    setPaymentMethod("Cash");
                    setCashReceivedInput(formatNumberWithDots(totalAmount));
                    setIsCheckoutModalOpen(true);
                  }}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-md text-xs sm:text-sm flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                >
                  <Banknote className="w-4 h-4 text-emerald-400" />
                  <span>Bayar Tunai</span>
                </button>
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={() => {
                    setIsMobileCartOpen(false);
                    setPaymentMethod("QRIS");
                    setIsCheckoutModalOpen(true);
                  }}
                  className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-md text-xs sm:text-sm flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-white" />
                  <span>Bayar QRIS</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* Modal QRIS Checkout */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            {checkoutSuccess ? (
              <ReceiptPreviewModal
                completedReceipt={completedReceipt}
                printStatusMessage={printStatusMessage}
                formatProductName={formatProductName}
                isPrintingBt={isPrintingBt}
                onPrintReceipt={handlePrintReceipt}
                onFinishTransaction={handleFinishTransaction}
                autoCloseSeconds={autoCloseSeconds}
                isTimerPaused={isTimerPaused}
                onToggleTimerPaused={() => setIsTimerPaused(!isTimerPaused)}
                autoPrintReceipt={autoPrintReceipt}
                onToggleAutoPrint={toggleAutoPrint}
                onTriggerCashDrawerOnly={triggerCashDrawerOnly}
              />
            ) : (
              <div className="overflow-y-auto pr-1">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Konfirmasi Pembayaran ({currentOutletObj?.code})
                  </span>
                  <button
                    onClick={() => setIsCheckoutModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 text-sm font-bold"
                  >
                    Batal
                  </button>
                </div>

                <div className="my-4">
                  <div className="flex justify-center gap-2 mb-4">
                    <button
                      onClick={() => setPaymentMethod("QRIS")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        paymentMethod === "QRIS"
                          ? "bg-emerald-600 text-white shadow-md"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <QrCode className="w-4 h-4" />
                      QRIS Digital (Utama)
                    </button>
                    <button
                      onClick={() => setPaymentMethod("Cash")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        paymentMethod === "Cash"
                          ? "bg-emerald-600 text-white shadow-md"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Banknote className="w-4 h-4" />
                      Tunai
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-slate-500">
                    Total Pembayaran
                  </p>
                  <h2 className="text-3xl font-black text-slate-900 font-mono mt-1">
                    {formatRupiah(totalAmount)}
                  </h2>

                  {paymentMethod === "QRIS" ? (
                    <div className="mt-4 p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-emerald-300 inline-block w-full">
                      <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-widest mb-2">
                        QRIS - {currentOutletObj?.name}
                      </div>

                      <div className="relative mx-auto w-44 h-44 bg-white p-3 rounded-xl shadow-inner border border-slate-200 flex flex-col items-center justify-center">
                        <div className="grid grid-cols-6 gap-1 w-full h-full p-2 bg-slate-900 rounded-lg">
                          {Array.from({ length: 36 }).map((_, i) => (
                            <div
                              key={i}
                              className={`${
                                i % 2 === 0 || i % 7 === 0 || i === 15
                                  ? "bg-white"
                                  : "bg-slate-900"
                              } rounded-[2px]`}
                            />
                          ))}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded shadow">
                            ES TEH POCI
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 mt-3 font-medium">
                        Tunjukkan QRIS code untuk pembayaran, tunggu sampai customer memberikan bukti selesai transfer, FOTO bukti transfer dan akses button dibawah.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3 text-left">
                      {/* Kalkulator Tunai Cepat & Kembalian */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">
                            Uang Diterima dari Pelanggan:
                          </label>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            Ketik / Numpad / Tombol Cepat
                          </span>
                        </div>

                        {/* Input Nominal Tunai dengan Titik Ribuan */}
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm text-slate-400 font-mono select-none">
                            Rp
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cashReceivedInput}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, "");
                              setCashReceivedInput(digits ? formatNumberWithDots(digits) : "");
                            }}
                            placeholder={formatNumberWithDots(totalAmount)}
                            className="w-full pl-11 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-lg font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          {cashReceivedInput && (
                            <button
                              type="button"
                              onClick={handleNumpadClear}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                              title="Hapus semua"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* Tombol Nominal Cepat: Uang Pas, 10.000, 20.000, 50.000, 100.000 */}
                        <div className="grid grid-cols-5 gap-1 sm:gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setCashReceivedInput(formatNumberWithDots(totalAmount))}
                            className={`py-2 px-1 rounded-xl text-[10px] sm:text-[11px] font-extrabold border transition cursor-pointer active:scale-95 text-center truncate ${
                              getCashReceivedNum(cashReceivedInput) === totalAmount
                                ? "bg-emerald-600 border-emerald-700 text-white shadow-xs"
                                : "bg-white border-slate-200 text-emerald-800 hover:bg-emerald-50"
                            }`}
                          >
                            Uang Pas
                          </button>
                          {[10000, 20000, 50000, 100000].map((amt) => {
                            const isBelow = amt < totalAmount;
                            const isSelected = getCashReceivedNum(cashReceivedInput) === amt;
                            return (
                              <button
                                key={amt}
                                type="button"
                                disabled={isBelow}
                                onClick={() => setCashReceivedInput(formatNumberWithDots(amt))}
                                className={`py-2 px-0.5 sm:px-1 rounded-xl text-[10px] sm:text-[11px] font-extrabold border transition text-center ${
                                  isBelow
                                    ? "bg-slate-100 border-slate-200 text-slate-300 opacity-50 cursor-not-allowed"
                                    : isSelected
                                    ? "bg-emerald-600 border-emerald-700 text-white shadow-xs cursor-pointer"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer active:scale-95"
                                }`}
                              >
                                {amt.toLocaleString("id-ID")}
                              </button>
                            );
                          })}
                        </div>

                        {/* Touch Keypad Numerik POS */}
                        <div className="pt-1.5 border-t border-slate-200">
                          <div className="grid grid-cols-3 gap-1.5">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                              <button
                                key={digit}
                                type="button"
                                onClick={() => handleNumpadDigit(String(digit))}
                                className="py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-base font-black text-slate-800 shadow-2xs active:scale-95 transition cursor-pointer select-none"
                              >
                                {digit}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleNumpadDigit("000")}
                              className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-black text-slate-700 shadow-2xs active:scale-95 transition cursor-pointer select-none"
                            >
                              000
                            </button>
                            <button
                              type="button"
                              onClick={() => handleNumpadDigit("0")}
                              className="py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-base font-black text-slate-800 shadow-2xs active:scale-95 transition cursor-pointer select-none"
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={handleNumpadBackspace}
                              className="py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-black shadow-2xs active:scale-95 transition flex items-center justify-center cursor-pointer select-none"
                              title="Hapus satu digit"
                            >
                              <Delete className="w-5 h-5" />
                            </button>
                          </div>
                        </div>

                        {/* Baris Hasil Hitung Kembalian */}
                        {(() => {
                          const val = getCashReceivedNum(cashReceivedInput);
                          const change = val - totalAmount;
                          const isShort = val < totalAmount;

                          return (
                            <div
                              className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                                isShort
                                  ? "bg-rose-50 border-rose-200 text-rose-800"
                                  : change > 0
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                                  : "bg-slate-100 border-slate-200 text-slate-700"
                              }`}
                            >
                              <div className="text-left">
                                <p className="text-[11px] font-bold uppercase tracking-wider">
                                  {isShort ? "Uang Kurang:" : "Kembalian Pelanggan:"}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {isShort
                                    ? `Kurang ${formatRupiah(Math.abs(change))}`
                                    : change === 0
                                    ? "Uang pas (tanpa kembalian)"
                                    : "Kembalikan ke pelanggan"}
                                </p>
                              </div>
                              <span
                                className={`text-xl font-black font-mono tracking-tight ${
                                  isShort
                                    ? "text-rose-600"
                                    : change > 0
                                    ? "text-emerald-700"
                                    : "text-slate-600"
                                }`}
                              >
                                {isShort ? formatRupiah(Math.abs(change)) : formatRupiah(change)}
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tombol Konfirmasi Bayar (Nonaktif jika Uang Kurang) */}
                {(() => {
                  const rawCash = getCashReceivedNum(cashReceivedInput);
                  const isCashInvalid = paymentMethod === "Cash" && rawCash < totalAmount;
                  const isDisabled = isProcessing || isCashInvalid;

                  return (
                    <button
                      type="button"
                      onClick={handleExecuteCheckout}
                      disabled={isDisabled}
                      className={`w-full py-3.5 px-6 font-extrabold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2 ${
                        isDisabled
                          ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300 shadow-none"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-[0.99]"
                      }`}
                    >
                      {isProcessing ? (
                        <span className="inline-flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Memproses Transaksi Kedai...
                        </span>
                      ) : paymentMethod === "QRIS" ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Klik button ini SETELAH FOTO BUKTI TRANSFER</span>
                        </>
                      ) : rawCash === 0 ? (
                        <>
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                          <span>Masukkan Nominal Uang Tunai</span>
                        </>
                      ) : rawCash < totalAmount ? (
                        <>
                          <AlertCircle className="w-4 h-4 text-rose-500" />
                          <span>Uang Kurang ({formatRupiah(totalAmount - rawCash)})</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Konfirmasi Uang Tunai Diterima ({formatRupiah(rawCash)})</span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
      {/* ============================================================== */}
      {/* MODAL: PENGELUARAN OPERASIONAL KASIR (ES, GAS, GALON, DLL)     */}
      {/* ============================================================== */}
      {isExpenseModalOpen && (
        <ExpenseModal
          outletName={currentOutletObj?.name}
          expenseCategory={expenseCategory}
          onChangeCategory={setExpenseCategory}
          expenseDescription={expenseDescription}
          onChangeDescription={setExpenseDescription}
          expenseAmount={expenseAmount}
          onChangeAmount={setExpenseAmount}
          expenseMessage={expenseMessage}
          expenseLoading={expenseLoading}
          todayExpenses={todayExpenses}
          todayExpenseTotal={todayExpenseTotal}
          onClose={() => setIsExpenseModalOpen(false)}
          onSubmit={handleCreateExpense}
          onDeleteExpense={handleDeleteExpense}
        />
      )}

      {/* MODAL: BUKA TUTUP SHIFT SELESAI */}

      {/* ============================================================== */}
      {/* MODAL: OPENING KEDAI / BUKA SHIFT BARU                         */}
      {/* ============================================================== */}
      {isOpeningModalOpen && currentOutletObj && (
        <OpeningShiftModal
          outlet={currentOutletObj}
          isClosedTodayOutlet={isClosedTodayOutlet}
          needClosedDayPin={needClosedDayPin}
          closedDayPin={closedDayPin}
          onChangeClosedDayPin={setClosedDayPin}
          openingCashFloat={openingCashFloat}
          onChangeOpeningCashFloat={setOpeningCashFloat}
          rawMaterials={rawMaterials}
          openingStockValues={openingStockValues}
          onChangeOpeningStockValues={setOpeningStockValues}
          openingBroughtJasmineMl={openingBroughtJasmineMl}
          onChangeOpeningBroughtJasmineMl={setOpeningBroughtJasmineMl}
          openingBroughtVanillaMl={openingBroughtVanillaMl}
          onChangeOpeningBroughtVanillaMl={setOpeningBroughtVanillaMl}
          openingDeductMasterJasmineSachet={openingDeductMasterJasmineSachet}
          onChangeOpeningDeductMasterJasmineSachet={setOpeningDeductMasterJasmineSachet}
          openingDeductMasterVanillaSachet={openingDeductMasterVanillaSachet}
          onChangeOpeningDeductMasterVanillaSachet={setOpeningDeductMasterVanillaSachet}
          openingMessage={openingMessage}
          openingLoading={openingLoading}
          onSubmit={handleSaveOpening}
          onClose={() => setIsOpeningModalOpen(false)}
        />
      )}

      {/* Modal Kelola Dispenser & Re-Brewing Teh 8L */}
      {isBrewModalOpen && (
        <BrewPremixModal
          premixJasmineMaterial={premixJasmineMaterial}
          premixVanillaMaterial={premixVanillaMaterial}
          premixJasmineMl={premixJasmineMl}
          premixVanillaMl={premixVanillaMl}
          rawMaterials={rawMaterials}
          brewTeaType={brewTeaType}
          onChangeBrewTeaType={setBrewTeaType}
          isBrewingTea={isBrewingTea}
          onRefillBrewBatch={handleRefillBrewBatch}
          onClose={() => setIsBrewModalOpen(false)}
        />
      )}

      {/* Modal Re-Brewing & Manajemen Stok Cairan Gula (Simple Syrup) */}
      {isSugarModalOpen && (
        <SugarSopModal
          availableGulaStockMl={availableGulaStockMl}
          gulaJumboCupsLeft={gulaJumboCupsLeft}
          isGulaLow={isGulaLow}
          isGulaCritical={isGulaCritical}
          availableGulaPasirStockGram={availableGulaPasirStockGram}
          gulaPasirBatchesLeft={gulaPasirBatchesLeft}
          isGulaPasirLow={isGulaPasirLow}
          isGulaPasirEmpty={isGulaPasirEmpty}
          isSugarRefilling={isSugarRefilling}
          customSugarInput={customSugarInput}
          onChangeCustomSugarInput={setCustomSugarInput}
          onPromptSugarRefillConfirm={promptSugarRefillConfirm}
          onSetSugarStock={handleSetSugarStock}
          onClose={() => setIsSugarModalOpen(false)}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL: KONFIRMASI MASAK GULA (+1.6L) BER-AUDIT LOG             */}
      {/* ============================================================== */}
      {isSugarConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-amber-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center text-xl shadow-xs">
                  🍯
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Konfirmasi Masak Gula</h3>
                  <p className="text-xs text-amber-700 font-semibold">Audit Log Anti-Manipulasi Stok</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSugarConfirmModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Kalkulasi Potong Gula Pasir & Tambah Sirup */}
              {(() => {
                const pendingGulaPasirUsed = Math.round(sugarRefillPendingAmount);
                const sisaGulaPasir = Math.max(0, availableGulaPasirStockGram - pendingGulaPasirUsed);
                const isPasirKurang = availableGulaPasirStockGram < pendingGulaPasirUsed;

                return (
                  <div className="p-3.5 bg-amber-50/80 rounded-2xl border border-amber-200 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Stok Cairan Gula Saat Ini:</span>
                      <span className="font-mono font-bold text-slate-900">{Math.round(availableGulaStockMl)} ml</span>
                    </div>
                    <div className="flex justify-between items-center text-amber-800 font-bold">
                      <span>Penambahan Masak Sirup:</span>
                      <span className="font-mono text-amber-700 font-black text-sm">+{sugarRefillPendingAmount.toLocaleString("id-ID")} ml</span>
                    </div>
                    <div className="pt-2 border-t border-amber-200/80 flex justify-between items-center text-emerald-800 font-bold">
                      <span>Estimasi Stok Baru Cairan:</span>
                      <span className="font-mono text-emerald-700 font-black text-base">
                        {Math.round(availableGulaStockMl + sugarRefillPendingAmount).toLocaleString("id-ID")} ml
                      </span>
                    </div>

                    <div className="pt-2 border-t border-amber-200/80 flex justify-between items-center text-rose-700 font-bold">
                      <span>Potong Stok Gula Pasir:</span>
                      <span className="font-mono font-black text-sm">
                        -{pendingGulaPasirUsed.toLocaleString("id-ID")} gr ({(pendingGulaPasirUsed / 1000).toFixed(1)} kg)
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Sisa Gula Pasir Kedai:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {sisaGulaPasir.toLocaleString("id-ID")} gr ({(sisaGulaPasir / 1000).toFixed(1)} kg)
                      </span>
                    </div>

                    {isPasirKurang && (
                      <div className="p-2 bg-rose-100/90 border border-rose-300 rounded-xl text-rose-900 font-bold text-[11px] mt-1">
                        ⚠️ Perhatian: Stok Gula Pasir fisik di kedai ({availableGulaPasirStockGram.toLocaleString("id-ID")} gr) kurang dari kebutuhan ({pendingGulaPasirUsed.toLocaleString("id-ID")} gr). Stok akan disesuaikan ke 0.
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 pt-1 border-t border-amber-100">
                      Estimasi porsi minuman: ~{Math.floor((availableGulaStockMl + sugarRefillPendingAmount) / 40)} cup Jumbo Normal (@40ml)
                    </p>
                  </div>
                );
              })()}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Tindakan ini akan <strong>terekam permanen di log audit sistem</strong> beserta jam dan identitas kedai, untuk mencocokkan selisih fisik saat tutup shift oleh Owner.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Masak (Opsional):
                </label>
                <input
                  type="text"
                  value={sugarRefillNotes}
                  onChange={(e) => setSugarRefillNotes(e.target.value)}
                  placeholder="Contoh: Batch 1 pagi, gula gulaku 1kg..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSugarConfirmModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSugarRefilling}
                  onClick={async () => {
                    await handleRefillSugarBatch(sugarRefillPendingAmount, sugarRefillNotes);
                    setIsSugarConfirmModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSugarRefilling ? "Menyimpan..." : `Ya, Tambah +${(sugarRefillPendingAmount / 1000).toFixed(1)}L`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: KONFIRMASI SELESAI BREW TEH (8L)                        */}
      {/* ============================================================== */}
      {isBrewConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-emerald-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center text-xl shadow-xs">
                  🫖
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Konfirmasi Seduhan Teh</h3>
                  <p className="text-xs text-emerald-700 font-semibold">Isi Ulang Dispenser Barrel (8L)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBrewConfirmModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Apakah batch seduhan teh 8 Liter baru sudah selesai dimasak, dingin, dan dituangkan penuh ke dispenser barrel?
              </p>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
                <div className="flex justify-between font-bold text-emerald-900">
                  <span>Volume Baru Dispenser:</span>
                  <span className="font-mono">8.000 ml (4 Sachet)</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBrewTeaType("jasmine")}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-bold transition cursor-pointer ${
                      brewTeaType === "jasmine"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    🌼 Jasmine Jumbo
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrewTeaType("vanilla")}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-bold transition cursor-pointer ${
                      brewTeaType === "vanilla"
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    🍦 Vanilla Jumbo
                  </button>
                </div>
                <div className="text-[11px] text-emerald-700">
                  Otomatis memotong 4 sachet {brewTeaType === "vanilla" ? "Teh Vanilla Jumbo" : "Teh Jasmine Jumbo"} dari stok kedai.
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBrewConfirmModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isBrewingTea}
                  onClick={() => {
                    handleRefillBrewBatch(8000);
                    setIsBrewConfirmModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ya, Tambah Premix 8L</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: KUNCI OUTLET & PIN ADMIN PER PERANGKAT                   */}
      {/* ============================================================== */}
      {isOutletPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">Ubah Outlet Perangkat</h3>
                  <p className="text-[11px] text-slate-500">Perlu otorisasi PIN Admin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOutletPinModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isOutletPinVerified ? (
              <form onSubmit={handleVerifyOutletPin} className="mt-4 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Outlet pada perangkat ini dikunci untuk mencegah manipulasi data kasir. Masukkan <strong>PIN Admin</strong> (Default: <code>1234</code>) untuk mengubah kedai aktif:
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    PIN Admin
                  </label>
                  <input
                    type="password"
                    autoFocus
                    required
                    maxLength={10}
                    value={outletPinInput}
                    onChange={(e) => setOutletPinInput(e.target.value)}
                    placeholder="Masukkan PIN Admin..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {outletPinError && (
                    <p className="text-xs font-semibold text-rose-600 mt-1.5 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {outletPinError}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOutletPinModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    Verifikasi PIN
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>PIN terverifikasi. Pilih kedai untuk dikunci pada perangkat ini:</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Outlet / Kedai
                  </label>
                  <select
                    value={tempSwitchOutletId}
                    onChange={(e) => setTempSwitchOutletId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {outlets.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOutletPinModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyLockedOutletSwitch}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    Kunci di Perangkat Ini
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hidden Thermal Print Area (Hanya Muncul Saat window.print() / Browser Print) */}
      {completedReceipt && (
        <div id="thermal-receipt-print-area" className="hidden print:block">
          <div style={{ textAlign: "center", paddingBottom: "4px" }}>
            <img
              src="/logo-struk-128.png"
              alt="Logo Teh Poci"
              style={{
                width: "56px",
                height: "56px",
                margin: "0 auto 4px",
                objectFit: "contain",
                filter: "grayscale(100%) contrast(150%)",
              }}
            />
            <div style={{ fontSize: "14px", fontWeight: "bold" }}>Teh Poci</div>
            <div style={{ fontSize: "10px" }}>Teh Asli, Segar &amp; Nikmat</div>
            <div style={{ fontSize: "10px", fontWeight: "bold", marginTop: "2px" }}>
              {completedReceipt.outletName}
            </div>
            {completedReceipt.outletAddress && (
              <div style={{ fontSize: "9px" }}>{completedReceipt.outletAddress}</div>
            )}
            <div>--------------------------------</div>
          </div>

          <div style={{ fontSize: "10px", lineHeight: "1.3" }}>
            <div>Nota  : {completedReceipt.orderId}</div>
            <div>Waktu : {new Date(completedReceipt.timestamp).toLocaleDateString("id-ID")} {new Date(completedReceipt.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
            <div>Kasir : POS Booth</div>
            <div>--------------------------------</div>
          </div>

          <div style={{ fontSize: "10px", lineHeight: "1.3", marginTop: "4px" }}>
            {completedReceipt.items.map((item, idx) => (
              <div key={idx} style={{ marginBottom: "3px" }}>
                <div>{formatProductName(item.name)}</div>
                {item.notes && (
                  <div style={{ fontSize: "9px", fontStyle: "italic", color: "#444" }}>* Catatan: {item.notes}</div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{item.quantity}x @{item.price.toLocaleString("id-ID")}</span>
                  <span style={{ fontWeight: "bold" }}>Rp {item.subtotal.toLocaleString("id-ID")}</span>
                </div>
              </div>
            ))}
            <div>================================</div>
          </div>

          <div style={{ fontSize: "10px", lineHeight: "1.4", marginTop: "4px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "11px" }}>
              <span>TOTAL AKHIR:</span>
              <span>Rp {completedReceipt.totalAmount.toLocaleString("id-ID")}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>METODE:</span>
              <span>{completedReceipt.paymentMethod} (LUNAS)</span>
            </div>
            {completedReceipt.paymentMethod === "Cash" && completedReceipt.cashReceived !== undefined && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>DITERIMA:</span>
                  <span>Rp {completedReceipt.cashReceived.toLocaleString("id-ID")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                  <span>KEMBALI:</span>
                  <span>Rp {(completedReceipt.cashChange ?? 0).toLocaleString("id-ID")}</span>
                </div>
              </>
            )}
            {completedReceipt.isOffline && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>STATUS:</span>
                <span>[OFFLINE RECORD]</span>
              </div>
            )}

            {completedReceipt.promoVoucher && (
              <div style={{ margin: "6px 0", border: "1px dashed #000", padding: "5px 4px", textAlign: "center", lineHeight: "1.35" }}>
                <div style={{ fontWeight: "bold", fontSize: "10px" }}>*** VOUCHER PROMO KEDAI ***</div>
                <div style={{ fontSize: "12px", fontWeight: "bold", letterSpacing: "1px", margin: "2px 0" }}>
                  {completedReceipt.promoVoucher.code}
                </div>
                <div style={{ fontWeight: "bold", fontSize: "10px" }}>{completedReceipt.promoVoucher.title}</div>
                <div style={{ fontSize: "9px" }}>Berlaku s/d: {completedReceipt.promoVoucher.validUntil}</div>
                <div style={{ borderTop: "1px dashed #000", margin: "4px 0 3px 0" }}></div>
                <div style={{ fontSize: "8.5px", fontWeight: "bold" }}>* HANYA BERLAKU DI KEDAI INI *</div>
                <div style={{ fontSize: "9.5px", fontWeight: "bold" }}>
                  {completedReceipt.promoVoucher.outletName || completedReceipt.outletName}
                </div>
                {(completedReceipt.promoVoucher.outletAddress || completedReceipt.outletAddress) && (
                  <div style={{ fontSize: "8.5px", color: "#111" }}>
                    {completedReceipt.promoVoucher.outletAddress || completedReceipt.outletAddress}
                  </div>
                )}
                <div style={{ borderTop: "1px dashed #000", margin: "4px 0 3px 0" }}></div>
                <div style={{ fontSize: "8px", fontStyle: "italic" }}>Tunjukkan struk ini untuk klaim</div>
              </div>
            )}
            <div>--------------------------------</div>
          </div>

          <div style={{ textAlign: "center", fontSize: "9px", marginTop: "4px" }}>
            <div>Terima Kasih Atas Kunjungan Anda!</div>
            <div>Follow IG: @yatehpoci</div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RIWAYAT PENJUALAN LOKAL TABLET HARI INI                 */}
      {/* ============================================================== */}
      {isLocalHistoryOpen && (
        <LocalHistoryModal
          outletId={selectedOutletId}
          outletName={currentOutletObj?.name}
          getLocalSaleHistory={getLocalSaleHistory}
          onClose={() => setIsLocalHistoryOpen(false)}
        />
      )}

      {/* ============================================================== */}
      {/* LANDING PAGE DETAIL PESANAN SETELAH STRUK SELESAI TER-PRINT    */}
      {/* Memblokir POS hingga karyawan menekan tombol Tutup & Lanjut    */}
      {/* ============================================================== */}
      {orderPrepOverlayReceipt && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/95 flex items-center justify-center p-3 sm:p-6 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Detail Pesanan Untuk Dibuat"
        >
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[94vh] flex flex-col shadow-2xl border-2 border-emerald-500 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-3 shrink-0">
              <div>
                <div className="text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-200">
                  Struk Tercetak · Detail Racikan Pesanan
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
                  Order {orderPrepOverlayReceipt.orderId}
                </h2>
              </div>
              <div className="text-right shrink-0">
                <div className="px-3 py-1 rounded-full bg-white/20 text-white text-sm sm:text-base font-extrabold">
                  {orderPrepOverlayReceipt.paymentMethod}
                </div>
                <div className="text-xs sm:text-sm text-emerald-100 font-mono mt-1">
                  {orderPrepOverlayReceipt.items.reduce((s, it) => s + it.quantity, 0)} Item
                </div>
              </div>
            </div>

            {/* Legenda Warna Gula */}
            <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold shrink-0">
              <span className="text-slate-600 mr-1">Warna Gula:</span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white">FULL SUGAR (50ml)</span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950">LESS SUGAR (20ml)</span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white">TAWAR (0ml)</span>
            </div>

            {/* Daftar Item Pesanan (Font Besar & Jelas) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-slate-50">
              {orderPrepOverlayReceipt.items.map((item, idx) => {
                const isVoucher = item.name.includes("[VOUCHER STRUK]");
                const isTawar = item.name.includes("(Tawar)");
                const isLess = item.name.includes("(Less Sugar)");
                const isTopping = item.name.includes("Topping");

                const cleanName = item.name
                  .replace(" (Tawar)", "")
                  .replace(" (Less Sugar)", "")
                  .replace(" [VOUCHER STRUK]", "")
                  .replace(" [PROMO GRATIS]", "");

                const sugarBadge = isVoucher
                  ? { label: "🎟️ VOUCHER STRUK (TIDAK DISEDUH)", cls: "bg-indigo-600 text-white", card: "bg-indigo-50 border-indigo-300" }
                  : isTopping
                  ? { label: "TOPPING TAMBAHAN", cls: "bg-slate-700 text-white", card: "bg-white border-slate-300" }
                  : isTawar
                  ? { label: "TAWAR · 0 ml Gula", cls: "bg-emerald-600 text-white", card: "bg-emerald-50 border-emerald-400" }
                  : isLess
                  ? { label: "LESS SUGAR · 20 ml Gula", cls: "bg-amber-400 text-slate-950", card: "bg-amber-50 border-amber-400" }
                  : { label: "FULL SUGAR · Normal 50 ml", cls: "bg-rose-600 text-white", card: "bg-rose-50 border-rose-400" };

                return (
                  <div
                    key={idx}
                    className={`p-4 sm:p-5 rounded-2xl border-2 shadow-sm flex items-start justify-between gap-4 ${sugarBadge.card}`}
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-3 py-1 rounded-xl text-sm sm:text-base font-black tracking-wide shadow-xs ${sugarBadge.cls}`}>
                          {sugarBadge.label}
                        </span>
                        {item.name.includes("[PROMO GRATIS]") && (
                          <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-white text-xs sm:text-sm font-black">
                            PROMO GRATIS
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                        {cleanName}
                      </h3>

                      {item.notes && (
                        <div className="inline-block px-3 py-1.5 rounded-xl bg-sky-100 border border-sky-300 text-sky-950 text-sm sm:text-base font-bold">
                          📝 Catatan: {item.notes}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 flex flex-col items-center justify-center bg-white border-2 border-slate-300 rounded-2xl px-4 py-2.5 min-w-[74px] shadow-xs">
                      <span className="text-xs font-bold text-slate-500 uppercase">Qty</span>
                      <span className="text-3xl sm:text-4xl font-black font-mono text-slate-900 leading-none mt-0.5">
                        {item.quantity}x
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Wajib Ditutup Sebelum Order Selanjutnya */}
            <div className="p-4 sm:p-5 bg-white border-t border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => updateOrderPrepOverlay(null)}
                className="w-full py-4 px-6 rounded-2xl bg-slate-900 hover:bg-emerald-700 active:scale-[0.99] text-white font-black text-base sm:text-xl shadow-lg transition flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <span>Tutup &amp; Lanjut Order Berikutnya</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
