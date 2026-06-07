import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Car,
  ChevronDown,
  CreditCard,
  Eye,
  FileText,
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
import { PageIntro, StaffBadge } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";
import RekananConfigPage from "./rekanan-config/RekananConfigPage.jsx";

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
    status: "Review",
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
  {
    id: "rkn-gns-par",
    partnerName: "PT Garasi Niaga Sentosa",
    partnerCode: "GNS",
    product: "Property All Risk",
    category: "Properti",
    policyNo: "PKS-GNS-2026-002",
    pksNo: "PKS-GNS-2026-002",
    channel: "Partner Portal",
    status: "Review",
    period: "15-05-2026 - 14-05-2027",
    updatedAt: "23 Mei 2026",
    pic: "RO Property",
  },
];

const PRODUCT_PICKER_TITLES = ["Life Guard", "Trip Guard", "Edu Protect", "Travel Safe"];
const PRODUCT_TEMPLATE_META = {
  "Life Guard": { code: "705", note: "Kecelakaan diri kumpulan untuk peserta rekanan.", icon: Shield },
  "Trip Guard": { code: "72801", note: "Perjalanan grup, peserta, sertifikat, dan klausula perjalanan.", icon: User },
  "Edu Protect": { code: "EDU-01", note: "Perlindungan aktivitas pendidikan dengan skema polis induk.", icon: BadgeCheck },
  "Travel Safe": { code: "79401", note: "Travel domestik atau internasional dengan wording travel.", icon: Car },
};

function productByTitle(title) {
  return PRODUCTS.find((product) => product.title === title) || { title, category: "Personal", desc: "Konfigurasi produk rekanan.", image: "" };
}

function productSlug(title) {
  return String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function readConfigParams() {
  const params = new URLSearchParams(window.location.search);
  return { slug: params.get("ap_config") || "", id: params.get("ap_config_id") || "", renewId: params.get("ap_renew_id") || "" };
}

function categoryIcon(label) {
  if (label === "Properti") return Building2;
  if (label === "Mobil") return Car;
  if (label === "Motor") return Settings;
  if (label === "Personal") return User;
  if (label === "Lainnya") return FileText;
  return CreditCard;
}

function isVehicleCategory(category) {
  return category === "Mobil" || category === "Motor";
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white px-3 py-2">
      <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{label}</div>
      <div className="mt-1 text-[13px] font-bold text-[#041E42]">{value || "-"}</div>
    </div>
  );
}

export default function AddPartnerMenu() {
  const [modalOpen, setModalOpen] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [statusOverrides, setStatusOverrides] = useState({});
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua");
  const [category, setCategory] = useState("Semua");
  const [configParams, setConfigParams] = useState(() => readConfigParams());

  useEffect(() => {
    const handlePopState = () => setConfigParams(readConfigParams());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const rows = useMemo(() => REKANAN_ROWS.map((row) => ({ ...row, status: statusOverrides[row.id] || row.status })), [statusOverrides]);
  const statusFilters = [
    { label: "Semua", count: rows.length },
    { label: "Aktif", count: rows.filter((row) => row.status === "Aktif").length },
    { label: "Draf", count: rows.filter((row) => row.status === "Draf").length },
    { label: "Review", count: rows.filter((row) => row.status === "Review").length },
  ];
  const categoryFilters = [
    { label: "Semua", icon: categoryIcon("Semua") },
    { label: "Properti", icon: categoryIcon("Properti") },
    { label: "Mobil", icon: categoryIcon("Mobil") },
    { label: "Motor", icon: categoryIcon("Motor") },
    { label: "Personal", icon: categoryIcon("Personal") },
    { label: "Lainnya", icon: categoryIcon("Lainnya") },
  ];
  const filteredRows = rows.filter((row) => {
    const keyword = search.trim().toLowerCase();
    const matchesStatus = status === "Semua" || row.status === status;
    const matchesCategory = category === "Semua" || row.category === category || (isVehicleCategory(category) && row.category === "Kendaraan");
    const searchable = [row.partnerName, row.partnerCode, row.product, row.policyNo, row.pksNo, row.channel, row.period, row.pic].join(" ").toLowerCase();
    return matchesStatus && matchesCategory && (!keyword || searchable.includes(keyword));
  });

  function openCreatePicker() {
    setModalOpen(true);
  }

  function openConfigPage(productTitle, row = null, { renew = false } = {}) {
    const url = new URL(window.location.href);
    url.searchParams.set("ap_config", productSlug(productTitle));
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
    setConfigParams({ slug: productSlug(productTitle), id: renew ? "" : row?.id || "", renewId: renew ? row?.id || "" : "" });
    setModalOpen(false);
    setOpenActionId(null);
  }

  function toggleRowStatus(row) {
    setStatusOverrides((current) => ({ ...current, [row.id]: row.status === "Aktif" ? "Draf" : "Aktif" }));
    setOpenActionId(null);
  }

  function closeConfigPage() {
    const url = new URL(window.location.href);
    url.searchParams.delete("ap_config");
    url.searchParams.delete("ap_config_id");
    url.searchParams.delete("ap_renew_id");
    window.history.pushState({}, "", url);
    setConfigParams({ slug: "", id: "", renewId: "" });
  }

  if (configParams.slug) {
    const selectedRow = rows.find((row) => row.id === configParams.id || row.id === configParams.renewId) || null;
    return <RekananConfigPage productSlug={configParams.slug} row={selectedRow} renewal={Boolean(configParams.renewId)} onBack={closeConfigPage} />;
  }

  return (
    <div className="space-y-4">
      <PageIntro title="Rekanan" description="Kelola pengaturan realisasi polis induk Rekanan" />
      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((item) => (
                <button key={item.label} type="button" onClick={() => setStatus(item.label)} className={cls("inline-flex h-10 items-center rounded-full border px-4 text-[12px] font-black", status === item.label ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#EEF5FA]")}>{item.label} ({item.count})</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {categoryFilters.map((item) => (
                <button key={item.label} type="button" onClick={() => setCategory(item.label)} className={cls("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12px] font-black", category === item.label ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#EEF5FA]")}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row xl:items-end">
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 sm:w-[360px]">
              <Search className="h-4 w-4 text-[#9AAAC0]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari rekanan, produk, polis induk, PKS" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[12px] font-bold text-[#041E42] outline-none placeholder:text-[#9AAAC0]" />
            </label>
            <button type="button" onClick={openCreatePicker} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#004B78] px-4 text-[12px] font-black text-white shadow-sm hover:bg-[#003F65]">+ Tambah Rekanan</button>
          </div>
        </div>
      </section>
      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="overflow-auto rounded-xl border border-[#D9E1EA] bg-white">
          <table className="w-full min-w-[840px] text-left text-[12px]">
            <thead className="bg-[#EEF5FA] text-[#004B78]">
              <tr>{["Nama Rekanan", "Produk", "Polis Induk", "Status", "Periode", "Aksi"].map((item) => <th key={item} className="px-4 py-3 font-medium">{item}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-4">
                    <div className="font-bold">{row.partnerName}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-bold text-[#304B68]">{row.product}</div>
                  </td>
                  <td className="px-4 py-4 font-semibold">{row.policyNo}</td>
                  <td className="px-4 py-4"><StaffBadge>{row.status}</StaffBadge></td>
                  <td className="px-4 py-4">
                    <div>{row.period}</div>
                    <div className="mt-1 text-[11px] text-[#5F7A99]">Update {row.updatedAt}</div>
                  </td>
                  <td className="relative px-4 py-4">
                    <button type="button" onClick={() => setOpenActionId((current) => (current === row.id ? null : row.id))} aria-expanded={openActionId === row.id} aria-haspopup="menu" aria-label={`Kelola rekanan ${row.partnerName}`} className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] hover:bg-[#EEF5FA]">
                      Kelola
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {openActionId === row.id ? (
                      <div role="menu" className="absolute right-4 top-12 z-20 w-48 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white py-1 shadow-xl">
                        <button type="button" role="menuitem" onClick={() => { setDetailRow(row); setOpenActionId(null); }} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]"><Eye className="h-3.5 w-3.5" />Lihat Detail</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]"><Pencil className="h-3.5 w-3.5" />Edit Rekanan</button>
                        <button type="button" role="menuitem" onClick={() => openConfigPage(row.product, row, { renew: true })} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]"><RefreshCw className="h-3.5 w-3.5" />Perpanjang</button>
                        <button type="button" role="menuitem" onClick={() => toggleRowStatus(row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#B42318] hover:bg-[#FFF5F5]"><Power className="h-3.5 w-3.5" />{row.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!filteredRows.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">
                    Tidak ada rekanan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
      <div className="flex flex-col gap-2 text-[12px] text-[#5F7A99] md:flex-row md:items-center md:justify-between">
        <p>Showing Page 1 of 1</p>
        <div className="flex gap-2"><button type="button" className="h-8 rounded-lg border border-[#D9E1EA] bg-white px-3 font-bold text-[#9AAAC0]">Prev</button><button type="button" className="h-8 rounded-lg bg-[#004B78] px-3 font-bold text-white">Next</button></div>
      </div>
      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#041E42]/35 px-4 py-6">
          <div className="max-h-[calc(100vh-48px)] w-full max-w-[680px] overflow-auto rounded-xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7EDF4] px-4 py-3">
              <div className="inline-flex items-center gap-2 text-[15px] font-black text-[#041E42]"><BadgeCheck className="h-4 w-4 text-[#004B78]" />Pilih Produk</div>
              <button type="button" onClick={() => setModalOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] hover:bg-[#F8FAFC]" aria-label="Tutup pilih produk"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-2 px-4 py-4">
              {PRODUCT_PICKER_TITLES.map((title) => {
                const product = productByTitle(title);
                const meta = PRODUCT_TEMPLATE_META[title] || { code: "-", note: "Gunakan template konfigurasi produk rekanan.", icon: Shield };
                const ProductIcon = meta.icon;
                return (
                  <button key={title} type="button" onClick={() => openConfigPage(title)} className="group flex items-center gap-3 rounded-xl border border-[#D9E1EA] bg-white px-3 py-3 text-left transition hover:border-[#004B78] hover:bg-[#F8FAFC]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#EEF5FA] text-[#004B78] transition group-hover:bg-[#004B78] group-hover:text-white">
                      <ProductIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-black text-[#041E42]">{title}</span>
                        <span className="rounded-full border border-[#D9E1EA] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-[#5F7A99]">{meta.code}</span>
                        <span className="text-[11px] font-bold text-[#004B78]">{product.category}</span>
                      </span>
                      <span className="mt-1 block text-[12px] leading-5 text-[#5F7A99]">{meta.note}</span>
                    </span>
                    <span className="hidden h-8 shrink-0 items-center rounded-lg bg-[#EEF5FA] px-3 text-[11px] font-black text-[#004B78] group-hover:bg-[#004B78] group-hover:text-white sm:inline-flex">
                      Mulai Konfigurasi
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      {detailRow ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#041E42]/35 px-4 py-6">
          <div className="max-h-[calc(100vh-48px)] w-full max-w-[620px] overflow-auto rounded-xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7EDF4] px-4 py-3">
              <div className="inline-flex items-center gap-2 text-[15px] font-black text-[#041E42]"><Eye className="h-4 w-4 text-[#004B78]" />Detail Rekanan</div>
              <button type="button" onClick={() => setDetailRow(null)} className="h-8 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]">Tutup</button>
            </div>
            <div className="grid gap-3 px-4 py-4 md:grid-cols-2">
              <DetailItem label="Nama Rekanan" value={detailRow.partnerName} />
              <DetailItem label="Produk" value={detailRow.product} />
              <DetailItem label="Polis Induk / PKS" value={detailRow.policyNo} />
              <DetailItem label="Channel" value={detailRow.channel} />
              <DetailItem label="Status" value={detailRow.status} />
              <DetailItem label="Periode" value={detailRow.period} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
