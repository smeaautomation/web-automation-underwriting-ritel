import React, { useMemo, useState } from "react";
import { ArrowRight, Eye, History, Plus, X } from "lucide-react";

import { PRODUCTS, productBaseUrl } from "../menuData.js";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, StatusPill } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildStatusFilters, defaultListViewMode, formatInternalDate, offerStatusGroup, productCategory } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

const OFFER_HISTORY = [
  { customer: "Andi Wijaya", product: "Life Guard", channel: "WhatsApp", sentAt: "29/05/2026 10:42", status: "Menunggu Respons", owner: "Taqwim", followUp: "1 hari lagi" },
  { customer: "Dewi Lestari", product: "Travel Safe", channel: "Link", sentAt: "29/05/2026 09:18", status: "Lanjut Pembayaran", owner: "Taqwim", followUp: "Hari ini" },
  { customer: "SDN 01 Menteng", product: "Edu Protect", channel: "QR", sentAt: "28/05/2026 16:05", status: "Data Dilengkapi", owner: "Resdy", followUp: "Selesai" },
  { customer: "PT Sinar Pertiwi", product: "Property All Risk", channel: "Email", sentAt: "28/05/2026 13:32", status: "Butuh Review", owner: "Raka", followUp: "Besok" },
];

function withOfferDateLabel(row) {
  const [date, time] = String(row.sentAt || "").split(" ");
  return {
    ...row,
    sentAtLabel: `${formatInternalDate(date)}${time ? ` ${time}` : ""}`,
  };
}

function defaultOfferViewMode() {
  if (typeof window === "undefined") return "table";
  return defaultListViewMode(window.innerWidth || document.documentElement?.clientWidth || 0, window.matchMedia?.("(max-width: 767px)")?.matches);
}

function openOfferFollowUp(row) {
  window.open(productBaseUrl({ title: row.product }), "_blank", "noopener,noreferrer");
}

export default function OfferMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [viewMode, setViewMode] = useState(defaultOfferViewMode);
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedProductTitle] = useState("Edu Protect");
  const [detailRow, setDetailRow] = useState(null);
  const [historyRow, setHistoryRow] = useState(null);
  const [openActionKey, setOpenActionKey] = useState(null);
  const selectedProduct = PRODUCTS.find((product) => product.title === selectedProductTitle) || PRODUCTS[0];
  const offerRows = useMemo(() => OFFER_HISTORY.map(withOfferDateLabel), []);
  const statusFilters = useMemo(() => buildStatusFilters(offerRows, offerStatusGroup), [offerRows]);
  const rows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return offerRows.filter((row) => {
      const categoryMatch = category === "Semua" || productCategory(row) === category;
      const statusMatch = status === "all" || offerStatusGroup(row) === status;
      const searchMatch = !keyword || [row.customer, row.product, row.channel, row.status, row.owner, row.followUp].some((value) => String(value).toLowerCase().includes(keyword));
      return categoryMatch && statusMatch && searchMatch;
    });
  }, [category, offerRows, query, status]);
  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const visibleRows = rows.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-4">
      <InternalListPageIntro
        title="Penawaran"
        description="Daftar penawaran yang dikirim oleh akun ini, termasuk status respons calon nasabah dan prioritas tindak lanjutnya."
        action={<InternalPageActions roleView={roleView} simulationKey="penawaran" onRoleChange={(role) => { setRoleView(role); setPage(1); }} />}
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
        action={
          <a href={productBaseUrl(selectedProduct)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition hover:bg-[#003F65]">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Buat Penawaran
          </a>
        }
      />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        {viewMode === "table"
          ? <OfferListTable rows={visibleRows} onOpenDetail={setDetailRow} onOpenHistory={setHistoryRow} openActionKey={openActionKey} setOpenActionKey={setOpenActionKey} />
          : <OfferListCards rows={visibleRows} onOpenDetail={setDetailRow} onOpenHistory={setHistoryRow} openActionKey={openActionKey} setOpenActionKey={setOpenActionKey} />}
        <ListPaginationFooter page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS} totalItems={rows.length} totalPages={totalPages} onPageChange={setPage} onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }} />
      </section>
      <OfferInfoModal title="Detail Penawaran" row={detailRow} onClose={() => setDetailRow(null)} />
      <OfferHistoryModal row={historyRow} onClose={() => setHistoryRow(null)} />
    </div>
  );
}

function buildOfferActions(row, onOpenDetail, onOpenHistory, onOpenFollowUp) {
  return [
    { label: "Lihat Detail", icon: Eye, onClick: () => onOpenDetail(row) },
    { label: "Lihat Riwayat", icon: History, onClick: () => onOpenHistory(row) },
    { label: row.followUp, icon: ArrowRight, onClick: () => onOpenFollowUp(row) },
  ];
}

function OfferListTable({ rows, onOpenDetail, onOpenHistory, openActionKey, setOpenActionKey }) {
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
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.sentAtLabel}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill>{row.status}</StatusPill></td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>{row.owner}</td>
                <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                  <RowActionMenu
                    open={openActionKey === `${row.customer}-${row.product}`}
                    onOpenChange={(nextOpen) => setOpenActionKey(nextOpen ? `${row.customer}-${row.product}` : null)}
                    actions={buildOfferActions(row, onOpenDetail, onOpenHistory, openOfferFollowUp)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OfferListCards({ rows, onOpenDetail, onOpenHistory, openActionKey, setOpenActionKey }) {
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
            <div>{row.channel} - {row.sentAtLabel}</div>
          <div className="mt-1 text-[#5F7A99]">Owner {row.owner}</div>
          </div>
          <div className="mt-4 flex justify-end">
            <RowActionMenu
              open={openActionKey === `${row.customer}-${row.product}`}
              onOpenChange={(nextOpen) => setOpenActionKey(nextOpen ? `${row.customer}-${row.product}` : null)}
              actions={buildOfferActions(row, onOpenDetail, onOpenHistory, openOfferFollowUp)}
            />
          </div>
        </article>
      ))}
    </div>
  );
}

function OfferInfoModal({ title, row, onClose }) {
  if (!row) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[520px] overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E7EDF4] px-4 py-3">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-[#041E42]">{title}</div>
            <div className="mt-1 truncate text-[12px] text-[#5F7A99]">{row.customer} - {row.product}</div>
          </div>
          <button type="button" onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]" aria-label="Tutup informasi penawaran">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 bg-[#FBFCFE] p-4 text-[12px] text-[#304B68]">
          <div className="rounded-lg border border-[#D9E1EA] bg-white p-3">
            <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Status</div>
            <div className="mt-1"><StatusPill>{row.status}</StatusPill></div>
          </div>
          <div className="rounded-lg border border-[#D9E1EA] bg-white p-3">
            <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Channel dan waktu kirim</div>
            <div className="mt-1 font-medium text-[#041E42]">{row.channel}</div>
            <div className="mt-1 text-[#5F7A99]">{row.sentAtLabel}</div>
          </div>
          <div className="rounded-lg border border-[#D9E1EA] bg-white p-3">
            <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Owner dan tindak lanjut</div>
            <div className="mt-1 font-medium text-[#041E42]">{row.owner}</div>
            <div className="mt-1 text-[#5F7A99]">{row.followUp}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OfferHistoryModal({ row, onClose }) {
  if (!row) return null;
  return (
    <ListHistoryModal
      open={Boolean(row)}
      title="Riwayat Penawaran"
      subtitle={`${row.customer} - ${row.product}`}
      summary={`${row.channel} - ${row.sentAtLabel}`}
      badges={[
        { label: row.status, tone: "border-amber-200 bg-amber-50 text-amber-800" },
        { label: row.owner, tone: "border-[#D9E1EA] bg-white text-[#5F7A99]" },
      ]}
      items={[
        { title: "Penawaran dibuat", time: row.sentAtLabel, badges: [row.channel, row.owner], detail: `Penawaran ${row.product} dibuat untuk ${row.customer}.` },
        { title: "Status respons terakhir", time: row.status, badges: [row.followUp], detail: `Tindak lanjut saat ini: ${row.followUp.toLowerCase()}.` },
        { title: "Aksi berikutnya", time: row.followUp, badges: [row.status], detail: `Tim ${row.owner} memantau respons calon nasabah sebelum proses dilanjutkan.` },
      ]}
      ariaLabel="Tutup riwayat penawaran"
      onClose={onClose}
    />
  );
}
