import React, { useEffect, useMemo, useRef, useState } from "react";
import { Building2, FileText, History, ListFilter, WalletCards, X } from "lucide-react";

import { PageIntro, WorkPanel } from "../menuShared.jsx";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, SortableColumnHeader } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildNextSortConfig, buildStatusFilters, claimStatusGroup, defaultListViewMode, formatInternalDate, productCategory, sortRowsByColumn } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const CLAIM_ROWS = [
  { claimNo: "CLM-2026-000901", policyNo: "204.705.100.26.00008/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Budi Santoso", product: "Life Guard", objectName: "Perlindungan kecelakaan diri individu", branch: "RO Jakarta", lossDate: "12/05/2026", reportDate: "13/05/2026", claimAmount: 50000000, paidAmount: 50000000, status: "Settle", stage: "Dibayar", handler: "Siti Rahma", sla: "Selesai" },
  { claimNo: "CLM-2026-000902", policyNo: "204.297.100.26.00014/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "PT Sinar Pertiwi", product: "Asuransi Property All Risk", objectName: "Gudang operasional Bandung", branch: "RO Bandung", lossDate: "14/05/2026", reportDate: "15/05/2026", claimAmount: 825000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Raka Pradana", sla: "2 hari" },
  { claimNo: "CLM-2026-000903", policyNo: "204.201.100.26.00012/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "PT Maju Jaya Abadi", product: "Asuransi Kebakaran", objectName: "Ruko operasional Bekasi", branch: "RO Bekasi", lossDate: "16/05/2026", reportDate: "17/05/2026", claimAmount: 350000000, paidAmount: 0, status: "Outstanding", stage: "Verifikasi Dokumen", handler: "Maya Putri", sla: "Hari ini" },
  { claimNo: "CLM-2026-000904", policyNo: "204.601.100.26.00015/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Dewi Lestari", product: "Asuransi Mobil TLO", objectName: "Toyota Avanza 2024", branch: "RO Jakarta", lossDate: "18/05/2026", reportDate: "18/05/2026", claimAmount: 185000000, paidAmount: 0, status: "Outstanding", stage: "Analisa Kerugian", handler: "Taqwim", sla: "1 hari" },
  { claimNo: "CLM-2026-000911", policyNo: "204.201.100.26.00018/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Alya Permata", product: "Asuransi Kebakaran", objectName: "Rumah tinggal Jakarta", branch: "RO Jakarta", lossDate: "26/05/2026", reportDate: "27/05/2026", claimAmount: 160000000, paidAmount: 0, status: "Outstanding", stage: "Verifikasi Dokumen", handler: "Taqwim", sla: "Hari ini" },
  { claimNo: "CLM-2026-000905", policyNo: "204.728.100.26.00010/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Budi Santoso", product: "Trip Guard", objectName: "Perjalanan domestik keluarga", branch: "Digital Channel", lossDate: "20/05/2026", reportDate: "20/05/2026", claimAmount: 10000000, paidAmount: 10000000, status: "Settle", stage: "Dibayar", handler: "Nadia Fitri", sla: "Selesai" },
  { claimNo: "CLM-2026-000906", policyNo: "204.794.100.26.00011/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Rina Amelia", product: "Travel Safe", objectName: "Perjalanan internasional Jepang", branch: "RO Yogyakarta", lossDate: "21/05/2026", reportDate: "22/05/2026", claimAmount: 7500000, paidAmount: 0, status: "Outstanding", stage: "Review Benefit", handler: "Yoga Pratama", sla: "3 hari" },
  { claimNo: "CLM-2026-000907", policyNo: "204.605.100.26.00016/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "Ahmad Fadli", product: "Asuransi Sepeda Motor TLO", objectName: "Yamaha NMAX 2024", branch: "RO Jakarta", lossDate: "22/05/2026", reportDate: "23/05/2026", claimAmount: 28000000, paidAmount: 28000000, status: "Settle", stage: "Dibayar", handler: "Taqwim", sla: "Selesai" },
  { claimNo: "CLM-2026-000908", policyNo: "204.203.100.26.00013/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "PT Nusantara Sentosa", product: "Asuransi Gempa Bumi", objectName: "Gedung kantor Padang", branch: "RO Padang", lossDate: "23/05/2026", reportDate: "24/05/2026", claimAmount: 450000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Indra Kurnia", sla: "2 hari" },
  { claimNo: "CLM-2026-000909", policyNo: "204.705.100.26.00009/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "SDN 01 Menteng", product: "Edu Protect", objectName: "Perlindungan siswa SDN 01 Menteng", branch: "Head Office - Graha Jasindo", lossDate: "24/05/2026", reportDate: "24/05/2026", claimAmount: 25000000, paidAmount: 25000000, status: "Settle", stage: "Dibayar", handler: "Resdy", sla: "Selesai" },
  { claimNo: "CLM-2026-000910", policyNo: "204.201.100.26.00017/555/000", policyStart: "01/05/2026", policyEnd: "30/04/2027", claimant: "CV Tirta Abadi", product: "Asuransi Kebakaran", objectName: "Ruko operasional Surabaya", branch: "RO Surabaya", lossDate: "25/05/2026", reportDate: "26/05/2026", claimAmount: 210000000, paidAmount: 0, status: "Outstanding", stage: "Menunggu Approval", handler: "Ridho", sla: "Hari ini" },
];

const CLAIM_TABLE_COLUMNS = [
  { label: "Tertanggung", key: "claimant" },
  { label: "Nomor Polis", key: "policyNo" },
  { label: "Produk", key: "product" },
  { label: "Periode Polis", key: "policyPeriod" },
  { label: "Tanggal Kerugian", key: "lossDate" },
  { label: "Nilai Klaim", key: "claimAmount" },
  { label: "Posisi Klaim", key: "claimPosition" },
  { label: "Aksi", key: "actions", sortable: false },
];

const CLAIM_SORT_ACCESSORS = {
  claimant: (row) => row.claimant,
  policyNo: (row) => row.policyNo,
  product: (row) => row.product,
  policyPeriod: (row) => parseClaimDate(row.policyStart),
  branch: (row) => row.branch,
  lossDate: (row) => parseClaimDate(row.lossDate),
  claimAmount: (row) => row.claimAmount,
  claimPosition: (row) => row.claimPosition,
  stage: (row) => row.stage,
};

function parseClaimDate(value) {
  const [day, month, year] = String(value).split("/");
  if (!day || !month || !year) return 0;
  return Date.parse(`${year}-${month}-${day}`) || 0;
}

const BRANCH_OPTIONS = ["Semua Cabang", ...Array.from(new Set(CLAIM_ROWS.map((row) => row.branch))).sort((a, b) => a.localeCompare(b, "id"))];
const CLAIM_POSITION_OPTIONS = ["Semua Posisi", "Tertanggung", "Asuransi"];
const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

function defaultClaimViewMode() {
  if (typeof window === "undefined") return "table";
  return defaultListViewMode(window.innerWidth || document.documentElement?.clientWidth || 0, window.matchMedia?.("(max-width: 767px)")?.matches);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value).replace(/\s/g, " ");
}

function withClaimDateLabels(row) {
  return {
    ...row,
    lossDateLabel: formatInternalDate(row.lossDate),
    reportDateLabel: formatInternalDate(row.reportDate),
    policyPeriodLabel: `${formatInternalDate(row.policyStart)} - ${formatInternalDate(row.policyEnd)}`,
    claimPosition: getClaimPosition(row),
  };
}

function getClaimPosition(row) {
  return row.stage === "Verifikasi Dokumen" ? "Tertanggung" : "Asuransi";
}

function buildClaimPositionFilterOptions(rows) {
  return CLAIM_POSITION_OPTIONS.map((item) => {
    const count = item === "Semua Posisi" ? rows.length : rows.filter((row) => row.claimPosition === item).length;
    return { key: item, label: item === "Semua Posisi" ? "Semua" : item, count };
  });
}

function ClaimPositionColumnHeader({ sortConfig, onSort, options, activePosition, onPositionChange }) {
  const [open, setOpen] = useState(false);
  const filterRef = useRef(null);
  const activeLabel = options.find((item) => item.key === activePosition)?.label || "Semua";

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="flex w-[130px] items-center gap-1">
      <div className="min-w-0">
        <SortableColumnHeader label="Posisi Klaim" columnKey="claimPosition" sortConfig={sortConfig} onSort={onSort} />
      </div>
      <div ref={filterRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className={cls(
            "grid h-8 w-8 place-items-center rounded-md border bg-white transition hover:border-[#004B78] focus:outline-none focus:ring-2 focus:ring-[#B8D7EF]",
            activePosition === "Semua Posisi" ? "border-[#8EB9DC] text-[#1B4F86]" : "border-[#004B78] text-[#004B78]",
          )}
          aria-label={`Filter posisi klaim: ${activeLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          title={`Filter: ${activeLabel}`}
        >
          <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {open ? (
          <div role="menu" className="absolute right-0 z-30 mt-2 w-[168px] overflow-hidden rounded-lg border border-[#CFE3F5] bg-white p-1 text-[12px] shadow-xl">
            {options.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitemradio"
                aria-checked={activePosition === item.key}
                onClick={() => {
                  onPositionChange(item.key);
                  setOpen(false);
                }}
                className={cls(
                  "flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left transition",
                  activePosition === item.key ? "bg-[#004B78] font-normal text-white" : "text-[#0C2454] hover:bg-[#EEF5FA]",
                )}
              >
                <span>{item.label}</span>
                <span className={cls("text-[11px]", activePosition === item.key ? "text-white/80" : "text-[#5F7A99]")}>{item.count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SelectFilter({ label, value, options, onChange }) {
  return (
    <label className="space-y-1.5">
      <span className="text-[12px] font-black text-[#0C2454]">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-[#D6E0EA] bg-white px-3 text-[12px] font-semibold text-[#0C2454] outline-none transition focus:border-[#005BAC] focus:ring-2 focus:ring-blue-100">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryCard({ icon, label, value, note }) {
  const Visual = icon;
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-[#005BAC]">
          <Visual className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
          <div className="mt-0.5 text-[20px] font-black leading-none text-[#041E42]">{value}</div>
        </div>
      </div>
      <div className="mt-3 text-[11px] font-semibold text-[#5F7A99]">{note}</div>
    </div>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-[#E3EAF2] bg-white px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8FA3BA]">{label}</div>
      <div className="mt-1 truncate text-[12px] leading-5 text-[#0C2454]">{value}</div>
    </div>
  );
}

function ClaimDetailView({ claim, onBack }) {
  const paymentStatus = claim.paidAmount > 0 ? "Sudah dibayar" : "Belum dibayar";
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
          <div className="flex flex-col gap-3 border-b border-[#E3EAF2] pb-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <FileText className="h-4 w-4 text-[#1B4F86]" />
                Lihat Klaim
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{claim.claimNo} - {claim.claimant}</div>
            </div>
            <button type="button" onClick={onBack} aria-label="Tutup detail klaim" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2.5 text-[12px] md:grid-cols-4 md:px-4 md:py-3">
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Posisi Klaim</div>
              <div className="truncate leading-5 text-[#0C2454]">{claim.claimPosition}</div>
            </div>
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Tahap Saat Ini</div>
              <div className="truncate leading-5 text-[#0C2454]">{claim.stage}</div>
            </div>
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Handler</div>
              <div className="truncate leading-5 text-[#0C2454]">{claim.handler}</div>
            </div>
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">SLA</div>
              <div className="truncate leading-5 text-[#0C2454]">{claim.sla}</div>
            </div>
          </div>

          <section className="rounded-xl border border-[#D9E1EA] bg-white px-3 py-3 md:px-4">
            <div className="mb-2 text-[12px] font-medium text-[#0C2454]">Data Pelaporan</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <DetailField label="Nomor Klaim" value={claim.claimNo} />
              <DetailField label="Cabang" value={claim.branch} />
              <DetailField label="Tanggal Lapor" value={claim.reportDateLabel} />
              <DetailField label="Tanggal Kerugian" value={claim.lossDateLabel} />
            </div>
          </section>

          <section className="rounded-xl border border-[#D9E1EA] bg-white px-3 py-3 md:px-4">
            <div className="mb-2 text-[12px] font-medium text-[#0C2454]">Ringkasan Nilai Klaim</div>
            <div className="grid gap-2 sm:grid-cols-3">
              <DetailField label="Nilai Klaim" value={formatCurrency(claim.claimAmount)} />
              <DetailField label="Nilai Dibayar" value={formatCurrency(claim.paidAmount)} />
              <DetailField label="Status Bayar" value={paymentStatus} />
            </div>
          </section>
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onBack} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

function ClaimCards({ rows, onOpen, onOpenHistory, onOpenPayment, openActionClaimNo, setOpenActionClaimNo }) {
  if (!rows.length) {
    return <div className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">Tidak ada klaim yang sesuai filter.</div>;
  }

  return (
    <div className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <article key={row.claimNo} className="rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-medium text-[#041E42]">{row.claimant}</h2>
              <div className="mt-1 truncate text-[12px] font-semibold text-[#5F7A99]">{row.policyNo}</div>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-[#E7EDF4] bg-[#F8FAFC] p-3">
            <div className="text-[12px] font-medium text-[#304B68]">{row.product}</div>
            <div className="mt-1 truncate text-[11px] font-normal text-[#5F7A99]">{row.objectName}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] font-normal text-[#5F7A99]">
              <Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              {row.branch}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Posisi Klaim</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.claimPosition}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal Kerugian</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.lossDateLabel}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Periode Polis</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.policyPeriodLabel}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Nilai Klaim</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{formatCurrency(row.claimAmount)}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tahap</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.stage}</div>
            </div>
          </div>

          <div className="mt-4 border-t border-[#E7EDF4] pt-3">
            <div className="mt-3 flex justify-end">
              <RowActionMenu
                open={openActionClaimNo === row.claimNo}
                onOpenChange={(nextOpen) => setOpenActionClaimNo(nextOpen ? row.claimNo : null)}
                actions={buildClaimActions(row, onOpen, onOpenHistory, onOpenPayment)}
              />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function buildClaimActions(row, onOpen, onOpenHistory, onOpenPayment) {
  const actions = [
    { label: "Lihat Klaim", icon: FileText, tone: "primary", onClick: () => onOpen(row) },
    { label: "Lihat Riwayat", icon: History, tone: "info", onClick: () => onOpenHistory(row) },
  ];
  if ((row.status === "Settle" || row.paidAmount > 0) && onOpenPayment) {
    actions.push({ label: "Lihat Pembayaran", icon: WalletCards, tone: "document", onClick: () => onOpenPayment(row) });
  }
  return actions;
}

function ClaimPaymentModal({ claim, onClose }) {
  if (!claim) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <WalletCards className="h-4 w-4 text-[#0F766E]" />
                Lihat Pembayaran
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{claim.claimNo} - {claim.claimant}</div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup pembayaran klaim" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="px-4 py-4">
          <p className="rounded-xl border border-[#BFE3DE] bg-[#ECFDF5] px-3 py-3 text-[12px] leading-5 text-[#0F766E]">
            Pembayaran klaim sudah tercatat untuk polis ini.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <DetailField label="Nomor Polis" value={claim.policyNo} />
            <DetailField label="Tanggal Bayar" value={claim.reportDateLabel} />
            <DetailField label="Nilai Klaim" value={formatCurrency(claim.claimAmount)} />
            <DetailField label="Dibayarkan" value={formatCurrency(claim.paidAmount)} />
          </div>
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

export default function ClaimsMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [positionFilter, setPositionFilter] = useState("Semua Posisi");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState(defaultClaimViewMode);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [historyClaim, setHistoryClaim] = useState(null);
  const [paymentClaim, setPaymentClaim] = useState(null);
  const [openActionClaimNo, setOpenActionClaimNo] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "lossDate", direction: "desc" });
  const canSeeBranchFilter = roleView === "checker" || roleView === "approver";

  const scopedRows = useMemo(() => {
    return CLAIM_ROWS.map(withClaimDateLabels);
  }, []);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return scopedRows.filter((row) => {
      const statusMatch = statusFilter === "all" || claimStatusGroup(row) === statusFilter;
      const productMatch = categoryFilter === "Semua" || productCategory(row) === categoryFilter;
      const branchMatch = !canSeeBranchFilter || branchFilter === "Semua Cabang" || row.branch === branchFilter;
      const positionMatch = positionFilter === "Semua Posisi" || row.claimPosition === positionFilter;
      const searchMatch = !needle || [row.claimNo, row.policyNo, row.claimant, row.product, row.objectName, row.branch, row.claimPosition, row.stage, row.handler].some((value) => String(value).toLowerCase().includes(needle));
      return statusMatch && productMatch && branchMatch && positionMatch && searchMatch;
    });
  }, [branchFilter, canSeeBranchFilter, categoryFilter, positionFilter, scopedRows, search, statusFilter]);

  const statusFilters = useMemo(() => buildStatusFilters(scopedRows, claimStatusGroup), [scopedRows]);
  const positionFilterOptions = useMemo(() => buildClaimPositionFilterOptions(scopedRows), [scopedRows]);
  const sortedRows = useMemo(() => sortRowsByColumn(filteredRows, sortConfig, CLAIM_SORT_ACCESSORS), [filteredRows, sortConfig]);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
  const visibleRows = sortedRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const handleSort = (key) => {
    setSortConfig((current) => buildNextSortConfig(current, key));
    setPage(1);
  };

  const description = "Daftar klaim dari polis yang menjadi kewenangan akun anda, termasuk klaim yang masih diproses dan yang sudah selesai.";

  return (
    <div className="space-y-3">
      <InternalListPageIntro
        title="Klaim"
        description={description}
        action={<InternalPageActions roleView={roleView} simulationKey="riwayat-klaim" onRoleChange={(role) => { setRoleView(role); setPage(1); }} />}
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={statusFilter}
        onStatusChange={(value) => { setStatusFilter(value); setPage(1); }}
        activeCategory={categoryFilter}
        onCategoryChange={(value) => { setCategoryFilter(value); setPage(1); }}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Cari klaim"
        searchPlaceholder="Cari nomor klaim, polis, nama, produk"
        utility={(
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {canSeeBranchFilter ? <div className="sm:w-[220px]"><SelectFilter label="Cabang" value={branchFilter} options={BRANCH_OPTIONS} onChange={(value) => { setBranchFilter(value); setPage(1); }} /></div> : null}
            <ListViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
        )}
      />

      <InternalTableShell>
        {viewMode === "table" ? (
        <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1240px] table-fixed font-normal")}>
          <colgroup>
            <col className="w-[170px]" />
            <col className="w-[220px]" />
            <col className="w-[200px]" />
            <col className="w-[170px]" />
            <col className="w-[130px]" />
            <col className="w-[140px]" />
            <col className="w-[110px]" />
            <col className="w-[120px]" />
          </colgroup>
          <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
            <tr>
              {CLAIM_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>
                  {column.key === "claimPosition" ? (
                    <ClaimPositionColumnHeader
                      sortConfig={sortConfig}
                      onSort={handleSort}
                      options={positionFilterOptions}
                      activePosition={positionFilter}
                      onPositionChange={(value) => { setPositionFilter(value); setPage(1); }}
                    />
                  ) : column.sortable === false ? <span className="inline-flex px-1.5 py-1 font-normal">{column.label}</span> : <SortableColumnHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={handleSort} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
            {visibleRows.map((row) => (
              <tr key={row.claimNo} className={INTERNAL_LIST_TABLE_STYLES.row}>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{row.claimant}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{row.policyNo}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <div className={INTERNAL_LIST_TABLE_STYLES.secondaryText}>{row.product}</div>
                  <div className="mt-1 max-w-[220px] truncate text-[11px] text-[#5F7A99]">{row.objectName}</div>
                </td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.policyPeriodLabel}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.lossDateLabel}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{formatCurrency(row.claimAmount)}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.claimPosition}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <RowActionMenu
                    open={openActionClaimNo === row.claimNo}
                    onOpenChange={(nextOpen) => setOpenActionClaimNo(nextOpen ? row.claimNo : null)}
                    actions={buildClaimActions(row, setSelectedClaim, setHistoryClaim, setPaymentClaim)}
                  />
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">
                  Tidak ada klaim yang sesuai filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        ) : (
          <ClaimCards rows={visibleRows} onOpen={setSelectedClaim} onOpenHistory={setHistoryClaim} onOpenPayment={setPaymentClaim} openActionClaimNo={openActionClaimNo} setOpenActionClaimNo={setOpenActionClaimNo} />
        )}
        <ListPaginationFooter
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          totalItems={sortedRows.length}
          totalPages={totalPages}
          onPageChange={setPage}
          onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }}
        />
      </InternalTableShell>
      {selectedClaim ? <ClaimDetailView claim={selectedClaim} onBack={() => setSelectedClaim(null)} /> : null}
      <ClaimPaymentModal claim={paymentClaim} onClose={() => setPaymentClaim(null)} />
      <ClaimHistoryModal row={historyClaim} onClose={() => setHistoryClaim(null)} />
    </div>
  );
}

function buildClaimHistory(row) {
  const settled = row.status === "Settle";
  return [
    { title: "Klaim dilaporkan", time: row.reportDateLabel, detail: `Laporan klaim untuk polis ${row.policyNo} diterima dari ${row.claimant}.` },
    { title: "Verifikasi dokumen", time: row.reportDateLabel, detail: `Dokumen pendukung diperiksa oleh ${row.handler}.` },
    { title: settled ? "Pembayaran selesai" : "Masih diproses", time: settled ? "Selesai dibayar" : `SLA ${row.sla}`, detail: settled ? `${formatCurrency(row.paidAmount)} telah dibayarkan ke nasabah.` : `Klaim saat ini berada pada tahap ${row.stage.toLowerCase()}.` },
  ];
}

function ClaimHistoryModal({ row, onClose }) {
  if (!row) return null;
  const historyItems = buildClaimHistory(row);
  return (
    <ListHistoryModal
      open={Boolean(row)}
      title="Riwayat Klaim"
      subtitle={`${row.claimNo} - ${row.claimant}`}
      items={historyItems}
      summary={`${row.product} - ${row.stage}`}
      badges={[
        { label: row.product, tone: "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]" },
      ]}
      ariaLabel="Tutup riwayat klaim"
      onClose={onClose}
    />
  );
}

