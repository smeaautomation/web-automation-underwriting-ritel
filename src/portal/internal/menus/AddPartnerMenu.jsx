import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Car,
  ChevronDown,
  CreditCard,
  Eye,
  GraduationCap,
  Pencil,
  Plane,
  Power,
  RefreshCw,
  Route,
  Search,
  Shield,
  User,
  X,
  Settings,
} from "lucide-react";

import { PRODUCTS } from "../menuData.js";
import { PageIntro, WorkPanel } from "../menuShared.jsx";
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
  if (label === "Motor") return Settings;
  if (label === "Personal") return User;
  if (label === "Lainnya") return CreditCard;
  return CreditCard;
}

function isVehicleCategory(category) {
  return category === "Mobil" || category === "Motor";
}

function rekananStatusClass(status) {
  if (status === "Aktif") return "border-emerald-100 bg-emerald-50 text-emerald-700";
  if (status === "Checker") return "border-amber-100 bg-amber-50 text-amber-700";
  if (status === "Approver") return "border-blue-100 bg-blue-50 text-blue-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

export default function AddPartnerMenu() {
  const [modalOpen, setModalOpen] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [partnerRows, setPartnerRows] = useState(REKANAN_ROWS);
  const [workflowStatusOverrides, setWorkflowStatusOverrides] = useState({});
  const [renewalWorkflowStatusOverrides, setRenewalWorkflowStatusOverrides] = useState({});
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(ALL_FILTER_LABEL);
  const [category, setCategory] = useState(ALL_FILTER_LABEL);
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState(ALL_FILTER_LABEL);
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
  const statusFilters = [
    { label: ALL_FILTER_LABEL, count: rows.length },
    { label: "Draf", count: rows.filter((row) => row.status === "Draf").length },
    { label: "Checker", count: rows.filter((row) => row.status === "Checker").length },
    { label: "Approver", count: rows.filter((row) => row.status === "Approver").length },
    { label: "Aktif", count: rows.filter((row) => row.status === "Aktif").length },
  ];
  const categoryFilters = [
    { label: ALL_FILTER_LABEL, icon: categoryIcon(ALL_FILTER_LABEL) },
    { label: "Properti", icon: categoryIcon("Properti") },
    { label: "Mobil", icon: categoryIcon("Mobil") },
    { label: "Motor", icon: categoryIcon("Motor") },
    { label: "Personal", icon: categoryIcon("Personal") },
    { label: "Lainnya", icon: categoryIcon("Lainnya") },
  ];
  const filteredRows = rows.filter((row) => {
    const keyword = search.trim().toLowerCase();
    const matchesStatus = status === ALL_FILTER_LABEL || row.status === status;
    const matchesCategory = category === ALL_FILTER_LABEL || row.category === category || (isVehicleCategory(category) && row.category === "Kendaraan");
    const searchable = [row.partnerName, row.partnerCode, row.product, row.policyNo, row.pksNo, row.channel, row.period, row.pic].join(" ").toLowerCase();
    return matchesStatus && matchesCategory && (!keyword || searchable.includes(keyword));
  });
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
      <PageIntro
        title="Rekanan"
        description="Kelola pengaturan realisasi polis induk Rekanan."
        action={
          <button type="button" onClick={openCreatePicker} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#F2A62A] px-4 text-[12px] font-black text-white transition hover:bg-[#DF9620]">
            + Tambah Rekanan
          </button>
        }
      />

      <WorkPanel>
        <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {statusFilters.map((item) => (
                  <button key={item.label} type="button" onClick={() => setStatus(item.label)} className={cls("inline-flex h-10 items-center rounded-full border px-4 text-[12px] font-black transition", status === item.label ? "border-[#004B78] bg-[#004B78] text-white shadow-[0_6px_14px_rgba(0,75,120,0.18)]" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#EEF5FA]")}>{item.label} ({item.count})</button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {categoryFilters.map((item) => (
                  <button key={item.label} type="button" onClick={() => setCategory(item.label)} className={cls("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12px] font-black transition", category === item.label ? "border-[#004B78] bg-[#004B78] text-white shadow-[0_6px_14px_rgba(0,75,120,0.18)]" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#EEF5FA]")}>
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 transition focus-within:border-[#005BAC] focus-within:ring-2 focus-within:ring-blue-100 lg:w-[360px]">
              <Search className="h-4 w-4 shrink-0 text-[#5F7A99]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari rekanan, produk, polis induk, PKS" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-semibold text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
            </label>
          </div>
        </div>
      </WorkPanel>

      <WorkPanel>
        <section className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
          <div className="overflow-auto">
            <table className="w-full min-w-[940px] text-left text-[12px]">
              <thead className="border-b border-[#D9E1EA] bg-[#EEF5FA] text-[11px] font-bold text-[#004B78]">
                <tr>{["Nama Rekanan", "Produk", "Polis Induk", "Status", "Periode", "Aksi"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  <td className="whitespace-nowrap px-4 py-4 font-bold">{row.partnerName}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold">{row.product}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold">{row.policyNo}</td>
                  <td className="whitespace-nowrap px-4 py-4"><span className={cls("inline-flex h-6 items-center rounded-md border px-3 text-[11px] font-bold", rekananStatusClass(row.status))}>{row.status}</span></td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <div className="font-medium">{row.period}</div>
                    <div className="mt-1 text-[11px] text-[#65759B]">Update {row.updatedAt}</div>
                  </td>
                  <td className="relative whitespace-nowrap px-4 py-4">
                    <button type="button" onClick={() => setOpenActionId((current) => (current === row.id ? null : row.id))} aria-expanded={openActionId === row.id} aria-haspopup="menu" aria-label={`Kelola rekanan ${row.partnerName} - ${row.product}`} className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] hover:bg-[#EEF5FA]">
                      Kelola
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {openActionId === row.id ? (
                      <div role="menu" className="absolute right-4 top-12 z-20 w-48 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white py-1 shadow-xl">
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { view: "detail" })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]"><Eye className="h-3.5 w-3.5" />Lihat Detail</button>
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
        <div className="flex flex-col gap-3 border-t border-[#E7EDF4] px-4 py-3 text-[12px] text-[#65759B] lg:flex-row lg:items-center lg:justify-between">
          <div>Menampilkan {filteredRows.length} dari {rows.length} konfigurasi rekanan</div>
          <div className="flex items-center gap-2">
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-lg border border-[#D9E1EA] bg-white px-3 font-bold text-[#A7B3C8]">Prev</button>
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-lg bg-[#004B78] px-3 font-bold text-white">1</button>
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-lg border border-[#D9E1EA] bg-white px-3 font-bold text-[#A7B3C8]">Next</button>
          </div>
        </div>
        </section>
      </WorkPanel>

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
