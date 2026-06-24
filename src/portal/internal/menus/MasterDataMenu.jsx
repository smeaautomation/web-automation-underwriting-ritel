import React, { useMemo, useState } from "react";
import { Boxes, Edit3, FileText, Plus, ShieldCheck, SlidersHorizontal, UserCog } from "lucide-react";

import { InternalListPageIntro, ListFilterPanel, ListPaginationFooter, StatusPill, TableActionButton } from "../internalListComponents.jsx";
import { INTERNAL_LIST_TABLE_STYLES, buildStatusFilters, masterStatusGroup } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const TABS = [
  { key: "produk", label: "Produk", icon: Boxes },
  { key: "paket", label: "Paket & Manfaat", icon: ShieldCheck },
  { key: "tarif", label: "Tarif Premi", icon: SlidersHorizontal },
  { key: "dokumen", label: "Dokumen", icon: FileText },
  { key: "role", label: "Role Akses", icon: UserCog },
];
const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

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

function MasterTable({ columns, rows, mapRow }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-x-auto">
        <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[980px]")}>
          <thead className={INTERNAL_LIST_TABLE_STYLES.head}>
            <tr>
              {columns.map((column) => <th key={column} className={INTERNAL_LIST_TABLE_STYLES.headCell}>{column}</th>)}
              <th className={INTERNAL_LIST_TABLE_STYLES.headCell}>Aksi</th>
            </tr>
          </thead>
          <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
            {rows.map((row, rowIndex) => (
              <tr key={`${columns[0]}-${rowIndex}`} className={INTERNAL_LIST_TABLE_STYLES.row}>
                {mapRow(row).map((cell, cellIndex) => (
                  <td key={`${rowIndex}-${cellIndex}`} className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    {cellIndex === mapRow(row).length - 1 && ["Aktif", "Review"].includes(cell) ? (
                      <StatusPill>{cell}</StatusPill>
                    ) : cell}
                  </td>
                ))}
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <TableActionButton>
                    <Edit3 className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Edit
                  </TableActionButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function MasterDataMenu() {
  const [activeTab, setActiveTab] = useState("paket");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const config = TAB_CONFIG[activeTab];
  const categoryFilters = TABS.map((tab) => ({ key: tab.key, label: tab.label, icon: tab.icon }));
  const statusFilters = useMemo(() => buildStatusFilters(config.rows, masterStatusGroup), [config.rows]);

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return config.rows.filter((row) => {
      const statusMatch = status === "all" || masterStatusGroup(row) === status;
      const searchMatch = !needle || Object.values(row).some((value) => String(value).toLowerCase().includes(needle));
      return statusMatch && searchMatch;
    });
  }, [config.rows, query, status]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const visibleRows = filteredRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-4">
      <InternalListPageIntro
        title="Master Data"
        description="Kelola referensi produk, paket manfaat, tarif, dokumen, dan role akses yang dipakai oleh proses penawaran sampai penerbitan polis."
        action={
          <button type="button" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition hover:bg-[#003F65]">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Tambah Data
          </button>
        }
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={status}
        onStatusChange={(value) => { setStatus(value); setPage(1); }}
        categories={categoryFilters}
        activeCategory={activeTab}
        onCategoryChange={(value) => { setActiveTab(value); setStatus("all"); setPage(1); }}
        search={query}
        onSearchChange={(value) => { setQuery(value); setPage(1); }}
        searchLabel="Cari master data"
        searchPlaceholder="Cari produk, paket, tarif, dokumen, role"
      />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="mb-3 text-[12px] leading-5 text-[#5F7A99]">{config.description}</div>
        <MasterTable columns={config.columns} rows={visibleRows} mapRow={config.mapRow} />
        <ListPaginationFooter page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS} totalItems={filteredRows.length} totalPages={totalPages} onPageChange={setPage} onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }} />
      </section>
    </div>
  );
}
