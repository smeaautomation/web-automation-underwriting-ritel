import React, { useState } from "react";
import { AlertTriangle, BadgeCheck, CalendarDays, ChevronDown, ClipboardList, FileText, Hash, Mail, Pencil, Percent, Phone, ShieldCheck, Trash2, Upload, UserCog, Wallet, X } from "lucide-react";

import { PageIntro, WorkPanel } from "../../menuShared.jsx";
import { cls } from "../../menuUtils.js";
import { ToolbarIconButton, ToolbarRoleMenu } from "../../../../components/ToolbarControls.jsx";
import { defaultRoleForWorkflowStatus, nextWorkflowStatus } from "../rekananWorkflow.js";
import { buildStepValidationMessages, buildWorkflowActivityLogs, canAdvanceRekananWorkflow, getRekananEditMode, getStepCompletion, getTabTone } from "./rekananConfigUx.js";
import lifeGuard from "./LifeGuardConfigPage.jsx";
import tripGuard from "./TripGuardConfigPage.jsx";
import eduProtect from "./EduProtectConfigPage.jsx";
import travelSafe from "./TravelSafeConfigPage.jsx";

const PRODUCT_PAGES = {
  "life-guard": lifeGuard,
  "trip-guard": tripGuard,
  "edu-protect": eduProtect,
  "travel-safe": travelSafe,
};
const PACKAGE_PRODUCT_SLUGS = ["trip-guard", "edu-protect"];
const TRAVEL_SAFE_SLUG = "travel-safe";

const FORM_STEPS = ["Informasi Umum", "Pertanggungan", "Polis", "Biaya", "Aktivitas"];
const FORM_STEP_TABS = [
  { label: "Informasi Umum", icon: ClipboardList },
  { label: "Pertanggungan", icon: ShieldCheck },
  { label: "Polis", icon: FileText },
  { label: "Biaya", icon: BadgeCheck },
  { label: "Aktivitas", icon: ClipboardList },
];
const ROLE_OPTIONS = ["Maker", "Checker", "Approver"];
const WORKFLOW_ACTOR_NAME_BY_ROLE = {
  Maker: "Taqwim",
  Checker: "Dita",
  Approver: "Ridho",
};
const WORKFLOW_STATUS_LABELS = {
  Draft: "Draft",
  Checker: "Checker",
  Approval: "Approval",
  Active: "Active",
};
const CLAUSE_LIBRARY = [
  { title: "Klausul Batasan Tanggung Jawab", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Batasan Waktu Pertanggungan", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Biaya Evakuasi", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Kegiatan Olahraga", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Kehamilan", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Kesehatan", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Ketentuan Khusus (Risiko Molest -AC)", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Khusus Asuransi Nelayan", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Masa Berlaku Pertanggungan", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Pelaporan dan Kelengkapan Dokumen Klaim", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Pembayaran Premi", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Pengecualian Kecelakaan Selama Ibadah Haji", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Pengecualian Risiko Mengendarai Sepeda Motor dan Sejenisnya", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Penumpang Pesawat Terbang Non Reguler", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Penyesuain Premi & Deklarasi", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Risiko Mengendarai Sepeda Motor dan Sejenisnya", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Usia", wording: "Wording klausul akan ditampilkan dari database referensi." },
  { title: "Klausul Verifikasi Klaim & Identifikasi Peserta", wording: "Wording klausul akan ditampilkan dari database referensi." },
];
const CLAUSE_OPTIONS = CLAUSE_LIBRARY.map((item) => item.title);
const ACQUISITION_OPTIONS = ["Agen", "Broker", "Digital Channel", "Koasuransi Masuk", "Konsorsium", "Perbankan", "Pembiayaan", "Perseorangan", "Perusahaan"];
const COVERAGE_OPTIONS = ["Kecelakaan Diri", "Kecelakaan Diri + Molest", "Kecelakaan Diri Anak Sekolah", "Kecelakaan Diri Crew Kapal", "Kecelakaan Diri Nelayan Mandiri", "Kecelakaan Diri Nelayan Non BPAN", "Kecelakaan Diri Pengunjung Wisata", "Kecelakaan Diri Wisatawan dan Tamu Hotel"];
const TRIP_GUARD_COVERAGE_TYPE = "P.A Perjalanan";
const TRIP_GUARD_COVERAGE_OPTIONS = [TRIP_GUARD_COVERAGE_TYPE];
const EDU_PROTECT_COVERAGE_TYPE = "Kecelakaan Diri Anak Sekolah";
const EDU_PROTECT_COVERAGE_OPTIONS = [EDU_PROTECT_COVERAGE_TYPE];
const LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS = [
  "Kebakaran",
  "Kebongkaran",
  "Mengendarai Sepeda Motor",
  "Molest",
  "Penumpang Pesawat Terbang Non Reguler",
  "Pertandingan Olahraga Golongan I",
  "Pertandingan Olahraga Golongan II",
  "Pertandingan Olahraga Golongan III",
];
const LIFE_GUARD_PREMIUM_MODE_SEPARATE = "Premi tambahan terpisah";
const LIFE_GUARD_PREMIUM_MODE_INCLUDED = "Termasuk dalam premi utama";
const LIFE_GUARD_ADDITIONAL_BENEFIT_PRICING_OPTIONS = [LIFE_GUARD_PREMIUM_MODE_SEPARATE, LIFE_GUARD_PREMIUM_MODE_INCLUDED];
const TRAVEL_SAFE_COVERAGE_OPTIONS = [
  { code: "79401", label: "Domestik", currency: "Rupiah Indonesia (IDR)" },
  { code: "79402", label: "International Non Schengen", currency: "Dolar Amerika Serikat (USD)" },
  { code: "79405", label: "International Schengen", currency: "Dolar Amerika Serikat (USD)" },
];
const TRAVEL_SAFE_COVERAGE_LABELS = TRAVEL_SAFE_COVERAGE_OPTIONS.map((item) => item.label);
const TRAVEL_SAFE_NP_CRITERIA_OPTIONS = ["Setara dengan", "Minimum", "Maksimum", "Minimum dan Maksimum"];
const TRAVEL_SAFE_COVERAGE_RULES = {
  Domestik: {
    currency: "Rupiah Indonesia (IDR)",
    accident: {
      min: "5000000",
      max: "300000000",
      rate: "0,07",
      secondaryRate: "0,865",
    },
    extensions: {
      "perlindungan bagasi pribadi": { min: "1000000", max: "50000000", rate: "0,265" },
      "kehilangan uang dan dokumen perjalanan": { min: "1000000", max: "50000000", rate: "0,265" },
      "kehilangan barang elektronik dan barang fashion": { min: "1000000", max: "50000000", rate: "1,875" },
      "penundaan perjalanan": { min: "100000", max: "2000000", rate: "0,825" },
      "biaya hotel karena penundaan": { min: "100000", max: "3000000", rate: "0,825" },
      "biaya perjalanan pengganti": { min: "100000", max: "3000000", rate: "0,825" },
      "penundaan bagasi": { min: "100000", max: "2000000", rate: "0,825" },
      "pembatalan perjalanan": { min: "100000", max: "3000000", rate: "0,375" },
      "pengurangan perjalanan atau kepulangan lebih awal": { min: "100000", max: "3000000", rate: "0,375" },
      "kehilangan transportasi lanjutan": { min: "100000", max: "3000000", rate: "0,375" },
      "ketidaksesuaian fasilitas hotel": { min: "100000", max: "3000000", rate: "0,375" },
      "kehilangan reservasi hotel": { min: "100000", max: "3000000", rate: "0,375" },
      "kebakaran rumah tinggal": { min: "1000000", max: "100000000", rate: "0,125" },
      "kehilangan isi rumah karena pencurian": { min: "1000000", max: "100000000", rate: "0,94" },
      "meninggal dunia dan cacat tetap akibat kecelakaan kegiatan ekstrim": { min: "1000000", max: "50000000", rate: "0,285" },
      "tanggungjawab pribadi *": { min: "100000", max: "30000000", rate: "0,19" },
      "perpanjangan polis secara otomatis": { min: "", max: "", rate: "" },
      "biaya risiko sendiri atas kendaraan sewaan": { min: "100000", max: "5000000", rate: "0,79" },
      "visa rejected": { min: "750000", max: "5250000", rate: "3,75" },
    },
  },
  International: {
    currency: "Dolar Amerika Serikat (USD)",
    accident: {
      min: "10000",
      max: "200000",
      rate: "0,07",
      secondaryRate: "0,865",
    },
    extensions: {
      "perlindungan bagasi pribadi": { min: "500", max: "5000", rate: "0,265" },
      "kehilangan uang dan dokumen perjalanan": { min: "500", max: "5000", rate: "0,265" },
      "kehilangan barang elektronik dan barang fashion": { min: "500", max: "5000", rate: "1,875" },
      "penundaan perjalanan": { min: "7", max: "140", rate: "0,825" },
      "biaya hotel karena penundaan": { min: "50", max: "500", rate: "0,825" },
      "biaya perjalanan pengganti": { min: "50", max: "1000", rate: "0,825" },
      "penundaan bagasi": { min: "7", max: "140", rate: "0,825" },
      "pembatalan perjalanan": { min: "50", max: "5000", rate: "0,375" },
      "pengurangan perjalanan atau kepulangan lebih awal": { min: "50", max: "3000", rate: "0,375" },
      "kehilangan transportasi lanjutan": { min: "50", max: "5000", rate: "0,375" },
      "ketidaksesuaian fasilitas hotel": { min: "50", max: "300", rate: "0,375" },
      "kehilangan reservasi hotel": { min: "50", max: "300", rate: "0,375" },
      "kebakaran rumah tinggal": { min: "500", max: "7000", rate: "0,125" },
      "kehilangan isi rumah karena pencurian": { min: "500", max: "7000", rate: "0,94" },
      "meninggal dunia dan cacat tetap akibat kecelakaan kegiatan ekstrim": { min: "70", max: "4000", rate: "0,285" },
      "tanggungjawab pribadi *": { min: "10000", max: "200000", rate: "0,19" },
      "perpanjangan polis secara otomatis": { min: "", max: "", rate: "" },
      "biaya risiko sendiri atas kendaraan sewaan": { min: "50", max: "600", rate: "0,79" },
      "visa rejected": { min: "50", max: "350", rate: "3,75" },
    },
  },
};
const TRAVEL_SAFE_EXTENSION_GROUPS = [
  {
    title: "Ketidaknyamanan Perjalanan",
    items: [
      "Perlindungan Bagasi Pribadi",
      "Kehilangan Uang dan Dokumen Perjalanan",
      "Kehilangan Barang Elektronik dan Barang Fashion",
      "Penundaan Perjalanan",
      "Biaya Hotel Karena Penundaan",
      "Biaya Perjalanan Pengganti",
      "Penundaan Bagasi",
      "Pembatalan Perjalanan",
      "Pengurangan Perjalanan atau Kepulangan Lebih Awal",
      "Kehilangan Transportasi Lanjutan",
      "Ketidaksesuaian Fasilitas Hotel",
      "Kehilangan Reservasi Hotel",
    ],
  },
  {
    title: "Perlindungan Rumah",
    items: [
      "Kebakaran Rumah Tinggal",
      "Kehilangan Isi Rumah karena Pencurian",
    ],
  },
  {
    title: "Perlindungan Kegiatan Hiburan",
    items: [
      "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim",
    ],
  },
  {
    title: "Manfaat Lain-lain",
    items: [
      "Tanggungjawab Pribadi *",
      "Perpanjangan Polis secara Otomatis",
      "Biaya Risiko Sendiri Atas Kendaraan Sewaan",
      "Visa Rejected",
    ],
  },
];
const CURRENCY_OPTIONS = ["Rupiah Indonesia (IDR)", "Dolar Amerika Serikat (USD)", "Dinar (DINAR)", "Rupee Sri Lanka (S.RUPE)", "Ringgit Malaysia (M.RING)", "Rupee Nepal (NPR)", "Baht Thailand (T.BATH)", "Dolar Hong Kong (HKD)", "Won Korea (K.WON)", "Dolar Singapura (SGD)"];
const WORDING_OPTIONS = ["Polis Standar Asuransi Kecelakaan Diri Indonesia", "Polis Standar Asuransi Kecelakaan Diri Indonesia - Bilingual"];
const TRAVEL_SAFE_WORDING_OPTIONS = ["Jasindo Travel Insurance"];
const NP_A_MODE_OPTIONS = ["Setara dengan nilai tertentu", "Memiliki nilai minimum", "Memiliki nilai maksimum", "Memiliki rentang minimum dan maksimum"];
const PREMIUM_BASIS_OPTIONS = ["Premi nominal tetap", "Tarif premi dari nilai pertanggungan", "Tarif premi dengan minimum premi"];
const RISK_APPETITE_OPTIONS = ["Very Low Appetite", "Low Appetite", "Medium Appetite", "High Appetite", "Very High Appetite"];
const RISK_CLASSIFICATION_OPTIONS = ["Very Low Risk", "Low Risk", "Medium Risk", "High Risk", "Very High Risk"];
const INSURED_LOOKUP = {
  "009281": {
    insuredName: "PT SIMULASI REKANAN NUSANTARA",
    npwp: "01.234.567.8-901.000",
    correspondenceAddress: "Gedung Cyber 2, Lt. 15, Jl. HR Rasuna Said Blok X-5, Jakarta Selatan",
    correspondencePhone: "081234567890",
    correspondenceEmail: "testing.rekanan@jasindo.co.id",
  },
};
const ACQUISITION_VALUE_ALIASES = {
  "100 - PS Perseorangan": "Perseorangan",
  "110 - PS Perusahaan": "Perusahaan",
  "500 - Koas Masuk": "Koasuransi Masuk",
  "PS Perseorangan": "Perseorangan",
  "PS Perusahaan": "Perusahaan",
  "Koas Masuk": "Koasuransi Masuk",
  Agent: "Agen",
  "Online Channel": "Digital Channel",
  "Kanal Online": "Digital Channel",
};
const CURRENCY_VALUE_ALIASES = {
  IDR: "Rupiah Indonesia (IDR)",
  USD: "Dolar Amerika Serikat (USD)",
  DINAR: "Dinar (DINAR)",
  "S.RUPE": "Rupee Sri Lanka (S.RUPE)",
  "M.RING": "Ringgit Malaysia (M.RING)",
  NPR: "Rupee Nepal (NPR)",
  "T.BATH": "Baht Thailand (T.BATH)",
  HKD: "Dolar Hong Kong (HKD)",
  "K.WON": "Won Korea (K.WON)",
  SGD: "Dolar Singapura (SGD)",
  "101 - RP.": "Rupiah Indonesia (IDR)",
  "102 - DINAR": "Dinar (DINAR)",
  "104 - S.RUPE": "Rupee Sri Lanka (S.RUPE)",
  "105 - M.RING": "Ringgit Malaysia (M.RING)",
  "108 - NPR": "Rupee Nepal (NPR)",
  "109 - T.BATH": "Baht Thailand (T.BATH)",
  "111 - HK.$.": "Dolar Hong Kong (HKD)",
  "113 - K.WON": "Won Korea (K.WON)",
  "116 - SIN.$": "Dolar Singapura (SGD)",
};
const CURRENCY_SYMBOLS = {
  IDR: "Rp",
  USD: "$",
  DINAR: "DINAR",
  "S.RUPE": "Rs",
  "M.RING": "RM",
  NPR: "NPR",
  "T.BATH": "THB",
  HKD: "HKD",
  "K.WON": "₩",
  SGD: "SGD",
};

function normalizeLifeGuardAdditionalBenefit(value) {
  const selected = String(value || "").trim();
  return LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS.includes(selected) ? selected : "";
}

function normalizeLifeGuardAdditionalBenefitPricing(value) {
  const selected = String(value || "").trim();
  if (["Premi tersendiri", "Premi terpisah", "Premi manfaat terpisah", LIFE_GUARD_PREMIUM_MODE_SEPARATE].includes(selected)) return LIFE_GUARD_PREMIUM_MODE_SEPARATE;
  if (["Sudah include premi utama", "Mengikuti premi utama", "Premi sudah termasuk premi utama", "Premi sudah termasuk dalam premi utama", LIFE_GUARD_PREMIUM_MODE_INCLUDED].includes(selected)) return LIFE_GUARD_PREMIUM_MODE_INCLUDED;
  return "";
}

function normalizeLifeGuardAdditionalBenefits(values) {
  const source = values && typeof values === "object" ? values : {};
  const items = {};
  Object.entries(source).forEach(([key, item]) => {
    const label = normalizeLifeGuardAdditionalBenefit(key);
    if (!label) return;
    const enabled = Boolean(item && item.enabled);
    items[label] = {
      enabled,
      sumInsured: String(item?.sumInsured || ""),
      rate: String(item?.rate || ""),
      premium: String(item?.premium || ""),
      premiumMode: normalizeLifeGuardAdditionalBenefitPricing(item?.premiumMode) || LIFE_GUARD_PREMIUM_MODE_SEPARATE,
    };
  });
  return items;
}

function getLifeGuardAdditionalBenefitItems(values) {
  return Object.entries(values || {}).reduce((result, [label, item]) => {
    if (!LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS.includes(label) || !item?.enabled) return result;
    result.push(label);
    return result;
  }, []);
}

function getCurrencyPrefix(currencyCode) {
  const normalized = normalizeCurrencyCode(currencyCode);
  const value = String(normalized || "").trim();
  const byLabel = CURRENCY_SYMBOLS[value];
  if (byLabel) return byLabel;
  const match = value.match(/\(([^)]+)\)/);
  if (!match) return "";
  const code = match[1].toUpperCase();
  return CURRENCY_SYMBOLS[code] || "";
}
const WORDING_VALUE_ALIASES = {
  PSAKDI: "Polis Standar Asuransi Kecelakaan Diri Indonesia",
  "PSAKDI Bilingual": "Polis Standar Asuransi Kecelakaan Diri Indonesia - Bilingual",
  "JASINDO TRAVEL INSURANCE": "Jasindo Travel Insurance",
  "JASINDO Travel Insurance": "Jasindo Travel Insurance",
  "Jasindo Travel Insurance": "Jasindo Travel Insurance",
};

function formatWorkflowTimestamp(date = new Date()) {
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(date.getDate())} ${months[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

function statusFromRow(row) {
  if (!row) return "Draft";
  if (row.workflowStatus) return row.workflowStatus;
  if (row.status === "Checker") return "Checker";
  if (row.status === "Approver") return "Approval";
  if (row.status === "Review") return "Checker";
  if (row.status === "Aktif") return "Active";
  return "Draft";
}

function getWorkflowActorLabel(actor) {
  if (!actor) return "-";
  const actorText = String(actor).trim();
  return WORKFLOW_ACTOR_NAME_BY_ROLE[actorText] || actorText.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getWorkflowActorFromRole(role) {
  return WORKFLOW_ACTOR_NAME_BY_ROLE[role] || role;
}

function getWorkflowActorDisplay(item) {
  const role = item?.actorRole || (ROLE_OPTIONS.includes(item?.actor) ? item.actor : "");
  const name = getWorkflowActorLabel(item?.actor || role);
  return role ? `${name} (${role})` : name;
}

function canManageWorkflowLog(item, configStatus) {
  const workflowStatus = String(item?.workflowStatus || "").trim();
  if (workflowStatus) return workflowStatus === configStatus;
  return configStatus === "Draft";
}

function normalizeAcquisitionSource(value) {
  const source = String(value || "").trim();
  if (!source) return "";
  const withoutCode = source.replace(/^\d+\s*-\s*/, "").trim();
  return ACQUISITION_VALUE_ALIASES[source] || ACQUISITION_VALUE_ALIASES[withoutCode] || withoutCode;
}

function normalizeCoverageType(value) {
  const coverage = String(value || "").replace(/^\d+\s*-\s*/, "").trim();
  if (!coverage) return "";
  if (coverage.toUpperCase() === TRIP_GUARD_COVERAGE_TYPE.toUpperCase()) return TRIP_GUARD_COVERAGE_TYPE;
  if (coverage.toUpperCase() === EDU_PROTECT_COVERAGE_TYPE.toUpperCase()) return EDU_PROTECT_COVERAGE_TYPE;
  return COVERAGE_OPTIONS.find((option) => option.toUpperCase() === coverage.toUpperCase()) || coverage;
}

function normalizeCurrencyCode(value) {
  const currency = String(value || "").trim();
  return CURRENCY_VALUE_ALIASES[currency] || currency;
}

function normalizeWordingType(value) {
  const wording = String(value || "").trim();
  return WORDING_VALUE_ALIASES[wording] || wording;
}

function normalizeDateInput(value) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join("-");
}

function formatNumberInput(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function numberValue(value) {
  return Number(String(value || "").replace(/\D/g, ""));
}

function toDateInputValue(value) {
  const text = String(value || "").trim();
  const ddmmyyyySlash = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyySlash) return `${ddmmyyyySlash[1]}-${ddmmyyyySlash[2]}-${ddmmyyyySlash[3]}`;
  const ddmmyyyyDash = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyyDash) return `${ddmmyyyyDash[1]}-${ddmmyyyyDash[2]}-${ddmmyyyyDash[3]}`;
  const yyyymmdd = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return yyyymmdd ? `${yyyymmdd[3]}-${yyyymmdd[2]}-${yyyymmdd[1]}` : "";
}

function fromDateInputValue(value) {
  const text = String(value || "").trim();
  const yyyymmdd = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const ddmmyyyy = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[1]}/${ddmmyyyy[2]}/${ddmmyyyy[3]}`;
  if (yyyymmdd) return `${yyyymmdd[3]}/${yyyymmdd[2]}/${yyyymmdd[1]}`;
  const ddmmyyyySlash = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return ddmmyyyySlash ? `${ddmmyyyySlash[1]}/${ddmmyyyySlash[2]}/${ddmmyyyySlash[3]}` : normalizeDateInput(text);
}

function normalizeTravelCoverageType(value) {
  const coverage = String(value || "").trim().toLowerCase();
  if (coverage.includes("domestik")) return "Domestik";
  if (coverage.includes("internasional") || coverage.includes("international")) return "International";
  return "";
}

function getTravelCoverageRules(coverageType) {
  return TRAVEL_SAFE_COVERAGE_RULES[normalizeTravelCoverageType(coverageType)] || null;
}

function normalizeTravelExtensionItem(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/^[a-z]\.\s*/, "")
    .replace(/^(\d+)\.\s*/, "")
    .replace(/[^a-z0-9* ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getTravelExtensionRule(coverageType, value) {
  const rules = getTravelCoverageRules(coverageType);
  if (!rules) return null;
  const normalizedKey = normalizeTravelExtensionItem(value);
  return rules.extensions[normalizedKey] || null;
}

function applyTravelCoverageDefaults(coverageType) {
  const rules = getTravelCoverageRules(coverageType);
  if (!rules) return {};
  return {
    currencyCode: rules.currency,
    travelAccidentMin: rules.accident.min ? formatNumberInput(rules.accident.min) : "",
    travelAccidentMax: rules.accident.max ? formatNumberInput(rules.accident.max) : "",
    travelAccidentRate: rules.accident.rate || "",
  };
}

function applyTravelExtensionDefaults(coverageType, item, currentSelection = {}) {
  const rule = getTravelExtensionRule(coverageType, item);
  if (!rule) return currentSelection;
  const nextSelection = { ...currentSelection };
  if (!nextSelection.limit) nextSelection.limit = rule.min ? formatNumberInput(rule.min) : "";
  if (!nextSelection.rate) nextSelection.rate = rule.rate || "";
  return nextSelection;
}

function patchTravelExtensionsByCoverage(form, coverageType) {
  if (!form.travelExtensions) return form.travelExtensions || {};
  const entries = Object.entries(form.travelExtensions || {});
  if (!entries.length) return form.travelExtensions;
  return entries.reduce((acc, [item, currentSelection]) => {
    const selection = { ...(currentSelection || {}) };
    if (selection.enabled) {
      acc[item] = applyTravelExtensionDefaults(coverageType, item, selection);
      return acc;
    }
    acc[item] = selection;
    return acc;
  }, {});
}

function getTravelExtensionGroups(coverageType) {
  return TRAVEL_SAFE_EXTENSION_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => Boolean(getTravelExtensionRule(coverageType, item))),
    }))
    .filter((group) => group.items.length);
}

function getInsuredLookup(code) {
  return INSURED_LOOKUP[String(code || "").trim()] || null;
}

function npAModeFromCriteria(criteria, hasMin, hasMax) {
  if (criteria === "setara") return "Setara dengan nilai tertentu";
  if (criteria === "lebih_besar") return "Memiliki nilai minimum";
  if (criteria === "kurang_dari") return "Memiliki nilai maksimum";
  if (criteria === "antara" || (hasMin && hasMax)) return "Memiliki rentang minimum dan maksimum";
  if (hasMin) return "Setara dengan nilai tertentu";
  if (hasMax) return "Memiliki nilai maksimum";
  return "Setara dengan nilai tertentu";
}

function npCriteriaFromMode(mode) {
  if (mode === "Memiliki nilai minimum") return "lebih_besar";
  if (mode === "Memiliki nilai maksimum") return "kurang_dari";
  if (mode === "Memiliki rentang minimum dan maksimum") return "antara";
  return "setara";
}

function npAFlagsFromMode(mode) {
  return {
    hasNpAMin: mode !== "Memiliki nilai maksimum",
    hasNpAMax: mode === "Memiliki nilai maksimum" || mode === "Memiliki rentang minimum dan maksimum",
  };
}

function makeInitialForm(product, row = null) {
  const savedForm = row?.formData || {};
  const baseForm = {
    product: product.title,
    insuredCode: row?.partnerCode || "",
    insuredName: row?.partnerName || "",
    npwp: "",
    correspondenceAddress: "",
    correspondencePhone: "",
    correspondenceEmail: row?.pic || "",
    acquisitionCode: "",
    hasPolicyReference: false,
    hasMasterPolicyNo: false,
    hasPksNo: false,
    masterPolicyNo: row?.policyNo || "",
    pksNo: row?.pksNo || "",
    hasQqTambahan: false,
    qqTambahan: "",
    additionalBenefitSelection: "",
    additionalBenefit: "",
    additionalBenefits: {},
    startDate: "",
    endDate: "",
    pksDocumentName: "",
    pksDocumentNames: [],
    pksDocuments: [],
    coverageType: product.slug === "trip-guard" ? TRIP_GUARD_COVERAGE_TYPE : product.slug === "edu-protect" ? EDU_PROTECT_COVERAGE_TYPE : "",
    travelNpCriteria: product.slug === TRAVEL_SAFE_SLUG ? "Minimum dan Maksimum" : "",
    travelAccidentMin: "",
    travelAccidentMax: "",
    travelAccidentRate: "",
    travelMedicalMin: "",
    travelMedicalMax: "",
    travelMedicalPercent: "50",
    travelMedicalRate: "0,10",
    hasTravelMedicalSetting: false,
    travelAssistanceEnabled: false,
    travelExtensions: {},
    productCode: product.code,
    hasAgeLimit: false,
    ageLoadingMode: "",
    ageLoadingPercent: "",
    ageMin: "",
    ageMax: "",
    npCriteria: "antara",
    currencyCode: "Rupiah Indonesia (IDR)",
    hasNpAMin: true,
    hasNpAMax: false,
    npAMode: "Setara dengan nilai tertentu",
    hasNpBPercent: false,
    hasNpCPercent: false,
    npAMin: "",
    npAMax: "",
    npBPercent: "100",
    npCPercent: "10",
    riskClass: "",
    riskExposure: "",
    riskAppetite: "",
    riskScoring: "",
    riskClassification: "",
    premiumBasis: "",
    baseRate: "",
    fixedPremium: "",
    hasDeductible: false,
    deductible: "",
    wordingType: product.slug === TRAVEL_SAFE_SLUG ? TRAVEL_SAFE_WORDING_OPTIONS[0] : normalizeWordingType(product.wording || "PSAKDI"),
    clauses: [],
    hasAdditionalClauses: false,
    additionalClauseTitle: "",
    additionalClauseDescription: "",
    customClauses: [],
    hasSpecialTerms: false,
    specialTerms: row ? "Ketentuan khusus mengikuti PKS dan wording yang disetujui underwriting." : "",
    underwritingNote: row ? "Siap digunakan sebagai acuan realisasi pada proses terkait." : "",
    hasPolicyFeeSetting: false,
    policyFee: "0",
    hasDiscountSetting: false,
    hasCommissionSetting: false,
    discountPercent: "0",
    commissionPercent: "0",
    workflowLogs: [],
  };

  const mergedForm = {
    ...baseForm,
    ...savedForm,
    product: savedForm.product || baseForm.product,
    productCode: savedForm.productCode || baseForm.productCode,
    masterPolicyNo: savedForm.masterPolicyNo || baseForm.masterPolicyNo,
    pksNo: savedForm.pksNo || baseForm.pksNo,
  };

  const travelCoverageDefaults = product.slug === TRAVEL_SAFE_SLUG ? applyTravelCoverageDefaults(mergedForm.coverageType) : {};
  const normalizedAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(mergedForm.additionalBenefits);
  const legacyAdditionalBenefit = normalizeLifeGuardAdditionalBenefit(mergedForm.additionalBenefit);
  const legacyLifeGuardAdditionalBenefits = product.slug === "life-guard" && legacyAdditionalBenefit
    ? {
        [legacyAdditionalBenefit]: {
          enabled: true,
          sumInsured: String(mergedForm.npAMin || ""),
          rate: String(mergedForm.additionalBenefitRate || ""),
          premiumMode: LIFE_GUARD_PREMIUM_MODE_SEPARATE,
          premium: "",
        },
      }
    : {};
  const lifeGuardAdditionalBenefits = product.slug === "life-guard"
    ? { ...legacyLifeGuardAdditionalBenefits, ...normalizedAdditionalBenefits }
    : normalizedAdditionalBenefits;
  const lifeGuardAdditionalBenefitItems = getLifeGuardAdditionalBenefitItems(lifeGuardAdditionalBenefits);
  const lifeGuardPrimaryAdditionalBenefit = lifeGuardAdditionalBenefitItems[0] || "";

  return {
    ...mergedForm,
    acquisitionCode: normalizeAcquisitionSource(mergedForm.acquisitionCode),
    coverageType: product.slug === "trip-guard" ? TRIP_GUARD_COVERAGE_TYPE : product.slug === "edu-protect" ? EDU_PROTECT_COVERAGE_TYPE : product.slug === TRAVEL_SAFE_SLUG ? mergedForm.coverageType : normalizeCoverageType(mergedForm.coverageType),
    wordingType: product.slug === TRAVEL_SAFE_SLUG ? TRAVEL_SAFE_WORDING_OPTIONS[0] : normalizeWordingType(mergedForm.wordingType),
    currencyCode: normalizeCurrencyCode(mergedForm.currencyCode || travelCoverageDefaults.currencyCode),
    additionalBenefits: product.slug === "life-guard" ? lifeGuardAdditionalBenefits : {},
    additionalBenefit: product.slug === "life-guard" ? lifeGuardPrimaryAdditionalBenefit : "",
    additionalBenefitRate: product.slug === "life-guard" ? String(lifeGuardAdditionalBenefits?.[lifeGuardPrimaryAdditionalBenefit]?.rate || "") : "",
    additionalBenefitSelection: product.slug === "life-guard" ? normalizeLifeGuardAdditionalBenefit(mergedForm.additionalBenefitSelection) : "",
    travelAccidentMin: mergedForm.travelAccidentMin || travelCoverageDefaults.travelAccidentMin || "",
    travelAccidentMax: mergedForm.travelAccidentMax || travelCoverageDefaults.travelAccidentMax || "",
    travelAccidentRate: mergedForm.travelAccidentRate || travelCoverageDefaults.travelAccidentRate || "",
    hasPolicyReference: Boolean(mergedForm.hasPolicyReference || mergedForm.hasMasterPolicyNo || mergedForm.hasPksNo || mergedForm.masterPolicyNo || mergedForm.pksNo),
    hasMasterPolicyNo: Boolean(mergedForm.hasMasterPolicyNo || mergedForm.masterPolicyNo),
    hasPksNo: Boolean(mergedForm.hasPksNo || mergedForm.pksNo),
    hasQqTambahan: Boolean(mergedForm.hasQqTambahan || mergedForm.qqTambahan),
    hasAgeLimit: Boolean(mergedForm.hasAgeLimit || mergedForm.ageMin || mergedForm.ageMax),
    ageLoadingMode: mergedForm.ageLoadingMode || (mergedForm.hasAgeLoading ? "Dikenakan loading" : ""),
    ageLoadingPercent: mergedForm.ageLoadingPercent || "",
    hasNpAMin: true,
    hasNpAMax: Boolean(mergedForm.hasNpAMax || mergedForm.npAMax),
    npAMode: NP_A_MODE_OPTIONS.includes(mergedForm.npAMode) ? mergedForm.npAMode : npAModeFromCriteria(mergedForm.npCriteria, Boolean(mergedForm.hasNpAMin || mergedForm.npAMin), Boolean(mergedForm.hasNpAMax || mergedForm.npAMax)),
    hasTravelMedicalSetting: Boolean(
      mergedForm.hasTravelMedicalSetting
      || (mergedForm.travelMedicalPercent && String(mergedForm.travelMedicalPercent) !== "50")
      || (mergedForm.travelMedicalRate && String(mergedForm.travelMedicalRate) !== "0,10")
    ),
    hasNpBPercent: Boolean(mergedForm.hasNpBPercent),
    hasNpCPercent: Boolean(mergedForm.hasNpCPercent),
    npBPercent: mergedForm.npBPercent || "100",
    npCPercent: mergedForm.npCPercent || "10",
    hasDeductible: Boolean(mergedForm.hasDeductible || mergedForm.deductible),
    hasAdditionalClauses: Boolean(mergedForm.hasAdditionalClauses || mergedForm.additionalClauseTitle || mergedForm.additionalClauseDescription || (mergedForm.customClauses || []).length),
    hasSpecialTerms: Boolean(mergedForm.hasSpecialTerms || mergedForm.specialTerms || mergedForm.underwritingNote),
    hasPolicyFeeSetting: Boolean(mergedForm.hasPolicyFeeSetting || (mergedForm.policyFee && mergedForm.policyFee !== "0")),
    hasDiscountSetting: Boolean(mergedForm.hasDiscountSetting || mergedForm.hasDiscountCommission || (mergedForm.discountPercent && mergedForm.discountPercent !== "0")),
    hasCommissionSetting: Boolean(mergedForm.hasCommissionSetting || mergedForm.hasDiscountCommission || (mergedForm.commissionPercent && mergedForm.commissionPercent !== "0")),
    premiumBasis: PREMIUM_BASIS_OPTIONS.includes(mergedForm.premiumBasis) ? mergedForm.premiumBasis : "",
    pksDocumentNames: Array.isArray(mergedForm.pksDocumentNames) ? mergedForm.pksDocumentNames : mergedForm.pksDocumentName ? [mergedForm.pksDocumentName] : [],
    pksDocuments: Array.isArray(mergedForm.pksDocuments) && mergedForm.pksDocuments.length
      ? mergedForm.pksDocuments
      : (Array.isArray(mergedForm.pksDocumentNames) ? mergedForm.pksDocumentNames : mergedForm.pksDocumentName ? [mergedForm.pksDocumentName] : []).map((name) => ({ name, note: "" })),
  };
}

function makeSimulationForm(product) {
  const travelSafeCoverage = product.slug === TRAVEL_SAFE_SLUG ? "International Non Schengen" : "";
  const travelSafeRules = travelSafeCoverage ? getTravelCoverageRules(travelSafeCoverage) : null;
  const lifeGuardNpAMin = "10000000";
  const travelSafeAccidentDefaults = {
    coverageType: travelSafeCoverage,
    ...applyTravelCoverageDefaults(travelSafeCoverage),
    travelMedicalRate: travelSafeRules?.accident?.secondaryRate || "0,10",
  };
  return {
    ...makeInitialForm(product),
    insuredCode: "009281",
    insuredName: "PT SIMULASI REKANAN NUSANTARA",
    npwp: "01.234.567.8-901.000",
    correspondenceAddress: "Gedung Cyber 2, Lt. 15, Jl. HR Rasuna Said Blok X-5, Jakarta Selatan",
    correspondencePhone: "081234567890",
    correspondenceEmail: "testing.rekanan@jasindo.co.id",
    acquisitionCode: "Perusahaan",
    hasPolicyReference: true,
    hasMasterPolicyNo: true,
    hasPksNo: true,
    masterPolicyNo: `P-SRN-${product.code}-2026-001`,
    pksNo: `PKS-SRN-${product.code}-2026-001`,
    hasQqTambahan: true,
    qqTambahan: "QQ Peserta Rekanan",
    startDate: "01/07/2026",
    endDate: "30/06/2027",
    pksDocumentName: "PKS-SRN-2026-001.pdf",
    pksDocumentNames: ["PKS-SRN-2026-001.pdf"],
    pksDocuments: [{ name: "PKS-SRN-2026-001.pdf", note: "Dokumen PKS utama." }],
    coverageType: product.slug === "trip-guard" ? TRIP_GUARD_COVERAGE_TYPE : product.slug === "edu-protect" ? EDU_PROTECT_COVERAGE_TYPE : product.slug === "travel-safe" ? travelSafeCoverage : "Kecelakaan Diri",
    productCode: product.code,
    hasAgeLimit: true,
    ageLoadingMode: "Dikenakan loading",
    ageLoadingPercent: "10",
    ageMin: "5",
    ageMax: "65",
    npCriteria: "antara",
    currencyCode: product.slug === "travel-safe" ? travelSafeAccidentDefaults.currencyCode : "Rupiah Indonesia (IDR)",
    travelNpCriteria: "",
    travelAccidentMin: travelSafeAccidentDefaults.travelAccidentMin || "100.000",
    travelAccidentMax: travelSafeAccidentDefaults.travelAccidentMax || "200.000",
    travelAccidentRate: travelSafeAccidentDefaults.travelAccidentRate || "0,07",
    travelMedicalMin: travelSafeAccidentDefaults.travelAccidentMin ? formatNumberInput(String(Math.round(numberValue(travelSafeAccidentDefaults.travelAccidentMin) * 0.5))) : "",
    travelMedicalMax: travelSafeAccidentDefaults.travelAccidentMax ? formatNumberInput(String(Math.round(numberValue(travelSafeAccidentDefaults.travelAccidentMax) * 0.5))) : "",
    hasTravelMedicalSetting: true,
    travelMedicalPercent: "50",
    travelMedicalRate: travelSafeAccidentDefaults.travelMedicalRate || "0,10",
    travelAssistanceEnabled: true,
    travelExtensions: product.slug === "travel-safe" ? {
      "Perlindungan Bagasi Pribadi": applyTravelExtensionDefaults(travelSafeCoverage, "Perlindungan Bagasi Pribadi", { enabled: true, premium: "0" }),
      "Penundaan Perjalanan": applyTravelExtensionDefaults(travelSafeCoverage, "Penundaan Perjalanan", { enabled: true, premium: "0" }),
    } : {},
    additionalBenefits: product.slug === "life-guard" ? {
      [LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS[0]]: {
        enabled: true,
        sumInsured: formatNumberInput(lifeGuardNpAMin),
        rate: "0,12",
        premium: "3.000",
        premiumMode: LIFE_GUARD_PREMIUM_MODE_SEPARATE,
      },
    } : {},
    additionalBenefitSelection: "",
    additionalBenefit: product.slug === "life-guard" ? LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS[0] : "",
    additionalBenefitRate: product.slug === "life-guard" ? "0,12" : "",
    hasNpAMin: true,
    hasNpAMax: true,
    npAMode: "Memiliki rentang minimum dan maksimum",
    hasNpBPercent: false,
    hasNpCPercent: false,
    npAMin: lifeGuardNpAMin,
    npAMax: "50000000",
    npBPercent: "100",
    npCPercent: "10",
    riskClass: "Kelas III",
    riskExposure: "Tersebar",
    riskAppetite: "Very Low Appetite",
    riskScoring: "85",
    riskClassification: "Very Low Risk",
    premiumBasis: "Tarif premi dengan minimum premi",
    baseRate: "0,124",
    fixedPremium: "1000",
    hasDeductible: true,
    deductible: "Nihil",
    wordingType: product.slug === "travel-safe" ? TRAVEL_SAFE_WORDING_OPTIONS[0] : "Polis Standar Asuransi Kecelakaan Diri Indonesia",
    clauses: product.slug === "travel-safe" ? [] : ["Klausul Batasan Tanggung Jawab", "Klausul Pembayaran Premi", "Klausul Usia"],
    hasAdditionalClauses: product.slug === "travel-safe" ? false : true,
    additionalClauseTitle: "",
    additionalClauseDescription: "",
    customClauses: product.slug === "travel-safe" ? [] : [{ id: "sim-1", title: "Subjectivity Data Peserta", description: "Data peserta wajib diterima maksimal H+1 sejak tanggal realisasi." }],
    hasSpecialTerms: true,
    specialTerms: "Simulasi T&C: peserta aktif rekanan, data realisasi dikirim maksimal H+1, dan premi mengikuti jadwal billing PKS.",
    underwritingNote: "Data simulasi untuk testing alur Maker, Checker, dan Approver.",
    hasPolicyFeeSetting: true,
    policyFee: "0",
    hasDiscountSetting: true,
    hasCommissionSetting: true,
    discountPercent: "0",
    commissionPercent: "0",
    workflowLogs: [],
  };
}

function buildSubmittedForm(form) {
  const isLifeGuardProduct = String(form.product || "").trim().toLowerCase() === "life guard";
  const syncedAdditionalBenefits = isLifeGuardProduct
    ? Object.entries(normalizeLifeGuardAdditionalBenefits(form.additionalBenefits)).reduce((accumulator, [label, item]) => {
      accumulator[label] = {
        ...item,
        sumInsured: String(item?.enabled ? form.npAMin || "" : item?.sumInsured || ""),
      };
      return accumulator;
    }, {})
    : form.additionalBenefits;
  const syncedAdditionalBenefitItems = Object.entries(syncedAdditionalBenefits).filter(([, item]) => item?.enabled);
  const syncedPrimaryAdditionalBenefit = isLifeGuardProduct ? (syncedAdditionalBenefitItems[0]?.[0] || "") : "";
  const period = [form.startDate, form.endDate].filter(Boolean).join(" - ");
  return {
    ...form,
    additionalBenefits: syncedAdditionalBenefits,
    additionalBenefit: isLifeGuardProduct ? syncedPrimaryAdditionalBenefit : form.additionalBenefit,
    additionalBenefitRate: isLifeGuardProduct ? String(syncedAdditionalBenefits?.[syncedPrimaryAdditionalBenefit]?.rate || "") : form.additionalBenefitRate,
    workflowLogs: buildWorkflowActivityLogs({ form }),
    partnerName: form.insuredName,
    partnerCode: form.insuredCode,
    pksNo: form.pksNo || form.masterPolicyNo,
    policyNo: form.masterPolicyNo || form.pksNo,
    period,
    picEmail: form.correspondenceEmail,
    wording: form.wordingType,
    benefitSummary: form.coverageType,
  };
}

function FormInput({ label, value, onChange, placeholder = "", readOnly = false, type = "text", icon: Icon = null, prefix = "", required = false }) {
  const inputRef = React.useRef(null);
  const isDateInput = type === "date";

  function openDatePicker() {
    if (!isDateInput || readOnly || !inputRef.current) return;
    inputRef.current.focus();
    if (typeof inputRef.current.showPicker === "function") inputRef.current.showPicker();
  }

  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-slate-800">
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </span>
      <div className={cls("relative", isDateInput && !readOnly && "cursor-pointer")} onClick={openDatePicker}>
        {Icon ? <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E9AB6]" aria-hidden="true" /> : null}
        {prefix ? <span className={cls("pointer-events-none absolute top-1/2 -translate-y-1/2 text-[13px] text-slate-500", Icon ? "left-9" : "left-3.5")} aria-hidden="true">{prefix}</span> : null}
        <input
          ref={inputRef}
          type={type}
          value={value || ""}
          readOnly={readOnly}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={cls("h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 read-only:cursor-not-allowed read-only:bg-slate-50 read-only:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10", Icon ? "pl-10" : "", prefix && Icon ? "pl-[4.75rem]" : "", prefix && !Icon ? "pl-10" : "")}
        />
      </div>
    </label>
  );
}

function FormSelect({ label, value, onChange, options, disabled = false, placeholder = "", required = false }) {
  const isPlaceholder = !value;
  return (
    <label className="block">
      {label ? (
        <span className="mb-1.5 block text-[13px] font-semibold text-slate-800">
          {label}
          {required ? <span className="ml-1 text-red-500">*</span> : null}
        </span>
      ) : null}
      <div className="relative">
        <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={cls("h-[44px] w-full appearance-none rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 pr-10 text-[14px] outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10", isPlaceholder ? "text-slate-500" : "text-slate-800")}>
          {placeholder ? <option value="" disabled hidden>{placeholder}</option> : null}
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
    </label>
  );
}

function FormTextarea({ label, value, onChange, placeholder = "", readOnly = false, required = false }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-slate-800">
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </span>
      <textarea value={value} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} className="w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 py-3 text-[14px] leading-6 text-slate-800 outline-none transition placeholder:text-slate-500 read-only:cursor-not-allowed read-only:bg-slate-50 read-only:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10" />
    </label>
  );
}

function FormFileUpload({ label, value, onChange, disabled = false, multiple = false, required = false }) {
  const documents = Array.isArray(value)
    ? value.map((item) => typeof item === "string" ? { name: item, note: "" } : item).filter((item) => item?.name)
    : value?.trim()
      ? [{ name: value.trim(), note: "" }]
      : [];

  return (
    <div className="block">
      {label ? (
        <span className="mb-1.5 block text-[13px] font-semibold text-slate-800">
          {label}
          {required ? <span className="ml-1 text-red-500">*</span> : null}
        </span>
      ) : null}
      <div className={cls("rounded-[10px] border border-[#D5DDE6] bg-white p-2", disabled && "bg-slate-50")}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex min-h-[38px] min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 text-[13px] text-slate-800">
            <Upload className="h-4 w-4 shrink-0 text-[#7E9AB6]" aria-hidden="true" />
            <span className={cls("min-w-0 truncate", !documents.length && "text-slate-500")}>{documents.length ? `${documents.length} dokumen dipilih` : "Belum ada dokumen dipilih"}</span>
          </div>
          <div className="flex gap-2">
            <label className={cls("inline-flex h-[38px] cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-[13px] font-medium transition", disabled ? "cursor-not-allowed bg-slate-200 text-slate-400" : "border border-[#D5DDE6] bg-white text-slate-700 hover:bg-slate-50")}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              {documents.length ? "Tambah Dokumen" : "Unggah Dokumen"}
              <input
                type="file"
                className="sr-only"
                disabled={disabled}
                multiple={multiple}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                onChange={(event) => {
                  const files = Array.from(event.target.files || []);
                  if (files.length) onChange(multiple ? [...documents, ...files.map((file) => ({ name: file.name, note: "" }))] : [{ name: files[0].name, note: "" }]);
                  event.target.value = "";
                }}
              />
            </label>
            {documents.length && !disabled ? (
              <button type="button" onClick={() => onChange(multiple ? [] : "")} className="grid h-[38px] w-[38px] place-items-center rounded-lg border border-[#D5DDE6] bg-white text-slate-500 hover:bg-slate-50" aria-label="Hapus dokumen">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
        {documents.length ? (
          <div className="mt-2 overflow-hidden rounded-lg border border-[#E5ECF3]">
            {documents.map((document, index) => (
              <div key={`${document.name}-${index}`} className="grid gap-2 border-b border-[#E5ECF3] bg-slate-50 px-3 py-2 text-[13px] text-slate-700 last:border-b-0 md:grid-cols-[minmax(0,1fr)_minmax(180px,0.8fr)_auto] md:items-center">
                <span className="min-w-0 truncate font-semibold">{document.name}</span>
                <input value={document.note || ""} readOnly={disabled} onChange={(event) => onChange(documents.map((item, itemIndex) => itemIndex === index ? { ...item, note: event.target.value } : item))} placeholder="Keterangan dokumen" className="h-8 rounded-lg border border-[#D5DDE6] bg-white px-2.5 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 read-only:bg-slate-100 focus:border-[#0A4D82] focus:ring-2 focus:ring-[#0A4D82]/10" />
                {!disabled ? <button type="button" onClick={() => onChange(documents.filter((_, itemIndex) => itemIndex !== index))} className="justify-self-start text-xs font-semibold text-red-600 hover:text-red-700 md:justify-self-end">Hapus</button> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ToggleQuestionCard({ checked, disabled = false, title, description, onToggle, children, showAccent = true }) {
  return (
    <div className={cls("overflow-hidden rounded-[10px] border border-[#D5DDE6] bg-white", checked && showAccent && "border-[#0A4D82] ring-4 ring-[#0A4D82]/10")}>
      <label className={cls("flex min-h-[54px] items-center gap-3 px-3.5 py-3", disabled ? "cursor-not-allowed bg-slate-50" : "cursor-pointer")}>
        <input type="checkbox" checked={Boolean(checked)} disabled={disabled} aria-expanded={Boolean(checked)} onChange={(event) => onToggle(event.target.checked)} className="h-4 w-4 accent-[#004B78]" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">{title}</span>
          {description ? <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">{description}</span> : null}
        </span>
        <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-400 transition", checked && "rotate-180", showAccent && "text-[#0A4D82]")} aria-hidden="true" />
      </label>
      {checked ? <div className="border-t border-[#D5DDE6] bg-slate-50 p-3.5">{children}</div> : null}
    </div>
  );
}

function SectionPanel({ title, children, className = "" }) {
  return (
    <section className={cls("rounded-2xl border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5", className)}>
      {title ? (
        <div className="mb-4">
          <div className="text-[18px] font-bold tracking-tight text-slate-900">{title}</div>
        </div>
      ) : null}
      {children}
    </section>
  );
}

function WorkflowStatusPanel({ configStatus, canEdit }) {
  const statusLabel = WORKFLOW_STATUS_LABELS[configStatus] || "Draft";

  return (
    <SectionPanel title="Status">
      <div className="inline-flex items-center gap-1 rounded-[10px] border border-[#D8E1EA] bg-[#F8FBFE] px-3 py-2 text-[12px] font-medium text-[#304B68]">
        <span>Status:</span>
        <span className="font-semibold text-[#0A4D82]">{statusLabel}</span>
        {!canEdit ? <span className="text-[#64748B]">Read only</span> : null}
      </div>
    </SectionPanel>
  );
}

function WorkflowActivityLog({ logs, draft, canEdit, configStatus, onDraftChange, onAdd, onEdit, onCancelEdit, onRemove }) {
  const isEditing = Boolean(draft.editingId);
  const pageSize = 10;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedLogs = logs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <SectionPanel title="Catatan *">
      <div className="grid gap-3">
        {canEdit ? (
          <div className="rounded-2xl border border-[#D8E1EA] bg-slate-50 p-4">
            <textarea value={draft.note} onChange={(event) => onDraftChange("note", event.target.value)} placeholder="Berikan catatan" rows={4} className="w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 py-3 text-[14px] leading-6 text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10" />
            <div className="mt-3 flex justify-end gap-2">
              {isEditing ? (
                <button type="button" onClick={onCancelEdit} className="h-10 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
                  Batal
                </button>
              ) : null}
              <button type="button" onClick={onAdd} disabled={!draft.note.trim()} className="h-10 rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-slate-400">
                {isEditing ? "Simpan" : "Kirim"}
              </button>
            </div>
          </div>
        ) : null}

        {logs.length ? pagedLogs.map((item) => {
          const itemId = item.id || `${item.timestamp}-${item.title}`;
          const canManage = canEdit && canManageWorkflowLog(item, configStatus);

          return (
          <div key={itemId} className="rounded-2xl border border-[#D8E1EA] bg-white px-4 py-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-800">{getWorkflowActorDisplay(item)}</span>
              {item.timestamp ? <span className="text-slate-500">â€¢ {item.timestamp}</span> : null}
              </div>
              {canManage ? (
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onEdit(item)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-semibold text-[#0A4D82] hover:bg-blue-50">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button type="button" onClick={() => onRemove(itemId)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-semibold text-red-600 hover:bg-red-50">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              ) : null}
            </div>
            <div className="text-sm leading-6 text-slate-700">{item.note || "-"}</div>
          </div>
          );
        }) : null}
        {logs.length > pageSize ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="text-[12px] font-medium text-slate-500">
              Halaman {currentPage} dari {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="h-8 rounded-lg border border-[#D5DDE6] bg-white px-3 text-[12px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE] disabled:cursor-not-allowed disabled:text-slate-400">
                Sebelumnya
              </button>
              <button type="button" disabled={currentPage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="h-8 rounded-lg border border-[#D5DDE6] bg-white px-3 text-[12px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE] disabled:cursor-not-allowed disabled:text-slate-400">
                Selanjutnya
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}

function RequiredItemsNotice({ items }) {
  const [expanded, setExpanded] = useState(false);
  if (!items.length) return null;
  const preview = items[0];

  return (
    <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 text-sm text-amber-900">
      <button type="button" onClick={() => setExpanded((value) => !value)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#C1892E]" />
            <span>Yang masih perlu dilengkapi</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">{items.length}</span>
          </div>
          {!expanded ? <div className="mt-1 truncate text-[12px] text-amber-800">{preview}</div> : null}
        </div>
        <ChevronDown className={cls("mt-0.5 h-4 w-4 shrink-0 text-amber-800 transition", expanded && "rotate-180")} />
      </button>
      {expanded ? (
        <div className="space-y-2 border-t border-amber-200 px-4 py-3 text-[12px] leading-5">
          {items.map((item) => (
            <div key={item} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C1892E]" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function LightweightRekananConfigPage({ productSlug, row, renewal = false, detailOnly = false, onStatusChange, onBack }) {
  const product = PRODUCT_PAGES[productSlug] || lifeGuard;
  const isTravelSafeProduct = productSlug === TRAVEL_SAFE_SLUG;
  const isLifeGuardProduct = productSlug === "life-guard";
  const isPackageProduct = PACKAGE_PRODUCT_SLUGS.includes(productSlug);
  const resolvedConfigStatus = renewal ? row?.renewalWorkflowStatus || "Draft" : statusFromRow(row);
  const [roleView, setRoleView] = useState(() => defaultRoleForWorkflowStatus(resolvedConfigStatus));
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [configStatus, setConfigStatus] = useState(resolvedConfigStatus);
  const [stepIndex, setStepIndex] = useState(0);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [form, setForm] = useState(() => makeInitialForm(product, row));
  const [activityDraft, setActivityDraft] = useState({ note: "", editingId: "" });
  const [openClauseWordings, setOpenClauseWordings] = useState({});
  const [clauseSearch, setClauseSearch] = useState("");
  const [clauseLibraryOpen, setClauseLibraryOpen] = useState(false);
  const [travelExtensionOpen, setTravelExtensionOpen] = useState("");
  const activeClauseLibrary = isTravelSafeProduct ? [] : CLAUSE_LIBRARY;
  const stepValidationMessages = buildStepValidationMessages(form);
  const stepCompletion = getStepCompletion(stepValidationMessages);
  const { canEdit, actionLabel: finalActionLabel } = getRekananEditMode({ roleView, configStatus, detailOnly });
  const currentStepErrors = stepValidationMessages[stepIndex] || [];
  const allStepErrors = stepValidationMessages.flat();
  const noticeItems = stepIndex === FORM_STEPS.length - 1 ? allStepErrors : currentStepErrors;
  const canSubmit = canAdvanceRekananWorkflow({ actionLabel: finalActionLabel, stepValidationMessages });
  const workflowActivityLogs = buildWorkflowActivityLogs({
    form,
  });

  function patchForm(key, value) {
    if (!canEdit) return;
    setDraftSaved(false);
    if (key === "npAMin" && product.slug === "life-guard") {
      setForm((current) => {
        const nextAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(current.additionalBenefits);
        const nextSumInsured = String(value || "");
        const syncedAdditionalBenefits = Object.entries(nextAdditionalBenefits).reduce((accumulator, [label, item]) => {
          if (!item?.enabled) {
            accumulator[label] = item;
            return accumulator;
          }
          accumulator[label] = { ...item, sumInsured: nextSumInsured };
          return accumulator;
        }, {});

        return {
          ...current,
          [key]: value,
          additionalBenefits: syncedAdditionalBenefits,
        };
      });
      return;
    }
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchInsuredCode(value) {
    if (!canEdit) return;
    const nextValue = String(value || "");
    const trimmedValue = nextValue.trim();
    const lookup = /^\d+$/.test(trimmedValue) ? getInsuredLookup(trimmedValue) : null;
    setDraftSaved(false);
    setForm((current) => {
      if (lookup) {
        return {
          ...current,
          insuredCode: nextValue,
          ...lookup,
        };
      }
      return {
        ...current,
        insuredCode: nextValue,
        insuredName: trimmedValue ? nextValue : "",
        npwp: "",
        correspondenceAddress: "",
      };
    });
  }

  function toggleSpecialPercent(flagKey, valueKey, defaultValue, checked) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      [flagKey]: checked,
      [valueKey]: checked ? current[valueKey] || defaultValue : defaultValue,
    }));
  }

  function patchDeathBenefitMode(mode) {
    if (!canEdit) return;
    const flags = npAFlagsFromMode(mode);
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      ...flags,
      npAMode: mode,
      npCriteria: npCriteriaFromMode(mode),
      npAMin: flags.hasNpAMin ? current.npAMin : "",
      npAMax: flags.hasNpAMax ? current.npAMax : "",
    }));
  }

  function toggleOptionalFields(flagKey, checked, fieldsToClear, defaultValues = {}) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => {
      const next = { ...current, [flagKey]: checked };
      if (!checked) {
        fieldsToClear.forEach((field) => {
          next[field] = Array.isArray(current[field]) ? [] : defaultValues[field] || "";
        });
      } else {
        fieldsToClear.forEach((field) => {
          if (!current[field] && defaultValues[field] !== undefined) next[field] = defaultValues[field];
        });
      }
      return next;
    });
  }

  function togglePolicyReference(checked) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      hasPolicyReference: checked,
      hasMasterPolicyNo: checked ? current.hasMasterPolicyNo : false,
      hasPksNo: checked ? current.hasPksNo : false,
    }));
  }

  function togglePolicyIdentifier(flagKey, valueKey, checked) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      [flagKey]: checked,
    }));
  }

  function toggleClause(clause) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      clauses: current.clauses.includes(clause) ? current.clauses.filter((item) => item !== clause) : [...current.clauses, clause],
    }));
  }

  function toggleClauseWording(clause) {
    setOpenClauseWordings((current) => ({ ...current, [clause]: !current[clause] }));
  }

  function addClauseFromLibrary(clause) {
    if (!canEdit || !clause || form.clauses.includes(clause)) return;
    toggleClause(clause);
    setClauseSearch("");
    setClauseLibraryOpen(false);
  }

  function addCustomClause() {
    if (!canEdit || !form.additionalClauseTitle.trim()) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      additionalClauseTitle: "",
      additionalClauseDescription: "",
      customClauses: [
        ...current.customClauses,
        {
          id: `clause-${Date.now().toString(36)}`,
          title: current.additionalClauseTitle.trim(),
          description: current.additionalClauseDescription.trim(),
        },
      ],
    }));
  }

  function removeCustomClause(id) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({ ...current, customClauses: current.customClauses.filter((item) => item.id !== id) }));
  }

  function addLifeGuardAdditionalBenefit(value) {
    if (!canEdit) return;
    const normalized = normalizeLifeGuardAdditionalBenefit(value);
    if (!normalized) return;
    setDraftSaved(false);
    setForm((current) => {
      const currentAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(current.additionalBenefits);
      const nextItem = currentAdditionalBenefits[normalized] || { enabled: false, rate: "", premium: "", premiumMode: LIFE_GUARD_PREMIUM_MODE_SEPARATE };
      const updatedItem = { ...nextItem, enabled: true, sumInsured: String(current.npAMin || "") };
      const additionalBenefits = {
        ...currentAdditionalBenefits,
        [normalized]: updatedItem,
      };
      const activeLifeGuardItems = getLifeGuardAdditionalBenefitItems(additionalBenefits);
      const primaryItem = activeLifeGuardItems[0] || "";
      return {
        ...current,
        additionalBenefits,
        additionalBenefit: primaryItem,
        additionalBenefitRate: String(additionalBenefits?.[primaryItem]?.rate || ""),
        additionalBenefitSelection: "",
      };
    });
  }

  function removeLifeGuardAdditionalBenefit(value) {
    if (!canEdit) return;
    const normalized = normalizeLifeGuardAdditionalBenefit(value);
    if (!normalized) return;
    setDraftSaved(false);
    setForm((current) => {
      const currentAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(current.additionalBenefits);
      const { [normalized]: _removed, ...remaining } = currentAdditionalBenefits;
      const activeLifeGuardItems = getLifeGuardAdditionalBenefitItems(remaining);
      const primaryItem = activeLifeGuardItems[0] || "";
      return {
        ...current,
        additionalBenefits: remaining,
        additionalBenefit: primaryItem,
        additionalBenefitRate: String(remaining?.[primaryItem]?.rate || ""),
        additionalBenefitSelection: normalized === current.additionalBenefitSelection ? "" : current.additionalBenefitSelection,
      };
    });
  }

  function patchActivityDraft(key, value) {
    if (!canEdit) return;
    setActivityDraft((current) => ({ ...current, [key]: value }));
  }

  function addWorkflowActivityLog() {
    if (!canEdit || !activityDraft.note.trim()) return;
    setDraftSaved(false);
    if (activityDraft.editingId) {
      setForm((current) => ({
        ...current,
        workflowLogs: (current.workflowLogs || []).map((item, index) => {
          const itemId = item.id || `log-${index}`;
          if (itemId !== activityDraft.editingId || !canManageWorkflowLog(item, configStatus)) return item;
          return { ...item, note: activityDraft.note.trim() };
        }),
      }));
      setActivityDraft({ note: "", editingId: "" });
      return;
    }
    const nextLog = {
      id: `workflow-${Date.now().toString(36)}`,
      actor: getWorkflowActorFromRole(roleView),
      actorRole: roleView,
      title: "",
      timestamp: formatWorkflowTimestamp(),
      note: activityDraft.note.trim(),
      workflowStatus: configStatus,
    };
    setForm((current) => ({ ...current, workflowLogs: [...(current.workflowLogs || []), nextLog] }));
    setActivityDraft({ note: "", editingId: "" });
  }

  function editWorkflowActivityLog(item) {
    if (!canEdit || !canManageWorkflowLog(item, configStatus)) return;
    setActivityDraft({ note: item.note || "", editingId: item.id || `${item.timestamp}-${item.title}` });
  }

  function cancelWorkflowActivityEdit() {
    setActivityDraft({ note: "", editingId: "" });
  }

  function removeWorkflowActivityLog(id) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      workflowLogs: (current.workflowLogs || []).filter((item, index) => {
        const itemId = item.id || `log-${index}`;
        return itemId !== id || !canManageWorkflowLog(item, configStatus);
      }),
    }));
    setActivityDraft((current) => (current.editingId === id ? { note: "", editingId: "" } : current));
  }

  function fillSimulationForm() {
    if (!canEdit) return;
    setDraftSaved(false);
    setValidationAttempted(false);
    setForm(makeSimulationForm(product));
  }

  function goToStep(targetIndex) {
    setStepIndex(targetIndex);
  }

  function moveNextStep() {
    if (currentStepErrors.length) {
      setValidationAttempted(true);
      return;
    }
    setStepIndex((current) => current + 1);
  }

  function saveDraft() {
    if (!canEdit) return;
    onStatusChange?.(configStatus, buildSubmittedForm(form));
    setDraftSaved(true);
  }

  function submitConfig() {
    if (stepIndex < FORM_STEPS.length - 1) return;
    if (!canSubmit) {
      setValidationAttempted(true);
      return;
    }
    if (detailOnly) return;
    const nextStatus = nextWorkflowStatus(roleView, configStatus);
    if (!nextStatus) return;
    setConfigStatus(nextStatus);
    setRoleView(defaultRoleForWorkflowStatus(nextStatus));
    setDraftSaved(false);
    onStatusChange?.(nextStatus, buildSubmittedForm(form));
  }

  function renderStepContent() {
    if (stepIndex === 0) {
      return (
        <div className="grid gap-4">
          <SectionPanel title="Data Tertanggung">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <FormInput label="Nama Rekanan" value={form.insuredCode} onChange={patchInsuredCode} readOnly={!canEdit} placeholder="PT Momotrip Axia Indonesia" icon={Hash} required />
              </div>
              {form.insuredCode ? (
                form.insuredName || form.npwp || form.correspondenceAddress ? (
                  <div className="md:col-span-2 rounded-2xl border border-[#D8E1EA] bg-[#F8FBFE] p-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="text-[12px] font-semibold text-slate-500">Nama Tertanggung</div>
                        <div className="mt-1 text-sm font-bold text-slate-900">{form.insuredName || "-"}</div>
                      </div>
                      <div>
                        <div className="text-[12px] font-semibold text-slate-500">NPWP</div>
                        <div className="mt-1 text-sm font-bold text-slate-900">{form.npwp || "-"}</div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="text-[12px] font-semibold text-slate-500">Alamat Tertanggung</div>
                        <div className="mt-1 text-sm leading-6 text-slate-700">{form.correspondenceAddress || "-"}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="md:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Data tertanggung belum ditemukan. Periksa kode tertanggung.
                  </div>
                )
              ) : null}
              <div className="md:col-span-2 grid gap-3 md:grid-cols-2">
                <FormInput label="Nomor Handphone" value={form.correspondencePhone} onChange={(value) => patchForm("correspondencePhone", value.replace(/[^0-9+]/g, ""))} readOnly={!canEdit} placeholder="08xxxxxxxxxx" icon={Phone} required />
                <FormInput label="Alamat Email" value={form.correspondenceEmail} onChange={(value) => patchForm("correspondenceEmail", value)} readOnly={!canEdit} placeholder="nama@email.com" icon={Mail} type="email" required />
              </div>
            </div>
          </SectionPanel>
          <SectionPanel title="Polis Induk">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <FormSelect label="Sumber Bisnis" value={form.acquisitionCode} onChange={(value) => patchForm("acquisitionCode", value)} disabled={!canEdit} options={ACQUISITION_OPTIONS} placeholder="Pilih sumber bisnis" required />
              </div>
              <div className="md:col-span-2">
                <ToggleQuestionCard checked={form.hasPolicyReference} disabled={!canEdit} title="Apakah terdapat Polis Induk atau PKS?" description="Centang jika rekanan sudah memiliki nomor Polis Induk, PKS, atau keduanya." onToggle={togglePolicyReference}>
                  <div className="grid gap-3">
                    <label className={cls("flex items-start gap-3 rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 py-3", canEdit ? "cursor-pointer hover:bg-slate-50" : "cursor-not-allowed bg-slate-50")}>
                      <input type="checkbox" checked={Boolean(form.hasMasterPolicyNo)} disabled={!canEdit} onChange={(event) => togglePolicyIdentifier("hasMasterPolicyNo", "masterPolicyNo", event.target.checked)} className="mt-1 h-4 w-4 accent-[#004B78]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-800">Ada Polis Induk</span>
                        <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">Pilih jika nomor polis induk sudah tersedia.</span>
                      </span>
                    </label>
                    {form.hasMasterPolicyNo ? (
                      <FormInput label="Nomor Polis Induk" value={form.masterPolicyNo} onChange={(value) => patchForm("masterPolicyNo", value.toUpperCase())} readOnly={!canEdit} placeholder="705.601.110.26.00001/000/000" icon={FileText} required={form.hasMasterPolicyNo} />
                    ) : null}
                    <label className={cls("flex items-start gap-3 rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 py-3", canEdit ? "cursor-pointer hover:bg-slate-50" : "cursor-not-allowed bg-slate-50")}>
                      <input type="checkbox" checked={Boolean(form.hasPksNo)} disabled={!canEdit} onChange={(event) => togglePolicyIdentifier("hasPksNo", "pksNo", event.target.checked)} className="mt-1 h-4 w-4 accent-[#004B78]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-800">Ada PKS</span>
                        <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">Pilih jika nomor PKS sudah tersedia.</span>
                      </span>
                    </label>
                    {form.hasPksNo ? (
                      <FormInput label="Nomor PKS" value={form.pksNo} onChange={(value) => patchForm("pksNo", value.toUpperCase())} readOnly={!canEdit} placeholder="PKS/705/VI/2026/001" icon={FileText} required={form.hasPksNo} />
                    ) : null}
                  </div>
                </ToggleQuestionCard>
              </div>
              <div className="md:col-span-2">
                <ToggleQuestionCard checked={form.hasQqTambahan} disabled={!canEdit} title="Apakah terdapat QQ tambahan?" description="Centang jika polis induk membutuhkan daftar QQ tambahan." onToggle={(checked) => toggleOptionalFields("hasQqTambahan", checked, ["qqTambahan"])}>
                  <FormTextarea label="Daftar QQ Tambahan" value={form.qqTambahan} onChange={(value) => patchForm("qqTambahan", value)} readOnly={!canEdit} placeholder="Contoh: QQ peserta rekanan" required={form.hasQqTambahan} />
                </ToggleQuestionCard>
              </div>
              <div className="md:col-span-2">
                <div className="mb-2 text-[13px] font-semibold text-slate-800">Jangka Waktu</div>
                <div className="grid gap-3 md:grid-cols-2">
                  <FormInput label="Mulai" value={toDateInputValue(form.startDate)} onChange={(value) => patchForm("startDate", fromDateInputValue(value))} readOnly={!canEdit} type="date" icon={CalendarDays} required />
                  <FormInput label="Berakhir" value={toDateInputValue(form.endDate)} onChange={(value) => patchForm("endDate", fromDateInputValue(value))} readOnly={!canEdit} type="date" icon={CalendarDays} required />
                </div>
              </div>
            </div>
          </SectionPanel>
        </div>
      );
    }
  if (stepIndex === 1) {
      const currencyPrefix = getCurrencyPrefix(form.currencyCode);
      const normalizedAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(form.additionalBenefits);
      const selectedLifeGuardBenefits = getLifeGuardAdditionalBenefitItems(normalizedAdditionalBenefits);
      const availableLifeGuardBenefits = LIFE_GUARD_ADDITIONAL_BENEFIT_OPTIONS.filter((item) => !selectedLifeGuardBenefits.includes(item));
      const patchLifeGuardAdditionalBenefit = (item, patch) => {
        if (!canEdit) return;
        setDraftSaved(false);
        setForm((current) => {
          const currentAdditionalBenefits = normalizeLifeGuardAdditionalBenefits(current.additionalBenefits);
          const nextAdditionalBenefit = {
            ...(currentAdditionalBenefits?.[item] || {}),
            ...patch,
            sumInsured: String(current.npAMin || ""),
          };
          const additionalBenefits = {
            ...(currentAdditionalBenefits || {}),
            [item]: nextAdditionalBenefit,
          };
          const activeLifeGuardItems = getLifeGuardAdditionalBenefitItems(additionalBenefits);
          const primaryItem = activeLifeGuardItems[0] || "";
          return {
            ...current,
            additionalBenefits,
            additionalBenefit: primaryItem,
            additionalBenefitRate: String(additionalBenefits?.[primaryItem]?.rate || ""),
          };
        });
      };
      if (isTravelSafeProduct) {
        const effectiveTravelMedicalPercent = String(form.travelMedicalPercent || "50");
        const computedMedicalMin = form.travelAccidentMin ? formatNumberInput(String(Math.round(numberValue(form.travelAccidentMin) * Number(effectiveTravelMedicalPercent.replace(",", ".")) / 100))) : "";
        const computedMedicalMax = form.travelAccidentMax ? formatNumberInput(String(Math.round(numberValue(form.travelAccidentMax) * Number(effectiveTravelMedicalPercent.replace(",", ".")) / 100))) : "";
        const medicalMin = form.travelMedicalMin || computedMedicalMin;
        const medicalMax = form.travelMedicalMax || computedMedicalMax;
        const hasTravelNpCriteria = Boolean(form.travelNpCriteria);
        const visibleTravelExtensionGroups = getTravelExtensionGroups(form.coverageType);
        const setTravelCoverage = (value) => {
          const defaults = applyTravelCoverageDefaults(value);
          setDraftSaved(false);
          setForm((current) => ({
            ...current,
            coverageType: value,
            ...defaults,
            travelExtensions: patchTravelExtensionsByCoverage(current, value),
          }));
        };
  const toggleTravelExtension = (item) => {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => {
      const currentItem = current.travelExtensions?.[item] || {};
      const isEnabled = !currentItem.enabled;
      const nextItem = {
        ...currentItem,
        enabled: isEnabled,
      };
      if (isEnabled) {
        nextItem.limit = currentItem.limit || applyTravelExtensionDefaults(current.coverageType, item, {}).limit || "";
        nextItem.rate = currentItem.rate || applyTravelExtensionDefaults(current.coverageType, item, {}).rate || "";
      }
      return {
        ...current,
        travelExtensions: {
          ...(current.travelExtensions || {}),
          [item]: nextItem,
        },
      };
    });
  };
  const isTravelExtensionGroupChecked = (group) => {
    return group.items.every((item) => Boolean(form.travelExtensions?.[item]?.enabled));
  };
  const travelCurrencyPrefix = getCurrencyPrefix(form.currencyCode);
  const patchTravelExtension = (item, patch) => {
          if (!canEdit) return;
          setDraftSaved(false);
          setForm((current) => ({
            ...current,
            travelExtensions: {
              ...(current.travelExtensions || {}),
              [item]: {
                ...(current.travelExtensions?.[item] || {}),
                ...patch,
              },
            },
          }));
        };
        return (
          <div className="grid gap-4">
            <SectionPanel title="Jenis Pertanggungan">
              <FormSelect label="" value={form.coverageType} onChange={setTravelCoverage} disabled={!canEdit} options={TRAVEL_SAFE_COVERAGE_LABELS} required />
            </SectionPanel>
            <SectionPanel title="Nilai Pertanggungan">
              <div className="grid gap-3">
                <FormSelect label="Mata Uang" value={form.currencyCode} onChange={(value) => patchForm("currencyCode", value)} disabled={!canEdit} options={CURRENCY_OPTIONS} required />
                <div className="rounded-[10px] border border-[#D5DDE6] bg-white p-3.5">
                  <div className="grid gap-3">
                    <FormSelect label="Metode" value={form.travelNpCriteria} onChange={(value) => patchForm("travelNpCriteria", value)} disabled={!canEdit} options={TRAVEL_SAFE_NP_CRITERIA_OPTIONS} placeholder="Pilih metode nilai pertanggungan" required />
                    <div className="grid gap-3 md:grid-cols-3">
                      {hasTravelNpCriteria && form.travelNpCriteria !== "Maksimum" ? (
                        <FormInput
                          label={form.travelNpCriteria === "Setara dengan" ? "Nilai Pertanggungan" : "Minimum"}
                          value={form.travelAccidentMin}
                          onChange={(value) => patchForm("travelAccidentMin", formatNumberInput(value))}
                          readOnly={!canEdit}
                          required
                          placeholder="Masukkan Nominal"
                          icon={Wallet}
                          prefix={travelCurrencyPrefix}
                        />
                      ) : null}
                      {hasTravelNpCriteria && (form.travelNpCriteria === "Maksimum" || form.travelNpCriteria === "Minimum dan Maksimum") ? (
                        <FormInput
                          label="Maksimum"
                          value={form.travelAccidentMax}
                          onChange={(value) => patchForm("travelAccidentMax", formatNumberInput(value))}
                          readOnly={!canEdit}
                          required={form.travelNpCriteria === "Maksimum" || form.travelNpCriteria === "Minimum dan Maksimum"}
                          placeholder="Masukkan Nominal"
                          icon={Wallet}
                          prefix={travelCurrencyPrefix}
                        />
                      ) : null}
                      <FormInput label="Tarif (%)" value={form.travelAccidentRate} onChange={(value) => patchForm("travelAccidentRate", value.replace(/[^0-9,]/g, ""))} readOnly={!canEdit} placeholder="0,15" icon={Percent} required />
                    </div>
                  </div>
                </div>
                <ToggleQuestionCard
                  checked={form.hasTravelMedicalSetting}
                  disabled={!canEdit}
                  title="Apakah terdapat pengaturan khusus Nilai Pertanggungan Perlindungan Medis?"
                  description=""
                  onToggle={(checked) => {
                    if (!canEdit) return;
                    setDraftSaved(false);
                    setForm((current) => {
                      const defaultPercent = current.travelMedicalPercent || "50";
                      const numericPercent = Number(String(defaultPercent).replace(",", ".")) || 50;
                      const nextComputedMin = current.travelAccidentMin ? formatNumberInput(String(Math.round(numberValue(current.travelAccidentMin) * numericPercent / 100))) : "";
                      const nextComputedMax = current.travelAccidentMax ? formatNumberInput(String(Math.round(numberValue(current.travelAccidentMax) * numericPercent / 100))) : "";
                      return {
                        ...current,
                        hasTravelMedicalSetting: checked,
                        travelMedicalPercent: checked ? defaultPercent : "50",
                        travelMedicalRate: checked ? current.travelMedicalRate || "0,10" : "0,10",
                        travelMedicalMin: checked ? current.travelMedicalMin || nextComputedMin : "",
                        travelMedicalMax: checked ? current.travelMedicalMax || nextComputedMax : "",
                      };
                    });
                  }}
                >
                  <div className="grid gap-3 md:grid-cols-3">
                    {hasTravelNpCriteria && form.travelNpCriteria !== "Maksimum" ? (
                      <FormInput
                        label={form.travelNpCriteria === "Setara dengan" ? "Nilai Pertanggungan" : "Minimum"}
                        value={medicalMin}
                        onChange={(value) => patchForm("travelMedicalMin", formatNumberInput(value))}
                        readOnly={!canEdit}
                        placeholder="Masukkan Nominal"
                        icon={Wallet}
                        prefix={travelCurrencyPrefix}
                      />
                    ) : null}
                    {hasTravelNpCriteria && (form.travelNpCriteria === "Maksimum" || form.travelNpCriteria === "Minimum dan Maksimum") ? (
                      <FormInput
                        label="Maksimum"
                        value={medicalMax}
                        onChange={(value) => patchForm("travelMedicalMax", formatNumberInput(value))}
                        readOnly={!canEdit}
                        placeholder="Masukkan Nominal"
                        icon={Wallet}
                        prefix={travelCurrencyPrefix}
                      />
                    ) : null}
                    <FormInput label="Tarif (%)" value={form.travelMedicalRate} onChange={(value) => patchForm("travelMedicalRate", value.replace(/[^0-9,]/g, ""))} readOnly={!canEdit} placeholder="0,10" icon={Percent} required={form.hasTravelMedicalSetting} />
                  </div>
                </ToggleQuestionCard>
              </div>
            </SectionPanel>
            <SectionPanel title="Manfaat Tambahan">
              <ToggleQuestionCard checked={form.travelAssistanceEnabled} disabled={!canEdit} title="Apakah terdapat bantuan medis dunia?" description="Centang jika Travel Safe memiliki tambahan perlindungan bantuan medis dunia." onToggle={(checked) => patchForm("travelAssistanceEnabled", checked)}>
              </ToggleQuestionCard>
              <div className="mt-2 grid gap-2">
                {visibleTravelExtensionGroups.map((group) => (
                  <div key={group.title} className="rounded-2xl border border-[#D8E1EA] bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setTravelExtensionOpen((current) => current === group.title ? "" : group.title)}
                        className="flex items-center gap-2 rounded-md px-1 py-1.5 text-left text-sm font-medium text-slate-900 disabled:cursor-not-allowed"
                      >
                        <span className={cls("grid h-4 w-4 place-items-center rounded border", isTravelExtensionGroupChecked(group) ? "border-[#0A4D82] bg-[#0A4D82]" : "border-[#B8C7D6] bg-white")}>
                          {isTravelExtensionGroupChecked(group) ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                        </span>
                        <span>{group.title}</span>
                        <ChevronDown className={cls("ml-auto h-4 w-4 text-slate-400 transition", travelExtensionOpen === group.title && "rotate-180 text-[#0A4D82]")} aria-hidden="true" />
                      </button>
                    </div>
                    {travelExtensionOpen === group.title ? (
                    <div className="mt-2 grid gap-1.5">
                      {group.items.map((item) => {
                        const selection = form.travelExtensions?.[item] || {};
                        return (
                          <div key={item} className="rounded-lg border border-[#E5ECF3] bg-[#F8FBFE] p-2.5">
                            <button type="button" onClick={() => toggleTravelExtension(item)} disabled={!canEdit} className="flex w-full items-center gap-2 text-left text-[13px] text-slate-800 disabled:cursor-not-allowed">
                              <span className={cls("grid h-4 w-4 place-items-center rounded border", selection.enabled ? "border-[#0A4D82] bg-[#0A4D82]" : "border-[#B8C7D6] bg-white")}>
                                {selection.enabled ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                              </span>
                              {item}
                            </button>
                            {selection.enabled ? (
                              <div className="mt-2 grid gap-2 md:grid-cols-3">
                                <FormInput label="Nilai Pertanggungan" value={selection.limit || ""} onChange={(value) => patchTravelExtension(item, { limit: formatNumberInput(value) })} readOnly={!canEdit} placeholder="Masukkan Nominal" prefix={travelCurrencyPrefix} />
                                <FormInput label="Tarif (%)" value={selection.rate || ""} onChange={(value) => patchTravelExtension(item, { rate: value.replace(/[^0-9,]/g, "") })} readOnly={!canEdit} placeholder="0,05" icon={Percent} />
                                <FormInput
                                  label="Premi"
                                  value={selection.premium || ""}
                                  onChange={(value) => patchTravelExtension(item, { premium: formatNumberInput(value) })}
                                  readOnly={!canEdit}
                                  placeholder="Masukkan Nominal"
                                  icon={Wallet}
                                  prefix={travelCurrencyPrefix}
                                />
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </SectionPanel>
            <SectionPanel title="Penilaian Risiko">
              <div className="grid gap-3 md:grid-cols-2">
                <FormSelect label="Kelas Risiko" value={form.riskClass} onChange={(value) => patchForm("riskClass", value)} disabled={!canEdit} options={["Kelas I", "Kelas II", "Kelas III", "Kelas IV", "Single Rate"]} placeholder="Pilih kelas risiko" required />
                <FormSelect label="Sebaran Risiko" value={form.riskExposure} onChange={(value) => patchForm("riskExposure", value)} disabled={!canEdit} options={["Tersebar", "Terlokalisir"]} placeholder="Pilih sebaran risiko" required />
                <FormSelect label="Risk Appetite" value={form.riskAppetite} onChange={(value) => patchForm("riskAppetite", value)} disabled={!canEdit} options={RISK_APPETITE_OPTIONS} placeholder="Pilih risk appetite" required />
                <FormInput label="Scoring" value={form.riskScoring} onChange={(value) => patchForm("riskScoring", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="85" icon={BadgeCheck} required />
                <FormSelect label="Risk Classification" value={form.riskClassification} onChange={(value) => patchForm("riskClassification", value)} disabled={!canEdit} options={RISK_CLASSIFICATION_OPTIONS} placeholder="Pilih risk classification" required />
              </div>
            </SectionPanel>
            <SectionPanel title="Risiko Sendiri">
              <ToggleQuestionCard checked={form.hasDeductible} disabled={!canEdit} title="Apakah terdapat risiko sendiri?" description="Centang jika pertanggungan memiliki deductible atau risiko sendiri." onToggle={(checked) => toggleOptionalFields("hasDeductible", checked, ["deductible"])}>
                <FormTextarea label="Risiko Sendiri (Deductible)" value={form.deductible} onChange={(value) => patchForm("deductible", value)} readOnly={!canEdit} placeholder="Ketik risiko sendiri atau nihil" required={form.hasDeductible} />
              </ToggleQuestionCard>
            </SectionPanel>
          </div>
        );
      }
      if (isPackageProduct) {
        const packageCoverageOptions = productSlug === "trip-guard"
          ? TRIP_GUARD_COVERAGE_OPTIONS
          : productSlug === "edu-protect"
            ? EDU_PROTECT_COVERAGE_OPTIONS
            : COVERAGE_OPTIONS;
        const packageCoverageLocked = productSlug === "trip-guard" || productSlug === "edu-protect";
        return (
          <div className="grid gap-4">
            <SectionPanel title="Jenis Pertanggungan">
              <FormSelect label="" value={form.coverageType} onChange={(value) => patchForm("coverageType", value)} disabled={!canEdit || packageCoverageLocked} options={packageCoverageOptions} required />
            </SectionPanel>
            <SectionPanel title="Risiko Sendiri">
              <ToggleQuestionCard checked={form.hasDeductible} disabled={!canEdit} title="Apakah terdapat risiko sendiri?" description="Centang jika pertanggungan memiliki deductible atau risiko sendiri." onToggle={(checked) => toggleOptionalFields("hasDeductible", checked, ["deductible"])}>
                <FormTextarea label="Risiko Sendiri (Deductible)" value={form.deductible} onChange={(value) => patchForm("deductible", value)} readOnly={!canEdit} placeholder="Ketik risiko sendiri atau nihil" />
              </ToggleQuestionCard>
            </SectionPanel>
            <SectionPanel title="Parameter Risiko">
              <div className="grid gap-3 md:grid-cols-2">
                <FormSelect label="Kelas Risiko" value={form.riskClass} onChange={(value) => patchForm("riskClass", value)} disabled={!canEdit} options={["Kelas I", "Kelas II", "Kelas III", "Kelas IV"]} required />
                <FormSelect label="Sebaran Risiko" value={form.riskExposure} onChange={(value) => patchForm("riskExposure", value)} disabled={!canEdit} options={["Tersebar", "Terkonsentrasi"]} required />
                <FormSelect label="Risk Appetite" value={form.riskAppetite} onChange={(value) => patchForm("riskAppetite", value)} disabled={!canEdit} options={RISK_APPETITE_OPTIONS} required />
                <FormInput label="Scoring" value={form.riskScoring} onChange={(value) => patchForm("riskScoring", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="Masukkan scoring" required />
                <FormSelect label="Risk Classification" value={form.riskClassification} onChange={(value) => patchForm("riskClassification", value)} disabled={!canEdit} options={RISK_CLASSIFICATION_OPTIONS} required />
              </div>
            </SectionPanel>
          </div>
        );
      }
      return (
        <div className="grid gap-4">
          <SectionPanel title="Jenis Pertanggungan">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
              <FormSelect label="" value={form.coverageType} onChange={(value) => patchForm("coverageType", value)} disabled={!canEdit} options={COVERAGE_OPTIONS} placeholder="Pilih jenis asuransi sesuai polis induk" required />
              </div>
              <div className={cls("md:col-span-2 overflow-hidden rounded-[10px] border border-[#D5DDE6] bg-white", form.hasAgeLimit && "border-[#0A4D82] ring-4 ring-[#0A4D82]/10")}>
                <label className={cls("flex min-h-[54px] items-center gap-3 px-3.5 py-3", canEdit ? "cursor-pointer" : "cursor-not-allowed bg-slate-50")}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasAgeLimit)}
                    disabled={!canEdit}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setDraftSaved(false);
                      setForm((current) => ({
                        ...current,
                        hasAgeLimit: checked,
                        ageMin: checked ? current.ageMin : "",
                        ageMax: checked ? current.ageMax : "",
                        ageLoadingMode: checked ? current.ageLoadingMode : "",
                        ageLoadingPercent: checked ? current.ageLoadingPercent : "",
                      }));
                    }}
                    className="h-4 w-4 accent-[#004B78]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">Apakah terdapat usia kepesertaan?</span>
                    <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">Centang jika produk hanya berlaku untuk rentang usia kepesertaan tertentu.</span>
                  </span>
                  <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-400 transition", form.hasAgeLimit && "rotate-180 text-[#0A4D82]")} aria-hidden="true" />
                </label>
                {form.hasAgeLimit ? (
                  <div className="grid gap-3 border-t border-[#D5DDE6] bg-slate-50 p-3.5">
                    <div className="grid gap-3 md:grid-cols-2">
                      <FormInput label="Usia Minimum Kepesertaan" value={form.ageMin} onChange={(value) => patchForm("ageMin", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="18" icon={UserCog} required={form.hasAgeLimit} />
                      <FormInput label="Usia Maksimum Kepesertaan" value={form.ageMax} onChange={(value) => patchForm("ageMax", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="65" icon={UserCog} required={form.hasAgeLimit} />
                    </div>
                    <FormSelect
                      label="Ketentuan usia di luar batas?"
                      value={form.ageLoadingMode}
                      onChange={(value) => {
                        setDraftSaved(false);
                        setForm((current) => ({
                          ...current,
                          ageLoadingMode: value,
                          ageLoadingPercent: value === "Dikenakan loading" ? (current.ageLoadingPercent || "10") : "",
                        }));
                      }}
                      disabled={!canEdit}
                      options={["Tidak dapat diterbitkan", "Dikenakan loading"]}
                      placeholder="Pilih ketentuan usia"
                      required={form.hasAgeLimit}
                    />
                    {form.ageLoadingMode === "Dikenakan loading" ? (
                      <FormInput
                        label="Loading Usia (%)"
                        value={form.ageLoadingPercent}
                        onChange={(value) => patchForm("ageLoadingPercent", value.replace(/[^0-9,]/g, ""))}
                        readOnly={!canEdit}
                        placeholder="10"
                        icon={Percent}
                        required={form.ageLoadingMode === "Dikenakan loading"}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </SectionPanel>
          <SectionPanel title="Nilai Pertanggungan">
            <div className="grid gap-3">
              <div className="rounded-[10px] border border-[#D5DDE6] bg-white p-3.5">
                <div className="grid gap-3">
                  <FormSelect label="Nilai Pertanggungan Meninggal Dunia (A)" value={form.npAMode || "Setara dengan nilai tertentu"} onChange={patchDeathBenefitMode} disabled={!canEdit} options={NP_A_MODE_OPTIONS} required />
                  {form.npAMode === "Memiliki nilai maksimum" ? (
                    <FormInput label="Maksimum" value={form.npAMax} onChange={(value) => patchForm("npAMax", formatNumberInput(value))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required />
                  ) : form.npAMode === "Memiliki rentang minimum dan maksimum" ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <FormInput label="Minimum" value={form.npAMin} onChange={(value) => patchForm("npAMin", formatNumberInput(value))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required />
                      <FormInput label="Maksimum" value={form.npAMax} onChange={(value) => patchForm("npAMax", formatNumberInput(value))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required />
                    </div>
                  ) : form.npAMode === "Memiliki nilai minimum" ? (
                    <FormInput label="Minimum" value={form.npAMin} onChange={(value) => patchForm("npAMin", formatNumberInput(value))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required />
                  ) : (
                    <FormInput label="Nilai Pertanggungan Meninggal Dunia (A)" value={form.npAMin} onChange={(value) => patchForm("npAMin", formatNumberInput(value))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required />
                  )}
                </div>
              </div>
              <ToggleQuestionCard checked={form.hasNpBPercent} disabled={!canEdit} title="Apakah terdapat pengaturan khusus Cacat Tetap (B)?" description={`Bawaan Cacat Tetap (B) adalah ${form.npBPercent || "100"}% terhadap A.`} onToggle={(checked) => toggleSpecialPercent("hasNpBPercent", "npBPercent", "100", checked)}>
                <FormInput label="Persentase Cacat Tetap (B) terhadap A" value={form.npBPercent} onChange={(value) => patchForm("npBPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="100" icon={Percent} required={form.hasNpBPercent} />
              </ToggleQuestionCard>
              <ToggleQuestionCard checked={form.hasNpCPercent} disabled={!canEdit} title="Apakah terdapat pengaturan khusus Biaya Pengobatan (C)?" description={`Bawaan Biaya Pengobatan (C) adalah ${form.npCPercent || "10"}% terhadap A.`} onToggle={(checked) => toggleSpecialPercent("hasNpCPercent", "npCPercent", "10", checked)}>
                <FormInput label="Persentase Biaya Pengobatan (C) terhadap A" value={form.npCPercent} onChange={(value) => patchForm("npCPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="10" icon={Percent} required={form.hasNpCPercent} />
              </ToggleQuestionCard>
              <div className={cls("grid gap-3", isLifeGuardProduct ? "md:grid-cols-2" : "grid-cols-1")}>
                <FormSelect
                  label="Dasar Perhitungan Premi"
                  value={form.premiumBasis}
                  onChange={(value) => {
                    setDraftSaved(false);
                    setForm((current) => ({
                      ...current,
                      premiumBasis: value,
                      baseRate: value === "Tarif premi dari nilai pertanggungan" || value === "Tarif premi dengan minimum premi" ? current.baseRate : "",
                      fixedPremium: value === "Premi nominal tetap" || value === "Tarif premi dengan minimum premi" ? current.fixedPremium : "",
                    }));
                  }}
                  disabled={!canEdit}
                  options={PREMIUM_BASIS_OPTIONS}
                  placeholder="Pilih dasar perhitungan premi"
                  required
                />
                <FormSelect label="Mata Uang" value={form.currencyCode} onChange={(value) => patchForm("currencyCode", value)} disabled={!canEdit} options={CURRENCY_OPTIONS} required />
              </div>
            </div>
          </SectionPanel>
          {isLifeGuardProduct ? (
            <SectionPanel title="Manfaat Tambahan">
              <div className="grid gap-3">
                <div className="rounded-xl border border-[#D8E1EA] bg-[#F8FBFE] p-3">
                  <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                    <FormSelect
                      label="Pilih manfaat tambahan"
                      value={form.additionalBenefitSelection}
                      onChange={(value) => patchForm("additionalBenefitSelection", value)}
                      disabled={!canEdit}
                      options={availableLifeGuardBenefits}
                      placeholder={availableLifeGuardBenefits.length ? "Pilih manfaat tambahan" : "Semua manfaat tambahan sudah ditambahkan"}
                    />
                    <button
                      type="button"
                      onClick={() => addLifeGuardAdditionalBenefit(form.additionalBenefitSelection)}
                      disabled={!canEdit || !form.additionalBenefitSelection}
                      className="h-[44px] rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-slate-400"
                    >
                      Tambahkan
                    </button>
                  </div>
                  <div className="mt-2 text-[12px] leading-5 text-slate-500">
                    Pilih manfaat tambahan, lalu klik Tambahkan. Setelah masuk daftar, tiap item bisa diatur apakah premi terpisah atau mengikuti premi utama.
                  </div>
                </div>
                {selectedLifeGuardBenefits.length ? (
                  <div className="grid gap-2">
                    {selectedLifeGuardBenefits.map((item) => {
                      const itemValue = normalizedAdditionalBenefits[item] || {};
                      const premiumSeparate = itemValue.premiumMode === LIFE_GUARD_PREMIUM_MODE_SEPARATE;
      return (
        <div key={item} className="rounded-xl border border-[#E5ECF3] bg-[#F8FBFE] p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-slate-900">{item}</div>
              <div className="mt-0.5 text-[12px] leading-5 text-slate-500">
                {premiumSeparate ? "Premi manfaat tambahan dihitung terpisah dari premi utama." : "Premi manfaat tambahan sudah termasuk dalam premi utama."}
              </div>
            </div>
                            <button
                              type="button"
                              onClick={() => removeLifeGuardAdditionalBenefit(item)}
                              disabled={!canEdit}
                              className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:text-slate-400"
                            >
                              Hapus
                            </button>
                          </div>
                          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <FormSelect
                              label="Skema premi"
                              value={itemValue.premiumMode || LIFE_GUARD_PREMIUM_MODE_SEPARATE}
                              onChange={(value) => patchLifeGuardAdditionalBenefit(item, {
                                premiumMode: value,
                                premium: value === LIFE_GUARD_PREMIUM_MODE_INCLUDED ? "" : itemValue.premium || "",
                                rate: value === LIFE_GUARD_PREMIUM_MODE_INCLUDED ? "0" : itemValue.rate || "",
                              })}
                              disabled={!canEdit}
                              options={LIFE_GUARD_ADDITIONAL_BENEFIT_PRICING_OPTIONS}
                              required
                            />
                            <FormInput
                              label="Nilai Pertanggungan"
                              value={form.npAMin || ""}
                              onChange={() => {}}
                              readOnly
                              placeholder="Mengikuti Nilai Pertanggungan (A)"
                              icon={Wallet}
                              prefix={currencyPrefix}
                              required={false}
                            />
                            <FormInput
                              label="Tarif (%)"
                              value={premiumSeparate ? itemValue.rate || "" : "0"}
                              onChange={(value) => patchLifeGuardAdditionalBenefit(item, { rate: value.replace(/[^0-9,]/g, "") })}
                              readOnly={!canEdit || !premiumSeparate}
                              placeholder={premiumSeparate ? "0,05" : "0"}
                              icon={Percent}
                              required={premiumSeparate}
                            />
                            <FormInput
                              label="Premi"
                              value={premiumSeparate ? itemValue.premium || "" : LIFE_GUARD_PREMIUM_MODE_INCLUDED}
                              onChange={(value) => patchLifeGuardAdditionalBenefit(item, { premium: formatNumberInput(value) })}
                              readOnly={!canEdit || !premiumSeparate}
                              placeholder={premiumSeparate ? "Masukkan nominal" : LIFE_GUARD_PREMIUM_MODE_INCLUDED}
                              icon={Wallet}
                              prefix={premiumSeparate ? currencyPrefix : ""}
                              required={premiumSeparate}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#D8E1EA] bg-white px-4 py-5 text-sm text-slate-500">
                    Belum ada manfaat tambahan yang ditambahkan.
                  </div>
                )}
              </div>
            </SectionPanel>
          ) : null}
          <SectionPanel title="Penilaian Risiko">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect label="Kelas Risiko" value={form.riskClass} onChange={(value) => patchForm("riskClass", value)} disabled={!canEdit} options={["Kelas I", "Kelas II", "Kelas III", "Kelas IV", "Single Rate"]} placeholder="Pilih kelas risiko" required />
              <FormSelect label="Sebaran Risiko" value={form.riskExposure} onChange={(value) => patchForm("riskExposure", value)} disabled={!canEdit} options={["Tersebar", "Terlokalisir"]} placeholder="Pilih sebaran risiko" required />
              <FormSelect label="Risk Appetite" value={form.riskAppetite} onChange={(value) => patchForm("riskAppetite", value)} disabled={!canEdit} options={RISK_APPETITE_OPTIONS} placeholder="Pilih risk appetite" required />
              <FormInput label="Scoring" value={form.riskScoring} onChange={(value) => patchForm("riskScoring", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="85" icon={BadgeCheck} required />
              <FormSelect label="Risk Classification" value={form.riskClassification} onChange={(value) => patchForm("riskClassification", value)} disabled={!canEdit} options={RISK_CLASSIFICATION_OPTIONS} placeholder="Pilih risk classification" required />
              {form.premiumBasis === "Premi nominal tetap" ? (
                <FormInput label="Premi Nominal Tetap" value={form.fixedPremium} onChange={(value) => patchForm("fixedPremium", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required={form.premiumBasis === "Premi nominal tetap"} />
              ) : form.premiumBasis === "Tarif premi dari nilai pertanggungan" ? (
                <FormInput label={"Tarif Premi (%)"} value={form.baseRate} onChange={(value) => patchForm("baseRate", value.replace(/[^0-9,]/g, ""))} readOnly={!canEdit} placeholder="0,124" icon={Percent} required={form.premiumBasis === "Tarif premi dari nilai pertanggungan"} />
              ) : form.premiumBasis === "Tarif premi dengan minimum premi" ? (
                <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
                  <FormInput label={"Tarif Premi (%)"} value={form.baseRate} onChange={(value) => patchForm("baseRate", value.replace(/[^0-9,]/g, ""))} readOnly={!canEdit} placeholder="0,124" icon={Percent} required={form.premiumBasis === "Tarif premi dengan minimum premi"} />
                  <FormInput label="Minimum Premi" value={form.fixedPremium} onChange={(value) => patchForm("fixedPremium", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required={form.premiumBasis === "Tarif premi dengan minimum premi"} />
                </div>
              ) : null}
            </div>
          </SectionPanel>
          <SectionPanel title="Risiko Sendiri">
            <ToggleQuestionCard checked={form.hasDeductible} disabled={!canEdit} title="Apakah terdapat risiko sendiri?" description="Centang jika pertanggungan memiliki deductible atau risiko sendiri." onToggle={(checked) => toggleOptionalFields("hasDeductible", checked, ["deductible"])}>
              <FormTextarea label="Risiko Sendiri (Deductible)" value={form.deductible} onChange={(value) => patchForm("deductible", value)} readOnly={!canEdit} placeholder="Ketik risiko sendiri atau nihil" required={form.hasDeductible} />
            </ToggleQuestionCard>
          </SectionPanel>
        </div>
      );
    }
    if (stepIndex === 2) {
      return (
        <div className="grid gap-4">
            <SectionPanel title="Wording Polis">
            <FormSelect label="" value={form.wordingType} onChange={(value) => patchForm("wordingType", value)} disabled={!canEdit} options={isTravelSafeProduct ? TRAVEL_SAFE_WORDING_OPTIONS : WORDING_OPTIONS} required />
          </SectionPanel>
          <SectionPanel title="Klausul / Endorsemen">
            <div className="grid gap-3">
              {!isTravelSafeProduct ? (
                <div>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-semibold text-slate-800">Cari dan tambahkan klausul</span>
                    <input value={clauseSearch} readOnly={!canEdit} onChange={(event) => setClauseSearch(event.target.value)} placeholder="Cari klausul atau endorsemen" className="h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 read-only:cursor-not-allowed read-only:bg-slate-50 read-only:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10" />
                  </label>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12px] leading-5 text-slate-500">Klausul yang dipilih akan muncul di daftar klausul/endorsemen yang melekat pada Polis Induk.</div>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setClauseLibraryOpen((value) => !value)}
                      className={cls(
                        "h-8 rounded-lg border px-3 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:text-slate-400",
                        clauseLibraryOpen
                          ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "border-[#D5DDE6] bg-white text-[#0A4D82] hover:bg-[#F8FBFE]",
                      )}
                    >
                      {clauseLibraryOpen ? "Tutup Daftar Klausul" : "Lihat Daftar Klausul"}
                    </button>
                  </div>
                  {clauseSearch.trim() || clauseLibraryOpen ? (
                  <div className="mt-2 overflow-hidden rounded-xl border border-[#D8E1EA] bg-white shadow-sm">
                    {activeClauseLibrary.filter((item) => !form.clauses.includes(item.title) && (!clauseSearch.trim() || item.title.toLowerCase().includes(clauseSearch.trim().toLowerCase()))).length ? (
                      <>
                        {activeClauseLibrary
                          .filter((item) => !form.clauses.includes(item.title) && (!clauseSearch.trim() || item.title.toLowerCase().includes(clauseSearch.trim().toLowerCase())))
                          .map((item) => (
                            <button key={item.title} type="button" disabled={!canEdit} onClick={() => addClauseFromLibrary(item.title)} className="block w-full border-b border-[#EEF2F6] px-3.5 py-2.5 text-left last:border-b-0 hover:bg-[#F8FBFE] disabled:cursor-not-allowed disabled:bg-slate-50">
                              <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                            </button>
                          ))}
                      </>
                    ) : (
                      <div className="px-3.5 py-3 text-sm text-slate-500">Tidak ada klausul yang cocok.</div>
                    )}
                  </div>
                  ) : null}
                </div>
              ) : null}
              <div className="grid gap-2">
                {form.clauses.length ? form.clauses.map((clause) => {
                  const item = activeClauseLibrary.find((entry) => entry.title === clause);
                  const open = Boolean(openClauseWordings[clause]);
                  return (
                    <div key={clause} className="overflow-hidden rounded-lg border border-[#D8E1EA] bg-white">
                      <div className="flex h-10 items-center justify-between gap-2 px-3 transition hover:bg-[#F8FBFE]">
                        <button type="button" onClick={() => toggleClauseWording(clause)} aria-expanded={open} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-[13px] font-semibold text-slate-900">{clause}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button type="button" onClick={() => toggleClause(clause)} disabled={!canEdit} className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:text-slate-400">Hapus</button>
                          <button type="button" onClick={() => toggleClauseWording(clause)} aria-label={`Buka wording ${clause}`} aria-expanded={open} className="grid h-7 w-7 place-items-center rounded-md hover:bg-slate-100">
                            <ChevronDown className={cls("h-3.5 w-3.5 text-slate-400 transition", open && "rotate-180 text-[#0A4D82]")} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {open ? (
                        <div className="border-t border-[#D8E1EA] bg-[#F8FBFE] px-3 py-2.5 text-[12px] leading-5 text-slate-600">
                          {item?.wording || "Wording klausul akan ditampilkan dari database."}
                        </div>
                      ) : null}
                    </div>
                  );
                }) : (
                  <div className="rounded-2xl border border-dashed border-[#D8E1EA] bg-slate-50 px-4 py-5 text-sm text-slate-500">Belum ada klausul atau endorsemen yang dipilih.</div>
                )}
              </div>
              <div className="border-t border-[#E5ECF3] pt-4">
                <div className="mb-3 text-sm font-semibold text-slate-900">Tambahkan Klausul / Endorsemen Khusus</div>
                <ToggleQuestionCard checked={form.hasAdditionalClauses} disabled={!canEdit} title="Apakah terdapat klausul dan/atau endorsemen yang melekat?" description="Centang jika terdapat klausul atau endorsemen yang melekat pada polis?" onToggle={(checked) => toggleOptionalFields("hasAdditionalClauses", checked, ["additionalClauseTitle", "additionalClauseDescription", "customClauses"])}>
              <div className="grid gap-3">
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                  <FormInput label="Judul Klausul / Endorsemen" value={form.additionalClauseTitle} onChange={(value) => patchForm("additionalClauseTitle", value)} readOnly={!canEdit} placeholder="Masukkan judul klausul atau endorsemen" required={form.hasAdditionalClauses && Boolean(form.additionalClauseDescription)} />
                  <FormInput label="Deskripsi Klausul / Endorsemen" value={form.additionalClauseDescription} onChange={(value) => patchForm("additionalClauseDescription", value)} readOnly={!canEdit} placeholder="Ketik isi klausul atau endorsemen" />
                  <button type="button" onClick={addCustomClause} disabled={!canEdit} className="h-[44px] rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-slate-400">Tambahkan Klausul</button>
                </div>
                {form.customClauses.length ? (
                  <div className="grid gap-2">
                    {form.customClauses.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#D8E1EA] bg-white p-4 shadow-sm">
                        <div><div className="text-sm font-semibold text-slate-900">{item.title}</div><div className="mt-1 text-sm leading-6 text-slate-500">{item.description || "-"}</div></div>
                        <button type="button" onClick={() => removeCustomClause(item.id)} disabled={!canEdit} className="text-xs font-semibold text-red-600 disabled:text-slate-400">Hapus</button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
                </ToggleQuestionCard>
              </div>
              <div className="border-t border-[#E5ECF3] pt-4">
                <div className="mb-3 text-sm font-semibold text-slate-900">Warranty dan/atau Ketentuan Khusus</div>
                <ToggleQuestionCard checked={form.hasSpecialTerms} disabled={!canEdit} title="Apakah terdapat warranty atau ketentuan khusus?" description="Centang jika ada warranty, ketentuan khusus." onToggle={(checked) => toggleOptionalFields("hasSpecialTerms", checked, ["specialTerms", "underwritingNote"])}>
              <div className="grid gap-3">
                <FormTextarea label="Warranty dan/atau Ketentuan Khusus" value={form.specialTerms} onChange={(value) => patchForm("specialTerms", value)} readOnly={!canEdit} placeholder="Ketik warranty atau ketentuan khusus" required={form.hasSpecialTerms && !form.underwritingNote} />
                <FormTextarea label="Catatan Underwriting" value={form.underwritingNote} onChange={(value) => patchForm("underwritingNote", value)} readOnly={!canEdit} placeholder="Ketik catatan underwriting" />
              </div>
                </ToggleQuestionCard>
              </div>
            </div>
          </SectionPanel>
        </div>
      );
    }
    if (stepIndex === 3) {
      return (
      <div className="grid gap-4">
        <SectionPanel title="Biaya Polis">
          <div className="grid gap-3">
            <div>
              <ToggleQuestionCard checked={form.hasPolicyFeeSetting} disabled={!canEdit} title="Apakah terdapat pengaturan biaya polis?" description="Centang jika rekanan memiliki biaya polis yang perlu ditentukan." onToggle={(checked) => toggleOptionalFields("hasPolicyFeeSetting", checked, ["policyFee"], { policyFee: "0" })}>
                <FormInput label="Biaya Polis" value={form.policyFee} onChange={(value) => patchForm("policyFee", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="Masukkan Nominal" icon={Wallet} required={form.hasPolicyFeeSetting} />
              </ToggleQuestionCard>
            </div>
          </div>
        </SectionPanel>
        <SectionPanel title="Biaya Akuisisi">
          <div className="grid gap-3">
            <div>
              <ToggleQuestionCard checked={form.hasDiscountSetting} disabled={!canEdit} title="Apakah terdapat diskon?" description="Centang jika rekanan memiliki diskon." onToggle={(checked) => toggleOptionalFields("hasDiscountSetting", checked, ["discountPercent"], { discountPercent: "0" })}>
                <FormInput label="Diskon (%)" value={form.discountPercent} onChange={(value) => patchForm("discountPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="0" icon={Percent} required={form.hasDiscountSetting} />
              </ToggleQuestionCard>
            </div>
            <div>
              <ToggleQuestionCard checked={form.hasCommissionSetting} disabled={!canEdit} title="Apakah terdapat komisi?" description="Centang jika rekanan memiliki brokerage atau komisi." onToggle={(checked) => toggleOptionalFields("hasCommissionSetting", checked, ["commissionPercent"], { commissionPercent: "0" })}>
                <FormInput label="Brokerage / Komisi (%)" value={form.commissionPercent} onChange={(value) => patchForm("commissionPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="0" icon={Percent} required={form.hasCommissionSetting} />
              </ToggleQuestionCard>
            </div>
          </div>
        </SectionPanel>
      </div>
      );
    }
    return (
      <div className="grid gap-4">
        <WorkflowStatusPanel configStatus={configStatus} canEdit={canEdit} />
        <SectionPanel title="Dokumen">
          <FormFileUpload label="" value={form.pksDocuments} onChange={(value) => {
            const documents = Array.isArray(value) ? value : [];
            setDraftSaved(false);
            setForm((current) => ({
              ...current,
              pksDocuments: documents,
              pksDocumentNames: documents.map((item) => item.name),
              pksDocumentName: documents[0]?.name || "",
            }));
          }} disabled={!canEdit} multiple />
        </SectionPanel>
        <WorkflowActivityLog
          logs={workflowActivityLogs}
          draft={activityDraft}
          canEdit={canEdit}
          configStatus={configStatus}
          onDraftChange={patchActivityDraft}
          onAdd={addWorkflowActivityLog}
          onEdit={editWorkflowActivityLog}
          onCancelEdit={cancelWorkflowActivityEdit}
          onRemove={removeWorkflowActivityLog}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 bg-[#F7FAFE] px-1 pb-4 text-[#0C2454] md:-mx-[22px] md:-my-5 md:px-8 md:py-6">
      <PageIntro
        title={`${detailOnly ? "Detail" : renewal ? "Perpanjang" : "Konfigurasi"} Rekanan - ${product.title}`}
        description="Atur data rekanan sesuai dengan persetujuan akseptasi."
        action={
          <div className="flex shrink-0 items-center gap-2 pt-1 lg:pt-0">
            <ToolbarIconButton title="Simulasi isi semua field" onClick={fillSimulationForm} disabled={!canEdit} />
            <ToolbarRoleMenu
              title={`View as ${roleView}`}
              open={roleMenuOpen}
              onToggle={() => !detailOnly && setRoleMenuOpen((value) => !value)}
              disabled={detailOnly}
              options={ROLE_OPTIONS.map((role) => ({ key: role, label: role }))}
              selectedKey={roleView}
              onSelect={(role) => {
                setRoleView(role);
                setRoleMenuOpen(false);
                setDraftSaved(false);
              }}
            />
          </div>
        }
      />
      <WorkPanel>
        <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {FORM_STEP_TABS.map((tab, index) => {
                const StepIcon = tab.icon;
                const tone = getTabTone({ index, activeIndex: stepIndex, completion: stepCompletion, validationAttempted });
                const hasError = tone === "error" || tone === "activeError";
                const isActive = tone === "active" || tone === "activeComplete" || tone === "activeError";
                return (
                  <button key={tab.label} type="button" onClick={() => goToStep(index)} className={cls("inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[12px] font-medium transition", isActive ? "border-[#005BAC] bg-[#005BAC] text-white" : hasError ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-blue-50")}>
                    <StepIcon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                    {tab.label}
                    {hasError ? <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 items-center rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#304B68] transition hover:bg-[#F8FAFC]"
            >
              Kembali
            </button>
          </div>
          <div className="mt-3 rounded-lg bg-[#F8FBFE] px-3 py-2 text-[12px] font-normal text-[#304B68]">
            {FORM_STEPS[stepIndex]}: {currentStepErrors.length ? `${currentStepErrors.length} hal masih perlu dilengkapi` : "Lengkap"}
          </div>
        </div>
      </WorkPanel>
      <section className="space-y-5">
        {draftSaved ? (
          <div className="mb-4 flex justify-end">
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] font-normal text-emerald-700">Draf tersimpan</div>
          </div>
        ) : null}
        {validationAttempted && noticeItems.length > 0 ? <RequiredItemsNotice items={noticeItems} /> : null}
        {renderStepContent()}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <button type="button" onClick={stepIndex === 0 ? onBack : () => setStepIndex((current) => current - 1)} className="h-10 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            {stepIndex === 0 ? "Kembali" : "Sebelumnya"}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={saveDraft} disabled={!canEdit} className="h-10 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-[#0A4D82] hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400">
              Simpan
            </button>
            {stepIndex < FORM_STEPS.length - 1 ? (
              <button type="button" onClick={moveNextStep} className={cls("h-10 rounded-[10px] px-5 text-sm font-bold tracking-wide text-white shadow-sm transition", currentStepErrors.length > 0 ? "bg-slate-400 hover:bg-slate-500" : "bg-[#F5A623] hover:brightness-105")}>
                Lanjut
              </button>
            ) : finalActionLabel ? (
              <button type="button" onClick={submitConfig} className={cls("h-10 rounded-[10px] px-5 text-sm font-bold tracking-wide text-white shadow-sm transition", canSubmit ? "bg-[#F5A623] hover:brightness-105" : "bg-slate-400 hover:bg-slate-500")}>
                {finalActionLabel}
              </button>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function RekananConfigPage({ productSlug, row, renewal = false, detailOnly = false, onStatusChange, onBack }) {
  return <LightweightRekananConfigPage productSlug={productSlug} row={row} renewal={renewal} detailOnly={detailOnly} onStatusChange={onStatusChange} onBack={onBack} />;
}







