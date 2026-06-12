import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Car,
  ChevronDown,
  CreditCard,
  Eye,
  Pencil,
  Power,
  RefreshCw,
  Search,
  Shield,
  User,
  X,
  Settings,
} from "lucide-react";

import { PRODUCTS } from "../menuData.js";
import { cls } from "../menuUtils.js";
import RekananConfigPage from "./rekanan-config/RekananConfigPage.jsx";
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
  "Life Guard": { icon: Shield },
  "Trip Guard": { icon: User },
  "Edu Protect": { icon: BadgeCheck },
  "Travel Safe": { icon: Car },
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
  const params = new URLSearchParams(window.location.search);
  return { slug: params.get("ap_config") || "", id: params.get("ap_config_id") || "", renewId: params.get("ap_renew_id") || "", view: params.get("ap_view") || "" };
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
  const [configParams, setConfigParams] = useState(() => readConfigParams());

  useEffect(() => {
    const handlePopState = () => setConfigParams(readConfigParams());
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

  function openCreatePicker() {
    setModalOpen(true);
  }

  function openConfigPage(productTitle, row = null, { renew = false, view = "" } = {}) {
    const url = new URL(window.location.href);
    url.searchParams.set("ap_config", productSlug(productTitle));
    if (view) url.searchParams.set("ap_view", view);
    else url.searchParams.delete("ap_view");
    if (row?.id && renew) {
      url.searchParams.delete("ap_config_id");
      url.searchParams.set("ap_renew_id", row.id);
    } else if (row?.id) {
      url.searchParams.set("ap_config_id", row.id);
      url.searchParams.delete("ap_renew_id");
    } else {
      url.searchParams.delete("ap_config_id");
      url.searchParams.delete("ap_renew_id");
    }
    window.history.pushState({}, "", url);
    setConfigParams({ slug: productSlug(productTitle), id: renew ? "" : row?.id || "", renewId: renew ? row?.id || "" : "", view });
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
      const url = new URL(window.location.href);
      url.searchParams.set("ap_config_id", nextRow.id);
      url.searchParams.delete("ap_renew_id");
      window.history.replaceState({}, "", url);
      setConfigParams((current) => ({ ...current, id: nextRow.id, renewId: "" }));
    }
  }

  function closeConfigPage() {
    const url = new URL(window.location.href);
    url.searchParams.delete("ap_config");
    url.searchParams.delete("ap_config_id");
    url.searchParams.delete("ap_renew_id");
    url.searchParams.delete("ap_view");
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
    <div className="space-y-5 bg-[#F7FAFE] px-1 pb-4 text-[#0C2454] md:-mx-[22px] md:-my-5 md:px-8 md:py-6">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-[#6F7FA3]">
        <span>Internal Workspace</span>
        <span className="text-[#A7B3C8]">›</span>
        <span className="text-[#0057C8]">Rekanan</span>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[26px] font-bold leading-tight text-[#061B49]">Rekanan</h1>
          <p className="mt-1 text-[14px] leading-6 text-[#65759B]">Kelola pengaturan realisasi polis induk Rekanan.</p>
        </div>
        <button type="button" onClick={openCreatePicker} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#005FD7] px-5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(0,95,215,0.24)] hover:bg-[#0052BA]">
          + Tambah Rekanan
        </button>
      </div>

      <section className="rounded-lg border border-[#DCE5F2] bg-white p-5 shadow-[0_10px_28px_rgba(12,36,84,0.06)]">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((item) => (
                <button key={item.label} type="button" onClick={() => setStatus(item.label)} className={cls("inline-flex h-10 items-center rounded-lg border px-4 text-[12px] font-bold transition", status === item.label ? "border-[#005FD7] bg-[#005FD7] text-white shadow-[0_6px_16px_rgba(0,95,215,0.18)]" : "border-[#D7E0ED] bg-white text-[#0C2454] hover:bg-[#F3F8FF]")}>{item.label} ({item.count})</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {categoryFilters.map((item) => (
                <button key={item.label} type="button" onClick={() => setCategory(item.label)} className={cls("inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-[12px] font-bold transition", category === item.label ? "border-[#005FD7] bg-[#005FD7] text-white shadow-[0_6px_16px_rgba(0,95,215,0.18)]" : "border-[#D7E0ED] bg-white text-[#0C2454] hover:bg-[#F3F8FF]")}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D7E0ED] bg-white px-3 shadow-[0_1px_2px_rgba(12,36,84,0.04)]">
            <Search className="h-4 w-4 shrink-0 text-[#526488]" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari rekanan, produk, polis induk, PKS" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-medium text-[#0C2454] outline-none placeholder:text-[#6F7FA3]" />
          </label>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#DCE5F2] bg-white shadow-[0_10px_28px_rgba(12,36,84,0.06)]">
        <div className="overflow-auto">
          <table className="w-full min-w-[940px] text-left text-[12px]">
            <thead className="border-b border-[#DCE5F2] bg-[#F8FBFF] text-[11px] font-bold text-[#0C2454]">
              <tr>{["Nama Rekanan", "Produk", "Polis Induk", "Status", "Periode", "Aksi"].map((item) => <th key={item} className="px-5 py-3">{item}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#E6EDF7] text-[#0C2454]">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FBFF]">
                  <td className="whitespace-nowrap px-5 py-4 font-bold">{row.partnerName}</td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold">{row.product}</td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold">{row.policyNo}</td>
                  <td className="whitespace-nowrap px-5 py-4"><span className={cls("inline-flex h-6 items-center rounded-md border px-3 text-[11px] font-bold", rekananStatusClass(row.status))}>{row.status}</span></td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <div className="font-medium">{row.period}</div>
                    <div className="mt-1 text-[11px] text-[#65759B]">Update {row.updatedAt}</div>
                  </td>
                  <td className="relative whitespace-nowrap px-5 py-4">
                    <button type="button" onClick={() => setOpenActionId((current) => (current === row.id ? null : row.id))} aria-expanded={openActionId === row.id} aria-haspopup="menu" aria-label={`Kelola rekanan ${row.partnerName} - ${row.product}`} className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-[#0B69D8] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF]">
                      Kelola
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {openActionId === row.id ? (
                      <div role="menu" className="absolute right-5 top-12 z-20 w-48 overflow-hidden rounded-lg border border-[#DCE5F2] bg-white py-1 shadow-xl">
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { view: "detail" })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#0C2454] hover:bg-[#F3F8FF]"><Eye className="h-3.5 w-3.5" />Lihat Detail</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#0C2454] hover:bg-[#F3F8FF]"><Pencil className="h-3.5 w-3.5" />Edit Rekanan</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { renew: true })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#0C2454] hover:bg-[#F3F8FF]"><RefreshCw className="h-3.5 w-3.5" />Perpanjang</button>
                        <button type="button" role="menuitem" onClick={() => toggleRowStatus(row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#B42318] hover:bg-[#FFF5F5]"><Power className="h-3.5 w-3.5" />{row.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!filteredRows.length ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-[13px] font-semibold text-[#65759B]">
                    Tidak ada rekanan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-[#E6EDF7] px-5 py-3 text-[12px] text-[#65759B] lg:flex-row lg:items-center lg:justify-between">
          <div>Menampilkan {filteredRows.length} dari {rows.length} konfigurasi rekanan</div>
          <div className="flex items-center gap-2">
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-md border border-[#DCE5F2] bg-white px-3 font-bold text-[#A7B3C8]">Prev</button>
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-md bg-[#005FD7] px-3 font-bold text-white">1</button>
            <button type="button" className="grid h-8 min-w-8 place-items-center rounded-md border border-[#DCE5F2] bg-white px-3 font-bold text-[#A7B3C8]">Next</button>
          </div>
        </div>
      </section>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#061B49]/40 p-3 md:place-items-center">
          <button type="button" aria-label="Tutup pilih produk" onClick={() => setModalOpen(false)} className="absolute inset-0" />
          <div className="relative max-h-[calc(100vh-48px)] w-full max-w-[560px] overflow-hidden rounded-xl border border-[#DCE5F2] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6EDF7] px-4 py-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[15px] font-bold text-[#061B49]"><BadgeCheck className="h-4 w-4 text-[#005FD7]" />Pilih Produk</div>
                <div className="mt-1 text-[12px] font-semibold text-[#65759B]">{PRODUCT_PICKER_TITLES.length} produk tersedia</div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#DCE5F2] bg-white text-[#526488] hover:bg-[#F3F8FF]" aria-label="Tutup pilih produk"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid max-h-[420px] gap-2 overflow-auto bg-[#F8FBFF] p-3">
              {PRODUCT_PICKER_TITLES.map((title) => {
                const product = productByTitle(title);
                const meta = PRODUCT_TEMPLATE_META[title] || { icon: Shield };
                const ProductIcon = meta.icon;
                return (
                  <button key={title} type="button" onClick={() => openConfigPage(title)} className="group flex min-h-[58px] items-center gap-3 rounded-lg border border-[#DCE5F2] bg-white px-3 py-2.5 text-left transition hover:border-[#005FD7] hover:shadow-[0_8px_20px_rgba(0,95,215,0.10)]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#EEF5FF] text-[#005FD7] transition group-hover:bg-[#005FD7] group-hover:text-white">
                      <ProductIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                      <span className="truncate text-[14px] font-bold text-[#061B49]">{title}</span>
                      <span className="text-[11px] font-bold text-[#005FD7]">{product.category}</span>
                    </span>
                    <span className="hidden h-8 shrink-0 items-center rounded-md bg-[#F3F8FF] px-3 text-[11px] font-bold text-[#005FD7] transition group-hover:bg-[#005FD7] group-hover:text-white sm:inline-flex">
                      Mulai Konfigurasi
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
