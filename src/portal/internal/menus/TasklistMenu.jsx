import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  Eye,
  FileText,
  FileSearch,
  History,
  UploadCloud,
  X,
} from "lucide-react";

import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, StatusPill } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildStatusFilters, defaultListViewMode, formatInternalDate, taskReadOnlyForRole, taskStatusGroup, taskVisibleForRole } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

const RAW_TASK_ROWS = [
  {
    id: "TASK-605-001",
    customer: "Rina Maharani",
    email: "rina.maharani@email.com",
    product: "Asuransi Mobil - Total Loss",
    category: "Mobil",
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
    object: "Apartemen Unit 19A, Jakarta Selatan",
    section: "Ringkasan Informasi Properti",
    changedField: "Nilai Pertanggungan Bangunan",
    change: "Nilai pertanggungan bangunan dikoreksi sebelum pembayaran.",
    impact: "Bisa Dilanjutkan",
    status: "Bisa Dilanjutkan",
    owner: "Maker",
    currentPosition: "Tertanggung",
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
    object: "Mitsubishi Xpander 2022 - B 4478 RZK",
    section: "Informasi Pertanggungan",
    changedField: "Perluasan Jaminan",
    change: "Menambahkan banjir dan kerusuhan.",
    impact: "Butuh Review",
    status: "Butuh Review",
    owner: "Maker",
    currentPosition: "Tertanggung",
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
  return [{ field: row.changedField, detail: row.change }];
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
    return <div className="max-w-[280px] truncate text-[#041E42]">{hiddenCount ? `${summary}, +${hiddenCount} lainnya` : summary}</div>;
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

export default function TasklistMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [viewMode, setViewMode] = useState(defaultTaskViewMode);
  const [statusFilter, setStatusFilter] = useState("all");
  const [product, setProduct] = useState("Semua");
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [auditTrailTarget, setAuditTrailTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);

  const roleRows = useMemo(() => {
    return TASK_ROWS
      .filter((row) => taskVisibleForRole(row, roleView))
      .map((row) => ({ ...row, readOnly: taskReadOnlyForRole(row, roleView) }));
  }, [roleView]);

  const statusFilters = useMemo(() => buildStatusFilters(roleRows, taskStatusGroup), [roleRows]);

  const rows = useMemo(() => {
    const keyword = search.toLowerCase();
    return roleRows.filter((row) => {
      const matchesStatus = statusFilter === "all" || taskStatusGroup(row) === statusFilter;
      const matchesProduct = product === "Semua" || row.category === product;
      const matchesSearch = [row.id, row.taskNo, row.customer, row.email, row.product, row.category, row.object, row.changedField, row.change, row.changeSummary, row.section]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return matchesStatus && matchesProduct && matchesSearch;
    });
  }, [product, roleRows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const visibleRows = rows.slice((page - 1) * rowsPerPage, page * rowsPerPage);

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
        utility={<ListViewToggle viewMode={viewMode} onChange={setViewMode} />}
      />

      <InternalTableShell>
        {viewMode === "table" ? <TaskTable rows={visibleRows} onOpenHistory={setAuditTrailTarget} onOpenReview={setReviewTarget} openActionId={openActionId} setOpenActionId={setOpenActionId} /> : <TaskCards rows={visibleRows} onOpenHistory={setAuditTrailTarget} onOpenReview={setReviewTarget} openActionId={openActionId} setOpenActionId={setOpenActionId} />}
        <ListPaginationFooter
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          totalItems={rows.length}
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

function TaskTable({ rows, onOpenHistory, onOpenReview, openActionId, setOpenActionId }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="overflow-auto">
      <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1080px]")}>
        <thead className={INTERNAL_LIST_TABLE_STYLES.head}>
          <tr>
            {["Tertanggung", "Nomor Tasklist", "Produk", "Perubahan", "Status", "Tanggal Masuk", "Aksi"].map((item) => (
              <th key={item} className={INTERNAL_LIST_TABLE_STYLES.headCell}>{item}</th>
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

function TaskCards({ rows, onOpenHistory, onOpenReview, openActionId, setOpenActionId }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="space-y-2 p-3">
      {rows.map((row) => (
        <article key={row.id} className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)]">
          <div className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="mb-2 text-[12px] leading-5 text-[#304B68]">{row.currentPosition}</div>
              <div className="text-[13px] leading-5 text-[#0C2454]">{row.customer}</div>
              <div className="mt-1 text-[12px] leading-5 text-[#0C2454]">{row.product}</div>
              <div className="mt-1 text-[12px] leading-5 text-[#304B68]">{row.object}</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Nomor Tasklist</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.taskNo}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal Masuk</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.dueDateLabel}</div>
              </div>
              <div className="col-span-2 rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2 lg:col-span-1">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Perubahan</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]"><TaskChangesList changes={row.changes} compact limit={2} /></div>
              </div>
            </div>

            <div className="relative w-full lg:w-auto lg:justify-self-end">
              <RowActionMenu
                open={openActionId === row.id}
                onOpenChange={(nextOpen) => setOpenActionId(nextOpen ? row.id : null)}
                className="w-full lg:w-auto"
                triggerClassName="h-11 w-full border-[#004B78] bg-[#004B78] text-white hover:bg-[#003F65] lg:w-auto"
                menuClassName="left-0 right-0 w-auto rounded-xl p-1 lg:left-auto lg:right-0 lg:w-48"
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
    { label: row.readOnly ? "Lihat Detail" : "Review Perubahan", icon: row.readOnly ? Eye : FileSearch, onClick: () => onOpenReview(row) },
    { label: "Lihat Riwayat", icon: History, onClick: () => onOpenHistory(row) },
  ];

  return actions;
}

function formatFileSize(size) {
  if (!size) return "0 KB";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getReviewActionGuidance({ selectedAction, allChangesApproved, hasRejectedChanges }) {
  if (selectedAction === "Setujui Perubahan") {
    return "Semua perubahan sudah disetujui. Simpan untuk melanjutkan proses.";
  }
  if (selectedAction === "Kirim ke Underwriter") {
    return "Gunakan opsi ini bila perubahan masih perlu ditinjau oleh underwriter.";
  }
  if (selectedAction === "Tolak Pengajuan") {
    return "Pengajuan akan dikembalikan agar data yang belum sesuai dapat diperbaiki.";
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
  const [note, setNote] = useState("");
  const [selectedAction, setSelectedAction] = useState("");
  const [uploadedDocuments, setUploadedDocuments] = useState([]);
  const [changeApprovals, setChangeApprovals] = useState(() => Object.fromEntries(task.changes.map((change, index) => [`${change.field}-${index}`, false])));
  const actions = getReviewActions(task);
  const approvalValues = Object.values(changeApprovals);
  const allChangesApproved = approvalValues.length > 0 && approvalValues.every(Boolean);
  const hasRejectedChanges = approvalValues.some((approved) => approved === false);
  const canSubmit = Boolean(selectedAction);
  const readOnly = Boolean(task.readOnly);
  const uploadInputId = `task-document-upload-${task.id}`;
  const actionGuidance = getReviewActionGuidance({ selectedAction, allChangesApproved, hasRejectedChanges });
  const showFollowUpFields = readOnly ? false : Boolean(selectedAction || uploadedDocuments.length || note.trim());

  function handleDocumentUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setUploadedDocuments((current) => [
      ...current,
      ...files.map((file, index) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${index}`,
        name: file.name,
        size: file.size,
      })),
    ]);
    event.target.value = "";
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
              <div className="text-[12px] font-medium text-[#041E42]">Data yang berubah</div>
              <div className="text-[12px] leading-5 text-[#5F7A99]">{task.id}</div>
            </div>
            <div className="mt-2 grid gap-2">
              {task.changes.map((change, index) => {
                const changeKey = `${change.field}-${index}`;
                const isApproved = Boolean(changeApprovals[changeKey]);
                return (
                  <label
                    key={changeKey}
                    className={cls(
                      "block cursor-pointer rounded-lg border bg-white px-2.5 py-2 transition-colors md:px-3 md:py-2.5",
                      isApproved ? "border-[#B9D7C0] bg-[#F7FCF8]" : "border-[#E3EAF2] hover:bg-[#FBFCFE]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 text-[12px] leading-5 text-[#041E42]">{change.field}</div>
                      <span className="flex shrink-0 items-center gap-1.5 text-[12px] leading-5 text-[#304B68]">
                        Setuju
                        <input
                          type="checkbox"
                          checked={isApproved}
                          disabled={readOnly}
                          onChange={(event) => setChangeApprovals((current) => ({ ...current, [changeKey]: event.target.checked }))}
                          className="h-4 w-4 accent-[#004B78]"
                        />
                      </span>
                    </div>
                    <div className="mt-1 grid w-full grid-cols-2 gap-2">
                      <div className="rounded-md bg-[#F8FAFC] px-2 py-1 md:px-2.5 md:py-1.5">
                        <div className="text-[10px] leading-4 text-[#8FA3BA]">Sebelum</div>
                        <div className="text-[12px] leading-5 text-[#5F7A99]">{change.before || "-"}</div>
                      </div>
                      <div className="rounded-md bg-[#F8FAFC] px-2 py-1 md:px-2.5 md:py-1.5">
                        <div className="text-[10px] leading-4 text-[#8FA3BA]">Sesudah</div>
                        <div className="text-[12px] leading-5 text-[#0C2454]">{change.after || change.detail || "-"}</div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            {readOnly ? <div className="mt-3 rounded-lg border border-[#D9E1EA] bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#304B68]">Task ini dapat dipantau oleh akun ini, tetapi tidak dapat diubah pada tahap ini.</div> : null}
          </div>

          <section className="border-b border-[#E3EAF2] py-2">
            <div className="text-[12px] font-medium text-[#041E42]">Aksi</div>
            {readOnly ? null : <label className="mt-1 block">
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
            <div className="mt-1 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#5F7A99]">
              {actionGuidance}
            </div>
          </section>

          {showFollowUpFields ? <section className="pt-2">
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                <div className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-[#F8FAFC] px-3 text-[12px] text-[#304B68]">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#8FA3BA]" aria-hidden="true" />
                  <span className="min-w-0 truncate">{uploadedDocuments.length ? `${uploadedDocuments.length} dokumen dipilih` : "Belum ada dokumen dipilih"}</span>
                </div>
                {readOnly ? null : <div className="flex shrink-0 gap-2">
                  <input id={uploadInputId} type="file" multiple className="hidden" onChange={handleDocumentUpload} />
                  <label htmlFor={uploadInputId} className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] transition-colors hover:bg-[#F8FAFC]" aria-label="Unggah dokumen">
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadedDocuments.length ? "Tambah" : "Unggah"}
                  </label>
                  {uploadedDocuments.length ? <button type="button" onClick={() => setUploadedDocuments([])} className="grid h-9 w-9 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F8FAFC]" aria-label="Hapus dokumen">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button> : null}
                </div>}
              </div>
              {uploadedDocuments.length ? <div className="grid gap-1">
                {uploadedDocuments.map((document) => (
                  <div key={document.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-[12px] leading-5">
                    <span className="min-w-0 truncate text-[#0C2454]">{document.name}</span>
                    <span className="shrink-0 text-[#5F7A99]">{formatFileSize(document.size)}</span>
                  </div>
                ))}
              </div> : null}
              {readOnly ? null : <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] p-1.5">
                <label className="block text-[11px] leading-4 text-[#8FA3BA]">
                  <span className="mb-1 block px-1">Catatan</span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Berikan catatan"
                    rows={2}
                    className="min-h-14 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 py-2 text-[12px] leading-5 text-[#041E42] outline-none transition placeholder:text-[#8FA3BA] focus:border-[#004B78]"
                  />
                </label>
              </div>}
            </div>
          </section> : null}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
            {readOnly ? "Tutup" : "Batal"}
          </button>
          {readOnly ? null : (
            <button type="button" disabled={!canSubmit} onClick={onClose} className="h-11 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#004B78] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:bg-[#EEF3F8] disabled:text-[#9AAAC0]">
              Simpan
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
