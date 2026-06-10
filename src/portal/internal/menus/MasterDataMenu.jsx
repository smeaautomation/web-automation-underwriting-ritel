import React, { useMemo, useState } from "react";
import { BookOpenCheck, Boxes, Building2, CalendarClock, CheckCircle2, ClipboardList, Edit3, FileText, History, Plus, Search, ShieldCheck, SlidersHorizontal, UserCog } from "lucide-react";

import { PageIntro, WorkPanel } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

const TABS = [
  { key: "produk", label: "Produk", icon: Boxes },
  { key: "paket", label: "Paket & Manfaat", icon: ShieldCheck },
  { key: "tarif", label: "Tarif Premi", icon: SlidersHorizontal },
  { key: "dokumen", label: "Dokumen", icon: FileText },
  { key: "role", label: "Role Akses", icon: UserCog },
];

const PRODUCT_ROWS = [
  { code: "705", product: "Life Guard", category: "Kecelakaan Diri", owner: "Retail PA", status: "Aktif", updatedAt: "28/05/2026" },
  { code: "705-EDU", product: "Edu Protect", category: "Kecelakaan Diri", owner: "Retail PA", status: "Aktif", updatedAt: "29/05/2026" },
  { code: "601", product: "Asuransi Mobil TLO", category: "Kendaraan", owner: "Motor Vehicle", status: "Aktif", updatedAt: "27/05/2026" },
  { code: "297", product: "Property All Risk", category: "Harta Benda", owner: "Property", status: "Review", updatedAt: "26/05/2026" },
];

const PACKAGE_ROWS = [
  { product: "Edu Protect", packageName: "Basic", medical: "Rp 500.000", disability: "Rp 1.750.000", death: "Rp 3.500.000", funeral: "Rp 500.000", ambulance: "Rp 500.000", inpatient: "Rp 200.000", premium: "Rp 7.500", period: "1 Tahun", status: "Aktif" },
  { product: "Edu Protect", packageName: "Active", medical: "Rp 1.000.000", disability: "Rp 2.000.000", death: "Rp 5.000.000", funeral: "Rp 750.000", ambulance: "Rp 750.000", inpatient: "Rp 250.000", premium: "Rp 10.000", period: "1 Tahun", status: "Aktif" },
  { product: "Edu Protect", packageName: "Bright", medical: "Rp 1.000.000", disability: "Rp 3.000.000", death: "Rp 7.500.000", funeral: "Rp 1.000.000", ambulance: "Rp 1.000.000", inpatient: "Rp 350.000", premium: "Rp 15.000", period: "1 Tahun", status: "Aktif" },
  { product: "Edu Protect", packageName: "Prime", medical: "Rp 2.000.000", disability: "Rp 10.000.000", death: "Rp 15.000.000", funeral: "Rp 1.500.000", ambulance: "Rp 1.000.000", inpatient: "Rp 1.000.000", premium: "Rp 30.000", period: "1 Tahun", status: "Aktif" },
  { product: "Edu Protect", packageName: "Champion", medical: "Rp 3.000.000", disability: "Rp 20.000.000", death: "Rp 30.000.000", funeral: "Rp 2.000.000", ambulance: "Rp 1.000.000", inpatient: "Rp 1.250.000", premium: "Rp 50.000", period: "1 Tahun", status: "Aktif" },
];

const RATE_ROWS = [
  { product: "Life Guard", parameter: "Premi dasar PA", value: "0,49%", channel: "Internal + Partner", status: "Aktif" },
  { product: "Edu Protect", parameter: "Premi per peserta", value: "Paket", channel: "Internal", status: "Aktif" },
  { product: "Mobil TLO", parameter: "Wilayah 2 kategori 3", value: "1,04%", channel: "Internal + Digital", status: "Review" },
  { product: "Property All Risk", parameter: "Okupasi gudang", value: "0,092%", channel: "Internal", status: "Aktif" },
];

const DOCUMENT_ROWS = [
  { product: "Edu Protect", document: "Daftar peserta", required: "Wajib", format: "XLSX/PDF", status: "Aktif" },
  { product: "Motor TLO", document: "Foto kendaraan", required: "Wajib", format: "JPG/PNG", status: "Aktif" },
  { product: "Property All Risk", document: "Foto lokasi risiko", required: "Wajib", format: "JPG/PDF", status: "Aktif" },
  { product: "Life Guard", document: "Identitas peserta", required: "Opsional", format: "PDF", status: "Aktif" },
];

const ROLE_ROWS = [
  { role: "Maker", scope: "Cabang sendiri", permission: "Input, ubah draft, kirim review", approval: "-", status: "Aktif" },
  { role: "Checker", scope: "Seluruh cabang", permission: "Review data dan koreksi", approval: "Checker", status: "Aktif" },
  { role: "Approver", scope: "Seluruh cabang", permission: "Final approval dan release", approval: "Approver", status: "Aktif" },
];

const TAB_CONFIG = {
  produk: {
    description: "Daftar produk retail yang muncul di penawaran, transaksi polis, dan flow pembelian.",
    columns: ["Kode", "Produk", "Kategori", "Owner", "Status", "Update"],
    rows: PRODUCT_ROWS,
    mapRow: (row) => [row.code, row.product, row.category, row.owner, row.status, row.updatedAt],
  },
  paket: {
    description: "Referensi paket, manfaat, masa perlindungan, dan premi per orang untuk produk berpaket.",
    columns: ["Produk", "Paket", "Biaya Pengobatan", "Cacat Tetap", "Meninggal Dunia", "Pemakaman", "Ambulance", "Rawat Inap", "Premi", "Status"],
    rows: PACKAGE_ROWS,
    mapRow: (row) => [row.product, row.packageName, row.medical, row.disability, row.death, row.funeral, row.ambulance, row.inpatient, row.premium, row.status],
  },
  tarif: {
    description: "Parameter perhitungan premi dan rule rating yang dipakai simulasi maupun penerbitan polis.",
    columns: ["Produk", "Parameter", "Nilai", "Channel", "Status"],
    rows: RATE_ROWS,
    mapRow: (row) => [row.product, row.parameter, row.value, row.channel, row.status],
  },
  dokumen: {
    description: "Referensi dokumen pendukung yang diminta pada masing-masing produk dan channel.",
    columns: ["Produk", "Dokumen", "Kewajiban", "Format", "Status"],
    rows: DOCUMENT_ROWS,
    mapRow: (row) => [row.product, row.document, row.required, row.format, row.status],
  },
  role: {
    description: "Hak akses internal untuk Maker, Checker, dan Approver pada workspace operasional.",
    columns: ["Role", "Scope Data", "Hak Akses", "Approval", "Status"],
    rows: ROLE_ROWS,
    mapRow: (row) => [row.role, row.scope, row.permission, row.approval, row.status],
  },
};

const AUDIT_ROWS = [
  { time: "29/05/2026 15:42", actor: "Resdy", action: "Approve paket Bright", target: "Edu Protect" },
  { time: "29/05/2026 14:10", actor: "Taqwim", action: "Ubah manfaat rawat inap", target: "Edu Protect" },
  { time: "28/05/2026 10:18", actor: "Ridho", action: "Aktifkan parameter premi", target: "Motor TLO" },
];

function statusTone(status) {
  if (status === "Aktif") return "border-emerald-100 bg-emerald-50 text-emerald-700";
  if (status === "Review") return "border-amber-100 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function MetricCard({ icon, label, value, note }) {
  const Visual = icon;
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-[#005BAC]">
          <Visual className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
          <div className="mt-0.5 text-[22px] font-black leading-none text-[#041E42]">{value}</div>
        </div>
      </div>
      <div className="mt-3 text-[11px] font-semibold text-[#5F7A99]">{note}</div>
    </div>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <label className="space-y-1.5">
      <span className="text-[12px] font-black text-[#0C2454]">Cari Data</span>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-[#D6E0EA] bg-white px-3 transition focus-within:border-[#005BAC] focus-within:ring-2 focus-within:ring-blue-100">
        <Search className="h-4 w-4 text-[#5F7A99]" strokeWidth={2.2} />
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Produk, paket, dokumen..." className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
      </div>
    </label>
  );
}

function MasterTable({ columns, rows, mapRow }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#D9E1EA] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-[12px]">
          <thead className="bg-[#F7FAFD] text-[#0C2454]">
            <tr>
              {columns.map((column) => <th key={column} className="px-4 py-3 font-black">{column}</th>)}
              <th className="px-4 py-3 font-black">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E8F0]">
            {rows.map((row, rowIndex) => (
              <tr key={`${columns[0]}-${rowIndex}`} className="text-[#0C2454] transition hover:bg-blue-50/40">
                {mapRow(row).map((cell, cellIndex) => (
                  <td key={`${rowIndex}-${cellIndex}`} className="whitespace-nowrap px-4 py-3 font-semibold">
                    {cellIndex === mapRow(row).length - 1 && ["Aktif", "Review"].includes(cell) ? (
                      <span className={cls("inline-flex rounded-md border px-2.5 py-1 text-[11px] font-black", statusTone(cell))}>{cell}</span>
                    ) : cell}
                  </td>
                ))}
                <td className="whitespace-nowrap px-4 py-3">
                  <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#7DB7F0] px-3 text-[11px] font-black text-[#005BAC] transition hover:bg-blue-50">
                    <Edit3 className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PackageDetailPanel() {
  const activePackage = PACKAGE_ROWS.find((row) => row.packageName === "Bright");
  return (
    <section className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#5F7A99]">Preview Parameter Terpakai</div>
          <h2 className="mt-1 text-[18px] font-black text-[#041E42]">Edu Protect - Paket Bright</h2>
          <p className="mt-1 text-[12px] leading-5 text-[#5F7A99]">Paket ini dipakai pada detail polis Edu Protect yang sedang ditampilkan di menu Transaksi Polis.</p>
        </div>
        <span className="rounded-md border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">{activePackage.status}</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Premi / Orang</div>
          <div className="mt-1 text-[18px] font-black text-[#041E42]">{activePackage.premium}</div>
        </div>
        <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Masa Perlindungan</div>
          <div className="mt-1 text-[18px] font-black text-[#041E42]">{activePackage.period}</div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {[
          ["Biaya Pengobatan", activePackage.medical],
          ["Cacat Tetap", activePackage.disability],
          ["Meninggal Dunia", activePackage.death],
          ["Santunan Pemakaman", activePackage.funeral],
          ["Biaya Ambulance", activePackage.ambulance],
          ["Santunan Rawat Inap", activePackage.inpatient],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 border-b border-[#E1E8F0] pb-2 text-[12px] last:border-b-0 last:pb-0">
            <span className="font-semibold text-[#5F7A99]">{label}</span>
            <span className="font-black text-[#041E42]">{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function MasterDataMenu() {
  const [activeTab, setActiveTab] = useState("paket");
  const [query, setQuery] = useState("");
  const config = TAB_CONFIG[activeTab];

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return config.rows;
    return config.rows.filter((row) => Object.values(row).some((value) => String(value).toLowerCase().includes(needle)));
  }, [config.rows, query]);

  return (
    <div className="space-y-3">
      <PageIntro
        title="Master Data"
        description="Kelola referensi produk, paket manfaat, tarif, dokumen, dan role akses yang dipakai oleh proses penawaran sampai penerbitan polis."
        action={
          <button type="button" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#F2A62A] px-4 text-[12px] font-black text-white transition hover:bg-[#DF9620]">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Tambah Data
          </button>
        }
      />

      <div className="grid gap-3 lg:grid-cols-4">
        <MetricCard icon={Boxes} label="Produk Aktif" value="9" note="Retail, kendaraan, dan harta benda" />
        <MetricCard icon={BookOpenCheck} label="Paket Manfaat" value="5" note="Seluruhnya untuk Edu Protect" />
        <MetricCard icon={CalendarClock} label="Butuh Review" value="2" note="Parameter dan wording menunggu approval" />
        <MetricCard icon={History} label="Update Terakhir" value="29/05" note="Paket Bright disetujui Checker" />
      </div>

      <WorkPanel>
        <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={cls("inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[12px] font-black transition", activeTab === tab.key ? "border-[#005BAC] bg-[#005BAC] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-blue-50")}>
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="lg:w-[340px]">
              <SearchBox value={query} onChange={setQuery} />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[#E1E8F0] pt-4 xl:grid xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-3xl text-[12px] font-semibold leading-5 text-[#5F7A99]">{config.description}</p>
                <span className="w-fit rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-black text-[#005BAC]">{filteredRows.length} data</span>
              </div>
              <MasterTable columns={config.columns} rows={filteredRows} mapRow={config.mapRow} />
            </div>

            <div className="space-y-3">
              {activeTab === "paket" ? <PackageDetailPanel /> : null}
              <section className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
                <div className="mb-3 flex items-center gap-2 text-[14px] font-black text-[#041E42]">
                  <ClipboardList className="h-4 w-4 text-[#005BAC]" strokeWidth={2.2} />
                  Audit Trail
                </div>
                <div className="space-y-3">
                  {AUDIT_ROWS.map((row) => (
                    <div key={`${row.time}-${row.action}`} className="border-b border-[#E1E8F0] pb-3 last:border-b-0 last:pb-0">
                      <div className="text-[12px] font-black text-[#041E42]">{row.action}</div>
                      <div className="mt-1 text-[11px] font-semibold text-[#5F7A99]">{row.target} | {row.actor} | {row.time}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </WorkPanel>
    </div>
  );
}
