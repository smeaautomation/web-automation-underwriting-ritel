import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Bike,
  Car,
  ChevronRight,
  CreditCard,
  Eye,
  GraduationCap,
  History,
  Pencil,
  Plus,
  Plane,
  Power,
  RefreshCw,
  Route,
  Search,
  Shield,
  User,
  X,
} from "lucide-react";

import { PRODUCTS } from "../menuData.js";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, SortableColumnHeader } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildNextSortConfig, buildStatusFilters, defaultListViewMode, formatInternalDateText, partnerStatusGroup, sortRowsByColumn } from "../internalListSemantics.js";
import { cls } from "../menuUtils.js";
import RekananConfigPage from "./rekanan-config/RekananConfigPage.jsx";
import {
  canonicalRekananConfigUrlFromUrl,
  readRekananConfigRouteFromUrl,
  rekananConfigUrlFromUrl,
  rekananListUrlFromUrl,
} from "./rekananRoute.js";
import {
  buildSubmittedRekananRow,
  listStatusFromWorkflowStatus,
  workflowStatusFromListStatus,
} from "./rekananWorkflow.js";

const REKANAN_ROWS = [
  {
    id: "rkn-momo-lg",
    partnerName: "PT Momotrip Axia Indonesia",
    partnerCode: "MOMO",
    product: "Life Guard",
    category: "Personal",
    branch: "Digital Channel",
    policyNo: "204.705.100.26.00021/555/000",
    pksNo: "PKS-MOMO-2026-001",
    channel: "Partner Portal",
    status: "Aktif",
    period: "01-01-2026 - 31-12-2026",
    updatedAt: "18 Mei 2026",
    pic: "ROM Life Guard",
  },
  {
    id: "rkn-momo-trip",
    partnerName: "PT Momotrip Axia Indonesia",
    partnerCode: "MOMO",
    product: "Trip Guard",
    category: "Personal",
    branch: "Head Office",
    policyNo: "204.728.100.26.00014/555/000",
    pksNo: "PKS-TRIP-2026-014",
    channel: "Internal Assisted",
    status: "Checker",
    period: "10-04-2026 - 09-04-2027",
    updatedAt: "20 Mei 2026",
    pic: "ROM Trip Guard",
  },
  {
    id: "rkn-momo-travel",
    partnerName: "PT Momotrip Axia Indonesia",
    partnerCode: "MOMO",
    product: "Travel Safe",
    category: "Personal",
    branch: "Digital Channel",
    policyNo: "204.794.100.26.00011/555/000",
    pksNo: "PKS-MOMO-2026-001",
    channel: "Partner Portal",
    status: "Draf",
    period: "12-04-2026 - 11-04-2027",
    updatedAt: "21 Mei 2026",
    pic: "ROM Travel Safe",
  },
  {
    id: "rkn-gkp-travel",
    partnerName: "PT Global Kesehatan Prima",
    partnerCode: "GKP",
    product: "Travel Safe",
    category: "Personal",
    branch: "RO Yogyakarta",
    policyNo: "204.794.100.26.00012/555/000",
    pksNo: "PKS-GKP-2026-002",
    channel: "Partner Portal",
    status: "Approver",
    period: "14-06-2026 - 13-06-2027",
    updatedAt: "23 Mei 2026",
    pic: "ROM GKP",
  },
  {
    id: "rkn-edulink",
    partnerName: "PT Edukasi Link Nusantara",
    partnerCode: "EDU",
    product: "Edu Protect",
    category: "Personal",
    branch: "RO Bandung",
    policyNo: "204.705.100.26.00009/555/000",
    pksNo: "PKS-EDU-2026-003",
    channel: "CSV Upload",
    status: "Aktif",
    period: "01-06-2026 - 31-05-2027",
    updatedAt: "22 Mei 2026",
    pic: "RO Edu Protect",
  },
];

const PRODUCT_PICKER_TITLES = PRODUCTS.map((product) => product.title);
const ENABLED_REKANAN_PRODUCT_TITLES = ["Life Guard", "Trip Guard", "Edu Protect", "Travel Safe"];
const ALL_FILTER_LABEL = "Semua";
const PRODUCT_PICKER_CATEGORIES = [
  { key: ALL_FILTER_LABEL, label: ALL_FILTER_LABEL, icon: CreditCard },
  { key: "Properti", label: "Properti", icon: Building2 },
  { key: "Mobil", label: "Mobil", icon: Car },
  { key: "Motor", label: "Motor", icon: Bike },
  { key: "Personal", label: "Personal", icon: User },
  { key: "Lainnya", label: "Lainnya", icon: CreditCard },
];
const BRANCH_OPTIONS = ["Semua Cabang", "Digital Channel", "Head Office", "RO Bandung", "RO Jakarta", "RO Yogyakarta"];
const PRODUCT_TEMPLATE_META = {
  "Life Guard": { icon: Shield, code: "705", template: "Polis Induk Kecelakaan Diri" },
  "Trip Guard": { icon: Route, code: "728", template: "Paket Perjalanan" },
  "Edu Protect": { icon: GraduationCap, code: "705", template: "Paket Pendidikan" },
  "Travel Safe": { icon: Plane, code: "794", template: "Paket Travel" },
};
const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];
const REKANAN_TABLE_COLUMNS = [
  { label: "Nama Rekanan", key: "partnerName" },
  { label: "Produk", key: "product" },
  { label: "Polis Induk", key: "policyNo" },
  { label: "Status", key: "status" },
  { label: "Periode", key: "period" },
  { label: "Aksi", key: "actions", sortable: false },
];
const REKANAN_SORT_ACCESSORS = {
  partnerName: (row) => row.partnerName,
  product: (row) => row.product,
  policyNo: (row) => row.policyNo,
  status: (row) => row.status,
  period: (row) => row.periodLabel,
};

function productByTitle(title) {
  return PRODUCTS.find((product) => product.title === title) || { title, category: "Personal", desc: "Konfigurasi produk rekanan.", image: "" };
}

function productSlug(title) {
  return String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function productTitleFromSlug(slug) {
  return PRODUCT_PICKER_TITLES.find((title) => productSlug(title) === slug) || "";
}

function productPickerCategory(product) {
  if (product.category === "Harta Benda") return "Properti";
  if (/sepeda motor|motor/i.test(product.title)) return "Motor";
  if (/mobil/i.test(product.title)) return "Mobil";
  if (product.category === "Kecelakaan Diri") return "Personal";
  return "Lainnya";
}

function matchesProductPickerCategory(product, categoryKey) {
  return categoryKey === ALL_FILTER_LABEL || productPickerCategory(product) === categoryKey;
}

function readConfigParams() {
  return readRekananConfigRouteFromUrl(window.location.href);
}

function replaceLegacyConfigUrl() {
  const canonicalUrl = canonicalRekananConfigUrlFromUrl(window.location.href);
  if (!canonicalUrl || canonicalUrl.toString() === window.location.href) return;
  window.history.replaceState({}, "", canonicalUrl);
}

function categoryIcon(label) {
  if (label === "Properti") return Building2;
  if (label === "Mobil") return Car;
  if (label === "Motor") return Bike;
  if (label === "Personal") return User;
  if (label === "Lainnya") return CreditCard;
  return CreditCard;
}

function isVehicleCategory(category) {
  return category === "Mobil" || category === "Motor" || category === "Kendaraan";
}

function rowCategoryLabel(row) {
  if (row.category !== "Kendaraan") return row.category;
  return row.product?.includes("Motor") ? "Motor" : "Mobil";
}

function buildRekananHistory(row) {
  return [
    {
      title: "Konfigurasi Rekanan Dibuat",
      time: row.pksNo,
      detail: `${row.partnerName} dikonfigurasi untuk produk ${row.product} melalui ${row.channel}.`,
    },
    {
      title: "Status Alur Kerja",
      time: row.status,
      detail: `Data rekanan saat ini berada pada status ${row.status} dan ditangani oleh ${row.pic}.`,
    },
    {
      title: "Pembaruan Terakhir",
      time: row.updatedAtLabel,
      detail: `Periode kerja sama ${row.periodLabel}. Polis induk yang terhubung: ${row.policyNo}.`,
    },
  ];
}

function RekananHistoryModal({ row, onClose }) {
  if (!row) return null;
  const historyItems = buildRekananHistory(row);
  return (
    <ListHistoryModal
      open={Boolean(row)}
      title="Riwayat Rekanan"
      subtitle={`${row.partnerName} - ${row.product}`}
      items={historyItems}
      summary={`${row.policyNo} - ${row.periodLabel}`}
      badges={[
        { label: row.status, tone: "border-amber-200 bg-amber-50 text-amber-800" },
        { label: row.pic, tone: "border-[#D9E1EA] bg-white text-[#5F7A99]" },
      ]}
      ariaLabel="Tutup riwayat rekanan"
      onClose={onClose}
    />
  );
}

export default function AddPartnerMenu({ staffRole = "Maker" }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [openActionId, setOpenActionId] = useState(null);
  const [partnerRows, setPartnerRows] = useState(REKANAN_ROWS);
  const [workflowStatusOverrides, setWorkflowStatusOverrides] = useState({});
  const [renewalWorkflowStatusOverrides, setRenewalWorkflowStatusOverrides] = useState({});
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState(ALL_FILTER_LABEL);
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [viewMode, setViewMode] = useState(() => defaultListViewMode(window.innerWidth, window.matchMedia?.("(max-width: 767px)")?.matches));
  const [sortConfig, setSortConfig] = useState({ key: "partnerName", direction: "asc" });
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState(ALL_FILTER_LABEL);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [configParams, setConfigParams] = useState(() => {
    replaceLegacyConfigUrl();
    return readConfigParams();
  });
  const canSeeBranchFilter = roleView === "checker" || roleView === "approver";

  useEffect(() => {
    const handlePopState = () => {
      replaceLegacyConfigUrl();
      setConfigParams(readConfigParams());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const rows = useMemo(
    () =>
      partnerRows.map((row) => {
        const workflowStatus = workflowStatusOverrides[row.id] || row.workflowStatus || workflowStatusFromListStatus(row.status);
        return {
          ...row,
          workflowStatus,
          renewalWorkflowStatus: renewalWorkflowStatusOverrides[row.id],
          status: listStatusFromWorkflowStatus(workflowStatus),
          periodLabel: formatInternalDateText(row.period),
          updatedAtLabel: formatInternalDateText(row.updatedAt),
        };
      }),
    [partnerRows, renewalWorkflowStatusOverrides, workflowStatusOverrides],
  );
  const statusFilters = buildStatusFilters(rows, partnerStatusGroup);
  const categoryFilters = [
    { key: ALL_FILTER_LABEL, label: ALL_FILTER_LABEL, icon: categoryIcon(ALL_FILTER_LABEL) },
    { key: "Properti", label: "Properti", icon: categoryIcon("Properti") },
    { key: "Mobil", label: "Mobil", icon: categoryIcon("Mobil") },
    { key: "Motor", label: "Motor", icon: categoryIcon("Motor") },
    { key: "Personal", label: "Personal", icon: categoryIcon("Personal") },
    { key: "Lainnya", label: "Lainnya", icon: categoryIcon("Lainnya") },
  ];
  const filteredRows = rows.filter((row) => {
    const keyword = search.trim().toLowerCase();
    const matchesStatus = status === "all" || partnerStatusGroup(row) === status;
    const matchesCategory = category === ALL_FILTER_LABEL || rowCategoryLabel(row) === category || (isVehicleCategory(category) && row.category === "Kendaraan" && rowCategoryLabel(row) === category);
    const matchesBranch = !canSeeBranchFilter || branchFilter === "Semua Cabang" || row.branch === branchFilter;
    const searchable = [row.partnerName, row.partnerCode, row.product, row.policyNo, row.pksNo, row.branch, row.channel, row.period, row.pic].join(" ").toLowerCase();
    return matchesStatus && matchesCategory && matchesBranch && (!keyword || searchable.includes(keyword));
  });
  const sortedRows = sortRowsByColumn(filteredRows, sortConfig, REKANAN_SORT_ACCESSORS);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
  const visibleRows = sortedRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const pickerProducts = PRODUCT_PICKER_TITLES.map((title) => {
    const product = productByTitle(title);
    return {
      ...product,
      pickerTitle: title,
      pickerCategory: productPickerCategory(product),
      disabled: !ENABLED_REKANAN_PRODUCT_TITLES.includes(title),
      meta: PRODUCT_TEMPLATE_META[title] || { icon: categoryIcon(productPickerCategory(product)), code: "", template: "Template Rekanan" },
    };
  });
  const filteredPickerProducts = pickerProducts.filter((product) => {
    const keyword = productSearch.trim().toLowerCase();
    const matchesCategory = matchesProductPickerCategory(product, productCategory);
    const searchable = [product.title, product.category, product.pickerCategory, product.desc].join(" ").toLowerCase();
    return matchesCategory && (!keyword || searchable.includes(keyword));
  });

  function openCreatePicker() {
    setProductSearch("");
    setProductCategory(ALL_FILTER_LABEL);
    setModalOpen(true);
  }

  function openConfigPage(productTitle, row = null, { renew = false, view = "" } = {}) {
    const slug = productSlug(productTitle);
    const url = rekananConfigUrlFromUrl(window.location.href, {
      slug,
      rowId: row?.id || "",
      renew,
      view,
    });
    window.history.pushState({}, "", url);
    setConfigParams({ slug, id: renew ? "" : row?.id || "", renewId: renew ? row?.id || "" : "", view });
    setModalOpen(false);
    setOpenActionId(null);
  }

  function toggleRowStatus(row) {
    setWorkflowStatusOverrides((current) => ({ ...current, [row.id]: row.status === "Aktif" ? "Draft" : "Active" }));
    setOpenActionId(null);
  }

  function handleSort(key) {
    setSortConfig((current) => buildNextSortConfig(current, key));
    setPage(1);
  }

  function rekananActions(row) {
    return [
      { label: "Lihat Rekanan", icon: Eye, onClick: () => openConfigPage(row.product, row, { view: "detail" }) },
      { label: "Lihat Riwayat", icon: History, onClick: () => setHistoryTarget(row) },
      { label: "Edit Rekanan", icon: Pencil, onClick: () => openConfigPage(row.product, row) },
      { label: "Perpanjang", icon: RefreshCw, onClick: () => openConfigPage(row.product, row, { renew: true }) },
      { label: row.status === "Aktif" ? "Nonaktifkan" : "Aktifkan", icon: Power, danger: true, onClick: () => toggleRowStatus(row) },
    ];
  }

  function updateRenewalWorkflowStatus(rowId, nextStatus) {
    if (!rowId) return;
    setRenewalWorkflowStatusOverrides((current) => ({ ...current, [rowId]: nextStatus }));
  }

  function persistConfigStatusChange({ row, isRenewal, nextStatus, submittedForm }) {
    if (isRenewal) {
      updateRenewalWorkflowStatus(row?.id, nextStatus);
      return;
    }

    const productTitle = row?.product || submittedForm?.product || productTitleFromSlug(configParams.slug);
    const product = productByTitle(productTitle);
    const nextRow = buildSubmittedRekananRow({
      existingRow: row,
      form: submittedForm,
      nextStatus,
      productCategory: product.category,
      productTitle,
    });

    setPartnerRows((current) => (row?.id ? current.map((item) => (item.id === row.id ? nextRow : item)) : [nextRow, ...current]));
    setWorkflowStatusOverrides((current) => ({ ...current, [nextRow.id]: nextStatus }));

    if (!row?.id) {
      const url = rekananConfigUrlFromUrl(window.location.href, {
        slug: configParams.slug,
        rowId: nextRow.id,
      });
      window.history.replaceState({}, "", url);
      setConfigParams((current) => ({ ...current, id: nextRow.id, renewId: "" }));
    }
  }

  function closeConfigPage() {
    const url = rekananListUrlFromUrl(window.location.href);
    window.history.pushState({}, "", url);
    setConfigParams({ slug: "", id: "", renewId: "", view: "" });
  }

  if (configParams.slug) {
    const selectedRow = rows.find((row) => row.id === configParams.id || row.id === configParams.renewId) || null;
    const isRenewal = Boolean(configParams.renewId);
    const configWorkflowStatus = isRenewal ? selectedRow?.renewalWorkflowStatus || "" : selectedRow?.workflowStatus || "";
    return <RekananConfigPage key={`${configParams.slug}:${configParams.id}:${configParams.renewId}:${configParams.view}:${configWorkflowStatus}`} productSlug={configParams.slug} row={selectedRow} renewal={isRenewal} detailOnly={configParams.view === "detail"} onStatusChange={(nextStatus, submittedForm) => persistConfigStatusChange({ row: selectedRow, isRenewal, nextStatus, submittedForm })} onBack={closeConfigPage} />;
  }

  return (
    <div className="space-y-4">
      <InternalListPageIntro
        title="Rekanan"
        description="Daftar rekanan yang dikonfigurasi oleh akun anda, termasuk status persetujuan, polis induk, dan periode kerja samanya."
        action={<InternalPageActions roleView={roleView} simulationKey="rekanan" onRoleChange={(role) => { setRoleView(role); setPage(1); }} />}
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={status}
        onStatusChange={(value) => { setStatus(value); setPage(1); }}
        categories={categoryFilters}
        activeCategory={category}
        onCategoryChange={(value) => { setCategory(value); setPage(1); }}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Cari rekanan"
        searchPlaceholder="Cari rekanan, produk, polis induk, PKS"
        utility={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {canSeeBranchFilter ? <BranchFilter value={branchFilter} onChange={(value) => { setBranchFilter(value); setPage(1); }} /> : null}
            <ListViewToggle viewMode={viewMode} onChange={setViewMode} />
          <button type="button" onClick={openCreatePicker} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-medium text-white transition hover:bg-[#003F65]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Rekanan
          </button>
          </div>
        }
      />

      <InternalTableShell>
        {viewMode === "table" ? (
          <RekananTable
            rows={visibleRows}
            sortConfig={sortConfig}
            onSort={handleSort}
            openActionId={openActionId}
            setOpenActionId={setOpenActionId}
            getActions={rekananActions}
          />
        ) : (
          <RekananCards
            rows={visibleRows}
            openActionId={openActionId}
            setOpenActionId={setOpenActionId}
            getActions={rekananActions}
          />
        )}
        <ListPaginationFooter page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS} totalItems={sortedRows.length} totalPages={totalPages} onPageChange={setPage} onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }} />
      </InternalTableShell>

      <RekananHistoryModal row={historyTarget} onClose={() => setHistoryTarget(null)} />

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
          <button type="button" aria-label="Tutup pilih produk" onClick={() => setModalOpen(false)} className="absolute inset-0" />
          <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="border-b border-[#E3EAF2] px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                    <BadgeCheck className="h-4 w-4 text-[#1B4F86]" />
                    Pilih Produk Rekanan
                  </div>
                  <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">Pilih produk yang akan dikonfigurasi untuk rekanan ini. {PRODUCT_PICKER_TITLES.length} produk tersedia.</div>
                </div>
                <button type="button" onClick={() => setModalOpen(false)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]" aria-label="Tutup pilih produk">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] p-3">
                <div className="grid gap-3">
                  <label className="flex h-11 items-center gap-2 rounded-xl border border-[#D9E1EA] bg-white px-3 transition focus-within:border-[#005FD7] focus-within:ring-2 focus-within:ring-blue-100">
                    <span className="sr-only">Cari produk rekanan</span>
                    <Search className="h-4 w-4 shrink-0 text-[#5F7A99]" aria-hidden="true" />
                    <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Cari produk" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[13px] leading-5 text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRODUCT_PICKER_CATEGORIES.map((item) => {
                      const Icon = item.icon;
                      const active = productCategory === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setProductCategory(item.key)}
                          className={cls(
                            "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[11px] font-semibold transition-colors duration-200",
                            active ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={2.2} />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  {filteredPickerProducts.length ? (
                    <div className="grid gap-2 md:grid-cols-2">
                      {filteredPickerProducts.map((product) => {
                        const ProductIcon = product.meta.icon;
                        return (
                          <button
                            key={product.pickerTitle}
                            type="button"
                            onClick={() => openConfigPage(product.pickerTitle)}
                            disabled={product.disabled}
                            className={cls(
                              "group flex min-h-[72px] items-center gap-3 rounded-xl border border-[#D9E1EA] bg-white px-4 py-3 text-left transition-colors duration-200",
                              product.disabled ? "cursor-not-allowed opacity-60" : "hover:border-[#BFD0E4] hover:bg-[#FCFDFE]",
                            )}
                          >
                            <span className={cls("grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-200", product.disabled ? "bg-[#F3F6FA] text-[#8FA3BA]" : "bg-[#EEF5FF] text-[#005FD7] group-hover:bg-[#E2EEFF]")}>
                              <ProductIcon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-medium leading-5 text-[#0C2454]">{product.title}</span>
                              <span className="mt-1 block truncate text-[11px] leading-4 text-[#5F7A99]">{product.pickerCategory}</span>
                            </span>
                            {product.disabled ? (
                              <span className="shrink-0 rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] px-2 py-1 text-[10px] font-medium text-[#5F7A99]">Belum tersedia</span>
                            ) : (
                              <span className="text-[#8FA3BA] transition-colors duration-200 group-hover:text-[#1B4F86]">
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-8 text-center">
                      <div className="text-[13px] font-semibold text-[#0C2454]">Produk tidak ditemukan.</div>
                      <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">Coba kata kunci atau kategori lain.</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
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

function RekananTable({ rows, sortConfig, onSort, openActionId, setOpenActionId, getActions }) {
  if (!rows.length) return <RekananEmptyState />;

  return (
    <div className="overflow-auto">
      <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1080px] table-fixed font-normal")}>
        <colgroup>
          <col className="w-[240px]" />
          <col className="w-[170px]" />
          <col className="w-[200px]" />
          <col className="w-[130px]" />
          <col className="w-[220px]" />
          <col className="w-[118px]" />
        </colgroup>
        <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
          <tr>
            {REKANAN_TABLE_COLUMNS.map((column) => (
              <th key={column.key} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>
                {column.sortable === false ? (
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
                <div className="text-[#041E42]">{row.partnerName}</div>
                <div className="mt-1 text-[11px] text-[#5F7A99]">{row.partnerCode}</div>
              </td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.product}</td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.policyNo}</td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.status}</td>
              <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                <div className="text-[#041E42]">{row.periodLabel}</div>
                <div className="mt-1 text-[11px] text-[#65759B]">Update {row.updatedAtLabel}</div>
              </td>
              <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "relative")}>
                <RowActionMenu
                  open={openActionId === row.id}
                  onOpenChange={(nextOpen) => setOpenActionId(nextOpen ? row.id : null)}
                  triggerClassName="!font-normal"
                  menuClassName="w-[230px] rounded-xl p-2"
                  actions={getActions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RekananCards({ rows, openActionId, setOpenActionId, getActions }) {
  if (!rows.length) return <RekananEmptyState />;

  return (
    <div className="space-y-2 p-3">
      {rows.map((row) => (
        <article key={row.id} className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)] transition-colors hover:border-[#BFD0E4]">
          <div className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="mb-2 text-[10px] font-normal uppercase tracking-[0.12em] text-[#8FA3BA]">Rekanan</div>
              <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.partnerName}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.product}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#304B68]">{row.policyNo}</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-4">
              <RekananMetaTile label="Status" value={row.status} />
              <RekananMetaTile label="Kode" value={row.partnerCode} />
              <RekananMetaTile label="Periode" value={row.periodLabel} />
              <RekananMetaTile label="Update" value={row.updatedAtLabel} />
            </div>

            <div className="relative w-full lg:w-auto lg:justify-self-end">
              <RowActionMenu
                open={openActionId === row.id}
                onOpenChange={(nextOpen) => setOpenActionId(nextOpen ? row.id : null)}
                className="w-full lg:w-auto"
                triggerClassName="h-11 w-full border-[#004B78] bg-[#004B78] !font-normal text-white hover:bg-[#003F65] lg:w-auto"
                menuClassName="left-0 right-0 w-auto rounded-xl p-2 lg:left-auto lg:right-0 lg:w-[230px]"
                actions={getActions(row)}
              />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function RekananMetaTile({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
      <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">{label}</div>
      <div className="mt-1 truncate text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{value}</div>
    </div>
  );
}

function RekananEmptyState() {
  return (
    <div className="m-3 rounded-xl border border-dashed border-[#D9E1EA] bg-[#FBFCFE] px-4 py-10 text-center">
      <div className="text-[13px] font-normal text-[#0C2454]">Tidak ada rekanan yang cocok dengan filter saat ini.</div>
      <div className="mt-1 text-[12px] font-normal text-[#65759B]">Coba ubah filter, kategori, atau kata kunci pencarian.</div>
    </div>
  );
}
