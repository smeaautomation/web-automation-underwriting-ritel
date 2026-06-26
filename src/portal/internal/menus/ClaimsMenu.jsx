import React, { useMemo, useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Clock3, FileText, History, ShieldCheck, WalletCards } from "lucide-react";

import { PageIntro, WorkPanel } from "../menuShared.jsx";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, SortableColumnHeader } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildNextSortConfig, buildStatusFilters, claimStatusGroup, defaultListViewMode, formatInternalDate, productCategory, sortRowsByColumn } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const CLAIM_ROWS = [
  { claimNo: "CLM-2026-000901", policyNo: "204.705.100.26.00008/555/000", claimant: "Budi Santoso", product: "Life Guard", branch: "RO Jakarta", lossDate: "12/05/2026", reportDate: "13/05/2026", claimAmount: 50000000, paidAmount: 50000000, status: "Settle", stage: "Dibayar", handler: "Siti Rahma", sla: "Selesai" },
  { claimNo: "CLM-2026-000902", policyNo: "204.297.100.26.00014/555/000", claimant: "PT Sinar Pertiwi", product: "Asuransi Property All Risk", branch: "RO Bandung", lossDate: "14/05/2026", reportDate: "15/05/2026", claimAmount: 825000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Raka Pradana", sla: "2 hari" },
  { claimNo: "CLM-2026-000903", policyNo: "204.201.100.26.00012/555/000", claimant: "PT Maju Jaya Abadi", product: "Asuransi Kebakaran", branch: "RO Bekasi", lossDate: "16/05/2026", reportDate: "17/05/2026", claimAmount: 350000000, paidAmount: 0, status: "Outstanding", stage: "Verifikasi Dokumen", handler: "Maya Putri", sla: "Hari ini" },
  { claimNo: "CLM-2026-000904", policyNo: "204.601.100.26.00015/555/000", claimant: "Dewi Lestari", product: "Asuransi Mobil TLO", branch: "RO Jakarta", lossDate: "18/05/2026", reportDate: "18/05/2026", claimAmount: 185000000, paidAmount: 0, status: "Outstanding", stage: "Analisa Kerugian", handler: "Taqwim", sla: "1 hari" },
  { claimNo: "CLM-2026-000911", policyNo: "204.201.100.26.00018/555/000", claimant: "Alya Permata", product: "Asuransi Kebakaran", branch: "RO Jakarta", lossDate: "26/05/2026", reportDate: "27/05/2026", claimAmount: 160000000, paidAmount: 0, status: "Outstanding", stage: "Verifikasi Dokumen", handler: "Taqwim", sla: "Hari ini" },
  { claimNo: "CLM-2026-000905", policyNo: "204.728.100.26.00010/555/000", claimant: "Budi Santoso", product: "Trip Guard", branch: "Digital Channel", lossDate: "20/05/2026", reportDate: "20/05/2026", claimAmount: 10000000, paidAmount: 10000000, status: "Settle", stage: "Dibayar", handler: "Nadia Fitri", sla: "Selesai" },
  { claimNo: "CLM-2026-000906", policyNo: "204.794.100.26.00011/555/000", claimant: "Rina Amelia", product: "Travel Safe", branch: "RO Yogyakarta", lossDate: "21/05/2026", reportDate: "22/05/2026", claimAmount: 7500000, paidAmount: 0, status: "Outstanding", stage: "Review Benefit", handler: "Yoga Pratama", sla: "3 hari" },
  { claimNo: "CLM-2026-000907", policyNo: "204.605.100.26.00016/555/000", claimant: "Ahmad Fadli", product: "Asuransi Sepeda Motor TLO", branch: "RO Jakarta", lossDate: "22/05/2026", reportDate: "23/05/2026", claimAmount: 28000000, paidAmount: 28000000, status: "Settle", stage: "Dibayar", handler: "Taqwim", sla: "Selesai" },
  { claimNo: "CLM-2026-000908", policyNo: "204.203.100.26.00013/555/000", claimant: "PT Nusantara Sentosa", product: "Asuransi Gempa Bumi", branch: "RO Padang", lossDate: "23/05/2026", reportDate: "24/05/2026", claimAmount: 450000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Indra Kurnia", sla: "2 hari" },
  { claimNo: "CLM-2026-000909", policyNo: "204.705.100.26.00009/555/000", claimant: "SDN 01 Menteng", product: "Edu Protect", branch: "Head Office - Graha Jasindo", lossDate: "24/05/2026", reportDate: "24/05/2026", claimAmount: 25000000, paidAmount: 25000000, status: "Settle", stage: "Dibayar", handler: "Resdy", sla: "Selesai" },
  { claimNo: "CLM-2026-000910", policyNo: "204.201.100.26.00017/555/000", claimant: "CV Tirta Abadi", product: "Asuransi Kebakaran", branch: "RO Surabaya", lossDate: "25/05/2026", reportDate: "26/05/2026", claimAmount: 210000000, paidAmount: 0, status: "Outstanding", stage: "Menunggu Approval", handler: "Ridho", sla: "Hari ini" },
];

const CLAIM_TABLE_COLUMNS = [
  { label: "Tertanggung", key: "claimant" },
  { label: "No Polis", key: "policyNo" },
  { label: "Produk", key: "product" },
  { label: "Cabang", key: "branch" },
  { label: "Tanggal Kerugian", key: "lossDate" },
  { label: "Nilai Klaim", key: "claimAmount" },
  { label: "Status Klaim", key: "status" },
  { label: "Tahapan", key: "stage" },
  { label: "Aksi", key: "actions", sortable: false },
];

const CLAIM_SORT_ACCESSORS = {
  claimant: (row) => row.claimant,
  policyNo: (row) => row.policyNo,
  product: (row) => row.product,
  branch: (row) => row.branch,
  lossDate: (row) => parseClaimDate(row.lossDate),
  claimAmount: (row) => row.claimAmount,
  status: (row) => row.status,
  stage: (row) => row.stage,
};

function parseClaimDate(value) {
  const [day, month, year] = String(value).split("/");
  if (!day || !month || !year) return 0;
  return Date.parse(`${year}-${month}-${day}`) || 0;
}

const BRANCH_OPTIONS = ["Semua Cabang", ...Array.from(new Set(CLAIM_ROWS.map((row) => row.branch))).sort((a, b) => a.localeCompare(b, "id"))];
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
  };
}

function buildClaimTimeline(row) {
  const settled = row.status === "Settle";
  return [
    { title: "Klaim Diajukan", date: row.reportDateLabel, detail: `Pengajuan klaim diterima dari ${row.claimant}.`, done: true },
    { title: "Verifikasi Dokumen", date: row.reportDateLabel, detail: "Dokumen klaim dan data polis diperiksa oleh petugas klaim.", done: true },
    { title: "Survey / Analisa Kerugian", date: row.lossDateLabel, detail: row.stage === "Survey Risiko" || row.stage === "Analisa Kerugian" ? `Sedang dalam tahap ${row.stage.toLowerCase()}.` : "Nilai kerugian dan validitas manfaat dianalisis.", done: settled || !["Verifikasi Dokumen", "Survey Risiko"].includes(row.stage) },
    { title: "Persetujuan Klaim", date: settled ? "Selesai" : row.sla, detail: settled ? "Klaim disetujui sesuai manfaat pertanggungan." : "Menunggu validasi final dan approval pembayaran.", done: settled || row.stage === "Menunggu Approval" },
    { title: "Pembayaran ke Nasabah", date: settled ? "Dibayarkan" : "Belum dibayarkan", detail: settled ? `${formatCurrency(row.paidAmount)} sudah dibayarkan ke nasabah.` : "Pembayaran akan diproses setelah klaim disetujui.", done: settled },
  ];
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
    <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
      <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
      <div className="mt-1 text-[13px] font-black text-[#041E42]">{value}</div>
    </div>
  );
}

function ClaimDetailView({ claim, onBack }) {
  const timeline = buildClaimTimeline(claim);
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageIntro title="Detail Klaim" description="Timeline perjalanan klaim sejak diajukan sampai proses pembayaran ke nasabah." />
        <button type="button" onClick={onBack} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D6E0EA] bg-white px-4 text-[12px] font-black text-[#0C2454] transition hover:bg-blue-50">
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          Kembali
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-4">
        <SummaryCard icon={ShieldCheck} label="Status Klaim" value={claim.status} note={claim.stage} />
        <SummaryCard icon={FileText} label="No Polis" value={claim.policyNo} note={claim.product} />
        <SummaryCard icon={WalletCards} label="Nilai Klaim" value={formatCurrency(claim.claimAmount)} note={`Dibayar ${formatCurrency(claim.paidAmount)}`} />
        <SummaryCard icon={Building2} label="Cabang" value={claim.branch} note={`Handler ${claim.handler}`} />
      </div>

      <WorkPanel>
        <div className="grid gap-3 md:grid-cols-3">
          <DetailField label="Nama Tertanggung" value={claim.claimant} />
          <DetailField label="Tanggal Kejadian" value={claim.lossDateLabel} />
          <DetailField label="Tanggal Klaim Diajukan" value={claim.reportDateLabel} />
        </div>

        <div className="mt-5">
          <h3 className="text-[16px] font-black text-[#041E42]">Timeline Perjalanan Klaim</h3>
          <div className="mt-4 space-y-0">
            {timeline.map((item, index) => {
              const isLast = index === timeline.length - 1;
              return (
                <div key={item.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3">
                  <div className="flex flex-col items-center">
                    <div className={cls("grid h-8 w-8 place-items-center rounded-full border text-white", item.done ? "border-[#009A44] bg-[#009A44]" : "border-[#D6E0EA] bg-[#9AAFC5]")}>
                      {item.done ? <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} /> : <Clock3 className="h-4 w-4" strokeWidth={2.4} />}
                    </div>
                    {!isLast ? <div className={cls("h-full min-h-12 w-px", item.done ? "bg-[#BFE8CE]" : "bg-[#D6E0EA]")} /> : null}
                  </div>
                  <div className={cls("pb-5", isLast ? "pb-0" : "")}>
                    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-[14px] font-black text-[#041E42]">{item.title}</div>
                        <div className="text-[12px] font-semibold text-[#304B68]">{item.done ? "Selesai" : "Outstanding"}</div>
                      </div>
                      <div className="mt-1 text-[12px] font-bold text-[#5F7A99]">{item.date}</div>
                      <p className="mt-2 text-[12px] leading-5 text-[#304B68]">{item.detail}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </WorkPanel>
    </div>
  );
}

function ClaimCards({ rows, onOpen, onOpenHistory, openActionClaimNo, setOpenActionClaimNo }) {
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
            <div className="mt-1 flex items-center gap-1.5 text-[12px] font-normal text-[#5F7A99]">
              <Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              {row.branch}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Status Klaim</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.status}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal Kerugian</div>
              <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{row.lossDateLabel}</div>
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
                actions={[
                  { label: "Lihat Detail", icon: FileText, onClick: () => onOpen(row) },
                  { label: "Lihat Riwayat", icon: History, onClick: () => onOpenHistory(row) },
                ]}
              />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function ClaimsMenu({ staffRole = "Maker", branch = "RO Jakarta" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const canSeeAllBranches = roleView === "checker" || roleView === "approver";
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState(defaultClaimViewMode);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [historyClaim, setHistoryClaim] = useState(null);
  const [openActionClaimNo, setOpenActionClaimNo] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "lossDate", direction: "desc" });

  const scopedRows = useMemo(() => {
    const scoped = canSeeAllBranches ? CLAIM_ROWS : CLAIM_ROWS.filter((row) => row.branch === branch);
    return scoped.map(withClaimDateLabels);
  }, [branch, canSeeAllBranches]);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return scopedRows.filter((row) => {
      const statusMatch = statusFilter === "all" || claimStatusGroup(row) === statusFilter;
      const productMatch = categoryFilter === "Semua" || productCategory(row) === categoryFilter;
      const branchMatch = !canSeeAllBranches || branchFilter === "Semua Cabang" || row.branch === branchFilter;
      const searchMatch = !needle || [row.claimNo, row.policyNo, row.claimant, row.product, row.branch, row.stage, row.handler].some((value) => String(value).toLowerCase().includes(needle));
      return statusMatch && productMatch && branchMatch && searchMatch;
    });
  }, [branchFilter, canSeeAllBranches, categoryFilter, scopedRows, search, statusFilter]);

  const statusFilters = useMemo(() => buildStatusFilters(scopedRows, claimStatusGroup), [scopedRows]);
  const sortedRows = useMemo(() => sortRowsByColumn(filteredRows, sortConfig, CLAIM_SORT_ACCESSORS), [filteredRows, sortConfig]);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
  const visibleRows = sortedRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const handleSort = (key) => {
    setSortConfig((current) => buildNextSortConfig(current, key));
    setPage(1);
  };

  const description = canSeeAllBranches
    ? "Daftar klaim dari polis yang menjadi kewenangan akun anda, termasuk klaim yang masih diproses dan yang sudah selesai."
    : "Daftar klaim dari polis yang ditangani oleh akun anda, termasuk klaim yang masih diproses dan yang sudah selesai.";

  if (selectedClaim) {
    return <ClaimDetailView claim={selectedClaim} onBack={() => setSelectedClaim(null)} />;
  }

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
          <>
            <ListViewToggle viewMode={viewMode} onChange={setViewMode} />
            {canSeeAllBranches ? <div className="sm:w-[220px]"><SelectFilter label="Cabang" value={branchFilter} options={BRANCH_OPTIONS} onChange={(value) => { setBranchFilter(value); setPage(1); }} /></div> : null}
          </>
        )}
      />

      <InternalTableShell>
        {viewMode === "table" ? (
        <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1080px]")}>
          <thead className={INTERNAL_LIST_TABLE_STYLES.head}>
            <tr>
              {CLAIM_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className={INTERNAL_LIST_TABLE_STYLES.headCell}>
                  {column.sortable === false ? <span className="inline-flex px-1.5 py-1">{column.label}</span> : <SortableColumnHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={handleSort} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
            {visibleRows.map((row) => (
              <tr key={row.claimNo} className={INTERNAL_LIST_TABLE_STYLES.row}>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{row.claimant}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{row.policyNo}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.product}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#304B68]">
                    <Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {row.branch}
                  </span>
                </td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.lossDateLabel}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{formatCurrency(row.claimAmount)}</td>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.status}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <div className={INTERNAL_LIST_TABLE_STYLES.primaryText}>{row.stage}</div>
                </td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <RowActionMenu
                    open={openActionClaimNo === row.claimNo}
                    onOpenChange={(nextOpen) => setOpenActionClaimNo(nextOpen ? row.claimNo : null)}
                    actions={[
                      { label: "Lihat Detail", icon: FileText, onClick: () => setSelectedClaim(row) },
                      { label: "Lihat Riwayat", icon: History, onClick: () => setHistoryClaim(row) },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">
                  Tidak ada klaim yang sesuai filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        ) : (
          <ClaimCards rows={visibleRows} onOpen={setSelectedClaim} onOpenHistory={setHistoryClaim} openActionClaimNo={openActionClaimNo} setOpenActionClaimNo={setOpenActionClaimNo} />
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
