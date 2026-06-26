import React, { useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ChevronDown,
  FileText,
  FileSearch,
  History,
  ListFilter,
  UploadCloud,
  X,
} from "lucide-react";

import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, SortableColumnHeader, StatusPill } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildNextSortConfig, defaultListViewMode, formatInternalDate, sortRowsByColumn, taskReadOnlyForRole, taskVisibleForRole } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];
const PINNED_TASK_ID = "TASK-605-001";
const BRANCH_OPTIONS = ["Semua Cabang", "Head Office", "Digital Channel", "RO Bandung", "RO Bekasi", "RO Jakarta", "RO Palembang", "RO Semarang", "RO Surabaya"];
const TASK_STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "ended", label: "Berakhir" },
  { key: "action", label: "Perlu Tindakan" },
];
const TASK_TABLE_COLUMNS = [
  { label: "Tertanggung", key: "customer" },
  { label: "Nomor Tasklist", key: "taskNo" },
  { label: "Produk", key: "product" },
  { label: "Perubahan", key: "changeSummary" },
  { label: "Status", key: "currentPosition" },
  { label: "Tanggal Masuk", key: "dueDate" },
  { label: "Aksi", key: "actions", sortable: false },
];

const TASK_SORT_ACCESSORS = {
  customer: (row) => row.customer,
  taskNo: (row) => row.taskNo,
  product: (row) => row.product,
  changeSummary: (row) => row.changeSummary,
  currentPosition: (row) => row.currentPosition,
  dueDate: (row) => Date.parse(row.dueDate) || row.dueDate,
};

const RAW_TASK_ROWS = [
  {
    id: "TASK-605-001",
    customer: "Rina Maharani",
    email: "rina.maharani@email.com",
    product: "Asuransi Mobil - Total Loss",
    category: "Mobil",
    branch: "RO Jakarta",
    object: "Honda Brio RS 2023 - B 1789 RDP",
    section: "Ringkasan Informasi Kendaraan",
    changedField: "Penggunaan Kendaraan",
    change: "Diubah dari Pribadi menjadi Komersial.",
    changes: [
      { field: "Penggunaan Kendaraan", before: "Pribadi", after: "Komersil" },
      { field: "Perubahan Riwayat Klaim", before: "Tidak ada", after: "Ada 1 Klaim" },
    ],
    impact: "Blok Pembayaran",
    status: "Butuh Review",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "24 Jun 2026",
    nextAction: "Review Perubahan",
    note: "Pembayaran tetap tertahan sampai staf menilai dampak perubahan dan melengkapi catatan internal.",
  },
  {
    id: "TASK-605-002",
    customer: "Fajar Nugroho",
    email: "fajar.nugroho@email.com",
    product: "Asuransi Sepeda Motor - Total Loss",
    category: "Motor",
    branch: "RO Palembang",
    object: "Yamaha NMAX 2024 - B 2210 FJR",
    section: "Informasi Pertanggungan",
    changedField: "Riwayat Klaim 3 Tahun",
    change: "Dikonfirmasi pernah klaim dalam 3 tahun terakhir.",
    impact: "Underwriter Approval",
    status: "Underwriter Approval",
    owner: "Checker",
    currentPosition: "Checker",
    dueDate: "24 Jun 2026",
    nextAction: "Review Underwriting",
    note: "Perubahan fakta material perlu diproses oleh fungsi underwriting sebelum pembayaran dibuka kembali.",
  },
  {
    id: "TASK-201-001",
    customer: "PT Sinar Jaya",
    email: "admin@sinarjaya.co.id",
    product: "Asuransi Kebakaran",
    category: "Properti",
    branch: "RO Semarang",
    object: "Ruko Jl. Pemuda No. 18, Semarang",
    section: "Ringkasan Informasi Properti",
    changedField: "Kelas Konstruksi",
    change: "Diubah dari Kelas 1 menjadi Kelas 2.",
    impact: "Blok Pembayaran",
    status: "Butuh Review",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "24 Jun 2026",
    nextAction: "Review & Analisa",
    note: "Staf perlu menambahkan analisa atau dokumen pendukung sebelum keputusan lanjut.",
  },
  {
    id: "TASK-201-002",
    customer: "CV Mitra Jaya",
    email: "ops@mitrajaya.co.id",
    product: "Property All Risk",
    category: "Properti",
    branch: "RO Bekasi",
    object: "Gudang Logistik Cikarang Blok C-7",
    section: "Ringkasan Informasi Properti",
    changedField: "Penggunaan Properti",
    change: "Diubah dari Ruko menjadi Gudang.",
    impact: "Blok Pembayaran",
    status: "Butuh Review",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "25 Jun 2026",
    nextAction: "Review Risiko",
    note: "Perubahan penggunaan objek perlu dicatat karena dapat memengaruhi penerimaan risiko.",
  },
  {
    id: "TASK-201-003",
    customer: "Budi Hartono",
    email: "budi.hartono@email.com",
    product: "Asuransi Kebakaran",
    category: "Properti",
    branch: "RO Jakarta",
    object: "Rumah Tinggal Jl. Kenanga No. 5",
    section: "Informasi Pertanggungan",
    changedField: "Riwayat Klaim 3 Tahun",
    change: "Dikonfirmasi pernah klaim dalam 3 tahun terakhir.",
    impact: "Underwriter Approval",
    status: "Underwriter Approval",
    owner: "Checker",
    currentPosition: "Checker",
    dueDate: "25 Jun 2026",
    nextAction: "Review Underwriting",
    note: "Butuh keputusan underwriting sebelum tertanggung bisa melanjutkan pembayaran.",
  },
  {
    id: "TASK-201-004",
    customer: "Dewi Lestari",
    email: "dewi.lestari@email.com",
    product: "Asuransi Kebakaran",
    category: "Properti",
    branch: "RO Jakarta",
    object: "Apartemen Unit 19A, Jakarta Selatan",
    section: "Ringkasan Informasi Properti",
    changedField: "Nilai Pertanggungan Bangunan",
    change: "Nilai pertanggungan bangunan dikoreksi sebelum pembayaran.",
    impact: "Bisa Dilanjutkan",
    status: "Bisa Dilanjutkan",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "26 Jun 2026",
    nextAction: "Cek Nilai",
    note: "Perubahan tidak memblokir pembayaran, tetapi staf tetap perlu memastikan nilai pertanggungan konsisten dengan ringkasan penawaran.",
  },
  {
    id: "TASK-201-006",
    customer: "Alya Permata",
    email: "alya.permata@email.com",
    product: "Asuransi Kebakaran",
    category: "Properti",
    branch: "RO Jakarta",
    object: "Rumah Tinggal Jl. Melati No. 12, Depok",
    section: "Ringkasan Informasi Properti",
    changedField: "Alamat Objek Pertanggungan",
    change: "Koreksi alamat sudah diverifikasi dan task ditutup.",
    impact: "Selesai",
    status: "Berakhir",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "23 Jun 2026",
    nextAction: "Lihat Hasil",
    note: "Task selesai setelah staf memverifikasi koreksi alamat dan membuka kembali proses pembayaran.",
  },
  {
    id: "TASK-605-004",
    customer: "Rizky Pratama",
    email: "rizky.pratama@email.com",
    product: "Asuransi Mobil - Komprehensif",
    category: "Mobil",
    branch: "RO Jakarta",
    object: "Mitsubishi Xpander 2022 - B 4478 RZK",
    section: "Informasi Pertanggungan",
    changedField: "Perluasan Jaminan",
    change: "Menambahkan banjir dan kerusuhan.",
    impact: "Butuh Review",
    status: "Butuh Review",
    owner: "Maker",
    currentPosition: "Maker",
    dueDate: "25 Jun 2026",
    nextAction: "Cek Premi",
    note: "Staf perlu memastikan estimasi dan dokumen pendukung sudah konsisten sebelum lanjut.",
  },
  {
    id: "TASK-605-005",
    customer: "PT Maju Armada",
    email: "risk@majuarmada.co.id",
    product: "Asuransi Mobil - Total Loss",
    category: "Mobil",
    branch: "Head Office",
    object: "Isuzu Giga 2023 - B 7721 MJA",
    section: "Informasi Pertanggungan",
    changedField: "Riwayat Klaim 3 Tahun",
    change: "Riwayat klaim fleet dikonfirmasi dengan nilai besar.",
    impact: "Underwriter Approval",
    status: "Underwriter Approval",
    owner: "Approver",
    currentPosition: "Approver",
    dueDate: "24 Jun 2026",
    nextAction: "Putuskan Approval",
    note: "Eskalasi karena perubahan melewati limit kewenangan Checker.",
  },
  {
    id: "TASK-201-005",
    customer: "PT Karya Sentosa",
    email: "legal@karyasentosa.co.id",
    product: "Property All Risk",
    category: "Properti",
    branch: "RO Bandung",
    object: "Pabrik Tekstil Bandung Area Timur",
    section: "Ringkasan Informasi Properti",
    changedField: "Penggunaan Properti dan Kelas Konstruksi",
    change: "Penggunaan berubah menjadi pabrik produksi dan kelas konstruksi menjadi Kelas 3.",
    changes: [
      { field: "Penggunaan Properti", before: "Gudang", after: "Pabrik Produksi" },
      { field: "Kelas Konstruksi", before: "Kelas 2", after: "Kelas 3" },
    ],
    impact: "Underwriter Approval",
    status: "Underwriter Approval",
    owner: "Approver",
    currentPosition: "Approver",
    dueDate: "25 Jun 2026",
    nextAction: "Review Final",
    note: "Perubahan kombinasi penggunaan dan konstruksi perlu keputusan final sebelum pembayaran dibuka.",
  },
];

const HISTORY_TIMES = [
  ["24 Jun 2026, 09:10 WIB", "24 Jun 2026, 10:04 WIB", "24 Jun 2026, 10:06 WIB"],
  ["24 Jun 2026, 08:42 WIB", "24 Jun 2026, 09:35 WIB", "24 Jun 2026, 09:37 WIB"],
  ["23 Jun 2026, 16:20 WIB", "24 Jun 2026, 08:12 WIB", "24 Jun 2026, 08:15 WIB"],
  ["23 Jun 2026, 14:05 WIB", "23 Jun 2026, 17:24 WIB", "23 Jun 2026, 17:26 WIB"],
  ["23 Jun 2026, 11:30 WIB", "23 Jun 2026, 15:02 WIB", "23 Jun 2026, 15:05 WIB"],
  ["22 Jun 2026, 13:18 WIB", "22 Jun 2026, 15:44 WIB", "22 Jun 2026, 15:45 WIB"],
  ["22 Jun 2026, 10:50 WIB", "22 Jun 2026, 13:16 WIB", "22 Jun 2026, 13:18 WIB"],
  ["21 Jun 2026, 15:02 WIB", "21 Jun 2026, 16:20 WIB", "21 Jun 2026, 16:23 WIB"],
  ["24 Jun 2026, 08:00 WIB", "24 Jun 2026, 08:46 WIB", "24 Jun 2026, 08:52 WIB"],
  ["23 Jun 2026, 09:20 WIB", "23 Jun 2026, 13:18 WIB", "23 Jun 2026, 13:27 WIB"],
];

function normalizeTaskChanges(row) {
  if (Array.isArray(row.changes) && row.changes.length) return row.changes;
  const changeText = String(row.change || "").trim();
  const changedFromTo = changeText.match(/diubah dari\s+(.+?)\s+menjadi\s+(.+?)(?:\.|$)/i);
  if (changedFromTo) {
    return [{ field: row.changedField, before: changedFromTo[1], after: changedFromTo[2] }];
  }

  if (/pernah klaim/i.test(changeText)) {
    return [{ field: row.changedField, before: "Tidak ada", after: "Ada klaim dalam 3 tahun terakhir" }];
  }

  if (/nilai pertanggungan bangunan/i.test(changeText)) {
    return [{ field: row.changedField, before: "Rp 750.000.000", after: "Rp 800.000.000" }];
  }

  if (/koreksi alamat/i.test(changeText)) {
    return [{ field: row.changedField, before: "Jl. Melati No. 12, Depok", after: "Jl. Melati Raya No. 12, Depok" }];
  }

  if (/menambahkan banjir dan kerusuhan/i.test(changeText)) {
    return [{ field: row.changedField, before: "Tanpa perluasan banjir dan kerusuhan", after: "Banjir dan kerusuhan ditambahkan" }];
  }

  if (/riwayat klaim fleet/i.test(changeText)) {
    return [{ field: row.changedField, before: "Tidak ada klaim fleet bernilai besar", after: "Ada klaim fleet bernilai besar" }];
  }

  return [{ field: row.changedField, before: "Data sebelumnya tercatat", after: changeText }];
}

function describeTaskChange(change) {
  if (change.before || change.after) return `${change.before || "-"} menjadi ${change.after || "-"}`;
  return change.detail;
}

function TaskChangesList({ changes, compact = false, limit = null }) {
  const visibleChanges = limit ? changes.slice(0, limit) : changes;
  const hiddenCount = limit ? Math.max(0, changes.length - limit) : 0;
  if (compact) {
    const summary = visibleChanges.map((item) => item.field).join(", ");
    return <div className="max-w-full truncate text-[#041E42]">{hiddenCount ? `${summary}, +${hiddenCount} lainnya` : summary}</div>;
  }

  return (
    <div className="grid gap-1">
      {visibleChanges.map((item) => (
        <div key={`${item.field}-${item.detail}`} className="min-w-0">
          <div className="truncate text-[#041E42]">{item.field}</div>
          {compact ? null : <div className="mt-0.5 text-[11px] leading-4 text-[#5F7A99]">{describeTaskChange(item)}</div>}
        </div>
      ))}
      {hiddenCount ? <div className="text-[11px] leading-4 text-[#5F7A99]">+{hiddenCount} lainnya</div> : null}
    </div>
  );
}

function buildTaskHistory(row, index) {
  const [sentAt, changedAt, queuedAt] = HISTORY_TIMES[index] || HISTORY_TIMES[0];
  const changes = normalizeTaskChanges(row);
  const changeSummary = changes.map((item) => item.field).join(", ");
  return [
    {
      title: "Penawaran dikirim",
      time: sentAt,
      actor: "Internal",
      channel: "Penawaran",
      status: "Dikirim",
      detail: `Link penawaran ${row.product} dibagikan kepada calon tertanggung.`,
    },
    {
      title: "Data dikonfirmasi tertanggung",
      time: changedAt,
      actor: "Calon tertanggung",
      channel: "SPAU elektronik",
      status: "Perubahan data",
      detail: `${changeSummary} sudah dikonfirmasi oleh calon tertanggung.`,
    },
    {
      title: row.owner === "Approver" ? "Eskalasi keputusan final" : "Task masuk antrean internal",
      time: queuedAt,
      actor: row.owner === "Maker" ? "System" : "Checker",
      channel: "Tasklist",
      status: row.currentPosition || row.owner,
      detail: row.note,
    },
  ];
}

const TASK_ROWS = RAW_TASK_ROWS.map((row, index) => ({
  ...row,
  currentPosition: row.currentPosition || row.owner,
  changes: normalizeTaskChanges(row),
  changeSummary: normalizeTaskChanges(row).map((item) => item.field).join(", "),
  taskNo: row.id.replace(/^TASK-/, "TSK.").replace(/-/g, ".26."),
  dueDateLabel: formatInternalDate(row.dueDate),
  history: buildTaskHistory(row, index),
}));

function tasklistDescription(roleKey) {
  if (roleKey === "maker") {
    return "Daftar tugas dari pengajuan yang terkait dengan akun anda.";
  }
  if (roleKey === "checker") {
    return "Daftar task yang sedang menjadi antrean Checker dari berbagai akun bisnis dan perlu ditinjau pada tahap pemeriksaan.";
  }
  return "Daftar task yang sedang menjadi antrean Approver dari berbagai akun bisnis dan perlu keputusan final.";
}

function defaultTaskViewMode() {
  if (typeof window === "undefined") return "table";
  return defaultListViewMode(window.innerWidth || document.documentElement?.clientWidth || 0, window.matchMedia?.("(max-width: 767px)")?.matches);
}

function taskStatusGroup(row) {
  if (row.status === "Berakhir") return "ended";
  if (row.status === "Butuh Review" || row.status === "Underwriter Approval") return "action";
  return "active";
}

function buildTaskStatusFilters(rows) {
  return TASK_STATUS_FILTERS.map((item) => {
    const count = item.key === "all"
      ? rows.length
      : rows.filter((row) => (item.key === "active" ? taskStatusGroup(row) !== "ended" : taskStatusGroup(row) === item.key)).length;
    return { ...item, label: `${item.label} (${count})`, count };
  });
}

export default function TasklistMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [viewMode, setViewMode] = useState(defaultTaskViewMode);
  const [statusFilter, setStatusFilter] = useState("all");
  const [product, setProduct] = useState("Semua");
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [auditTrailTarget, setAuditTrailTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "dueDate", direction: "asc" });
  const canSeeBranchFilter = roleView === "checker" || roleView === "approver";

  const roleRows = useMemo(() => {
    return TASK_ROWS
      .filter((row) => taskVisibleForRole(row, roleView))
      .map((row) => ({ ...row, readOnly: taskReadOnlyForRole(row, roleView) }));
  }, [roleView]);

  const statusFilters = useMemo(() => buildTaskStatusFilters(roleRows), [roleRows]);

  const rows = useMemo(() => {
    const keyword = search.toLowerCase();
    return roleRows.filter((row) => {
      const matchesStatus = statusFilter === "all"
        || (statusFilter === "active" ? taskStatusGroup(row) !== "ended" : taskStatusGroup(row) === statusFilter);
      const matchesProduct = product === "Semua" || row.category === product;
      const matchesBranch = !canSeeBranchFilter || branchFilter === "Semua Cabang" || row.branch === branchFilter;
      const matchesSearch = [row.id, row.taskNo, row.customer, row.email, row.product, row.category, row.object, row.changedField, row.change, row.changeSummary, row.section]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return matchesStatus && matchesProduct && matchesBranch && matchesSearch;
    });
  }, [branchFilter, canSeeBranchFilter, product, roleRows, search, statusFilter]);

  const sortedRows = useMemo(() => {
    const sorted = sortRowsByColumn(rows, sortConfig, TASK_SORT_ACCESSORS);
    return [...sorted].sort((first, second) => {
      if (first.id === PINNED_TASK_ID) return -1;
      if (second.id === PINNED_TASK_ID) return 1;
      return 0;
    });
  }, [rows, sortConfig]);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
  const visibleRows = sortedRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const handleSort = (key) => {
    setSortConfig((current) => buildNextSortConfig(current, key));
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <InternalListPageIntro
        title="Tasklist"
        description={tasklistDescription(roleView)}
        action={
          <InternalPageActions
            roleView={roleView}
            simulationKey="perubahan-data"
            onRoleChange={(role) => {
              setRoleView(role);
              setPage(1);
            }}
          />
        }
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={statusFilter}
        onStatusChange={(value) => { setStatusFilter(value); setPage(1); }}
        activeCategory={product}
        onCategoryChange={(value) => { setProduct(value); setPage(1); }}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Cari task perubahan data"
        searchPlaceholder="Cari nama, produk, objek, field berubah"
        utility={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {canSeeBranchFilter ? <BranchFilter value={branchFilter} onChange={(value) => { setBranchFilter(value); setPage(1); }} /> : null}
            <ListViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
        }
      />

      <InternalTableShell>
        {viewMode === "table" ? (
          <TaskTable
            rows={visibleRows}
            sortConfig={sortConfig}
            onSort={handleSort}
            statusFilters={statusFilters}
            activeStatus={statusFilter}
            onStatusChange={(value) => { setStatusFilter(value); setPage(1); }}
            onOpenHistory={setAuditTrailTarget}
            onOpenReview={setReviewTarget}
            openActionId={openActionId}
            setOpenActionId={setOpenActionId}
          />
        ) : <TaskCards rows={visibleRows} onOpenHistory={setAuditTrailTarget} onOpenReview={setReviewTarget} openActionId={openActionId} setOpenActionId={setOpenActionId} />}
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
      {auditTrailTarget ? <TaskHistoryModal task={auditTrailTarget} onClose={() => setAuditTrailTarget(null)} /> : null}
      {reviewTarget ? <TaskReviewModal task={reviewTarget} onClose={() => setReviewTarget(null)} /> : null}
    </div>
  );
}

function BranchFilter({ value, onChange }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className="h-12 rounded-2xl border border-[#D9E1EA] bg-white px-3 text-[12px] font-normal text-[#0C2454] outline-none" aria-label="Filter cabang">
      {BRANCH_OPTIONS.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
    </select>
  );
}

function TaskTable({ rows, sortConfig, onSort, statusFilters, activeStatus, onStatusChange, onOpenHistory, onOpenReview, openActionId, setOpenActionId }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="overflow-auto">
      <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1180px] table-fixed font-normal")}>
        <colgroup>
          <col className="w-[190px]" />
          <col className="w-[155px]" />
          <col className="w-[250px]" />
          <col className="w-[250px]" />
          <col className="w-[125px]" />
          <col className="w-[135px]" />
          <col className="w-[118px]" />
        </colgroup>
        <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
          <tr>
            {TASK_TABLE_COLUMNS.map((column) => (
              <th key={column.key} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>
                {column.key === "currentPosition" ? (
                  <TaskStatusColumnHeader sortConfig={sortConfig} onSort={onSort} statusFilters={statusFilters} activeStatus={activeStatus} onStatusChange={onStatusChange} />
                ) : column.sortable === false ? (
                  <span className="inline-flex px-1.5 py-1 font-normal">{column.label}</span>
                ) : (
                  <SortableColumnHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={onSort} />
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
          {rows.map((row) => (
            <tr key={row.id} className={INTERNAL_LIST_TABLE_STYLES.row}>
              <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                <div className="text-[#041E42]">{row.customer}</div>
              </td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "text-[#041E42]")}>{row.taskNo}</td>
              <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                <div className="text-[#304B68]">{row.product}</div>
                <div className="mt-1 max-w-[200px] truncate text-[11px] text-[#5F7A99]">{row.object}</div>
              </td>
              <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                <TaskChangesList changes={row.changes} compact limit={2} />
              </td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.currentPosition}</td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.dueDateLabel}</td>
              <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                <RowActionMenu
                  open={openActionId === row.id}
                  onOpenChange={(nextOpen) => setOpenActionId(nextOpen ? row.id : null)}
                  triggerClassName="!font-normal"
                  menuClassName="w-[230px] rounded-xl p-2"
                  actions={getTaskRowActions(row, onOpenReview, onOpenHistory)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TaskStatusColumnHeader({ sortConfig, onSort, statusFilters, activeStatus, onStatusChange }) {
  const [open, setOpen] = useState(false);
  const filterRef = useRef(null);
  const activeLabel = statusFilters.find((item) => item.key === activeStatus)?.label || "Semua";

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
    <div className="flex w-[94px] items-center gap-1">
      <div className="min-w-0">
        <SortableColumnHeader label="Status" columnKey="currentPosition" sortConfig={sortConfig} onSort={onSort} />
      </div>
      <div ref={filterRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className={cls(
            "grid h-8 w-8 place-items-center rounded-md border bg-white transition hover:border-[#004B78] focus:outline-none focus:ring-2 focus:ring-[#B8D7EF]",
            activeStatus === "all" ? "border-[#8EB9DC] text-[#1B4F86]" : "border-[#004B78] text-[#004B78]",
          )}
          aria-label={`Filter status task: ${activeLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          title={`Filter: ${activeLabel}`}
        >
          <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {open ? (
          <div role="menu" className="absolute right-0 z-30 mt-2 w-[164px] overflow-hidden rounded-lg border border-[#CFE3F5] bg-white p-1 text-[12px] shadow-xl">
            {statusFilters.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitemradio"
                aria-checked={activeStatus === item.key}
                onClick={() => {
                  onStatusChange(item.key);
                  setOpen(false);
                }}
                className={cls(
                  "flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left transition",
                  activeStatus === item.key ? "bg-[#004B78] font-normal text-white" : "text-[#0C2454] hover:bg-[#EEF5FA]",
                )}
              >
                <span>{item.label.replace(/\s*\(\d+\)$/, "")}</span>
                <span className={cls("text-[11px]", activeStatus === item.key ? "text-white/80" : "text-[#5F7A99]")}>{item.count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TaskCards({ rows, onOpenHistory, onOpenReview, openActionId, setOpenActionId }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="space-y-2 p-3">
      {rows.map((row) => (
        <article key={row.id} className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)] transition-colors hover:border-[#BFD0E4]">
          <div className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">Task</div>
              </div>
              <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.customer}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.product}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#304B68]">{row.object}</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-4">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Status</div>
                <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.currentPosition}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Nomor Tasklist</div>
                <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.taskNo}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal Masuk</div>
                <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.dueDateLabel}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Perubahan</div>
                <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]"><TaskChangesList changes={row.changes} compact limit={2} /></div>
              </div>
            </div>

            <div className="relative w-full lg:w-auto lg:justify-self-end">
              <RowActionMenu
                open={openActionId === row.id}
                onOpenChange={(nextOpen) => setOpenActionId(nextOpen ? row.id : null)}
                className="w-full lg:w-auto"
                triggerClassName="h-11 w-full border-[#004B78] bg-[#004B78] !font-normal text-white hover:bg-[#003F65] lg:w-auto"
                menuClassName="left-0 right-0 w-auto rounded-xl p-2 lg:left-auto lg:right-0 lg:w-[230px]"
                actions={getTaskRowActions(row, onOpenReview, onOpenHistory)}
              />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function TaskActivityPill({ tone = "default", children }) {
  const toneClass =
    tone === "default"
      ? "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]"
      : "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]";

  return (
    <div className={cls("rounded-full border px-3 py-1.5 text-[12px] font-normal leading-4", toneClass)}>
      {children}
    </div>
  );
}

function getReviewActions(task) {
  if (task.owner === "Approver") {
    return [
      { label: "Setujui Final", tone: "primary" },
      { label: "Kembalikan ke Checker", tone: "outline" },
      { label: "Tolak Pengajuan", tone: "danger" },
    ];
  }
  if (task.owner === "Checker") {
    return [
      { label: "Setujui Review", tone: "primary" },
      { label: "Eskalasi ke Approver", tone: "outline" },
      { label: "Tolak Pengajuan", tone: "danger" },
    ];
  }
  if (task.impact === "Bisa Dilanjutkan") {
    return [
      { label: "Buka Pembayaran", tone: "primary" },
      { label: "Simpan Catatan", tone: "outline" },
    ];
  }
  return [
    { label: "Setujui Perubahan", tone: "primary" },
    { label: "Kirim ke Underwriter", tone: "outline" },
    { label: "Tolak Pengajuan", tone: "danger" },
  ];
}

function getTaskRowActions(row, onOpenReview, onOpenHistory) {
  const actions = [
    { label: "Lihat Tugas", icon: FileSearch, primary: true, onClick: () => onOpenReview(row) },
    { label: "Lihat Riwayat", icon: History, onClick: () => onOpenHistory(row) },
  ];

  return actions;
}

function formatFileSize(size) {
  if (!size) return "0 KB";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function sanitizePdfFileName(value) {
  return String(value || "pengajuan-ditolak")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function writePdfLines(doc, lines, x, y, options = {}) {
  const { lineHeight = 5.5, maxWidth = 170, bottom = 282 } = options;
  let cursorY = y;

  lines.forEach((line) => {
    const wrappedLines = doc.splitTextToSize(String(line || "-"), maxWidth);
    wrappedLines.forEach((wrappedLine) => {
      if (cursorY > bottom) {
        doc.addPage();
        cursorY = 18;
      }
      doc.text(wrappedLine, x, cursorY);
      cursorY += lineHeight;
    });
  });

  return cursorY;
}

function downloadRejectedSubmissionPdf({ task, note, uploadedDocuments }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marginX = 18;
  let y = 18;

  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Ringkasan Pengajuan Ditolak", marginX, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(95, 122, 153);
  y += 7;
  doc.text(`Nomor Tasklist: ${task.taskNo}`, marginX, y);
  y += 5;
  doc.text(`Tanggal dokumen: ${new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}`, marginX, y);

  y += 10;
  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Status Keputusan", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(48, 75, 104);
  y = writePdfLines(
    doc,
    [
      "Pengajuan ditolak pada proses digital.",
      "Jika calon tertanggung ingin melanjutkan, pengajuan perlu diproses melalui sistem manual dengan melampirkan dokumen ringkasan ini.",
    ],
    marginX,
    y,
  );

  y += 5;
  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Informasi Pengajuan", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(48, 75, 104);
  y = writePdfLines(
    doc,
    [
      `Tertanggung: ${task.customer}`,
      `Email: ${task.email}`,
      `Produk: ${task.product}`,
      `Kategori: ${task.category}`,
      `Objek pertanggungan: ${task.object}`,
      `Bagian data: ${task.section}`,
      `Posisi terakhir: ${task.currentPosition}`,
      `Tanggal masuk: ${task.dueDateLabel}`,
      `Dampak: ${task.impact}`,
      `Catatan task: ${task.note}`,
    ],
    marginX,
    y,
  );

  y += 5;
  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Perubahan Data", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(48, 75, 104);
  const changeLines = task.changes.flatMap((change, index) => [
    `${index + 1}. ${change.field}`,
    `   Sebelum: ${change.before || "-"}`,
    `   Sesudah: ${change.after || change.detail || "-"}`,
  ]);
  y = writePdfLines(doc, changeLines, marginX, y);

  y += 5;
  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Riwayat Aktivitas", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(48, 75, 104);
  const historyLines = task.history.flatMap((event, index) => [
    `${index + 1}. ${event.title} - ${event.time}`,
    `   Aktor: ${event.actor}; Kanal: ${event.channel}; Status: ${event.status}`,
    `   ${event.detail}`,
  ]);
  y = writePdfLines(doc, historyLines, marginX, y);

  y += 5;
  doc.setTextColor(4, 30, 66);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Dokumen dan Catatan", marginX, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(48, 75, 104);
  const documentLines = uploadedDocuments.length
    ? uploadedDocuments.map((document, index) => `${index + 1}. ${document.changeField ? `${document.changeField} - ` : ""}${document.name} (${formatFileSize(document.size)})`)
    : ["Tidak ada dokumen tambahan yang diunggah pada task ini."];
  y = writePdfLines(doc, [...documentLines, `Catatan internal: ${note.trim() || "-"}`], marginX, y);

  const safeName = sanitizePdfFileName(`${task.taskNo}-${task.customer}-ditolak`);
  doc.save(`${safeName}.pdf`);
}

function getReviewActionGuidance({ selectedAction, allChangesApproved, hasRejectedChanges }) {
  if (selectedAction === "Setujui Perubahan") {
    return "Semua perubahan sudah disetujui. Simpan untuk melanjutkan proses.";
  }
  if (selectedAction === "Kirim ke Underwriter") {
    return "Gunakan opsi ini bila perubahan masih perlu ditinjau oleh underwriter.";
  }
  if (selectedAction === "Tolak Pengajuan") {
    return "Pengajuan akan ditolak. Jika ingin dilanjutkan, calon tertanggung perlu mengajukan melalui proses manual menggunakan PDF ringkasan pengajuan ini.";
  }
  if (allChangesApproved) {
    return "Semua perubahan sudah disetujui. Anda bisa melanjutkan proses atau kirim ke underwriter.";
  }
  if (hasRejectedChanges) {
    return "Masih ada perubahan yang belum disetujui. Pilih kirim ke underwriter atau tolak pengajuan.";
  }
  return "Pilih tindakan setelah meninjau perubahan data.";
}

function TaskReviewModal({ task, onClose }) {
  const lastActiveElementRef = useRef(typeof document === "undefined" ? null : document.activeElement);
  const [selectedAction, setSelectedAction] = useState("");
  const [changeApprovals, setChangeApprovals] = useState(() => Object.fromEntries(task.changes.map((change, index) => [`${change.field}-${index}`, false])));
  const [changeFollowUps, setChangeFollowUps] = useState(() => Object.fromEntries(task.changes.map((change, index) => [`${change.field}-${index}`, { documents: [], note: "" }])));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState("");
  const actions = getReviewActions(task);
  const approvalValues = Object.values(changeApprovals);
  const allChangesApproved = approvalValues.length > 0 && approvalValues.every(Boolean);
  const hasRejectedChanges = approvalValues.some((approved) => approved === false);
  const followUpsComplete = task.changes.every((change, index) => {
    const followUp = changeFollowUps[`${change.field}-${index}`] || { documents: [], note: "" };
    return followUp.documents.length > 0 && Boolean(followUp.note.trim());
  });
  const canSubmit = Boolean(selectedAction) && followUpsComplete && !isSubmitting;
  const readOnly = Boolean(task.readOnly);
  const actionGuidance = getReviewActionGuidance({ selectedAction, allChangesApproved, hasRejectedChanges });
  const isRejectAction = selectedAction === "Tolak Pengajuan";
  const flattenedDocuments = task.changes.flatMap((change, index) => {
    const changeKey = `${change.field}-${index}`;
    return (changeFollowUps[changeKey]?.documents || []).map((document) => ({ ...document, changeField: change.field }));
  });
  const followUpNote = task.changes
    .map((change, index) => {
      const note = changeFollowUps[`${change.field}-${index}`]?.note?.trim();
      return note ? `${change.field}: ${note}` : "";
    })
    .filter(Boolean)
    .join("\n");

  useEffect(() => {
    const lastActiveElement = lastActiveElementRef.current;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      lastActiveElement?.focus?.();
    };
  }, [onClose]);

  function handleDocumentUpload(changeKey, event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setChangeFollowUps((current) => ({
      ...current,
      [changeKey]: {
        documents: [
          ...(current[changeKey]?.documents || []),
          ...files.map((file, index) => ({
            id: `${changeKey}-${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${index}`,
            name: file.name,
            size: file.size,
          })),
        ],
        note: current[changeKey]?.note || "",
      },
    }));
    event.target.value = "";
  }

  function handleClearDocuments(changeKey) {
    setChangeFollowUps((current) => ({
      ...current,
      [changeKey]: {
        documents: [],
        note: current[changeKey]?.note || "",
      },
    }));
  }

  function handleFollowUpNote(changeKey, note) {
    setChangeFollowUps((current) => ({
      ...current,
      [changeKey]: {
        documents: current[changeKey]?.documents || [],
        note,
      },
    }));
  }

  function handleSubmit() {
    setIsSubmitting(true);
    setSubmitFeedback(isRejectAction ? "Menyiapkan PDF ringkasan pengajuan..." : "Menyimpan keputusan task...");
    if (isRejectAction) {
      downloadRejectedSubmissionPdf({ task, note: followUpNote, uploadedDocuments: flattenedDocuments });
    }
    window.setTimeout(() => {
      setSubmitFeedback(isRejectAction ? "Pengajuan ditolak dan PDF ringkasan sudah dibuat." : "Keputusan task berhasil disimpan.");
      window.setTimeout(onClose, 450);
    }, 450);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <FileSearch className="h-4 w-4 text-[#1B4F86]" />
                {readOnly ? "Detail Perubahan Data" : "Tinjau Perubahan Data"}
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{task.customer} - {task.product}</div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup tinjauan task" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2.5 text-[12px] md:grid-cols-4 md:px-4 md:py-3">
            <div className="col-span-2 md:col-span-2">
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Objek</div>
              <div className="truncate leading-5 text-[#0C2454]">{task.object}</div>
            </div>
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Tanggal Masuk</div>
              <div className="leading-5 text-[#0C2454]">{task.dueDateLabel}</div>
            </div>
            <div>
              <div className="text-[10px] leading-4 text-[#9AAAC0]">Posisi</div>
              <div className="leading-5 text-[#0C2454]">{task.currentPosition}</div>
            </div>
          </div>

          <div className="mt-4 border-b border-[#E3EAF2] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-semibold text-[#041E42]">Data yang berubah</div>
                <div className="mt-0.5 text-[11px] leading-4 text-[#5F7A99]">Bandingkan nilai sebelum dan sesudah, lalu centang perubahan yang sudah sesuai.</div>
              </div>
              <div className="text-[12px] leading-5 text-[#5F7A99]">{task.id}</div>
            </div>
            <div className="mt-2 grid gap-2">
              {task.changes.map((change, index) => {
                const changeKey = `${change.field}-${index}`;
                const isApproved = Boolean(changeApprovals[changeKey]);
                const followUp = changeFollowUps[changeKey] || { documents: [], note: "" };
                const uploadInputId = `task-document-upload-${task.id}-${index}`;
                const followUpMissing = !readOnly && (!followUp.documents.length || !followUp.note.trim());
                return (
                  <div
                    key={changeKey}
                    className={cls(
                      "block rounded-xl border bg-white px-3 py-3 transition-colors md:px-4",
                      isApproved ? "border-[#9BC6A9] bg-[#F7FCF8]" : "border-[#D9E1EA] hover:bg-[#FBFCFE]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8FA3BA]">Field</div>
                        <div className="text-[12px] font-semibold leading-5 text-[#041E42]">{change.field}</div>
                      </div>
                      <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-2 py-1 text-[12px] leading-5 text-[#304B68]">
                        Setuju
                        <input
                          type="checkbox"
                          checked={isApproved}
                          disabled={readOnly}
                          onChange={(event) => setChangeApprovals((current) => ({ ...current, [changeKey]: event.target.checked }))}
                          className="h-4 w-4 accent-[#004B78]"
                        />
                      </label>
                    </div>
                    <div className="mt-2 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8FA3BA]">Sebelum</div>
                        <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{change.before || "-"}</div>
                      </div>
                      <div className="rounded-lg border border-[#CFE3F5] bg-white px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B4F86]">Sesudah</div>
                        <div className="mt-1 text-[12px] font-medium leading-5 text-[#0C2454]">{change.after || change.detail || "-"}</div>
                      </div>
                    </div>
                    {readOnly ? null : (
                      <div className="mt-2 grid gap-1.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg bg-white px-2.5 text-[11px] text-[#304B68] ring-1 ring-[#E3EAF2]">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-[#8FA3BA]" aria-hidden="true" />
                            <span className="min-w-0 truncate">
                              {followUp.documents.length ? `${followUp.documents.length} dokumen: ${followUp.documents.map((document) => document.name).join(", ")}` : "Dokumen pendukung"}
                            </span>
                          </div>
                          <input id={uploadInputId} type="file" multiple className="hidden" onChange={(event) => handleDocumentUpload(changeKey, event)} />
                          <label htmlFor={uploadInputId} className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-2.5 text-[11px] text-[#004B78] transition-colors hover:bg-[#F8FAFC]" aria-label={`Unggah dokumen untuk ${change.field}`}>
                            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                            Unggah
                          </label>
                          {followUp.documents.length ? (
                            <button type="button" onClick={() => handleClearDocuments(changeKey)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F8FAFC]" aria-label={`Hapus dokumen untuk ${change.field}`}>
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                        <input
                          type="text"
                          value={followUp.note}
                          onChange={(event) => handleFollowUpNote(changeKey, event.target.value)}
                          placeholder={`Catatan untuk ${change.field}`}
                          className="h-8 w-full rounded-lg border border-[#E3EAF2] bg-white px-2.5 text-[11px] leading-5 text-[#041E42] outline-none transition placeholder:text-[#8FA3BA] focus:border-[#004B78]"
                          required
                        />
                        {followUpMissing ? <div className="text-[10px] leading-4 text-[#B42318]">Dokumen dan catatan wajib diisi.</div> : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {readOnly ? <div className="mt-3 rounded-lg border border-[#D9E1EA] bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#304B68]">Task ini dapat dipantau oleh akun anda, tetapi tidak dapat diubah pada tahap ini.</div> : null}
          </div>

          <section className="border-b border-[#E3EAF2] py-3">
            <div className="text-[12px] font-semibold text-[#041E42]">Aksi</div>
            {readOnly ? null : <label className="mt-1 block">
              <span className="sr-only">Pilih tindakan task</span>
              <div className="relative">
                <select
                  value={selectedAction}
                  onChange={(event) => setSelectedAction(event.target.value)}
                  className={cls(
                    "h-10 w-full appearance-none rounded-lg border border-[#D9E1EA] bg-white px-3 pr-9 text-[12px] font-medium outline-none transition-colors focus:border-[#004B78]",
                    selectedAction ? "text-[#041E42]" : "text-[#8FA3BA]",
                  )}
                >
                  <option value="">Pilih tindakan</option>
                  {actions.map((action) => {
                    const disabled =
                      action.label === "Setujui Perubahan"
                        ? !allChangesApproved
                        : action.label === "Tolak Pengajuan"
                          ? !hasRejectedChanges
                          : false;
                    return (
                      <option key={action.label} value={action.label} disabled={disabled}>
                        {action.label}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA3BA]" aria-hidden="true" />
              </div>
            </label>}
            <div className="mt-2 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#5F7A99]">
              {actionGuidance}
            </div>
            {submitFeedback ? <div role="status" aria-live="polite" className="mt-2 rounded-lg border border-[#CFE3F5] bg-[#F7FBFF] px-3 py-2 text-[12px] font-medium leading-5 text-[#1B4F86]">{submitFeedback}</div> : null}
          </section>

        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
            {readOnly ? "Tutup" : "Batal"}
          </button>
          {readOnly ? null : (
            <button type="button" disabled={!canSubmit} onClick={handleSubmit} className="h-11 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#004B78] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:bg-[#EEF3F8] disabled:text-[#9AAAC0]">
              {isSubmitting ? (isRejectAction ? "Memproses..." : "Menyimpan...") : (isRejectAction ? "Tolak & Unduh PDF" : "Simpan")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskHistoryModal({ task, onClose }) {
  return (
    <ListHistoryModal
      open={Boolean(task)}
      title="Riwayat Aktivitas Task"
      subtitle={`${task.customer} - ${task.product}`}
      summary={`${task.product} - ${task.object}`}
      badges={[
        { label: task.currentPosition, tone: taskActivityTone("info") },
        { label: task.category, tone: taskActivityTone() },
      ]}
      items={task.history.map((event) => ({
        ...event,
        badges: [
          { label: event.actor, tone: "bg-[#F1F5F9]" },
          { label: event.channel, tone: "bg-[#F1F5F9]" },
          { label: event.status, tone: "bg-[#EEF6FC] text-[#1B4F86]" },
        ],
      }))}
      ariaLabel="Tutup riwayat aktivitas task"
      onClose={onClose}
    />
  );
}

function taskActivityTone(tone = "default") {
  if (tone === "default") return "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]";
  return "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]";
}

function EmptyState() {
  return (
    <div className="px-5 py-10 text-center">
      <FileSearch className="mx-auto h-8 w-8 text-[#004B78]" />
      <div className="mt-3 text-[15px] font-medium text-[#041E42]">Tidak ada pekerjaan pada filter ini</div>
      <p className="mx-auto mt-2 max-w-[420px] text-[12px] leading-5 text-[#5F7A99]">
        Coba ubah kategori produk atau kata pencarian untuk melihat antrean perubahan data lain.
      </p>
    </div>
  );
}
