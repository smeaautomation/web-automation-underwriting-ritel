import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, History, X } from "lucide-react";
import { Bike, Building2, Car, CreditCard, FileText, LayoutGrid, List, Search, User } from "lucide-react";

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
        "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-4 text-[12px] font-bold transition-colors duration-200",
        active ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:gap-2.5 lg:flex-wrap lg:overflow-visible lg:pb-0">
          {statusFilters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onStatusChange(item.key)}
              className={cls(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[12px] font-bold transition-colors duration-200",
                activeStatus === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F6F8FA]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row xl:items-center">
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 sm:w-[392px]">
            <Search className="h-4 w-4 text-[#9AAAC0]" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              aria-label={searchLabel || searchPlaceholder}
              placeholder={searchPlaceholder}
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-medium text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
            />
          </label>
          {action}
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 sm:gap-2.5 lg:flex-wrap lg:overflow-visible lg:pb-0">
          {categories.map((item) => (
            <CategoryPill key={item.key} item={item} active={activeCategory === item.key} onClick={() => onCategoryChange(item.key)} />
          ))}
        </div>
        {utility ? <div className="flex shrink-0 justify-start lg:justify-end">{utility}</div> : null}
      </div>
    </section>
  );
}

export function ListViewToggle({ viewMode, onChange }) {
  const icons = {
    table: List,
    card: LayoutGrid,
  };

  return (
    <div className="inline-flex h-12 rounded-2xl border border-[#D9E1EA] bg-white p-1">
      {LIST_VIEW_MODE_OPTIONS.map((item) => {
        const Icon = icons[item.key] || List;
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

export function InternalTableShell({ children, footer }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-sm">
      <div className="overflow-auto">{children}</div>
      {footer ? <div className="border-t border-[#E6EDF7] bg-[#FBFCFE] px-4 py-3 text-[12px] font-semibold text-[#5F7A99]">{footer}</div> : null}
    </section>
  );
}

export function SortableColumnHeader({ label, columnKey, sortConfig, onSort }) {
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
          className="h-10 rounded-md border border-[#DCE5F2] bg-white px-2 text-[12px] font-medium text-[#0C2454] outline-none"
          aria-label="Rows per page"
        >
          {rowsPerPageOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <button type="button" disabled={safePage === 1} onClick={() => onPageChange(Math.max(1, safePage - 1))} className="grid h-10 w-10 place-items-center rounded-md border border-[#DCE5F2] bg-white text-[#65759B] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman sebelumnya">{"‹"}</button>
        {pageItems.map((item) => item === "ellipsis" ? (
          <span key="ellipsis" className="px-1 text-[#65759B]">...</span>
        ) : (
          <button key={item} type="button" onClick={() => onPageChange(item)} className={cls("grid h-10 w-10 place-items-center rounded-md text-[12px] font-bold", safePage === item ? "bg-[#005FD7] text-white" : "bg-white text-[#0C2454] hover:bg-[#F3F8FF]")}>{item}</button>
        ))}
        <button type="button" disabled={safePage === totalPages} onClick={() => onPageChange(Math.min(totalPages, safePage + 1))} className="grid h-10 w-10 place-items-center rounded-md border border-[#DCE5F2] bg-white text-[#65759B] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman berikutnya">{"›"}</button>
      </div>
    </div>
  );
}

export function TableActionButton({ children, onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls("inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#CFE3F5] bg-white px-3 text-[12px] font-bold text-[#004B78] transition hover:bg-[#EEF5FA]", className)}
    >
      {children}
    </button>
  );
}

export function RowActionMenu({ open, onOpenChange, actions = [], label = "Kelola", className = "", triggerClassName = "", menuClassName = "" }) {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onOpenChange?.(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onOpenChange?.(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onOpenChange, open]);

  return (
    <div ref={menuRef} className={cls("relative inline-flex", className)}>
      <button
        type="button"
        onClick={() => onOpenChange?.(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cls("inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]", triggerClassName)}
      >
        {label}
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div role="menu" className={cls("absolute right-0 top-[calc(100%+8px)] z-20 flex w-48 flex-col gap-2 rounded-xl border border-[#D9E1EA] bg-white p-2 shadow-xl", menuClassName)}>
          {actions.map((action) => {
            const Icon = action.icon;
            const tone = action.tone || inferActionTone(action.label);
            return (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                aria-disabled={action.static ? "true" : undefined}
                onClick={() => {
                  if (action.static) return;
                  onOpenChange?.(false);
                  action.onClick?.();
                }}
                className={cls(
                  "flex h-11 w-full items-center gap-2 rounded-lg border px-3 text-left text-[12px] transition-colors",
                  action.primary
                    ? "border-[#004B78] bg-[#004B78] font-normal text-white shadow-sm hover:bg-[#003F65]"
                    : action.danger
                      ? "border-rose-200 bg-rose-50 font-medium text-[#B42318] hover:bg-[#FFF5F5]"
                      : action.static
                        ? "cursor-default border-[#E0E7F0] bg-[#F8FAFC] font-medium text-[#6B7D93]"
                        : actionToneClass(tone),
                )}
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                <span className="min-w-0 flex-1">{action.label}</span>
                {action.static ? <span className="rounded-full bg-[#EEF3F8] px-2 py-0.5 text-[10px] font-bold text-[#7A8DA6]">Segera</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function inferActionTone(label) {
  const text = String(label || "").toLowerCase();
  if (/lihat polis/.test(text)) return "primary";
  if (/(detail|tugas|review|kelola)/.test(text)) return "primary";
  if (/(riwayat|history)/.test(text)) return "info";
  if (/(edit|ubah|perpanjang|aktifkan)/.test(text)) return "edit";
  if (/(unduh|download|cetak|dokumen|unggah)/.test(text)) return "document";
  return "neutral";
}

function actionToneClass(tone) {
  const tones = {
    primary: "border-[#004B78] bg-[#004B78] font-normal text-white shadow-sm hover:bg-[#003F65]",
    info: "border-[#CFE3F5] bg-[#F7FBFF] font-normal text-[#1B4F86] hover:bg-[#EAF4FF]",
    edit: "border-[#F6D69A] bg-[#FFF8E8] font-normal text-[#8A5A00] hover:bg-[#FFF1CF]",
    document: "border-[#BFE3DE] bg-[#ECFDF5] font-normal text-[#0F766E] hover:bg-[#DFF8EF]",
    neutral: "border-[#D9E1EA] bg-white font-normal text-[#304B68] hover:border-[#BFD0E4] hover:bg-[#F8FAFC]",
  };
  return tones[tone] || tones.neutral;
}

export function ListHistoryModal({
  open,
  title,
  subtitle,
  items = [],
  badges = [],
  summary,
  emptyText = "Belum ada riwayat.",
  ariaLabel = "Tutup riwayat",
  onClose,
  pageSize = 10,
}) {
  const signature = `${title}-${subtitle}`;
  const [pageState, setPageState] = useState({ signature, page: 1 });
  const page = pageState.signature === signature ? pageState.page : 1;
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  const visibleItems = useMemo(() => items.slice((page - 1) * pageSize, page * pageSize), [items, page, pageSize]);
  const normalizedTopBadges = badges.map((badge) => (typeof badge === "string" ? { label: badge } : badge));

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <History className="h-4 w-4 text-[#1B4F86]" />
                {title}
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{subtitle}</div>
            </div>
            <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]" aria-label={ariaLabel}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="border-b border-[#EEF2F6] bg-[#FBFCFE] px-4 py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                {normalizedTopBadges.map((badge) => (
                  <span key={badge.label} className={cls("rounded-full border px-3 py-1.5 text-[12px] font-normal leading-4", badge.tone || "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]")}>
                    {badge.label}
                  </span>
                ))}
              </div>
              {summary ? <div className="mt-2 text-[12px] leading-5 text-[#304B68]">{summary}</div> : null}
            </div>
            <div className="flex items-center gap-2 self-start text-[11px] font-semibold text-[#5F7A99]">
              <span>Halaman {page} / {totalPages}</span>
              <button type="button" onClick={() => setPageState({ signature, page: Math.max(1, page - 1) })} disabled={page === 1} className="grid h-10 w-10 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman riwayat sebelumnya">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setPageState({ signature, page: Math.min(totalPages, page + 1) })} disabled={page === totalPages} className="grid h-10 w-10 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45" aria-label="Halaman riwayat berikutnya">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="max-h-[60vh] overflow-auto px-4 py-4">
          <div className="space-y-3">
            {visibleItems.length ? visibleItems.map((entry, index) => (
              <div key={`${entry.title}-${entry.time}-${index}`} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#1B4F86]" />
                  {index < visibleItems.length - 1 ? <div className="mt-1 h-full w-px bg-[#D9E1EA]" /> : null}
                </div>
                <div className="min-w-0 pb-3">
                  <div className="text-[12px] font-normal leading-5 text-[#0C2454]">{entry.title}</div>
                  <div className="mt-0.5 text-[11px] font-normal leading-5 text-[#7E91A8]">{entry.time}</div>
                  {entry.badges?.length ? (
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-normal leading-4 text-[#5F7A99]">
                      {entry.badges.map((badge) => {
                        const normalizedBadge = typeof badge === "string" ? { label: badge } : badge;
                        return (
                          <span key={`${entry.title}-${normalizedBadge.label}`} className={cls("rounded-full px-2 py-1", normalizedBadge.tone || "bg-[#F1F5F9]")}>
                            {normalizedBadge.label}
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                  <div className="mt-2 text-[12px] font-normal leading-5 text-[#304B68]">{entry.detail}</div>
                </div>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#D9E1EA] bg-white px-4 py-8 text-center text-[12px] text-[#5F7A99]">{emptyText}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function statusTone(value) {
  const normalized = String(value || "").toLowerCase();
  if (/(batal|kedaluwarsa|non aktif|berakhir|ditolak)/.test(normalized)) return "muted";
  if (/(aktif|lunas|settle|selesai|bisa dilanjutkan)/.test(normalized)) return "success";
  if (/(menunggu|butuh|review|approval|outstanding|belum)/.test(normalized)) return "warning";
  return "info";
}
