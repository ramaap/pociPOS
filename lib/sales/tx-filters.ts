// Transaksi batal (online) bukan omzet/cup. Pasang di where query omzet & cup.
export const ACTIVE_TX = { status: { not: "cancelled" } } as const;
