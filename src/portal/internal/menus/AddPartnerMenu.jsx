import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Bike,
  Car,
  ChevronDown,
  CreditCard,
  Eye,
  GraduationCap,
  History,
  Pencil,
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
import { InternalListPageIntro, ListFilterPanel, ListPaginationFooter, StatusPill, TableActionButton } from "../internalListComponents.jsx";
import { INTERNAL_LIST_TABLE_STYLES, buildStatusFilters, partnerStatusGroup } from "../internalListSemantics.js";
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
    policyNo: "P-MOMO-2026-001",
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
    policyNo: "PKS-TRIP-2026-014",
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
    policyNo: "P-MOMO-2026-001",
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
    policyNo: "P-GKP-2026-002",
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
    policyNo: "PKS-EDU-2026-003",
    pksNo: "PKS-EDU-2026-003",
    channel: "CSV Upload",
    status: "Aktif",
    period: "01-06-2026 - 31-05-2027",
    updatedAt: "22 Mei 2026",
    pic: "RO Edu Protect",
  },
];

const PRODUCT_PICKER_TITLES = ["Life Guard", "Trip Guard", "Edu Protect", "Travel Safe"];
const ALL_FILTER_LABEL = "Semua";
const PRODUCT_TEMPLATE_META = {
  "Life Guard": { icon: Shield, code: "705", template: "Polis Induk Kecelakaan Diri" },
  "Trip Guard": { icon: Route, code: "728", template: "Paket Perjalanan" },
  "Edu Protect": { icon: GraduationCap, code: "705", template: "Paket Pendidikan" },
  "Travel Safe": { icon: Plane, code: "794", template: "Paket Travel" },
};
const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];

function productByTitle(title) {
  return PRODUCTS.find((product) => product.title === title) || { title, category: "Personal", desc: "Konfigurasi produk rekanan.", image: "" };
}

function productSlug(title) {
  return String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function productTitleFromSlug(slug) {
  return PRODUCT_PICKER_TITLES.find((title) => productSlug(title) === slug) || "";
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
      time: row.updatedAt,
      detail: `Periode kerja sama ${row.period}. Polis induk yang terhubung: ${row.policyNo}.`,
    },
  ];
}

function RekananHistoryModal({ row, onClose }) {
  if (!row) return null;
  const historyItems = buildRekananHistory(row);
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[560px] overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E7EDF4] px-4 py-3">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-[#041E42]">Riwayat Rekanan</div>
            <div className="mt-1 truncate text-[12px] text-[#5F7A99]">{row.partnerName} - {row.product}</div>
          </div>
          <button type="button" onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]" aria-label="Tutup riwayat rekanan">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2 bg-[#FBFCFE] p-4">
          {historyItems.map((entry) => (
            <div key={entry.title} className="rounded-lg border border-[#D9E1EA] bg-white px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="text-[12px] font-medium text-[#041E42]">{entry.title}</div>
                <div className="shrink-0 text-right text-[11px] text-[#7E91A8]">{entry.time}</div>
              </div>
              <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{entry.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AddPartnerMenu() {
  const [modalOpen, setModalOpen] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [partnerRows, setPartnerRows] = useState(REKANAN_ROWS);
  const [workflowStatusOverrides, setWorkflowStatusOverrides] = useState({});
  const [renewalWorkflowStatusOverrides, setRenewalWorkflowStatusOverrides] = useState({});
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState(ALL_FILTER_LABEL);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState(ALL_FILTER_LABEL);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [configParams, setConfigParams] = useState(() => {
    replaceLegacyConfigUrl();
    return readConfigParams();
  });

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
        return { ...row, workflowStatus, renewalWorkflowStatus: renewalWorkflowStatusOverrides[row.id], status: listStatusFromWorkflowStatus(workflowStatus) };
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
    const searchable = [row.partnerName, row.partnerCode, row.product, row.policyNo, row.pksNo, row.channel, row.period, row.pic].join(" ").toLowerCase();
    return matchesStatus && matchesCategory && (!keyword || searchable.includes(keyword));
  });
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const visibleRows = filteredRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const pickerProducts = PRODUCT_PICKER_TITLES.map((title) => {
    const product = productByTitle(title);
    return { ...product, pickerTitle: title, meta: PRODUCT_TEMPLATE_META[title] || { icon: Shield, code: "", template: "Template Rekanan" } };
  });
  const pickerCategories = [ALL_FILTER_LABEL, ...Array.from(new Set(pickerProducts.map((product) => product.category).filter(Boolean)))];
  const filteredPickerProducts = pickerProducts.filter((product) => {
    const keyword = productSearch.trim().toLowerCase();
    const matchesCategory = productCategory === ALL_FILTER_LABEL || product.category === productCategory;
    const searchable = [product.title, product.category, product.desc, product.meta.code, product.meta.template].join(" ").toLowerCase();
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
        description="Daftar rekanan yang dikonfigurasi oleh akun ini, termasuk status persetujuan, polis induk, dan periode kerja samanya."
        action={
          <button type="button" onClick={openCreatePicker} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition hover:bg-[#003F65]">
            + Tambah Rekanan
          </button>
        }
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
      />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
          <div className="overflow-auto">
            <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[940px]")}>
              <thead className={INTERNAL_LIST_TABLE_STYLES.head}>
                <tr>{["Nama Rekanan", "Produk", "Polis Induk", "Status", "Periode", "Aksi"].map((item) => <th key={item} className={INTERNAL_LIST_TABLE_STYLES.headCell}>{item}</th>)}</tr>
              </thead>
              <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
              {visibleRows.map((row) => (
                <tr key={row.id} className={INTERNAL_LIST_TABLE_STYLES.row}>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><div className={INTERNAL_LIST_TABLE_STYLES.primaryText}>{row.partnerName}</div><div className="mt-1 text-[11px] text-[#5F7A99]">{row.partnerCode}</div></td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.product}</td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.policyNo}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill>{row.status}</StatusPill></td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <div className={INTERNAL_LIST_TABLE_STYLES.primaryText}>{row.period}</div>
                    <div className="mt-1 text-[11px] text-[#65759B]">Update {row.updatedAt}</div>
                  </td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "relative")}>
                    <TableActionButton onClick={() => setOpenActionId((current) => (current === row.id ? null : row.id))}>
                      Kelola
                      <ChevronDown className="h-3.5 w-3.5" />
                    </TableActionButton>
                    {openActionId === row.id ? (
                      <div role="menu" className="absolute right-4 top-12 z-20 w-48 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white py-1 shadow-xl">
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { view: "detail" })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]"><Eye className="h-3.5 w-3.5" />Lihat Detail</button>
                        <button type="button" role="menuitem" onClick={() => { setHistoryTarget(row); setOpenActionId(null); }} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]"><History className="h-3.5 w-3.5" />Lihat Riwayat</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]"><Pencil className="h-3.5 w-3.5" />Edit Rekanan</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { renew: true })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]"><RefreshCw className="h-3.5 w-3.5" />Perpanjang</button>
                        <button type="button" role="menuitem" onClick={() => toggleRowStatus(row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#B42318] hover:bg-[#FFF5F5]"><Power className="h-3.5 w-3.5" />{row.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!filteredRows.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[13px] font-semibold text-[#65759B]">
                    Tidak ada rekanan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        </div>
        <ListPaginationFooter page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS} totalItems={filteredRows.length} totalPages={totalPages} onPageChange={setPage} onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }} />
      </section>

      <RekananHistoryModal row={historyTarget} onClose={() => setHistoryTarget(null)} />

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#061B49]/40 p-3 md:place-items-center">
          <button type="button" aria-label="Tutup pilih produk" onClick={() => setModalOpen(false)} className="absolute inset-0" />
          <div className="relative max-h-[calc(100vh-48px)] w-full max-w-[760px] overflow-hidden rounded-xl border border-[#DCE5F2] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6EDF7] px-4 py-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[15px] font-bold text-[#061B49]"><BadgeCheck className="h-4 w-4 text-[#005FD7]" />Pilih Produk Rekanan</div>
                <div className="mt-1 text-[12px] font-semibold text-[#65759B]">Pilih produk yang akan dikonfigurasi untuk rekanan ini. {PRODUCT_PICKER_TITLES.length} produk tersedia.</div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#DCE5F2] bg-white text-[#526488] hover:bg-[#F3F8FF]" aria-label="Tutup pilih produk"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid max-h-[520px] gap-3 overflow-auto bg-[#F8FBFF] p-3">
              <label className="flex h-10 items-center gap-2 rounded-lg border border-[#DCE5F2] bg-white px-3 transition focus-within:border-[#005FD7] focus-within:ring-2 focus-within:ring-blue-100">
                <Search className="h-4 w-4 shrink-0 text-[#5F7A99]" aria-hidden="true" />
                <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Cari produk" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[13px] font-semibold text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
              </label>
              <div className="flex flex-wrap gap-2">
                {pickerCategories.map((item) => (
                  <button key={item} type="button" onClick={() => setProductCategory(item)} className={cls("h-8 rounded-full border px-3 text-[11px] font-bold transition", productCategory === item ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#DCE5F2] bg-white text-[#304B68] hover:bg-[#EEF5FA]")}>
                    {item}
                  </button>
                ))}
              </div>
              {filteredPickerProducts.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredPickerProducts.map((product) => {
                const ProductIcon = product.meta.icon;
                return (
                    <button key={product.pickerTitle} type="button" onClick={() => openConfigPage(product.pickerTitle)} className="group grid min-h-[150px] gap-3 rounded-xl border border-[#DCE5F2] bg-white p-3 text-left transition hover:border-[#005FD7] hover:shadow-[0_10px_24px_rgba(0,95,215,0.12)]">
                      <span className="flex items-start gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF5FF] text-[#005FD7] transition group-hover:bg-[#005FD7] group-hover:text-white">
                        <ProductIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-black text-[#061B49]">{product.title}</span>
                        <span className="mt-1 inline-flex rounded-full bg-[#EEF5FA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#004B78]">{product.category}</span>
                      </span>
                    </span>
                    <span className="text-[12px] font-medium leading-5 text-[#5F7A99]">{product.desc || "Konfigurasi produk rekanan."}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      {product.meta.code ? <span className="rounded-md border border-[#DCE5F2] bg-[#F8FBFF] px-2 py-1 text-[10px] font-black text-[#526488]">COB {product.meta.code}</span> : null}
                      <span className="rounded-md bg-[#F3F8FF] px-2 py-1 text-[10px] font-black text-[#005FD7] transition group-hover:bg-[#005FD7] group-hover:text-white">{product.meta.template}</span>
                    </span>
                  </button>
                );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#DCE5F2] bg-white px-4 py-8 text-center">
                  <div className="text-sm font-bold text-[#061B49]">Produk tidak ditemukan.</div>
                  <div className="mt-1 text-[12px] font-medium text-[#65759B]">Coba kata kunci atau kategori lain.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
