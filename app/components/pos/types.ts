export interface Outlet {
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

export interface BOMRecipe {
  quantity: number;
  raw_material: {
    id: string;
    name: string;
    unit: string;
  };
}

export interface Product {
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

export interface CartItem {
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

export interface RawMaterialStock {
  id: string;
  name: string;
  unit: string;
  current_stock: number;
}

export interface FlavorMeta {
  baseName: string;
  category: "original" | "milky" | "fruity" | "topping";
  circleBg: string;
  badgeBg: string;
  badgeText: string;
  icon: string;
  imageUrl?: string;
  isNew?: boolean;
}

export interface GroupedFlavor {
  baseName: string;
  meta: FlavorMeta;
  reguler?: Product;
  jumbo?: Product;
  single?: Product;
}

export interface ProductAvailability {
  canAdd: boolean;
  reason?: string;
}

export function formatRupiah(amount: number): string {
  return "Rp " + Math.round(amount).toLocaleString("id-ID");
}
