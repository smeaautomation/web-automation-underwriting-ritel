import React from "react";
import { Bike, Building2, Car, CreditCard, FileText, LayoutGrid, Search, Table2, User } from "lucide-react";

import { LIST_VIEW_MODE_OPTIONS, buildPageNumbers } from "./internalListSemantics.js";
import { PageIntro } from "./menuShared.jsx";
import { cls } from "./menuUtils.js";

const LIST_CATEGORY_FILTERS = [
  { key: "Semua", label: "Semua", icon: CreditCard },
  { key: "Properti", label: "Properti", icon: Building2 },
  { key: "Mobil", label: "Mobil", icon: Car },
  { key: "Motor", label: "Motor", icon: Bike },
  { key: "Personal", label: "Personal", icon: User },
  { key: "Lainnya", label: "Lainnya", icon: FileText },
];

export function InternalListPageIntro({ title, description, action }) {
  return <PageIntro title={title} description={description} action={action} />;
}

export function StatusPill({ children, tone }) {
  const resolvedTone = tone || statusTone(children);
  const tones = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-rose-200 bg-rose-50 text-rose-700",
    info: "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]",
    muted: "border-slate-200 bg-slate-50 text-slate-600",
  };

  return (
    <span className={cls("inline-flex h-7 items-center rounded-full border px-2.5 text-[11px] font-bold leading-none", tones[resolvedTone] || tones.info)}>
      {children}
    </span>
  );
}

export function CategoryPill({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls(
        "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-[12px] font-bold transition-colors duration-200",
        active ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]",
      )}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </button>
  );
}

export function ListFilterPanel({
  statusFilters,
  activeStatus,
  onStatusChange,
  categories = LIST_CATEGORY_FILTERS,
  activeCategory,
  onCategoryChange,
  search,
  onSearchChange,
  searchPlaceholder,
  searchLabel,
  action,
  utility,
}) {
  return (
    <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onStatusChange(item.key)}
              className={cls(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors duration-200",
                activeStatus === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F6F8FA]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row xl:items-center">
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 sm:w-[360px]">
            <Search className="h-4 w-4 text-[#9AAAC0]" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              aria-label={searchLabel || searchPlaceholder}
              placeholder={searchPlaceholder}
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-medium text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
            />
          </label>
          {utility}
          {action}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {categories.map((item) => (
          <CategoryPill key={item.key} item={item} active={activeCategory === item.key} onClick={() => onCategoryChange(item.key)} />
        ))}
      </div>
    </section>
  );
}

export function ListViewToggle({ viewMode, onChange }) {
  const icons = {
    table: Table2,
    card: LayoutGrid,
  };

  return (
    <div className="inline-flex h-10 rounded-lg border border-[#D9E1EA] bg-white p-1">
      {LIST_VIEW_MODE_OPTIONS.map((item) => {
        const Icon = icons[item.key] || Table2;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={cls(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium transition-colors",
              viewMode === item.key ? "bg-[#004B78] text-white" : "text-[#5F7A99] hover:bg-[#EEF5FA]",
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function InternalTableShell({ children, footer }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-sm">
      <div className="overflow-auto">{children}</div>
      {footer ? <div className="border-t border-[#E6EDF7] bg-[#FBFCFE] px-4 py-3 text-[12px] font-semibold text-[#5F7A99]">{footer}</div> : null}
    </section>
  );
}

export function ListPaginationFooter({
  page,
  rowsPerPage,
  rowsPerPageOptions = [10, 25, 50],
  totalItems,
  totalPages,
  onPageChange,
  onRowsPerPageChange,
}) {
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const startItem = totalItems ? (safePage - 1) * rowsPerPage + 1 : 0;
  const endItem = Math.min(safePage * rowsPerPage, totalItems);
  const pageItems = buildPageNumbers(totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-[#E6EDF7] px-5 py-3 text-[12px] text-[#65759B] lg:flex-row lg:items-center lg:justify-between">
      <div>Menampilkan {startItem} - {endItem} dari {totalItems || 0} data</div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold text-[#0C2454]">Rows per page</span>
        <select
          value={String(rowsPerPage)}
          onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
          className="h-8 rounded-md border border-[#DCE5F2] bg-white px-2 text-[12px] font-medium text-[#0C2454] outline-none"
          aria-label="Rows per page"
        >
          {rowsPerPageOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <button type="button" disabled={safePage === 1} onClick={() => onPageChange(Math.max(1, safePage - 1))} className="grid h-8 w-8 place-items-center rounded-md border border-[#DCE5F2] bg-white text-[#65759B] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman sebelumnya">{"‹"}</button>
        {pageItems.map((item) => item === "ellipsis" ? (
          <span key="ellipsis" className="px-1 text-[#65759B]">...</span>
        ) : (
          <button key={item} type="button" onClick={() => onPageChange(item)} className={cls("grid h-8 w-8 place-items-center rounded-md text-[12px] font-bold", safePage === item ? "bg-[#005FD7] text-white" : "bg-white text-[#0C2454] hover:bg-[#F3F8FF]")}>{item}</button>
        ))}
        <button type="button" disabled={safePage === totalPages} onClick={() => onPageChange(Math.min(totalPages, safePage + 1))} className="grid h-8 w-8 place-items-center rounded-md border border-[#DCE5F2] bg-white text-[#65759B] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman berikutnya">{"›"}</button>
      </div>
    </div>
  );
}

export function TableActionButton({ children, onClick }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-8 items-center justify-center rounded-lg border border-[#CFE3F5] bg-white px-3 text-[12px] font-bold text-[#004B78] hover:bg-[#EEF5FA]">
      {children}
    </button>
  );
}

function statusTone(value) {
  const normalized = String(value || "").toLowerCase();
  if (/(batal|kedaluwarsa|non aktif|berakhir|ditolak)/.test(normalized)) return "muted";
  if (/(aktif|lunas|settle|selesai|bisa dilanjutkan)/.test(normalized)) return "success";
  if (/(menunggu|butuh|review|approval|outstanding|belum)/.test(normalized)) return "warning";
  return "info";
}
