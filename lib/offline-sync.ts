// Offline-first sync manager for Es Teh Poci Multi-Booth Terminal

export interface OfflineTransaction {
  offlineId: string;
  outletId: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    sugarLevel?: string;
    isPromoFree?: boolean;
    isPromoVoucher?: boolean;
    voucherCode?: string;
    notes?: string;
  }[];
  paymentMethod: "QRIS" | "Cash";
  totalAmount: number;
  timestamp: string;
  issuedVouchers?: Array<{
    code: string;
    productName: string;
    expiresAt: string;
    notes?: string;
  }>;
  redeemedVoucherCode?: string;
  notes?: string;
  lastError?: string;
}

const STORAGE_KEY = "teh_poci_offline_tx_queue";

export const getPendingTransactions = (): OfflineTransaction[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to read offline tx queue", e);
    return [];
  }
};

export const removePendingTransaction = (offlineId: string): void => {
  if (typeof window === "undefined") return;
  try {
    const queue = getPendingTransactions();
    const updated = queue.filter((t) => t.offlineId !== offlineId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to remove offline tx", e);
  }
};

export const saveOfflineTransaction = (
  tx: Omit<OfflineTransaction, "offlineId" | "timestamp"> & {
    offlineId?: string;
    timestamp?: string;
  },
  customOfflineId?: string
): OfflineTransaction => {
  const offlineId =
    customOfflineId ||
    tx.offlineId ||
    "tx_off_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
  const newTx: OfflineTransaction = {
    ...tx,
    offlineId,
    timestamp: tx.timestamp || new Date().toISOString(),
  };

  const queue = getPendingTransactions();
  // Idempotent: hindari duplikasi jika offlineId sudah ada di antrean
  const existingIdx = queue.findIndex((t) => t.offlineId === offlineId);
  if (existingIdx >= 0) {
    queue[existingIdx] = newTx;
  } else {
    queue.push(newTx);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  return newTx;
};

export const syncPendingTransactions = async (): Promise<{
  syncedCount: number;
  failedCount: number;
}> => {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { syncedCount: 0, failedCount: 0 };
  }

  const queue = getPendingTransactions();
  if (queue.length === 0) return { syncedCount: 0, failedCount: 0 };

  const remainingQueue: OfflineTransaction[] = [];
  let syncedCount = 0;
  let failedCount = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outletId: item.outletId,
          items: item.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            unitPrice: i.price !== undefined ? i.price : undefined,
            isPromoFree: !!i.isPromoFree,
            isPromoVoucher: !!i.isPromoVoucher,
            voucherCode: i.voucherCode,
            sugarLevel: (i.sugarLevel as any) || "normal",
            notes: i.notes,
          })),
          paymentMethod: item.paymentMethod,
          offlineId: item.offlineId,
          isOfflineSync: true,
          issuedVouchers: item.issuedVouchers,
          redeemedVoucherCode: item.redeemedVoucherCode,
          notes: item.notes,
        }),
      });

      if (res.ok) {
        syncedCount++;
      } else {
        let errMsg = `HTTP ${res.status}`;
        try {
          const errData = await res.json();
          if (errData?.error) errMsg = errData.error;
        } catch {}
        remainingQueue.push({ ...item, lastError: errMsg });
        failedCount++;
      }
    } catch (e: any) {
      remainingQueue.push({ ...item, lastError: e?.message || "Koneksi jaringan terputus" });
      failedCount++;
    }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(remainingQueue));
  return { syncedCount, failedCount };
};
