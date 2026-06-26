import React, { useMemo, useState } from "react";
import { ChevronDown, CreditCard, FileText, History } from "lucide-react";
import { buildNextSortConfig, cls, findPolicy, formatRupiah, policyCategory, sortRowsByColumn } from "../portalUtils.js";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";
import { PageIntro, PortalListViewToggle, PortalSortableHeader, Toolbar, WorkPanel } from "../components/portalComponents.jsx";

const CART_TABLE_COLUMNS = [
  { label: "Status", key: "status" },
  { label: "Judul", key: "title" },
  { label: "Produk", key: "product" },
  { label: "Nomor", key: "id" },
  { label: "Jatuh Tempo", key: "dueDate" },
  { label: "Jumlah/Tagihan", key: "amount" },
  { label: "Metode/Tahap", key: "method" },
  { label: "Aksi", key: "actions", sortable: false },
];

const CART_SORT_ACCESSORS = {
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
      <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{value}</div>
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

  return (
    <article className="overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)]">
      <button type="button" onClick={onToggle} className="block w-full cursor-pointer px-4 py-4 text-left transition-colors duration-200 hover:bg-[#F8FAFC]">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_32px] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">Keranjang</div>
              <div className="shrink-0 text-[12px] leading-5 text-[#304B68]">{paid ? "Sudah Dibayar" : item.status}</div>
            </div>
            <div className="text-[13px] font-normal leading-5 text-[#0C2454]">{item.title}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{policy.product}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 text-[#304B68]">{item.id} - {policy.policyNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
            <BillingSummaryTile label="Jatuh Tempo" value={item.dueDate} />
            <BillingSummaryTile label={actionNeeded ? "Tagihan" : "Jumlah"} value={actionNeeded ? "Belum ada tagihan" : `Rp ${formatRupiah(item.amount)}`} />
            <div className="col-span-2 lg:col-span-1">
              <BillingSummaryTile label={actionNeeded ? "Tahap" : "Metode"} value={item.method || "-"} />
            </div>
          </div>

          <div className="hidden justify-self-end lg:block">
            <ChevronDown className={cls("h-5 w-5 text-[#5F7A99] transition", expanded ? "rotate-180" : "")} />
          </div>
        </div>
      </button>

      {expanded ? (
        <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
          <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
            <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Tagihan</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <BillingActionButton icon={paid || actionNeeded ? FileText : CreditCard} variant="primary" onClick={() => onOpenAction(paid ? "invoice" : actionNeeded ? "continue" : "pay", item, policy)}>
                {paid ? "Lihat Bukti Bayar" : actionNeeded ? "Lanjutkan" : "Bayar Tagihan"}
              </BillingActionButton>
              <BillingActionButton icon={FileText} onClick={() => onOpenAction("detail", item, policy)}>
                Detail Tagihan
              </BillingActionButton>
              <BillingActionButton icon={FileText} onClick={() => onOpenAction("invoice", item, policy)}>
                Lihat Invoice
              </BillingActionButton>
              <BillingActionButton icon={History} onClick={() => onOpenAction("history", item, policy)}>
                Lihat Riwayat
              </BillingActionButton>
            </div>
            <div className="mt-3 rounded-xl bg-[#FBFCFE] px-3 py-2 ring-1 ring-[#EEF2F6]">
              <div className="mb-2 text-[10px] font-normal uppercase tracking-[0.14em] text-[#9AAAC0]">Catatan</div>
              <div className="text-[12px] font-normal leading-5 text-[#304B68]">{item.helper || "Tagihan mengikuti data polis dan invoice terkait."}</div>
            </div>
          </div>
        </div>
      ) : null}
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
              return (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{paid ? "Sudah Dibayar" : item.status}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{item.title}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{policy.product}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{item.id}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{item.dueDate}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{actionNeeded ? "Belum ada tagihan" : `Rp ${formatRupiah(item.amount)}`}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{item.method || "-"}</td>
                  <td className="whitespace-nowrap px-4 py-4 align-top">
                    <button type="button" onClick={() => onToggle(item.id)} className="inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]" aria-expanded={expandedId === item.id}>
                      Aksi
                      <ChevronDown className={cls("h-3.5 w-3.5 transition", expandedId === item.id ? "rotate-180" : "")} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {expandedId ? (() => {
        const selected = rows.find(({ item }) => item.id === expandedId);
        if (!selected) return null;
        const { item, policy } = selected;
        const paid = item.status === "Lunas";
        const actionNeeded = item.status === "Perlu Tindakan";
        return (
          <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
            <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
              <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Tagihan</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <BillingActionButton icon={paid || actionNeeded ? FileText : CreditCard} variant="primary" onClick={() => onOpenAction(paid ? "invoice" : actionNeeded ? "continue" : "pay", item, policy)}>
                  {paid ? "Lihat Bukti Bayar" : actionNeeded ? "Lanjutkan" : "Bayar Tagihan"}
                </BillingActionButton>
                <BillingActionButton icon={FileText} onClick={() => onOpenAction("detail", item, policy)}>Detail Tagihan</BillingActionButton>
                <BillingActionButton icon={FileText} onClick={() => onOpenAction("invoice", item, policy)}>Lihat Invoice</BillingActionButton>
                <BillingActionButton icon={History} onClick={() => onOpenAction("history", item, policy)}>Lihat Riwayat</BillingActionButton>
              </div>
            </div>
          </div>
        );
      })() : null}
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
  const title = action === "pay" ? "Bayar Tagihan" : action === "continue" ? "Lanjutkan Tindakan" : action === "invoice" ? "Invoice" : action === "history" ? "Riwayat Tagihan" : "Detail Tagihan";
  const description = action === "pay"
    ? "Lanjutkan pembayaran untuk tagihan aktif ini. Setelah pembayaran berhasil, status akan tercatat pada transaksi polis."
    : action === "continue"
      ? (item.helper || "Lengkapi tindakan ini agar proses polis bisa dilanjutkan.")
    : action === "invoice"
      ? "Invoice tagihan dapat digunakan sebagai referensi pembayaran dan arsip transaksi."
      : action === "history"
        ? "Riwayat ini menunjukkan perubahan status tagihan dan keterkaitannya dengan polis."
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
            <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#7E91A8]">{actionNeeded ? "Status Tindakan" : "Total Tagihan"}</div>
            <div className="mt-1 text-[20px] font-normal leading-none text-[#0C2454]">{actionNeeded ? item.status : `Rp ${formatRupiah(item.amount)}`}</div>
            <div className="mt-2 text-[12px] font-normal leading-5 text-[#5F7A99]">{description}</div>
          </div>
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
            Batal
          </button>
          <button type="button" onClick={onClose} className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]">
            Mengerti
          </button>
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

  const demoBillingItems = useMemo(() => {
    const primaryPolicy = policies[0];
    const vehiclePolicy = policies[1] || primaryPolicy;
    const travelPolicy = policies[2] || primaryPolicy;
    const renewalPolicy = policies.find((policy) => policy.id === "policy-renewal") || vehiclePolicy;
    const printPolicy = policies.find((policy) => policy.id === "policy-print-confirm") || primaryPolicy;
    const changePolicy = policies.find((policy) => policy.id === "policy-change-docs") || primaryPolicy;
    const cancelPolicy = policies.find((policy) => policy.id === "policy-cancel-draft") || primaryPolicy;

    if (!primaryPolicy) return billingItems;

    return [
      {
        id: "ACT-DEMO-0001",
        policyId: renewalPolicy.id,
        title: "Review data perpanjangan polis",
        status: "Perlu Tindakan",
        amount: 0,
        dueDate: "Sebelum tagihan dibuat",
        method: "Review data",
        actionType: "renewal-review",
        helper:
          "Tinjau data polis dan objek pertanggungan sebelum perpanjangan dibuat menjadi tagihan.",
      },
      {
        id: "ACT-DEMO-0002",
        policyId: printPolicy.id,
        title: "Konfirmasi alamat cetak polis",
        status: "Perlu Tindakan",
        amount: 0,
        dueDate: "Sebelum invoice dibuat",
        method: "Konfirmasi alamat",
        actionType: "print-address",
        helper:
          "Konfirmasi alamat pengiriman sebelum biaya cetak polis fisik dibuat menjadi invoice.",
      },
      {
        id: "ACT-DEMO-0003",
        policyId: changePolicy.id,
        title: "Lengkapi data perubahan polis",
        status: "Perlu Tindakan",
        amount: 0,
        dueDate: "Sebelum proses perubahan",
        method: "Lengkapi data",
        actionType: "endorsement-data",
        helper:
          "Tambahkan data perubahan yang masih kurang agar permintaan ubah polis bisa diproses.",
      },
      {
        id: "ACT-DEMO-0004",
        policyId: cancelPolicy.id,
        title: "Konfirmasi pembatalan polis",
        status: "Perlu Tindakan",
        amount: 0,
        dueDate: "Sebelum permintaan dikirim",
        method: "Konfirmasi pembatalan",
        actionType: "cancel-confirmation",
        helper:
          "Konfirmasi alasan pembatalan sebelum permintaan dikirim ke tim layanan.",
      },
      {
        id: "INV-DEMO-0001",
        policyId: primaryPolicy.id,
        title: "Tagihan cetak polis fisik",
        status: "Menunggu Pembayaran",
        amount: 30000,
        dueDate: "24 Jun 2026",
        method: "Virtual Account",
        helper:
          "Biaya cetak polis fisik Rp30.000 sudah termasuk cetak dan pengiriman ke alamat yang dikonfirmasi user.",
      },
      {
        id: "INV-DEMO-0002",
        policyId: vehiclePolicy.id,
        title: "Perpanjangan polis kendaraan",
        status: "Menunggu Pembayaran",
        amount: 3520000,
        dueDate: "28 Jun 2026",
        method: "Transfer Bank",
        helper:
          "Contoh tagihan perpanjangan yang masih menunggu pembayaran dari customer.",
      },
      {
        id: "INV-DEMO-0003",
        policyId: travelPolicy.id,
        title: "Invoice perubahan polis",
        status: "Lunas",
        amount: 150000,
        dueDate: "10 Jun 2026",
        method: "Virtual Account",
        helper:
          "Contoh biaya administrasi perubahan polis yang sudah tercatat pembayarannya.",
      },
      ...billingItems,
    ];
  }, [billingItems, policies]);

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
        description="Lihat tagihan aktif, invoice, metode pembayaran, dan catatan transaksi polis."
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
