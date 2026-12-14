"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { ProductCard } from "./ProductCard";
import {
  GroupedFlavor,
  Product,
  ProductAvailability,
} from "./types";

interface ProductGridProps {
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  groupedFlavors: GroupedFlavor[];
  filteredFlavors: GroupedFlavor[];
  availabilityMap: Map<string, ProductAvailability>;
  isShiftClosed: boolean;
  onAddToCart: (product: Product) => void;
}

export const ProductGrid = React.memo(function ProductGrid({
  loading,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  groupedFlavors,
  filteredFlavors,
  availabilityMap,
  isShiftClosed,
  onAddToCart,
}: ProductGridProps) {
  return (
    <>
      {/* Search & Category Pills */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari varian es teh..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-9 py-2 bg-white rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title="Hapus teks pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={() => onCategoryChange("all")}
            className={`px-3 py-1.5 rounded-xl font-bold transition ${
              activeCategory === "all"
                ? "bg-emerald-800 text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            Semua Menu ({groupedFlavors.length})
          </button>
          <button
            onClick={() => onCategoryChange("original")}
            className={`px-3 py-1.5 rounded-xl font-bold transition ${
              activeCategory === "original"
                ? "bg-emerald-800 text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            🍃 Original &amp; Aroma ({groupedFlavors.filter((f) => f.meta.category === "original").length})
          </button>
          <button
            onClick={() => onCategoryChange("fruity")}
            className={`px-3 py-1.5 rounded-xl font-bold transition ${
              activeCategory === "fruity"
                ? "bg-emerald-800 text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            🍓 Fruit Series ({groupedFlavors.filter((f) => f.meta.category === "fruity").length})
          </button>
          <button
            onClick={() => onCategoryChange("milky")}
            className={`px-3 py-1.5 rounded-xl font-bold transition ${
              activeCategory === "milky"
                ? "bg-emerald-800 text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            🧋 Milky &amp; Choco ({groupedFlavors.filter((f) => f.meta.category === "milky").length})
          </button>
        </div>
      </div>

      {/* Grid Menu Produk Besar & Menarik dengan Foto Asli */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-64 bg-white rounded-2xl animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredFlavors.map((item) => (
            <ProductCard
              key={item.baseName}
              item={item}
              availabilityMap={availabilityMap}
              isShiftClosed={isShiftClosed}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </>
  );
});
