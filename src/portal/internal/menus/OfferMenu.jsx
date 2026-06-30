import React, { useMemo, useState } from "react";
import { Bike, Building2, Car, ClipboardList, FileText, Grid2X2, List, Search, User } from "lucide-react";

import { PRODUCTS, productBaseUrl } from "../menuData.js";
import { ProductCategoryIcon } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

const OFFER_CATEGORIES = [
  { key: "all", label: "Semua", icon: ClipboardList },
  { key: "properti", label: "Properti", icon: Building2 },
  { key: "mobil", label: "Mobil", icon: Car },
  { key: "motor", label: "Motor", icon: Bike },
  { key: "personal", label: "Personal", icon: User },
  { key: "lainnya", label: "Lainnya", icon: FileText },
];

function matchesCategory(product, category) {
  if (category === "all") return true;
  if (category === "properti") return product.category === "Harta Benda";
  if (category === "personal") return product.category === "Kecelakaan Diri";
  if (category === "motor") return /sepeda motor|motor/i.test(product.title);
  if (category === "mobil") return /mobil/i.test(product.title);
  return !["Harta Benda", "Kecelakaan Diri", "Kendaraan"].includes(product.category);
}

function OfferProductCard({ product }) {
  return (
    <a
      href={productBaseUrl(product)}
      target="_blank"
      rel="noopener noreferrer"
      className="production-product-card block min-w-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004B78] focus:ring-offset-2"
      style={{ width: "min(100%, 300px)", height: "225px" }}
      aria-label={`Buat penawaran ${product.title}`}
    >
      <img src={product.image} alt="" width="640" height="480" loading="lazy" decoding="async" className="production-product-card__image" />
      <span className="production-product-card__shade" />
      <span className="production-product-card__tag">
        <ProductCategoryIcon category={product.category} />
        <span>{product.category}</span>
      </span>
      <span className="production-product-card__title">{product.title}</span>
    </a>
  );
}

function OfferProductListItem({ product }) {
  return (
    <a
      href={productBaseUrl(product)}
      target="_blank"
      rel="noopener noreferrer"
      className="grid gap-3 rounded-xl border border-[#D9E1EA] bg-white p-3 transition hover:border-[#004B78]/50 hover:bg-[#F8FAFC] md:grid-cols-[150px_minmax(0,1fr)_140px] md:items-center"
    >
      <img src={product.image} alt="" className="h-[120px] w-full rounded-lg object-cover md:h-[96px]" loading="lazy" decoding="async" />
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-[#EEF5FA] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#004B78]">
          <ProductCategoryIcon category={product.category} />
          {product.category}
        </div>
        <div className="mt-2 text-[14px] font-bold leading-5 text-[#041E42] md:text-[15px]">{product.title}</div>
        <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{product.desc}</div>
      </div>
      <span className="inline-flex h-9 items-center justify-center rounded-lg bg-[#F2A62A] px-3 text-[12px] font-bold text-white hover:bg-[#DF9620]">
        Buat Penawaran
      </span>
    </a>
  );
}

export default function OfferMenu() {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState("card");

  const filteredProducts = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      const categoryMatch = matchesCategory(product, category);
      const searchMatch = !keyword || [product.title, product.category, product.desc].some((value) => String(value).toLowerCase().includes(keyword));
      return categoryMatch && searchMatch;
    });
  }, [category, query]);

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-[#C7D7E8] bg-white px-4 py-3 shadow-sm md:px-5 md:py-4">
        <h1 className="text-[20px] font-bold leading-7 text-[#041E42]">Penawaran</h1>
        <p className="mt-1 text-[13px] leading-5 text-[#5F7A99]">
          Pilih produk asuransi yang akan dibuatkan penawaran atau bagikan link produk ke calon nasabah.
        </p>
      </section>

      <section className="rounded-xl border border-[#C7D7E8] bg-[#F6F8FA] p-2 shadow-sm md:rounded-[14px]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {OFFER_CATEGORIES.map((item) => {
              const Icon = item.icon;
              const active = category === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setCategory(item.key)}
                  className={cls(
                    "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[12px] font-bold transition",
                    active ? "border-[#004B78] bg-[#004B78] text-white shadow-sm" : "border-[#C7D7E8] bg-white text-[#244F7A] hover:bg-[#EEF5FA]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={2.2} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#C7D7E8] bg-white px-3 sm:w-[392px]">
              <Search className="h-4 w-4 text-[#9AAAC0]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari produk asuransi"
                className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] text-[#041E42] outline-none placeholder:text-[#B8C6D8]"
              />
            </label>

            <div className="inline-flex h-12 w-fit rounded-2xl border border-[#C7D7E8] bg-white p-1">
              {[
                { key: "card", label: "Grid", icon: Grid2X2 },
                { key: "list", label: "List", icon: List },
              ].map((item) => {
                const Icon = item.icon;
                const active = viewMode === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setViewMode(item.key)}
                    className={cls("grid h-10 w-10 place-items-center rounded-xl transition", active ? "bg-[#004B78] text-white" : "text-[#004B78] hover:bg-[#EEF5FA]")}
                    aria-label={`Tampilan ${item.label}`}
                    aria-pressed={active}
                    title={`Tampilan ${item.label}`}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#C7D7E8] bg-[#F6F8FA] p-3 shadow-sm">
        {filteredProducts.length ? (
          viewMode === "card" ? (
            <div className="grid grid-cols-1 justify-start gap-3 sm:grid-cols-[repeat(auto-fill,300px)]">
              {filteredProducts.map((product) => (
                <OfferProductCard key={product.title} product={product} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <OfferProductListItem key={product.title} product={product} />
              ))}
            </div>
          )
        ) : (
          <div className="rounded-xl border border-dashed border-[#C7D7E8] bg-white px-4 py-10 text-center">
            <div className="text-[13px] font-bold text-[#041E42]">Produk tidak ditemukan.</div>
            <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah kategori atau kata kunci pencarian.</div>
          </div>
        )}
      </section>
    </div>
  );
}
