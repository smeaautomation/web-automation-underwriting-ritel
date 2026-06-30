import React, { useMemo, useState } from "react";
import { ChevronDown, CreditCard, FileText, History } from "lucide-react";
import { buildNextSortConfig, cls, findPolicy, formatRupiah, policyCategory, sortRowsByColumn } from "../portalUtils.js";
import { buildPortalBillingItems, getBillingType } from "../portalWorkflow.js";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";
import { PageIntro, PortalListViewToggle, PortalSortableHeader, Toolbar, WorkPanel } from "../components/portalComponents.jsx";

const CART_TABLE_COLUMNS = [
  { label: "Jenis", key: "type" },
  { label: "Status", key: "status" },
  { label: "Judul", key: "title" },
  { label: "Produk", key: "product" },
  { label: "Nomor", key: "id" },
  { label: "Batas Waktu", key: "dueDate" },
  { label: "Nominal", key: "amount" },
  { label: "Tindak Lanjut", key: "method" },
  { label: "Aksi", key: "actions", sortable: false },
];

const CART_SORT_ACCESSORS = {
  type: ({ item }) => getBillingType(item).label,
  status: ({ item }) => item.status,
  title: ({ item }) => item.title,
  product: ({ policy }) => policy.product,
  id: ({ item }) => item.id,
  dueDate: ({ item }) => item.dueDate,
  amount: ({ item }) => item.amount,
  method: ({ item }) => item.method,
};

function BillingSummaryTile({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
      <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">{label}</div>
      <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{value}</div>
    </div>
  );
}

function BillingActionButton({ children, icon: Icon, variant = "outline", onClick, disabled = false }) {
  const variantClass =
    variant === "primary"
      ? "border-[#004B78] bg-[#004B78] text-white hover:bg-[#003F65] disabled:border-[#CBD5E1] disabled:bg-[#CBD5E1]"
      : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[12px] font-normal leading-4 transition-colors duration-200 disabled:cursor-not-allowed ${variantClass}`}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      <span className="truncate">{children}</span>
    </button>
  );
}

function BillingCard({ item, policy, expanded, onToggle, onOpenAction }) {
  const paid = item.status === "Lunas";
  const actionNeeded = item.status === "Perlu Tindakan";
  const billingType = getBillingType(item);

  return (
    <article className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)]">
      <div className="px-4 py-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">{billingType.label}</div>
            </div>
            <div className="text-[13px] font-normal leading-5 text-[#0C2454]">{item.title}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{policy.product}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 text-[#304B68]">{item.id} - {policy.policyNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] xl:grid-cols-4">
            <BillingSummaryTile label="Status" value={paid ? "Sudah Dibayar" : item.status} />
            <BillingSummaryTile label="Batas Waktu" value={item.dueDate} />
            <BillingSummaryTile label={billingType.amountLabel} value={billingType.amountValue} />
            <div>
              <BillingSummaryTile label={billingType.methodLabel} value={item.method || "-"} />
            </div>
          </div>

          <div className="relative w-full lg:w-auto lg:justify-self-end">
            <button
              type="button"
              onClick={onToggle}
              aria-label={`${expanded ? "Tutup" : "Lihat"} aksi tagihan ${item.id}`}
              aria-expanded={expanded}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#004B78] px-3 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65] lg:mt-0 lg:w-auto"
            >
              Aksi
              <ChevronDown className={cls("h-4 w-4 transition", expanded ? "rotate-180" : "")} />
            </button>
            {expanded ? (
              <div className="absolute left-0 right-0 z-20 mt-2 rounded-xl border border-[#D9E1EA] bg-white p-2 shadow-xl lg:left-auto lg:right-0 lg:w-[230px]">
                <div className="grid gap-1.5">
                  <BillingActionButton icon={paid || actionNeeded ? FileText : CreditCard} variant="primary" onClick={() => onOpenAction(paid ? "invoice" : actionNeeded ? "continue" : "pay", item, policy)}>
                    {billingType.actionLabel}
                  </BillingActionButton>
                  <BillingActionButton icon={FileText} onClick={() => onOpenAction("detail", item, policy)}>
                    {actionNeeded ? "Detail Tindakan" : "Detail Tagihan"}
                  </BillingActionButton>
                  {!actionNeeded ? (
                    <BillingActionButton icon={FileText} onClick={() => onOpenAction("invoice", item, policy)}>
                      Lihat Invoice
                    </BillingActionButton>
                  ) : null}
                  <BillingActionButton icon={History} onClick={() => onOpenAction("history", item, policy)}>
                    Lihat Riwayat
                  </BillingActionButton>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function BillingTable({ rows, sortConfig, onSort, expandedId, onToggle, onOpenAction }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
        <div className="text-[13px] font-normal text-[#0C2454]">Tidak ada tagihan yang cocok dengan filter ini.</div>
        <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau cari dengan nomor invoice/polis lain.</div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-auto">
        <table className="w-full min-w-[1100px] text-left text-[12px]">
          <thead className="bg-[#EEF5FA] text-[#004B78]">
            <tr>
              {CART_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className="px-4 py-3 font-medium">
                  {column.sortable === false ? <span className="inline-flex px-1.5 py-1">{column.label}</span> : <PortalSortableHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={onSort} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
            {rows.map(({ item, policy }) => {
              const actionNeeded = item.status === "Perlu Tindakan";
              const paid = item.status === "Lunas";
              const actionsOpen = expandedId === item.id;
              const billingType = getBillingType(item);
              return (
                <React.Fragment key={item.id}>
                  <tr className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{billingType.shortLabel}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{paid ? "Sudah Dibayar" : item.status}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{item.title}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{policy.product}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{item.id}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{item.dueDate}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{billingType.amountValue}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{item.method || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top">
                      <button type="button" onClick={() => onToggle(item.id)} className="inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]" aria-expanded={actionsOpen}>
                        Aksi
                        <ChevronDown className={cls("h-3.5 w-3.5 transition", actionsOpen ? "rotate-180" : "")} />
                      </button>
                    </td>
                  </tr>
                  {actionsOpen ? (
                    <tr className="bg-[#FBFCFE]">
                      <td colSpan={CART_TABLE_COLUMNS.length} className="px-4 pb-4 pt-0">
                        <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
                          <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">{actionNeeded ? "Aksi Tindakan" : "Aksi Tagihan"}</div>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                            <BillingActionButton icon={paid || actionNeeded ? FileText : CreditCard} variant="primary" onClick={() => onOpenAction(paid ? "invoice" : actionNeeded ? "continue" : "pay", item, policy)}>
                              {billingType.actionLabel}
                            </BillingActionButton>
                            <BillingActionButton icon={FileText} onClick={() => onOpenAction("detail", item, policy)}>{actionNeeded ? "Detail Tindakan" : "Detail Tagihan"}</BillingActionButton>
                            {!actionNeeded ? <BillingActionButton icon={FileText} onClick={() => onOpenAction("invoice", item, policy)}>Lihat Invoice</BillingActionButton> : null}
                            <BillingActionButton icon={History} onClick={() => onOpenAction("history", item, policy)}>Lihat Riwayat</BillingActionButton>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function buildBillingHistory(item, policy) {
  const paid = item.status === "Lunas";
  const actionNeeded = item.status === "Perlu Tindakan";
  return [
    {
      title: actionNeeded ? "Tindakan Dibuat" : "Invoice Dibuat",
      time: "20 Jun 2026, 09:15 WIB",
      detail: `${item.id} dibuat untuk ${policy.product} dengan nomor polis ${policy.policyNumber}.`,
    },
    {
      title: paid ? "Pembayaran Diterima" : actionNeeded ? "Menunggu Tindakan" : "Menunggu Pembayaran",
      time: paid ? "10 Jun 2026, 14:32 WIB" : actionNeeded ? item.dueDate : `Jatuh tempo ${item.dueDate}`,
      detail: paid
        ? `Pembayaran Rp ${formatRupiah(item.amount)} sudah tercatat melalui ${item.method || "metode pembayaran terdaftar"}.`
        : actionNeeded
          ? (item.helper || "Lengkapi tindakan ini agar proses polis bisa dilanjutkan.")
          : `Tagihan Rp ${formatRupiah(item.amount)} masih dapat dibayar melalui ${item.method || "metode pembayaran terdaftar"}.`,
    },
    {
      title: "Terhubung ke Polis",
      time: policy.policyNumber,
      detail: item.helper || "Tagihan mengikuti data polis dan invoice terkait.",
    },
  ];
}

function BillingActionModal({ target, onClose }) {
  if (!target) return null;
  const { action, item, policy } = target;
  const actionNeeded = item.status === "Perlu Tindakan";
  const billingType = getBillingType(item);
  const title = action === "pay" ? "Bayar Tagihan" : action === "continue" ? billingType.actionLabel : action === "invoice" ? (item.status === "Lunas" ? "Bukti Pembayaran" : "Invoice") : action === "history" ? "Riwayat Transaksi" : actionNeeded ? "Detail Tindakan" : "Detail Tagihan";
  const description = action === "pay"
    ? "Lanjutkan pembayaran untuk tagihan aktif ini. Setelah pembayaran berhasil, status akan tercatat pada transaksi polis."
    : action === "continue"
      ? (item.helper || "Lengkapi tindakan ini agar proses polis bisa dilanjutkan.")
    : action === "invoice"
      ? (item.status === "Lunas" ? "Bukti pembayaran ini digunakan sebagai arsip transaksi yang sudah tercatat." : "Invoice tagihan dapat digunakan sebagai referensi pembayaran dan arsip transaksi.")
      : action === "history"
        ? "Riwayat ini menunjukkan perubahan status transaksi dan keterkaitannya dengan polis."
        : actionNeeded
          ? "Rincian tindakan mengikuti data transaksi polis yang perlu dilengkapi sebelum proses berikutnya berjalan."
          : "Rincian tagihan mengikuti data polis, metode pembayaran, dan catatan transaksi terkait.";
  const historyItems = action === "history" ? buildBillingHistory(item, policy) : [];

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[500px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-normal leading-5 text-[#0C2454]">{title}</div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{item.id} - {policy.policyNumber}</div>
            </div>
            <button type="button" onClick={onClose} className="h-8 shrink-0 rounded-lg border border-[#D9E1EA] px-3 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
              Tutup
            </button>
          </div>
        </div>
        <div className="px-4 py-4">
          <div className="rounded-xl border border-[#CFE3F5] bg-[#F7FBFF] px-3 py-3">
            <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#7E91A8]">{actionNeeded ? "Tindakan Yang Diperlukan" : "Total Tagihan"}</div>
            <div className="mt-1 text-[20px] font-normal leading-none text-[#0C2454]">{actionNeeded ? billingType.actionLabel : `Rp ${formatRupiah(item.amount)}`}</div>
            <div className="mt-2 text-[12px] font-normal leading-5 text-[#5F7A99]">{description}</div>
          </div>
          {action !== "history" ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <BillingSummaryTile label="Produk" value={policy.product} />
              <BillingSummaryTile label="Batas Waktu" value={item.dueDate} />
              <BillingSummaryTile label="Nomor Transaksi" value={item.id} />
              <BillingSummaryTile label="Nomor Polis" value={policy.policyNumber} />
            </div>
          ) : null}
          {historyItems.length ? (
            <div className="mt-3 space-y-2">
              {historyItems.map((entry) => (
                <div key={entry.title} className="rounded-xl border border-[#E3EAF2] bg-white px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-[12px] font-medium text-[#0C2454]">{entry.title}</div>
                    <div className="shrink-0 text-right text-[11px] text-[#7E91A8]">{entry.time}</div>
                  </div>
                  <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{entry.detail}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-[#D9E1EA] px-4 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-white">
            Tutup
          </button>
          {action === "pay" || action === "continue" ? (
            <button type="button" onClick={onClose} className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]">
              {action === "pay" ? "Lanjut Bayar" : billingType.actionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function CartView({ billingItems, policies }) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("all");
  const [selectedBillingId, setSelectedBillingId] = useState("");
  const [actionTarget, setActionTarget] = useState(null);
  const [viewMode, setViewMode] = useState("card");
  const [sortConfig, setSortConfig] = useState({ key: "status", direction: "asc" });
  const demoBillingItems = useMemo(() => buildPortalBillingItems({ billingItems, policies }), [billingItems, policies]);

  const actionItems = demoBillingItems.filter((item) => item.status === "Perlu Tindakan");
  const payableItems = demoBillingItems.filter((item) => item.status !== "Lunas" && item.status !== "Perlu Tindakan");
  const paidItems = demoBillingItems.filter((item) => item.status === "Lunas");
  const statusFilters = [
    { key: "all", label: `Semua (${demoBillingItems.length})` },
    { key: "action", label: `Perlu Tindakan (${actionItems.length})` },
    { key: "open", label: `Belum Dibayar (${payableItems.length})` },
    { key: "settled", label: `Sudah Dibayar (${paidItems.length})` },
  ];

  const filteredBillingItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return demoBillingItems.filter((item) => {
      const policy = findPolicy(policies, item.policyId);
      const filterMatch = activeFilter === "all"
        || (activeFilter === "action" ? item.status === "Perlu Tindakan" : false)
        || (activeFilter === "open" ? item.status !== "Lunas" && item.status !== "Perlu Tindakan" : false)
        || (activeFilter === "settled" ? item.status === "Lunas" : false);
      const categoryMatch = activeCategoryFilter === "all" || policyCategory(policy) === activeCategoryFilter;
      const searchMatch = !keyword || [item.id, item.title, item.status, item.method, policy.product, policy.policyNumber].some((field) => String(field).toLowerCase().includes(keyword));
      return filterMatch && categoryMatch && searchMatch;
    });
  }, [activeCategoryFilter, activeFilter, demoBillingItems, policies, search]);

  const billingRows = useMemo(() => filteredBillingItems.map((item) => ({ item, policy: findPolicy(policies, item.policyId) })), [filteredBillingItems, policies]);
  const sortedBillingRows = useMemo(() => sortRowsByColumn(billingRows, sortConfig, CART_SORT_ACCESSORS), [billingRows, sortConfig]);
  const handleSort = (key) => setSortConfig((current) => buildNextSortConfig(current, key));

  return (
    <div className="space-y-3">
      <PageIntro
        title="Keranjang"
        description="Selesaikan tagihan dan tindak lanjut transaksi polis anda."
      />

      <WorkPanel>
        <Toolbar
          search={search}
          setSearch={setSearch}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
          filters={statusFilters}
          placeholder="Cari invoice, polis, produk, atau metode"
        />
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <PolicyCategoryFilters activeCategory={activeCategoryFilter} onChange={setActiveCategoryFilter} className="flex flex-wrap gap-2" />
          <div className="flex justify-start lg:justify-end">
            <PortalListViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </WorkPanel>

      <WorkPanel>
        {viewMode === "table" ? (
          <BillingTable
            rows={sortedBillingRows}
            sortConfig={sortConfig}
            onSort={handleSort}
            expandedId={selectedBillingId}
            onToggle={(id) => setSelectedBillingId(selectedBillingId === id ? "" : id)}
            onOpenAction={(action, selectedItem, selectedPolicy) => setActionTarget({ action, item: selectedItem, policy: selectedPolicy })}
          />
        ) : (
          <div className="space-y-2">
            {sortedBillingRows.length ? (
              sortedBillingRows.map(({ item, policy }) => {
              return (
                <BillingCard
                  key={item.id}
                  item={item}
                  policy={policy}
                  expanded={selectedBillingId === item.id}
                  onToggle={() => setSelectedBillingId(selectedBillingId === item.id ? "" : item.id)}
                  onOpenAction={(action, selectedItem, selectedPolicy) => setActionTarget({ action, item: selectedItem, policy: selectedPolicy })}
                />
              );
            })
            ) : (
              <div className="rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
                <div className="text-[13px] font-normal text-[#0C2454]">Tidak ada tagihan yang cocok dengan filter ini.</div>
                <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau cari dengan nomor invoice/polis lain.</div>
              </div>
            )}
          </div>
        )}
      </WorkPanel>

      <BillingActionModal target={actionTarget} onClose={() => setActionTarget(null)} />
    </div>
  );
}
