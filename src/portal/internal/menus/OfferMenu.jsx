import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { PRODUCTS, productBaseUrl } from "../menuData.js";
import { InternalListPageIntro, ListFilterPanel, ListPaginationFooter, ListViewToggle, StatusPill, TableActionButton } from "../internalListComponents.jsx";
import { INTERNAL_LIST_TABLE_STYLES, buildStatusFilters, defaultListViewMode, offerStatusGroup, productCategory } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

const OFFER_HISTORY = [
  { customer: "Andi Wijaya", product: "Life Guard", channel: "WhatsApp", sentAt: "29/05/2026 10:42", status: "Menunggu Respons", owner: "Taqwim", followUp: "1 hari lagi" },
  { customer: "Dewi Lestari", product: "Travel Safe", channel: "Link", sentAt: "29/05/2026 09:18", status: "Lanjut Pembayaran", owner: "Taqwim", followUp: "Hari ini" },
  { customer: "SDN 01 Menteng", product: "Edu Protect", channel: "QR", sentAt: "28/05/2026 16:05", status: "Data Dilengkapi", owner: "Resdy", followUp: "Selesai" },
  { customer: "PT Sinar Pertiwi", product: "Property All Risk", channel: "Email", sentAt: "28/05/2026 13:32", status: "Butuh Review", owner: "Raka", followUp: "Besok" },
];

function defaultOfferViewMode() {
  if (typeof window === "undefined") return "table";
  return defaultListViewMode(window.innerWidth || document.documentElement?.clientWidth || 0, window.matchMedia?.("(max-width: 767px)")?.matches);
}

export default function OfferMenu() {
  const [viewMode, setViewMode] = useState(defaultOfferViewMode);
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedProductTitle] = useState("Edu Protect");
  const selectedProduct = PRODUCTS.find((product) => product.title === selectedProductTitle) || PRODUCTS[0];
  const statusFilters = useMemo(() => buildStatusFilters(OFFER_HISTORY, offerStatusGroup), []);
  const rows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return OFFER_HISTORY.filter((row) => {
      const categoryMatch = category === "Semua" || productCategory(row) === category;
      const statusMatch = status === "all" || offerStatusGroup(row) === status;
      const searchMatch = !keyword || [row.customer, row.product, row.channel, row.status, row.owner, row.followUp].some((value) => String(value).toLowerCase().includes(keyword));
      return categoryMatch && statusMatch && searchMatch;
    });
  }, [category, query, status]);
  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const visibleRows = rows.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-4">
      <InternalListPageIntro
        title="Penawaran"
        description="Daftar penawaran yang dikirim oleh akun ini, termasuk status respons calon nasabah dan prioritas tindak lanjutnya."
        action={
          <a href={productBaseUrl(selectedProduct)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition hover:bg-[#003F65]">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Buat Penawaran
          </a>
        }
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={status}
        onStatusChange={(value) => { setStatus(value); setPage(1); }}
        activeCategory={category}
        onCategoryChange={(value) => { setCategory(value); setPage(1); }}
        search={query}
        onSearchChange={(value) => { setQuery(value); setPage(1); }}
        searchLabel="Cari penawaran"
        searchPlaceholder="Cari nasabah, produk, channel, owner"
        utility={<ListViewToggle viewMode={viewMode} onChange={setViewMode} />}
      />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        {viewMode === "table" ? <OfferListTable rows={visibleRows} /> : <OfferListCards rows={visibleRows} />}
        <ListPaginationFooter page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS} totalItems={rows.length} totalPages={totalPages} onPageChange={setPage} onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }} />
      </section>
    </div>
  );
}

function OfferListTable({ rows }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-auto">
        <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[940px]")}>
          <thead className={INTERNAL_LIST_TABLE_STYLES.head}>
            <tr>{["Nasabah", "Produk", "Channel", "Waktu Kirim", "Status", "Owner", "Aksi"].map((item) => <th key={item} className={INTERNAL_LIST_TABLE_STYLES.headCell}>{item}</th>)}</tr>
          </thead>
          <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
            {rows.map((row) => (
              <tr key={`${row.customer}-${row.product}`} className={INTERNAL_LIST_TABLE_STYLES.row}>
                <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.primaryText)}>{row.customer}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.product}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.channel}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.sentAt}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill>{row.status}</StatusPill></td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.owner}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}><TableActionButton>{row.followUp}</TableActionButton></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OfferListCards({ rows }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <article key={`${row.customer}-${row.product}`} className="rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-medium text-[#041E42]">{row.customer}</h2>
              <div className="mt-1 text-[12px] text-[#5F7A99]">{row.product}</div>
            </div>
            <StatusPill>{row.status}</StatusPill>
          </div>
          <div className="mt-4 rounded-lg border border-[#E7EDF4] bg-[#F8FAFC] p-3 text-[12px] text-[#304B68]">
            <div>{row.channel} - {row.sentAt}</div>
            <div className="mt-1 text-[#5F7A99]">Owner {row.owner}</div>
          </div>
          <div className="mt-4 flex justify-end">
            <TableActionButton>{row.followUp}</TableActionButton>
          </div>
        </article>
      ))}
    </div>
  );
}
