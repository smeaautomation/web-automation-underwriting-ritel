import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Car,
  ChevronDown,
  CreditCard,
  Eye,
  FileSearch,
  FileText,
  History,
  LayoutGrid,
  Network,
  Search,
  Settings,
  Table2,
  User,
  WandSparkles,
  X,
} from "lucide-react";

import { PageIntro } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

const ROLE_OPTIONS = [
  { key: "maker", label: "Maker" },
  { key: "checker", label: "Checker" },
  { key: "approver", label: "Approver" },
];

const CATEGORY_FILTERS = [
  { key: "Semua", label: "Semua", icon: CreditCard },
  { key: "Properti", label: "Properti", icon: Building2 },
  { key: "Mobil", label: "Mobil", icon: Car },
  { key: "Motor", label: "Motor", icon: Settings },
  { key: "Personal", label: "Personal", icon: User },
  { key: "Lainnya", label: "Lainnya", icon: FileText },
];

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
    impact: "Blok Pembayaran",
    status: "Butuh Review",
    owner: "Maker",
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
    dueDate: "26 Jun 2026",
    nextAction: "Cek Nilai",
    note: "Perubahan tidak memblokir pembayaran, tetapi staf tetap perlu memastikan nilai pertanggungan konsisten dengan ringkasan penawaran.",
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
    impact: "Underwriter Approval",
    status: "Underwriter Approval",
    owner: "Approver",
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

function buildTaskHistory(row, index) {
  const [sentAt, changedAt, queuedAt] = HISTORY_TIMES[index] || HISTORY_TIMES[0];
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
      detail: `${row.changedField}: ${row.change}`,
    },
    {
      title: row.owner === "Approver" ? "Eskalasi keputusan final" : "Task masuk antrean internal",
      time: queuedAt,
      actor: row.owner === "Maker" ? "System" : "Checker",
      channel: "Tasklist",
      status: row.impact,
      detail: row.note,
    },
  ];
}

const TASK_ROWS = RAW_TASK_ROWS.map((row, index) => ({
  ...row,
  history: buildTaskHistory(row, index),
}));

function normalizeStaffRole(staffRole) {
  const normalized = String(staffRole || "").trim().toLowerCase();
  if (normalized === "checker") return "checker";
  if (normalized === "approver") return "approver";
  return "maker";
}

function taskStatusClass(status) {
  if (status === "Checker") return "border-amber-100 bg-amber-50 text-amber-700";
  if (status === "Approver") return "border-blue-100 bg-blue-50 text-blue-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function roleLabel(roleKey) {
  return ROLE_OPTIONS.find((item) => item.key === roleKey)?.label || "Maker";
}

function roleVisible(row, roleKey) {
  if (roleKey === "maker") return row.owner === "Maker";
  if (roleKey === "checker") return row.owner === "Checker";
  return row.owner === "Approver";
}

function defaultTaskViewMode() {
  if (typeof window === "undefined") return "table";
  const viewportWidth = window.innerWidth || document.documentElement?.clientWidth || 0;
  return viewportWidth < 768 || window.matchMedia?.("(max-width: 767px)")?.matches ? "card" : "table";
}

function simulateCustomerChange() {
  if (typeof window === "undefined") return;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("simulasi", "perubahan-data");
  nextUrl.searchParams.set("role_view", "maker");
  window.history.pushState({}, "", nextUrl);
}

export default function TasklistMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeStaffRole(staffRole));
  const [viewMode, setViewMode] = useState(defaultTaskViewMode);
  const [product, setProduct] = useState("Semua");
  const [search, setSearch] = useState("");
  const [auditTrailTarget, setAuditTrailTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  useEffect(() => {
    setRoleView(normalizeStaffRole(staffRole));
  }, [staffRole]);

  useEffect(() => {
    if (typeof window !== "undefined" && (window.innerWidth || 0) < 768) {
      setViewMode("card");
    }
  }, []);

  const rows = useMemo(() => {
    const keyword = search.toLowerCase();
    return TASK_ROWS.filter((row) => {
      const matchesRole = roleVisible(row, roleView);
      const matchesProduct = product === "Semua" || row.category === product;
      const matchesSearch = [row.id, row.customer, row.email, row.product, row.category, row.object, row.changedField, row.change, row.section]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return matchesRole && matchesProduct && matchesSearch;
    });
  }, [product, roleView, search]);

  return (
    <div className="space-y-4">
      <PageIntro
        title="Tasklist"
        description="Daftar pekerjaan dari perubahan data calon tertanggung setelah penawaran dikirim. Periksa perubahan yang perlu dicek sebelum pembayaran atau penerbitan polis dilanjutkan."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <RoleSwitcher roleView={roleView} onRoleChange={setRoleView} />
            <button
              type="button"
              onClick={simulateCustomerChange}
              aria-label="Simulasi perubahan data"
              title="Simulasi perubahan data"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#004B78] transition-colors duration-200 hover:bg-[#EEF5FA]"
            >
              <WandSparkles className="h-[18px] w-[18px]" />
            </button>
          </div>
        }
      />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setProduct(item.key)}
                className={cls(
                  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-[12px] font-medium transition-colors duration-200",
                  product === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#EEF5FA]",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row xl:items-center">
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 sm:w-[360px]">
              <Search className="h-4 w-4 text-[#9AAAC0]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Cari task perubahan data"
                placeholder="Cari nama, produk, objek, field berubah"
                className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-medium text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
              />
            </label>
            <ViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        {viewMode === "table" ? <TaskTable rows={rows} onOpenHistory={setAuditTrailTarget} onOpenReview={setReviewTarget} /> : <TaskCards rows={rows} onOpenHistory={setAuditTrailTarget} onOpenReview={setReviewTarget} />}
      </section>
      {auditTrailTarget ? <TaskHistoryModal task={auditTrailTarget} onClose={() => setAuditTrailTarget(null)} /> : null}
      {reviewTarget ? <TaskReviewModal task={reviewTarget} onClose={() => setReviewTarget(null)} /> : null}
    </div>
  );
}

function RoleSwitcher({ roleView, onRoleChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`View as ${roleLabel(roleView)}`}
        title={`View as ${roleLabel(roleView)}`}
        className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#004B78] transition-colors duration-200 hover:bg-[#EEF5FA]"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Network className="h-[18px] w-[18px]" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-40 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white py-1 shadow-xl">
          {ROLE_OPTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              onClick={() => {
                onRoleChange(item.key);
                setOpen(false);
              }}
              className={cls("flex h-9 w-full items-center px-3 text-left text-[12px] font-medium hover:bg-[#F8FAFC]", roleView === item.key ? "text-[#004B78]" : "text-[#304B68]")}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ViewToggle({ viewMode, onChange }) {
  return (
    <div className="inline-flex h-10 rounded-lg border border-[#D9E1EA] bg-white p-1">
      {[
        { key: "table", label: "Tabel", icon: Table2 },
        { key: "card", label: "Card", icon: LayoutGrid },
      ].map((item) => {
        const Icon = item.icon;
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

function TaskTable({ rows, onOpenHistory, onOpenReview }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-auto">
        <table className="w-full min-w-[940px] text-left text-[12px]">
          <thead className="bg-[#EEF5FA] text-[#004B78]">
            <tr>
              {["Nasabah", "Produk", "Perubahan", "Status", "Tanggal", "Aksi"].map((item) => (
                <th key={item} className="px-4 py-3 font-medium">{item}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-[#F8FAFC]">
                <td className="px-4 py-4 align-top">
                  <div className="font-medium">{row.customer}</div>
                  <div className="mt-1 text-[11px] text-[#5F7A99]">{row.category}</div>
                </td>
                <td className="px-4 py-4 align-top">
                  <div className="font-medium text-[#304B68]">{row.product}</div>
                  <div className="mt-1 max-w-[200px] truncate text-[11px] text-[#5F7A99]">{row.object}</div>
                </td>
                <td className="px-4 py-4 align-top">
                  <div className="mt-1 font-medium text-[#041E42]">{row.changedField}</div>
                  <div className="mt-1 max-w-[240px] truncate text-[11px] text-[#5F7A99]">{row.change}</div>
                </td>
                <td className="px-4 py-4 align-top"><span className={cls("inline-flex h-6 items-center rounded-md border px-3 text-[11px] font-bold", taskStatusClass(row.owner))}>{row.owner}</span></td>
                <td className="px-4 py-4 align-top text-[#304B68]">{row.dueDate}</td>
                <td className="px-4 py-4 align-top">
                  <div className="flex flex-col gap-2">
                    <button type="button" onClick={() => onOpenReview(row)} className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] transition-colors duration-200 hover:bg-[#EEF5FA]">
                      <Eye className="h-3.5 w-3.5" />
                      {row.nextAction}
                    </button>
                    <button type="button" onClick={() => onOpenHistory(row)} className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[#CFE3F5] bg-[#F7FBFF] px-3 text-[12px] font-medium text-[#1B4F86] transition-colors duration-200 hover:bg-[#EEF6FC]">
                      <History className="h-3.5 w-3.5" />
                      Lihat Riwayat
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TaskCards({ rows, onOpenHistory, onOpenReview }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <article key={row.id} className="min-w-0 rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="mt-1 truncate text-[15px] font-medium text-[#041E42]">{row.customer}</h2>
              <div className="mt-1 text-[12px] text-[#5F7A99]">{row.category}</div>
            </div>
            <span className={cls("shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-bold", taskStatusClass(row.owner))}>{row.owner}</span>
          </div>

          <div className="mt-4 rounded-lg border border-[#E7EDF4] bg-[#F8FAFC] p-3">
            <div className="text-[12px] font-medium text-[#304B68]">{row.product}</div>
            <div className="mt-1 truncate text-[12px] text-[#5F7A99]">{row.object}</div>
          </div>

          <div className="mt-3 rounded-lg border border-[#E7EDF4] bg-white px-3 py-2">
            <div className="text-[11px] text-[#5F7A99]">Perubahan</div>
            <div className="mt-1 text-[12px] font-medium text-[#041E42]">{row.changedField}</div>
            <div className="mt-1 truncate text-[12px] text-[#5F7A99]">{row.change}</div>
          </div>

          <div className="mt-4 flex min-w-0 items-center justify-between gap-2 border-t border-[#E7EDF4] pt-3">
            <div className="min-w-0">
              <span className="truncate text-[12px] text-[#5F7A99]">{row.dueDate}</span>
            </div>
            <button type="button" onClick={() => onOpenReview(row)} className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[#004B78] px-3 text-[12px] font-medium text-white transition-colors duration-200 hover:bg-[#003F65]">
              <FileSearch className="h-3.5 w-3.5" />
              Tinjau
            </button>
            <button type="button" onClick={() => onOpenHistory(row)} aria-label={`Lihat riwayat ${row.customer}`} title="Lihat riwayat" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86] transition-colors duration-200 hover:bg-[#EEF6FC]">
              <History className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

function TaskActivityPill({ tone = "default", children }) {
  const toneClass =
    tone === "Underwriter Approval"
      ? "border-rose-100 bg-rose-50 text-rose-700"
      : tone === "Blok Pembayaran"
        ? "border-amber-100 bg-amber-50 text-amber-800"
        : tone === "Bisa Dilanjutkan"
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : tone === "Perubahan data"
            ? "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]"
            : "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]";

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
      { label: "Minta Koreksi Data", tone: "danger" },
    ];
  }
  if (task.impact === "Bisa Dilanjutkan") {
    return [
      { label: "Buka Pembayaran", tone: "primary" },
      { label: "Simpan Catatan", tone: "outline" },
    ];
  }
  return [
    { label: "Lanjutkan Proses", tone: "primary" },
    { label: "Kirim ke Underwriting", tone: "outline" },
    { label: "Minta Koreksi Data", tone: "danger" },
  ];
}

function TaskReviewModal({ task, onClose }) {
  const [note, setNote] = useState("");
  const [selectedAction, setSelectedAction] = useState("");
  const actions = getReviewActions(task);
  const canSubmit = Boolean(selectedAction);

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[620px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <FileSearch className="h-4 w-4 text-[#1B4F86]" />
                Tinjau Perubahan Data
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{task.customer} - {task.product}</div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup tinjauan task" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[68vh] overflow-auto px-4 py-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-3">
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#9AAAC0]">Objek</div>
              <div className="mt-1 text-[12px] leading-5 text-[#0C2454]">{task.object}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-3">
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal</div>
              <div className="mt-1 text-[12px] leading-5 text-[#0C2454]">{task.dueDate}</div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-[#E3EAF2] bg-white px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <TaskActivityPill tone={task.impact}>{task.impact}</TaskActivityPill>
              <TaskActivityPill>{task.owner}</TaskActivityPill>
            </div>
            <div className="mt-3 text-[11px] uppercase tracking-[0.12em] text-[#9AAAC0]">Data yang berubah</div>
            <div className="mt-1 text-[13px] font-medium text-[#041E42]">{task.changedField}</div>
            <div className="mt-1 text-[12px] leading-5 text-[#304B68]">{task.change}</div>
            <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-900">{task.note}</div>
          </div>

          <div className="mt-3">
            <div className="text-[12px] font-medium text-[#041E42]">Pilih tindakan</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {actions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => setSelectedAction(action.label)}
                  className={cls(
                    "h-10 rounded-lg border px-3 text-[12px] font-medium transition-colors duration-200",
                    selectedAction === action.label
                      ? "border-[#004B78] bg-[#004B78] text-white"
                      : action.tone === "danger"
                        ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                        : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]",
                  )}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>

          <label className="mt-3 block">
            <span className="text-[12px] font-medium text-[#041E42]">Catatan staf</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Tambahkan alasan atau catatan pemeriksaan bila diperlukan."
              className="mt-2 min-h-24 w-full rounded-xl border border-[#D9E1EA] bg-white px-3 py-2 text-[12px] leading-5 text-[#041E42] outline-none focus:border-[#004B78]"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
            Batal
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={onClose}
            className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#003F65] disabled:cursor-not-allowed disabled:bg-[#B8C6D6]"
          >
            Simpan Tindakan
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskHistoryModal({ task, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <History className="h-4 w-4 text-[#1B4F86]" />
                Riwayat Aktivitas Task
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{task.customer} - {task.product}</div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup riwayat aktivitas task" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="border-b border-[#EEF2F6] bg-[#FBFCFE] px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <TaskActivityPill tone={task.impact}>{task.impact}</TaskActivityPill>
            <TaskActivityPill>{task.owner}</TaskActivityPill>
            <TaskActivityPill>{task.category}</TaskActivityPill>
          </div>
          <div className="mt-2 text-[12px] leading-5 text-[#304B68]">
            {task.product} - {task.object}
          </div>
        </div>

        <div className="max-h-[60vh] overflow-auto px-4 py-4">
          <div className="space-y-3">
            {task.history.map((event, index) => (
              <div key={`${task.id}-${event.title}`} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#1B4F86]" />
                  {index < task.history.length - 1 ? <div className="mt-1 h-full w-px bg-[#D9E1EA]" /> : null}
                </div>
                <div className="min-w-0 pb-3">
                  <div className="text-[12px] font-normal leading-5 text-[#0C2454]">{event.title}</div>
                  <div className="mt-0.5 text-[11px] font-normal leading-5 text-[#7E91A8]">{event.time}</div>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-normal leading-4 text-[#5F7A99]">
                    <span className="rounded-full bg-[#F1F5F9] px-2 py-1">{event.actor}</span>
                    <span className="rounded-full bg-[#F1F5F9] px-2 py-1">{event.channel}</span>
                    <span className="rounded-full bg-[#EEF6FC] px-2 py-1 text-[#1B4F86]">{event.status}</span>
                  </div>
                  <div className="mt-2 text-[12px] font-normal leading-5 text-[#304B68]">{event.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-[#C9D8E8] bg-white px-5 py-10 text-center">
      <FileSearch className="mx-auto h-8 w-8 text-[#004B78]" />
      <div className="mt-3 text-[15px] font-medium text-[#041E42]">Tidak ada pekerjaan pada filter ini</div>
      <p className="mx-auto mt-2 max-w-[420px] text-[12px] leading-5 text-[#5F7A99]">
        Coba ubah kategori produk atau kata pencarian untuk melihat antrean perubahan data lain.
      </p>
    </div>
  );
}
