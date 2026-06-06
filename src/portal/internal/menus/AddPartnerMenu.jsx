import React, { useMemo, useState } from "react";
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
  Search,
  Shield,
  User,
  UserCog,
  Wand2,
  X,
  Settings,
} from "lucide-react";

import { PRODUCTS } from "../menuData.js";
import { PageIntro, StaffBadge } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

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
const CHANNEL_OPTIONS = ["Partner Portal", "Internal Assisted", "CSV Upload", "Excel Upload", "REST API"];
const CLAUSE_OPTIONS = ["Klausula 72 Jam", "Klausula Pembayaran Premi", "Klausula Usia", "Data Realisasi Dapat Diunggah Massal"];
const FORM_STEPS = ["Informasi Rekanan", "Polis Induk", "T&C Khusus", "Ringkasan"];
const ROLE_OPTIONS = ["Maker", "Checker", "Approver"];
const ROLE_ACTION_LABEL = {
  Maker: "Kirim Review",
  Checker: "Kirim Approval",
  Approver: "Setujui Rekanan",
};
const ROLE_NOTE = {
  Maker: "Menyiapkan konfigurasi dan T&C rekanan.",
  Checker: "Memeriksa kelengkapan sebelum approval.",
  Approver: "Memberikan persetujuan final konfigurasi.",
};
const PRODUCT_TEMPLATE_META = {
  "Life Guard": { code: "705", note: "Kecelakaan diri kumpulan untuk peserta rekanan.", icon: Shield },
  "Trip Guard": { code: "72801", note: "Perjalanan grup, peserta, sertifikat, dan klausula perjalanan.", icon: User },
  "Edu Protect": { code: "EDU-01", note: "Perlindungan aktivitas pendidikan dengan skema polis induk.", icon: BadgeCheck },
  "Travel Safe": { code: "79401", note: "Travel domestik atau internasional dengan wording travel.", icon: Car },
};

const BLANK_FORM = {
  partnerName: "",
  partnerCode: "",
  pksNo: "",
  period: "",
  channel: "Partner Portal",
  picEmail: "",
  product: "",
  policyNo: "",
  productCode: "",
  plan: "",
  rate: "",
  policyFee: "",
  adminFee: "",
  stampDuty: "",
  benefitSummary: "",
  wording: "Wording Standar",
  clauses: ["Klausula Pembayaran Premi"],
  specialTerms: "",
  underwritingNote: "",
};

function productByTitle(title) {
  return PRODUCTS.find((product) => product.title === title) || { title, category: "Personal", desc: "Konfigurasi produk rekanan.", image: "" };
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

function makeInitialForm(productTitle, row = null) {
  const product = productByTitle(productTitle);
  if (row) {
    return {
      ...BLANK_FORM,
      partnerName: row.partnerName,
      partnerCode: row.partnerCode,
      pksNo: row.pksNo,
      period: row.period,
      channel: row.channel,
      picEmail: row.pic,
      product: row.product,
      policyNo: row.policyNo,
      productCode: row.product === "Life Guard" ? "705" : row.product === "Trip Guard" ? "72801" : row.product === "Travel Safe" ? "79401" : "EDU-01",
      plan: row.product === "Travel Safe" ? "Domestic" : "Basic",
      rate: row.product === "Property All Risk" ? "0.250%" : "0.100%",
      policyFee: "25000",
      adminFee: "10000",
      stampDuty: "10000",
      benefitSummary: product.desc || `Konfigurasi manfaat ${row.product} mengikuti polis induk.`,
      specialTerms: "Ketentuan khusus mengikuti PKS dan wording yang disetujui underwriting.",
      underwritingNote: "Siap digunakan sebagai acuan realisasi pada proses terkait.",
    };
  }
  return {
    ...BLANK_FORM,
    product: productTitle,
    productCode: productTitle === "Life Guard" ? "705" : productTitle === "Trip Guard" ? "72801" : productTitle === "Travel Safe" ? "79401" : "EDU-01",
    benefitSummary: product.desc || `Konfigurasi manfaat ${productTitle} mengikuti polis induk.`,
  };
}

function makeSimulationForm(productTitle = "Life Guard") {
  const product = productByTitle(productTitle);
  const meta = PRODUCT_TEMPLATE_META[productTitle] || PRODUCT_TEMPLATE_META["Life Guard"];
  return {
    ...makeInitialForm(productTitle),
    partnerName: "PT Simulasi Rekanan Nusantara",
    partnerCode: "SRN",
    pksNo: "PKS-SRN-2026-001",
    period: "01-07-2026 - 30-06-2027",
    channel: "Partner Portal",
    picEmail: "testing.rekanan@jasindo.co.id",
    policyNo: `POL-SRN-${meta.code}-2026`,
    productCode: meta.code,
    plan: productTitle === "Travel Safe" ? "Domestic" : "Basic",
    rate: productTitle === "Edu Protect" ? "0.075%" : "0.100%",
    policyFee: "25000",
    adminFee: "10000",
    stampDuty: "10000",
    benefitSummary: product.desc || meta.note,
    wording: productTitle === "Travel Safe" ? "Wording Standar Travel Jasindo" : "Wording Standar",
    clauses: ["Klausula Pembayaran Premi", "Klausula Usia", "Data Realisasi Dapat Diunggah Massal"],
    specialTerms: "Simulasi T&C: peserta aktif rekanan, data realisasi dikirim maksimal H+1, dan premi mengikuti jadwal billing PKS.",
    underwritingNote: "Data simulasi untuk testing alur Maker, Checker, dan Approver.",
  };
}

function FormInput({ label, value, onChange, placeholder = "", type = "text", readOnly = false }) {
  return (
    <label className="block">
      <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{label}</span>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 text-[13px] font-bold text-[#041E42] outline-none placeholder:text-[#9AAAC0] read-only:bg-[#F8FAFC] read-only:text-[#5F7A99]"
      />
    </label>
  );
}

function FormSelect({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 text-[13px] font-bold text-[#041E42] outline-none"
      >
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function FormTextarea({ label, value, onChange, placeholder = "" }) {
  return (
    <label className="block">
      <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        className="mt-1 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 py-2 text-[13px] font-semibold leading-5 text-[#041E42] outline-none placeholder:text-[#9AAAC0]"
      />
    </label>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white px-3 py-2">
      <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{label}</div>
      <div className="mt-1 text-[13px] font-bold text-[#041E42]">{value || "-"}</div>
    </div>
  );
}

function TestActionBar({ roleView, onAutofill, onSwitchRole }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="hidden rounded-full border border-[#D9E1EA] bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-[#5F7A99] sm:inline-flex">Test</span>
      <span className="rounded-full border border-[#D9E1EA] bg-white px-3 py-1.5 text-[11px] font-black text-[#004B78]">{roleView}</span>
      <button type="button" onClick={onAutofill} title="Simulasi isi semua field" aria-label="Simulasi isi semua field" className="grid h-9 w-9 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]">
        <Wand2 className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" onClick={onSwitchRole} title={`Ganti role: ${roleView}`} aria-label={`Ganti role: ${roleView}`} className="grid h-9 w-9 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]">
        <UserCog className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function RoleContextStrip({ roleView, productTitle, statusLabel, simulationActive }) {
  return (
    <div className="grid gap-2 rounded-xl border border-[#D9E1EA] bg-[#F8FAFC] p-2 md:grid-cols-3">
      <div className="rounded-lg bg-white px-3 py-2">
        <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">Produk</div>
        <div className="mt-1 text-[13px] font-black text-[#041E42]">{productTitle || "-"}</div>
      </div>
      <div className="rounded-lg bg-white px-3 py-2">
        <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">View As</div>
        <div className="mt-1 flex items-center gap-2 text-[13px] font-black text-[#004B78]"><UserCog className="h-4 w-4" aria-hidden="true" />{roleView}</div>
      </div>
      <div className="rounded-lg bg-white px-3 py-2">
        <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">Status</div>
        <div className="mt-1 flex flex-wrap items-center gap-2"><StaffBadge>{statusLabel}</StaffBadge>{simulationActive ? <StaffBadge>Mode Simulasi</StaffBadge> : null}<span className="text-[11px] font-semibold text-[#5F7A99]">{ROLE_NOTE[roleView]}</span></div>
      </div>
    </div>
  );
}

export default function AddPartnerMenu() {
  const [mode, setMode] = useState("list");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const [editingRow, setEditingRow] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [statusOverrides, setStatusOverrides] = useState({});
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua");
  const [category, setCategory] = useState("Semua Produk");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState(BLANK_FORM);
  const [roleView, setRoleView] = useState("Maker");
  const [simulationActive, setSimulationActive] = useState(false);

  const rows = useMemo(() => REKANAN_ROWS.map((row) => ({ ...row, status: statusOverrides[row.id] || row.status })), [statusOverrides]);
  const statusFilters = [
    { label: "Semua", count: rows.length },
    { label: "Aktif", count: rows.filter((row) => row.status === "Aktif").length },
    { label: "Draf", count: rows.filter((row) => row.status === "Draf").length },
    { label: "Review", count: rows.filter((row) => row.status === "Review").length },
  ];
  const listSummary = [
    { label: "Total Rekanan", value: rows.length },
    { label: "Aktif", value: rows.filter((row) => row.status === "Aktif").length },
    { label: "Dalam Review", value: rows.filter((row) => row.status === "Review").length },
    { label: "Draf", value: rows.filter((row) => row.status === "Draf").length },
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
  const stepValidationMessages = [
    [
      !form.partnerName && "Nama rekanan wajib diisi.",
      !form.partnerCode && "Kode rekanan wajib diisi.",
      !form.pksNo && "Nomor PKS wajib diisi.",
      !form.period && "Periode kerja sama wajib diisi.",
      !form.picEmail && "PIC / email wajib diisi.",
    ].filter(Boolean),
    [
      !form.policyNo && "Nomor polis induk / PKS wajib diisi.",
      !form.productCode && "Kode produk wajib diisi.",
      !form.plan && "Plan wajib diisi.",
      !form.rate && "Rate wajib diisi.",
      !form.benefitSummary && "Ringkasan manfaat wajib diisi.",
    ].filter(Boolean),
    [
      !form.wording && "Wording wajib dipilih.",
      !form.clauses.length && "Minimal satu klausula standar wajib dipilih.",
      !form.specialTerms && "T&C khusus rekanan wajib diisi.",
    ].filter(Boolean),
    [],
  ];
  const currentStepErrors = stepValidationMessages[stepIndex] || [];

  function patchForm(key, value) {
    setSimulationActive(false);
    setForm((current) => ({ ...current, [key]: value }));
  }

  function fillSimulationForm() {
    const productTitle = form.product || selectedProduct?.title || "Life Guard";
    const product = productByTitle(productTitle);
    setSelectedProduct(product);
    setEditingRow(null);
    setForm(makeSimulationForm(productTitle));
    setSimulationActive(true);
    setMode("form");
  }

  function switchRoleView() {
    setRoleView((current) => ROLE_OPTIONS[(ROLE_OPTIONS.indexOf(current) + 1) % ROLE_OPTIONS.length]);
  }

  function openCreatePicker() {
    setEditingRow(null);
    setSimulationActive(false);
    setModalOpen(true);
  }

  function openFormForProduct(productTitle) {
    const product = productByTitle(productTitle);
    setSelectedProduct(product);
    setForm(makeInitialForm(productTitle));
    setStepIndex(0);
    setSimulationActive(false);
    setModalOpen(false);
    setMode("form");
  }

  function openEditForm(row) {
    const product = productByTitle(row.product);
    setEditingRow(row);
    setSelectedProduct(product);
    setForm(makeInitialForm(row.product, row));
    setStepIndex(0);
    setSimulationActive(false);
    setOpenActionId(null);
    setMode("form");
  }

  function toggleRowStatus(row) {
    setStatusOverrides((current) => ({ ...current, [row.id]: row.status === "Aktif" ? "Draf" : "Aktif" }));
    setOpenActionId(null);
  }

  function returnToList() {
    setMode("list");
    setStepIndex(0);
    setEditingRow(null);
    setSelectedProduct(null);
    setSimulationActive(false);
  }

  function goToNextStep() {
    if (currentStepErrors.length) {
      return;
    }
    setStepIndex((current) => current + 1);
  }

  function goToStep(targetIndex) {
    if (targetIndex <= stepIndex) {
      setStepIndex(targetIndex);
      return;
    }
    if (currentStepErrors.length) {
      return;
    }
    setStepIndex(Math.min(targetIndex, stepIndex + 1));
  }

  function renderStepContent() {
    if (stepIndex === 0) {
      return (
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="Nama Rekanan" value={form.partnerName} onChange={(value) => patchForm("partnerName", value)} placeholder="Contoh: PT Momotrip Axia Indonesia" />
          <FormInput label="Kode Rekanan" value={form.partnerCode} onChange={(value) => patchForm("partnerCode", value)} placeholder="Contoh: MOMO" />
          <FormInput label="Nomor PKS" value={form.pksNo} onChange={(value) => patchForm("pksNo", value)} placeholder="Contoh: PKS-MOMO-2026-001" />
          <FormInput label="Periode Kerja Sama" value={form.period} onChange={(value) => patchForm("period", value)} placeholder="01-01-2026 - 31-12-2026" />
          <FormSelect label="Channel" value={form.channel} onChange={(value) => patchForm("channel", value)} options={CHANNEL_OPTIONS} />
          <FormInput label="PIC / Email" value={form.picEmail} onChange={(value) => patchForm("picEmail", value)} placeholder="Nama PIC atau email" />
        </div>
      );
    }
    if (stepIndex === 1) {
      return (
        <div className="grid gap-3 md:grid-cols-2">
          <FormInput label="Produk" value={form.product} onChange={(value) => patchForm("product", value)} readOnly />
          <FormInput label="Nomor Polis Induk / PKS" value={form.policyNo} onChange={(value) => patchForm("policyNo", value)} placeholder="Masukkan nomor polis induk atau PKS" />
          <FormInput label="Kode Produk" value={form.productCode} onChange={(value) => patchForm("productCode", value)} placeholder="Contoh: 705" />
          <FormInput label="Plan" value={form.plan} onChange={(value) => patchForm("plan", value)} placeholder="Contoh: Basic" />
          <FormInput label="Rate" value={form.rate} onChange={(value) => patchForm("rate", value)} placeholder="Contoh: 0.100%" />
          <FormInput label="Biaya Polis" value={form.policyFee} onChange={(value) => patchForm("policyFee", value)} placeholder="25000" />
          <FormInput label="Biaya Admin" value={form.adminFee} onChange={(value) => patchForm("adminFee", value)} placeholder="10000" />
          <FormInput label="Biaya Meterai" value={form.stampDuty} onChange={(value) => patchForm("stampDuty", value)} placeholder="10000" />
          <div className="md:col-span-2">
            <FormTextarea label="Ringkasan Manfaat" value={form.benefitSummary} onChange={(value) => patchForm("benefitSummary", value)} placeholder="Ringkasan manfaat yang berlaku dari polis induk." />
          </div>
        </div>
      );
    }
    if (stepIndex === 2) {
      return (
        <div className="grid gap-4">
          <FormSelect label="Wording" value={form.wording} onChange={(value) => patchForm("wording", value)} options={["Wording Standar", "PSAKDI", "PSAKDI Bilingual", "Wording Standar Travel Jasindo"]} />
          <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
            <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">Klausula Standar</div>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {CLAUSE_OPTIONS.map((clause) => (
                <label key={clause} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#E7EDF4] px-3 py-2 hover:bg-[#F8FAFC]">
                  <input
                    type="checkbox"
                    checked={form.clauses.includes(clause)}
                    onChange={() => {
                      const nextClauses = form.clauses.includes(clause)
                        ? form.clauses.filter((item) => item !== clause)
                        : [...form.clauses, clause];
                      patchForm("clauses", nextClauses);
                    }}
                    className="mt-1 h-4 w-4 accent-[#004B78]"
                  />
                  <span className="text-[12px] font-bold leading-5 text-[#041E42]">{clause}</span>
                </label>
              ))}
            </div>
          </div>
          <FormTextarea label="T&C Khusus Rekanan" value={form.specialTerms} onChange={(value) => patchForm("specialTerms", value)} placeholder="Tuliskan ketentuan khusus yang berlaku untuk rekanan ini." />
          <FormTextarea label="Catatan Underwriting" value={form.underwritingNote} onChange={(value) => patchForm("underwritingNote", value)} placeholder="Catatan internal untuk proses review." />
        </div>
      );
    }
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <DetailItem label="Nama Rekanan" value={form.partnerName} />
        <DetailItem label="Produk" value={form.product} />
        <DetailItem label="Polis Induk / PKS" value={form.policyNo || form.pksNo} />
        <DetailItem label="Channel" value={form.channel} />
        <DetailItem label="Periode" value={form.period} />
        <DetailItem label="Wording" value={form.wording} />
        <div className="md:col-span-2"><DetailItem label="Klausula" value={form.clauses.join(", ")} /></div>
        <div className="md:col-span-2"><DetailItem label="T&C Khusus" value={form.specialTerms || "Belum diisi"} /></div>
      </div>
    );
  }

  if (mode === "form") {
    const formTitle = editingRow ? `Edit Rekanan - ${form.product}` : `Tambah Rekanan - ${selectedProduct?.title || form.product}`;
    const testActions = <TestActionBar roleView={roleView} onAutofill={fillSimulationForm} onSwitchRole={switchRoleView} />;
    return (
      <div className="space-y-4">
        <PageIntro
          title={formTitle}
          description="Lengkapi konfigurasi rekanan, polis induk/PKS, dan ketentuan khusus produk. Realisasi transaksi tetap dilakukan melalui proses terkait."
          action={<div className="flex flex-wrap items-center gap-2">{testActions}<button type="button" onClick={returnToList} className="h-9 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-bold text-[#004B78] hover:bg-[#EEF5FA]">Kembali ke Rekanan</button></div>}
        />
        <RoleContextStrip roleView={roleView} productTitle={form.product || selectedProduct?.title} statusLabel={editingRow?.status || "Draf"} simulationActive={simulationActive} />
        <section className="rounded-xl border border-[#D9E1EA] bg-white px-3 py-2 shadow-sm">
          <div className="flex gap-1 overflow-x-auto">
            {FORM_STEPS.map((step, index) => {
              const isLocked = index > stepIndex && (currentStepErrors.length > 0 || index > stepIndex + 1);
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => {
                    if (!isLocked) goToStep(index);
                  }}
                  aria-disabled={isLocked}
                  className={cls(
                    "relative flex min-w-[160px] flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[12px] font-black transition",
                    stepIndex === index ? "bg-[#EEF5FA] text-[#004B78]" : "text-[#5F7A99] hover:bg-[#F8FAFC] hover:text-[#304B68]",
                    isLocked && "cursor-not-allowed opacity-45 hover:bg-transparent hover:text-[#5F7A99]",
                  )}
                >
                  <span className={cls("h-2 w-2 shrink-0 rounded-full", index < stepIndex ? "bg-[#0F8A5F]" : stepIndex === index ? "bg-[#004B78]" : "bg-[#C8D4E2]")} />
                  <span className="min-w-0 truncate">{step}</span>
                  {index < stepIndex ? <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-[#0F8A5F]" aria-hidden="true" /> : null}
                  {stepIndex === index ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#004B78]" /> : null}
                </button>
              );
            })}
          </div>
        </section>
        <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
          <div className="rounded-xl border border-[#D9E1EA] bg-white p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EDF4] pb-3">
              <div>
                <div className="inline-flex items-center gap-2 text-[15px] font-black text-[#041E42]"><Shield className="h-4 w-4 text-[#004B78]" />{FORM_STEPS[stepIndex]}</div>
                <div className="mt-1 text-[12px] text-[#5F7A99]">Step {stepIndex + 1} dari {FORM_STEPS.length}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StaffBadge>{editingRow?.status || "Draf"}</StaffBadge>
              </div>
            </div>
            {currentStepErrors.length ? (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800">
                <div className="font-black">{currentStepErrors.length} field wajib belum lengkap.</div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 font-bold">
                  {currentStepErrors.map((message) => <li key={message}>{message}</li>)}
                </ul>
              </div>
            ) : null}
            {renderStepContent()}
            <div className="mt-5 flex flex-col gap-2 border-t border-[#E7EDF4] pt-4 sm:flex-row sm:justify-between">
              <button type="button" onClick={stepIndex === 0 ? returnToList : () => setStepIndex((current) => current - 1)} className="h-9 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-bold text-[#004B78] hover:bg-[#EEF5FA]">
                {stepIndex === 0 ? "Kembali" : "Sebelumnya"}
              </button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={returnToList} className="h-9 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-bold text-[#004B78] hover:bg-[#EEF5FA]">Simpan Draf</button>
                {stepIndex < FORM_STEPS.length - 1 ? (
                  <button type="button" onClick={goToNextStep} disabled={currentStepErrors.length > 0} className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-black text-white hover:bg-[#003F65] disabled:cursor-not-allowed disabled:bg-[#C8D4E2]">Lanjut</button>
                ) : (
                  <button type="button" onClick={returnToList} className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-black text-white hover:bg-[#003F65]">{ROLE_ACTION_LABEL[roleView]}</button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageIntro title="Rekanan" description="Kelola konfigurasi rekanan, polis induk/PKS, dan ketentuan khusus produk." action={<TestActionBar roleView={roleView} onAutofill={fillSimulationForm} onSwitchRole={switchRoleView} />} />
      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="mb-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {listSummary.map((item) => (
            <div key={item.label} className="rounded-lg border border-[#D9E1EA] bg-white px-3 py-2">
              <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">{item.label}</div>
              <div className="mt-1 text-[20px] font-black leading-none text-[#041E42]">{item.value}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 border-t border-[#E7EDF4] pt-3 lg:flex-row lg:items-start lg:justify-between">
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
          <table className="w-full min-w-[920px] text-left text-[12px]">
            <thead className="bg-[#EEF5FA] text-[#004B78]">
              <tr>{["Nama Rekanan", "Produk", "Polis Induk/PKS", "Channel", "Status", "Periode", "Aksi"].map((item) => <th key={item} className="px-4 py-3 font-medium">{item}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-4">
                    <div className="font-bold">{row.partnerName}</div>
                    <div className="mt-1 text-[11px] font-semibold text-[#5F7A99]">{row.partnerCode} - {row.pic}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-bold text-[#304B68]">{row.product}</div>
                    <div className="mt-1 text-[11px] text-[#5F7A99]">{row.category}</div>
                  </td>
                  <td className="px-4 py-4 font-semibold">{row.policyNo}</td>
                  <td className="px-4 py-4">{row.channel}</td>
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
                      <div role="menu" className="absolute right-4 top-12 z-20 w-44 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white py-1 shadow-xl">
                        <button type="button" role="menuitem" onClick={() => { setDetailRow(row); setOpenActionId(null); }} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]"><Eye className="h-3.5 w-3.5" />Lihat Detail</button>
                        <button type="button" role="menuitem" onClick={() => openEditForm(row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]"><Pencil className="h-3.5 w-3.5" />Edit Rekanan</button>
                        <button type="button" role="menuitem" onClick={() => toggleRowStatus(row)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[12px] font-bold text-[#B42318] hover:bg-[#FFF5F5]"><Power className="h-3.5 w-3.5" />{row.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!filteredRows.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">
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
              <div className="inline-flex items-center gap-2 text-[15px] font-black text-[#041E42]"><BadgeCheck className="h-4 w-4 text-[#004B78]" />Pilih Produk Rekanan</div>
              <button type="button" onClick={() => setModalOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] hover:bg-[#F8FAFC]" aria-label="Tutup pilih produk"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-3 px-4 py-4 sm:grid-cols-2">
              {PRODUCT_PICKER_TITLES.map((title) => {
                const product = productByTitle(title);
                const meta = PRODUCT_TEMPLATE_META[title] || { code: "-", note: "Gunakan template konfigurasi produk rekanan.", icon: Shield };
                const ProductIcon = meta.icon;
                return (
                  <button key={title} type="button" onClick={() => openFormForProduct(title)} className="group flex min-h-[150px] flex-col justify-between rounded-xl border border-[#D9E1EA] bg-white p-4 text-left transition hover:border-[#004B78] hover:bg-[#F8FAFC]">
                    <span>
                      <span className="flex items-start justify-between gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF5FA] text-[#004B78] transition group-hover:bg-[#004B78] group-hover:text-white">
                          <ProductIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-[#D9E1EA] bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-[#5F7A99]">
                          {meta.code}
                        </span>
                      </span>
                      <span className="mt-3 block text-[15px] font-black text-[#041E42]">{title}</span>
                      <span className="mt-1 block text-[12px] font-bold text-[#004B78]">{product.category}</span>
                      <span className="mt-2 block text-[12px] leading-5 text-[#5F7A99]">{meta.note}</span>
                    </span>
                    <span className="mt-4 inline-flex h-8 w-fit items-center rounded-lg bg-[#EEF5FA] px-3 text-[11px] font-black text-[#004B78] group-hover:bg-[#004B78] group-hover:text-white">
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
