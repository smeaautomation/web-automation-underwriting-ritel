import React, { useState } from "react";
import { ChevronDown, FileCheck2, FileSearch, Gauge, Headphones, Home, LayoutGrid, List, LogIn, LogOut, ReceiptText, Search, Settings, Share2, Shield } from "lucide-react";
import { PRODUCTION_ASSETS } from "../../app/productionAssets.js";
import { SESSION_OPTIONS } from "../../app/sessionConfig.js";
import { cls, formatRupiah, statusClass } from "../portalUtils.js";

export function AppLogo({ className = "production-header__brand" }) {
  return (
    <div className={className}>
      <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
      <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
    </div>
  );
}

export function TopBar({ sessionRole = "external", onGoHome, onGoProducts, onSelectRole, onLogin }) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const selectedRoleLabel = SESSION_OPTIONS.find((item) => item.key === sessionRole)?.label || "Eksternal";
  const handleOpenProducts = onGoProducts || onGoHome || (() => {});

  return (
    <header className="production-home-nav production-home-nav--products portal-production-nav">
      <AppLogo className="production-home-nav__brand" />

      <nav className="production-home-nav__center" aria-label="Navigasi utama">
        <button type="button" onClick={onGoHome || (() => {})}>
          <Home size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Beranda</span>
        </button>
        <button type="button" className="is-active" onClick={handleOpenProducts} aria-current="page">
          <Share2 size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Produk</span>
        </button>
      </nav>

      <div className="production-home-nav__actions">
        <div className="production-view-as">
          <button
            type="button"
            className="production-view-as__button"
            aria-label={`Pilih akses: ${selectedRoleLabel}`}
            aria-expanded={roleMenuOpen}
            aria-haspopup="menu"
            onClick={() => setRoleMenuOpen((value) => !value)}
          >
            <span className="production-view-as__label">Akses</span>
            <span className="production-view-as__value">{selectedRoleLabel}</span>
            <ChevronDown size={15} strokeWidth={2.4} className={`production-view-as__chevron ${roleMenuOpen ? "is-open" : ""}`} aria-hidden="true" />
          </button>
          {roleMenuOpen ? (
            <div className="production-menu production-menu--role" role="menu" aria-label="Pilih akses">
              {SESSION_OPTIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={sessionRole === item.key}
                  onClick={() => {
                    setRoleMenuOpen(false);
                    onSelectRole?.(item.key);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button type="button" className="production-home-language" aria-label="Bahasa Indonesia">
          <span className="production-language__flag" aria-hidden="true" />
          <span>ID</span>
        </button>
        <button type="button" className="production-home-login" onClick={onLogin || (() => {})}>
          <LogIn size={18} strokeWidth={2.4} aria-hidden="true" />
          <span>Masuk</span>
        </button>
      </div>
    </header>
  );
}

export function Sidebar({ activeMenu, setActiveMenu, badges = {} }) {
  const menus = [
    { key: "dashboard", label: "Dasbor", icon: Gauge },
    { key: "policies", label: "Polis", icon: FileCheck2 },
    { key: "claims", label: "Klaim", icon: FileSearch },
    { key: "cart", label: "Keranjang", icon: ReceiptText },
    { key: "help", label: "Bantuan", icon: Headphones },
    { key: "settings", label: "Setelan", icon: Settings },
  ];

  return (
    <aside className="portal-sidebar fixed bottom-0 left-0 z-20 hidden w-[270px] border-r border-[#D9E1EA] bg-white md:flex md:flex-col">
      <nav className="flex-1 space-y-2 px-3 py-5">
        {menus.map((item) => {
          const Icon = item.icon;
          const active = activeMenu === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveMenu(item.key)}
              aria-current={active ? "page" : undefined}
              className={cls(
                "flex min-h-11 w-full items-center gap-3 rounded px-3 text-left text-[14px] font-semibold transition",
                active ? "bg-[#004B78] text-white" : "text-[#004B78] hover:bg-[#EEF5FA]",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {badges[item.key] ? (
                <span
                  className={cls(
                    "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-black leading-none",
                    active ? "bg-white text-[#004B78]" : "bg-[#F5A623] text-white",
                  )}
                >
                  {badges[item.key]}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-[#D9E1EA] p-3">
        <button type="button" className="inline-flex min-h-11 w-full items-center gap-2 rounded-lg text-left text-[12px] font-bold text-red-500 hover:bg-red-50">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}

export function MobileTabs({ activeMenu, setActiveMenu, badges = {} }) {
  const menus = [
    { key: "dashboard", label: "Dasbor" },
    { key: "policies", label: "Polis" },
    { key: "claims", label: "Klaim" },
    { key: "cart", label: "Keranjang" },
    { key: "help", label: "Bantuan" },
    { key: "settings", label: "Setelan" },
  ];

  return (
    <div className="mb-3 grid grid-cols-3 gap-1.5 md:hidden" aria-label="Navigasi menu portal">
      {menus.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => setActiveMenu(item.key)}
          aria-current={activeMenu === item.key ? "page" : undefined}
          className={cls("inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border px-2 text-[11px] font-bold", activeMenu === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#004B78]")}
        >
          <span className="min-w-0 truncate">{item.label}</span>
          {badges[item.key] ? (
            <span className={cls("inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-black", activeMenu === item.key ? "bg-white text-[#004B78]" : "bg-[#F5A623] text-white")}>
              {badges[item.key]}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function PageShell({ children }) {
  return (
    <main className="portal-page-shell min-h-screen bg-white md:pl-[270px]">
      <div className="px-3 py-3 md:px-[22px] md:py-5">{children}</div>
    </main>
  );
}

export function WorkPanel({ children }) {
  return <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-2 shadow-sm md:rounded-[14px] md:p-3">{children}</section>;
}

export function Toolbar({ search, setSearch, activeFilter, setActiveFilter, filters, placeholder = "Cari nomor, nama, produk", action }) {
  return (
    <div className="flex w-full flex-col gap-3 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-between">
      <div className="flex shrink-0 flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActiveFilter(item.key)}
            aria-pressed={activeFilter === item.key}
            className={cls(
              "inline-flex h-9 items-center rounded-full border px-4 text-[12px] font-bold",
              activeFilter === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F6F8FA]",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:justify-end">
        <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 sm:w-[390px]">
          <Search className="h-4 w-4 text-[#9AAAC0]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
          />
        </label>
        {action}
      </div>
    </div>
  );
}

export function PortalStatusFilters({ filters, activeFilter, setActiveFilter }) {
  return (
    <div className="flex flex-wrap gap-3">
      {filters.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => setActiveFilter(item.key)}
          aria-pressed={activeFilter === item.key}
          className={cls(
            "inline-flex h-9 items-center rounded-full border px-4 text-[12px] font-bold",
            activeFilter === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F6F8FA]",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function PortalSearchBox({ search, setSearch, placeholder }) {
  return (
    <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3">
      <Search className="h-4 w-4 text-[#9AAAC0]" />
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
      />
    </label>
  );
}

export function PortalListViewToggle({ viewMode, onChange }) {
  const options = [
    { key: "table", label: "Tabel", icon: List },
    { key: "card", label: "Card", icon: LayoutGrid },
  ];

  return (
    <div className="inline-flex h-12 rounded-2xl border border-[#D9E1EA] bg-white p-1">
      {options.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={cls(
              "grid h-10 w-10 place-items-center rounded-xl transition-colors",
              viewMode === item.key ? "bg-[#004B78] text-white" : "text-[#5F7A99] hover:bg-[#EEF5FA]",
            )}
            aria-label={`Tampilan ${item.label}`}
            aria-pressed={viewMode === item.key}
            title={`Tampilan ${item.label}`}
          >
            <Icon className="h-5 w-5" />
          </button>
        );
      })}
    </div>
  );
}

export function PortalSortableHeader({ label, columnKey, sortConfig, onSort }) {
  const active = sortConfig?.key === columnKey;
  const direction = active ? sortConfig.direction : "asc";

  return (
    <button
      type="button"
      onClick={() => onSort(columnKey)}
      className={cls(
        "inline-flex w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors duration-200 hover:bg-white/70 hover:text-[#004B78]",
        active ? "bg-white/80 text-[#004B78]" : "text-inherit",
      )}
      aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <span>{label}</span>
      <ChevronDown className={cls("h-3.5 w-3.5 shrink-0 transition-transform", active && direction === "asc" ? "rotate-180" : "", active ? "opacity-100" : "opacity-45")} />
    </button>
  );
}

export function StatusBadge({ children, tone }) {
  return <span className={cls("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold", statusClass(tone))}>{children}</span>;
}

export function InfoBox({ label, value }) {
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white px-2.5 py-2 md:px-3 md:py-2.5">
      <div className="truncate text-[9px] font-bold uppercase tracking-[0.08em] text-[#9AAAC0] md:text-[10px] md:tracking-[0.16em]">{label}</div>
      <div className="mt-0.5 truncate text-[12px] font-bold text-[#041E42] md:mt-1 md:text-[13px]">{value || "-"}</div>
    </div>
  );
}

export function SectionBox({ title, icon = Shield, children }) {
  const SectionIcon = icon;
  return (
    <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
      <div className="mb-2.5 flex items-center gap-2 text-[13px] font-bold text-[#041E42]">
        <SectionIcon className="h-4 w-4 text-[#004B78]" />
        {title}
      </div>
      {children}
    </div>
  );
}

export function PageIntro({ title, description, action, tone = "light" }) {
  return (
    <div className={cls("rounded-xl border bg-[#F4F7FB] p-3 md:p-4", tone === "brand" ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] text-[#041E42]")}>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[18px] font-bold leading-6 md:text-[21px] md:leading-7">{title}</h1>
          <p className={cls("mt-1 max-w-3xl text-[12px] leading-5 md:text-[13px] md:leading-6", tone === "brand" ? "text-white/80" : "text-[#5F7A99]")}>{description}</p>
        </div>
        {action}
      </div>
    </div>
  );
}

export function SmallActionCard({ icon = Shield, title, helper, onClick, tone = "default" }) {
  const Icon = icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls(
        "rounded-lg border px-3 py-3 text-left transition hover:border-[#004B78]/60 hover:bg-[#F8FAFC]",
        tone === "brand" ? "border-[#B8D7EF] bg-[#F1F8FE]" : "border-[#D9E1EA] bg-white",
      )}
    >
      <Icon className="h-4 w-4 text-[#004B78]" />
      <div className="mt-2 text-[12px] font-bold text-[#041E42]">{title}</div>
      <div className="mt-1 text-[11px] leading-4 text-[#5F7A99]">{helper}</div>
    </button>
  );
}

export function Timeline({ items }) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={`${item.date}-${index}`} className="flex gap-3">
          <div className="mt-1 grid h-4 w-4 place-items-center rounded-full border-2 border-[#004B78] bg-white">
            <span className="h-1.5 w-1.5 rounded-full bg-[#004B78]" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9AAAC0]">{item.date}</div>
            <div className="text-[12px] font-bold text-[#041E42]">{item.actor || "System"}</div>
            <div className="text-[12px] leading-5 text-[#5F7A99]">{item.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PolicyRow({ policy, selected, onClick, policyClaim, policyBilling, children }) {
  return (
    <div className={cls("overflow-hidden border bg-white transition first:rounded-t-xl last:rounded-b-xl", selected ? "border-[#004B78] shadow-[0_0_0_1px_#004B78]" : "border-[#D9E1EA]")}>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-2.5 text-left hover:bg-[#F8FAFC] sm:gap-3 sm:px-4 sm:py-3 lg:grid-cols-[minmax(220px,1.35fr)_minmax(180px,1fr)_160px_150px_120px_82px] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="truncate text-[13px] font-bold text-[#041E42] md:text-[14px]">{policy.product}</div>
            <StatusBadge tone={policy.tone}>{policy.status}</StatusBadge>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#5F7A99] md:mt-1 md:text-[12px]">{policy.policyNumber}</div>
        </div>
        <div className="hidden min-w-0 sm:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Objek</div>
          <div className="truncate text-[12px] font-semibold text-[#304B68]">{policy.objectName}</div>
        </div>
        <div className="hidden lg:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Akhir Polis</div>
          <div className="text-[12px] font-semibold text-[#304B68]">{policy.periodEnd}</div>
        </div>
        <div className="hidden lg:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Pertanggungan</div>
          <div className="text-[12px] font-semibold text-[#304B68]">Rp {formatRupiah(policy.insuredValue)}</div>
        </div>
        <div className="hidden flex-wrap gap-1.5 sm:flex">
          {policyClaim ? <StatusBadge tone={policyClaim.tone}>Klaim</StatusBadge> : null}
          {policyBilling ? <StatusBadge tone={policyBilling.tone}>Tagihan</StatusBadge> : null}
          {!policyClaim && !policyBilling ? <StatusBadge tone="default">Aman</StatusBadge> : null}
        </div>
        <div className="inline-flex h-8 items-center justify-center gap-1 self-start rounded-md bg-[#004B78] px-3 text-[11px] font-bold text-white sm:self-auto md:text-[12px] lg:justify-self-end">
          <span>{selected ? "Tutup" : "Detail"}</span>
          <ChevronDown className={cls("h-4 w-4 text-white transition", selected ? "rotate-180" : "")} />
        </div>
      </button>
      {selected ? <div className="border-t border-[#D9E1EA] bg-[#FBFCFD] p-2 md:p-3">{children}</div> : null}
    </div>
  );
}

export function ClaimRow({ claim, policy, selected, onClick, children }) {
  return (
    <div className={cls("overflow-hidden border bg-white transition first:rounded-t-xl last:rounded-b-xl", selected ? "border-[#004B78] shadow-[0_0_0_1px_#004B78]" : "border-[#D9E1EA]")}>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-2.5 text-left hover:bg-[#F8FAFC] sm:gap-3 sm:px-4 sm:py-3 lg:grid-cols-[minmax(220px,1.25fr)_minmax(200px,1fr)_135px_140px_150px_82px] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="truncate text-[13px] font-bold text-[#041E42] md:text-[14px]">{claim.title}</div>
            <StatusBadge tone={claim.tone}>{claim.status}</StatusBadge>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#5F7A99] md:mt-1 md:text-[12px]">{claim.id}</div>
        </div>
        <div className="hidden min-w-0 sm:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Polis</div>
          <div className="truncate text-[12px] font-semibold text-[#304B68]">{policy.product}</div>
        </div>
        <div className="hidden lg:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Kejadian</div>
          <div className="text-[12px] font-semibold text-[#304B68]">{claim.lossDate}</div>
        </div>
        <div className="hidden lg:block">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9AAAC0]">Nilai</div>
          <div className="text-[12px] font-semibold text-[#304B68]">{claim.amount}</div>
        </div>
        <div className="hidden text-[12px] font-semibold text-[#5F7A99] sm:block">{claim.dueLabel}</div>
        <div className="inline-flex h-8 items-center justify-center gap-1 self-start rounded-md bg-[#004B78] px-3 text-[11px] font-bold text-white sm:self-auto md:text-[12px] lg:justify-self-end">
          <span>{selected ? "Tutup" : "Detail"}</span>
          <ChevronDown className={cls("h-4 w-4 text-white transition", selected ? "rotate-180" : "")} />
        </div>
      </button>
      {selected ? <div className="border-t border-[#D9E1EA] bg-[#FBFCFD] p-2 md:p-3">{children}</div> : null}
    </div>
  );
}
