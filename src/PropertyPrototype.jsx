import React, { useEffect, useMemo, useRef, useState } from "react";
import { createEmptyDocumentCheck, createLocationEvidence, createPhotoEvidence, createTransactionAuthority, summarizeFraudSignals } from "./platform/securityControls.js";
import { buildPropertyTerms } from "./propertyTerms.js";
import { pushPropertyFlowUrlState, readPropertyFlowUrlState, replacePropertyFlowUrlState } from "./property/propertyFlowNavigation.js";
import { bridgeHealth, intakeFotoProperti, finalCheckProperti, ocrDocument, pickImageFile, fileToBase64 } from "./property/intakeBridgeClient.js";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Building2,
  Calculator,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  FileText,
  Flame,
  Home,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  LogIn,
  Search,
  Shield,
  Sparkles,
  Trash2,
  User,
  UserCog,
  Wallet,
  Wand2,
  Waves,
  X,
  Car,
} from "lucide-react";
import { canProceedToPaymentFromOperating, paymentBlockMessage } from "./operatingLayer.js";
import { getPropertyExtensions, getPropertyVariant } from "./propertyProductConfig.js";
import { CustomerDataJourneyShell } from "./components/CustomerDataJourneyShell.jsx";
import { StepNode, EsppaStepperBox } from "./components/EsppaStepNode.jsx";
import { OfferShareModal } from "./components/OfferShareModal.jsx";
import { PremiumBreakdown, PremiumPriceHero } from "./components/PremiumSummaryBlocks.jsx";
import { ToolbarIconButton, ToolbarRoleMenu } from "./components/ToolbarControls.jsx";
import ProductionHeader from "./app/ProductionHeader.jsx";

const PROPERTY_TYPES = ["Rumah Tinggal", "Ruko", "Toko", "Kantor", "Kos-kosan"];
const OBJECT_TYPES = ["Bangunan", "Inventaris / Isi", "Stok", "Mesin / Peralatan"];
const CUSTOMER_TYPES = ["Nasabah Perorangan", "Badan Usaha"];
const WALL_MATERIAL_OPTIONS = [
  "Seluruhnya dari beton, bata, hebel, atau bahan tidak mudah terbakar",
  "Ada bagian bahan mudah terbakar, maksimal sekitar 20% dari luas dinding",
  "Bagian bahan mudah terbakar melebihi 20% dari luas dinding",
];
const STRUCTURE_MATERIAL_OPTIONS = [
  "Beton, baja, atau bahan tidak mudah terbakar",
  "Kayu",
  "Material lain di luar ketentuan kelas 1 dan 2",
];
const ROOF_MATERIAL_OPTIONS = [
  "Beton, metal, genteng, atau bahan tidak mudah terbakar",
  "Sirap kayu keras",
  "Bahan mudah terbakar lainnya",
];
const FLAMMABLE_MATERIAL_OPTIONS = ["Tidak ada", "Ada"];
const FIRE_PROTECTION_CHOICES = ["Tidak Ada", "Ada"];
const FIRE_PROTECTION_ITEMS = ["APAR", "Hydrant", "Sprinkler"];
const CLAIM_HISTORY_OPTIONS = ["Tidak Ada", "Ada 1 Klaim", "Ada Lebih dari 1 Klaim"];
const PAYMENT_METHOD_GROUPS = [
  {
    label: "Bank Transfer",
    methods: [
      { label: "BRI", feeAmount: 4440 },
      { label: "Mandiri", feeAmount: 4440 },
      { label: "BNI", feeAmount: 4440 },
      { label: "BCA", feeAmount: 4440 },
      { label: "BSI", feeAmount: 4440 },
      { label: "CIMB Niaga", feeAmount: 4440 },
      { label: "Permata", feeAmount: 4440 },
    ],
  },
  {
    label: "E Wallet",
    methods: [
      { label: "OVO", feeAmount: 458 },
      { label: "LinkAja", feeAmount: 458 },
      { label: "AstraPay", feeAmount: 458 },
    ],
  },
  {
    label: "Kartu Kredit",
    methods: [{ label: "Credit Card", feeAmount: 3343 }],
  },
  {
    label: "Scan QRIS",
    methods: [{ label: "QRIS", feeAmount: 191 }],
  },
];
const PAYMENT_METHOD_FEE_LOOKUP = PAYMENT_METHOD_GROUPS.reduce((lookup, group) => {
  group.methods.forEach((method) => {
    lookup[method.label] = method.feeAmount;
  });
  return lookup;
}, {});
const PAYMENT_OPTIONS = PAYMENT_METHOD_GROUPS.flatMap((group) => group.methods.map((method) => method.label));
const STOCK_TYPE_OPTIONS = [
  { label: "Sembako", risk: "Tidak mudah terbakar" },
  { label: "Minuman Kemasan", risk: "Tidak mudah terbakar" },
  { label: "Bahan Bangunan", risk: "Tidak mudah terbakar" },
  { label: "Sparepart / Logam", risk: "Tidak mudah terbakar" },
  { label: "Elektronik", risk: "Tidak mudah terbakar" },
  { label: "Obat / Kosmetik", risk: "Tidak mudah terbakar" },
  { label: "Pakaian / Tekstil", risk: "Mudah terbakar" },
  { label: "Kertas / Buku", risk: "Mudah terbakar" },
  { label: "Furniture / Kayu", risk: "Mudah terbakar" },
  { label: "Plastik / Karet", risk: "Mudah terbakar" },
];
const ICON_MAP = { shield: Shield, waves: Waves, sparkles: Sparkles };
const REJECT_REASONS = [
  "Premi belum sesuai anggaran",
  "Data objek belum final",
  "Masih membandingkan dengan penawaran lain",
  "Belum jadi membeli asuransi",
  "Alasan lainnya",
];

const MOCK_CIF = [
  { name: "Sony Laksono", cif: "64YU5", type: "Nasabah Perorangan", phone: "081298765432", email: "sony.laksono@email.com" },
  { name: "Siti Rahma", cif: "84PL2", type: "Nasabah Perorangan", phone: "081355667788", email: "siti.rahma@email.com" },
  { name: "PT Maju Sentosa", cif: "55BX9", type: "Badan Usaha", phone: "02150990088", email: "admin@majusentosa.co.id" },
];

const MOCK_SENT_OFFERS = [
  { id: "OFR-001", name: "Sony Laksono", product: "Asuransi Kebakaran", status: "Dibuka, menunggu jawaban" },
  { id: "OFR-002", name: "PT Maju Sentosa", product: "Asuransi Kebakaran", status: "Sudah jawab, minta revisi" },
  { id: "OFR-003", name: "Siti Rahma", product: "Asuransi Kebakaran", status: "Sudah setuju, menunggu bayar" },
];

const CONSTRUCTION_GUIDE = [
  {
    title: "Kelas 1",
    desc: "Dinding, lantai, struktur penunjang, dan penutup atap seluruhnya dari bahan tidak mudah terbakar.",
  },
  {
    title: "Kelas 2",
    desc: "Seperti Kelas 1, tetapi penutup atap boleh dari sirap kayu keras, dinding berbahan mudah terbakar maksimal 20%, dan lantai atau struktur penunjang boleh dari kayu.",
  },
  {
    title: "Kelas 3",
    desc: "Semua bangunan selain Kelas 1 dan Kelas 2.",
  },
];
const CONSTRUCTION_CLASSES = CONSTRUCTION_GUIDE.map((item) => item.title);

const OCCUPANCY_MAP = {
  "Rumah Tinggal": ["Hunian", "Kantor", "Ritel / Toko", "Warung / Kelontong"],
  Ruko: ["Hunian", "Ritel / Toko", "Kantor", "Warung / Kelontong", "Kos-kosan"],
  Toko: ["Ritel / Toko", "Warung / Kelontong", "Minimarket", "Tenda makanan", "Kantor"],
  Kantor: ["Kantor", "Ritel / Toko", "Hunian"],
  "Kos-kosan": ["Hunian", "Kos-kosan", "Kantor"],
};
const OCCUPANCY_CODE_MAP = {
  "Rumah Tinggal|Hunian": "2971",
  "Rumah Tinggal|Kantor": "2932",
  "Rumah Tinggal|Ritel / Toko": "2941",
  "Rumah Tinggal|Warung / Kelontong": "2941",
  "Ruko|Hunian": "2971",
  "Ruko|Ritel / Toko": "2941",
  "Ruko|Kantor": "2932",
  "Ruko|Warung / Kelontong": "2941",
  "Ruko|Kos-kosan": "2971",
  "Toko|Ritel / Toko": "2941",
  "Toko|Warung / Kelontong": "2941",
  "Toko|Minimarket": "2941",
  "Toko|Tenda makanan": "2941",
  "Toko|Kantor": "2932",
  "Kantor|Kantor": "2932",
  "Kantor|Ritel / Toko": "2941",
  "Kantor|Hunian": "2971",
  "Kos-kosan|Hunian": "2971",
  "Kos-kosan|Kos-kosan": "2971",
  "Kos-kosan|Kantor": "2932",
};
const PROPERTY_TYPE_BY_OCCUPANCY = {
  Hunian: "Rumah Tinggal",
  "Ritel / Toko": "Toko",
  "Warung / Kelontong": "Toko",
  Minimarket: "Toko",
  "Tenda makanan": "Toko",
  Kantor: "Kantor",
  "Kos-kosan": "Kos-kosan",
};
const OCCUPANCY_OPTIONS = Array.from(new Set(Object.values(OCCUPANCY_MAP).flat()));

const PERSONAL_PRODUCTS = [
  {
    title: "Life Guard",
    category: "Kecelakaan Diri",
    subtitle: "Perlindungan aktivitas harian terhadap risiko kecelakaan.",
    image: "https://images.unsplash.com/photo-1516575150278-77136aed6920?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Trip Guard",
    category: "Kecelakaan Diri",
    subtitle: "Perlindungan perjalanan dan mobilitas pribadi.",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Edu Protect",
    category: "Kecelakaan Diri",
    subtitle: "Perlindungan aktivitas pendidikan dan pembelajaran.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Travel Safe",
    category: "Perjalanan",
    subtitle: "Perlindungan perjalanan domestik dan internasional.",
    image: "https://images.unsplash.com/photo-1500835556837-99ac94a94552?auto=format&fit=crop&w=900&q=80",
  },
];

const PROPERTY_SAFE_VARIANT = getPropertyVariant("property-safe");
const PROPERTY_ALL_RISK_VARIANT = getPropertyVariant("property-all-risk");

const PROPERTY_PRODUCTS = [
  {
    title: PROPERTY_SAFE_VARIANT.title,
    category: "Harta Benda",
    subtitle: PROPERTY_SAFE_VARIANT.catalogSubtitle,
    image: PROPERTY_SAFE_VARIANT.catalogImage,
    active: true,
    variantKey: "property-safe",
  },
  {
    title: PROPERTY_ALL_RISK_VARIANT.title,
    category: "Harta Benda",
    subtitle: PROPERTY_ALL_RISK_VARIANT.catalogSubtitle,
    image: PROPERTY_ALL_RISK_VARIANT.catalogImage,
    active: true,
    variantKey: "property-all-risk",
  },
];

const VEHICLE_PRODUCTS = [
  {
    title: "Asuransi Motor TLO",
    category: "Kendaraan Bermotor",
    subtitle: "Simulasi produk akan ditambahkan berikutnya.",
    image: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Asuransi Mobil TLO",
    category: "Kendaraan Bermotor",
    subtitle: "Simulasi produk akan ditambahkan berikutnya.",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Asuransi Mobil Komprehensif",
    category: "Kendaraan Bermotor",
    subtitle: "Simulasi produk akan ditambahkan berikutnya.",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80",
  },
];


const CONSENT_SECTIONS = [
  {
    key: "produk",
    title: "Pemahaman Produk",
    summary: "Tertanggung menyatakan telah menerima penjelasan, membaca, dan memahami informasi produk asuransi.",
    detail: "Menyatakan telah menerima penjelasan, membaca, dan memahami informasi produk asuransi PT Asuransi Jasa Indonesia atau Penanggung ini.",
  },
  {
    key: "data",
    title: "Pemrosesan Data Pribadi",
    summary: "Tertanggung memberi izin pemrosesan data pribadi untuk penerbitan polis, pelayanan klaim, dan peningkatan layanan.",
    detail: "Memberikan izin kepada Penanggung untuk melakukan pemrosesan Informasi atau Data yang tercantum dalam SPAU ini dan mengungkapkan Informasi atau Data Pribadi kepada afiliasi Penanggung dan atau pihak ketiga yang ditunjuk oleh Penanggung sehubungan dengan pengajuan polis asuransi ini, pelayanan klaim, peningkatan layanan konsumen, dan atau pelaksanaan ketentuan polis asuransi sesuai kebijakan internal Penanggung maupun peraturan perundang-undangan yang berlaku.",
  },
  {
    key: "material",
    title: "Kebenaran Fakta Material",
    summary: "Seluruh keterangan yang diberikan harus benar dan menjadi dasar penerbitan polis.",
    detail: "Menyatakan bahwa seluruh informasi atau keterangan yang dicantumkan dalam SPAU ini dibuat dengan jujur dan sesuai keadaan sebenarnya menurut pengetahuan Kami atau Saya atau yang seharusnya Kami atau Saya ketahui, SPAU ini menjadi dasar dan bagian yang tidak terpisahkan dari polis asuransi yang akan diterbitkan, dan ketidakbenarannya dapat mengakibatkan ditolaknya klaim yang diajukan.",
  },
];

function cls() {
  return Array.from(arguments).filter(Boolean).join(" ");
}

function onlyDigits(value) {
  let result = "";
  const source = String(value || "");
  for (let i = 0; i < source.length; i += 1) {
    const code = source.charCodeAt(i);
    if (code >= 48 && code <= 57) result += source[i];
  }
  return result;
}

function isDigitsOnly(value) {
  const source = String(value || "").trim();
  if (!source) return false;
  return onlyDigits(source) === source;
}

function formatNumber(value) {
  const digits = onlyDigits(value);
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

function parseNumber(value) {
  return Number(String(value || "").split(".").join("") || "0");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID").format(value || 0);
}

function addDaysToDate(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDisplayDate(date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric" }).format(date);
}

function formatDisplayDateTime(date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function endOfDay(date) {
  const next = new Date(date);
  next.setHours(23, 59, 0, 0);
  return next;
}

function resolveOfferValidity(isIndicative, coverageStart) {
  const now = new Date();
  if (isIndicative) return { expiresAt: endOfDay(addDaysToDate(now, 14)), expired: false };
  const sevenDaysLimit = endOfDay(addDaysToDate(now, 7));
  if (!coverageStart) return { expiresAt: sevenDaysLimit, expired: false };
  const startDate = new Date(`${coverageStart}T00:00:00`);
  if (Number.isNaN(startDate.getTime())) return { expiresAt: sevenDaysLimit, expired: false };
  const coverageLimit = endOfDay(startDate);
  const expiresAt = coverageLimit.getTime() < sevenDaysLimit.getTime() ? coverageLimit : sevenDaysLimit;
  return { expiresAt, expired: expiresAt.getTime() < now.getTime() };
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function isValidPhone(value) {
  const digits = onlyDigits(value);
  return digits.length >= 10 && digits.length <= 15;
}

// Hasil "Pilih Di Peta" (simulasi) — satu sumber untuk sisi nasabah & petugas.
const SIMULATED_MAP_LOCATION = "Pin peta tersimulasi - Ruko Blok A3, Jl. Boulevard Raya, Kelapa Gading";

function getObjectRowFieldErrors(row) {
  const typeError = String(row.type || "").trim() ? "" : "Pilih jenis objek.";
  const amountError = parseNumber(row.amount) > 0 ? "" : "Isi harga pertanggungan.";
  return { typeError, amountError };
}

function shouldShowObjectRowErrors(row, objectRowsLength) {
  return objectRowsLength > 1 || Boolean(String(row.type || "").trim() || String(row.amount || "").trim() || String(row.note || "").trim());
}

function isValidIdNumber(customerType, value) {
  const digits = onlyDigits(value);
  if (customerType === "Badan Usaha") return digits.length >= 15;
  return digits.length === 16;
}

/**
 * Tiga slot foto properti. Urutan TAMPILNYA sengaja berbeda antar mode karena tata letak ESPPA
 * sudah seperti itu sejak awal; yang wajib adalah KETIGA slot bisa diisi di kedua mode.
 *
 * CACAT YANG DIPERBAIKI (31 Juli 2026): kartu ke-2 dan ke-3 dulu sama-sama menulis ke
 * `sideRightView` pada mode non-ESPPA, sehingga `sideLeftView` TIDAK PERNAH bisa terisi dan
 * `hasRequiredUploads()` mustahil terpenuhi — tombol lanjut mati kecuali lewat tombol
 * "Simulasi" yang mengisi ketiganya secara paksa. Terjadi di mode internal dan di jalur render
 * yang tidak mengirim prop `variant`. Ditulis sebagai daftar supaya slot dan tujuannya tidak
 * bisa lagi tertukar diam-diam.
 */
const PROPERTY_PHOTO_SLOTS = {
  esppa: [
    { key: "frontView", title: "Foto Depan" },
    { key: "sideLeftView", title: "Foto Samping Kiri" },
    { key: "sideRightView", title: "Foto Samping Kanan" },
  ],
  default: [
    { key: "frontView", title: "Foto Tampak Depan" },
    { key: "sideRightView", title: "Foto Samping Kanan" },
    { key: "sideLeftView", title: "Foto Samping Kiri" },
  ],
};

function hasRequiredUploads(uploads) {
  return Boolean(uploads.frontView && uploads.sideRightView && uploads.sideLeftView);
}

/**
 * Kunci ketiga slot foto. Ditulis di tingkat modul (bukan di dalam komponen) supaya acuannya
 * tetap sama antar-render — daftar yang dibuat ulang tiap render akan membuat daftar dependensi
 * useEffect berubah terus.
 */
const SLOT_FOTO_PROPERTI = PROPERTY_PHOTO_SLOTS.default.map((slot) => slot.key);

function createReferralCode(senderName, transactionId) {
  const senderToken = String(senderName || "jasindo")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const transactionToken = String(transactionId || "draft").replace(/[^A-Za-z0-9]/g, "").slice(-8).toLowerCase();
  return [senderToken || "jasindo", transactionToken || "draft"].filter(Boolean).join("-");
}

function getShareUrl(view, params = {}) {
  if (typeof window === "undefined") return "about:blank";
  const url = new URL(window.location.href);
  url.searchParams.set("view", view || "offer-indicative");
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
}

function encodeShareSnapshot(payload) {
  if (!payload) return "";
  try {
    return encodeURIComponent(JSON.stringify(payload));
  } catch {
    return "";
  }
}

function decodeShareSnapshot(value) {
  if (!value) return null;
  const candidates = [value];
  for (let index = 0; index < 2; index += 1) {
    try {
      const decoded = decodeURIComponent(candidates[candidates.length - 1]);
      if (!candidates.includes(decoded)) candidates.push(decoded);
    } catch {
      break;
    }
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    } catch {
      // Try the next decoding depth.
    }
  }
  return null;
}

function readShareContextFromUrl() {
  if (typeof window === "undefined") return { view: "", viewer: "", referral: "", sender: "", customer: "", offer: null };
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view") || "";
  const viewer = params.get("viewer") || "";
  const referral = params.get("referral") || "";
  const sender = params.get("sender") || "";
  const customer = params.get("customer") || "";
  const offer = decodeShareSnapshot(params.get("offer") || "");
  return { view, viewer, referral, sender, customer, offer };
}

function openShareWindow(targetUrl) {
  if (typeof window === "undefined") return;
  window.open(targetUrl, "_blank", "noopener,noreferrer");
}

function replaceViewerModeInUrl(viewerMode) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (viewerMode) url.searchParams.set("viewer", viewerMode);
  window.history.replaceState({}, "", url.toString());
}

function readImageFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function shortObjectLabel(type) {
  if (type === "Bangunan") return "Contoh: rumah tinggal 2 lantai";
  if (type === "Inventaris / Isi") return "Contoh: perabot rumah dan elektronik utama";
  if (type === "Stok") return "Contoh: stok barang dagangan sembako";
  if (type === "Mesin / Peralatan") return "Contoh: mesin kasir dan freezer";
  return "Jenis Objek";
}

function createObjectRowDraft(index = 1, prefix = "obj") {
  return { id: `${prefix}-${index}`, type: "", amount: "", note: "" };
}

function createPropertyCardDraft(index = 0, overrides = {}) {
  const propertyNumber = index + 1;
  return {
    id: overrides.id || `property-${propertyNumber}`,
    title: overrides.title || `Properti ${propertyNumber}`,
    detailsOpen: index === 0,
    propertyType: "",
    occupancy: "",
    locationSearch: "",
    constructionClass: "",
    wallMaterial: "",
    structureMaterial: "",
    roofMaterial: "",
    flammableMaterial: "",
    objectRows: [createObjectRowDraft(1, `property-${propertyNumber}-obj`)],
    ...overrides,
  };
}

function flattenPropertyObjectRows(properties = []) {
  return properties.flatMap((property) =>
    (property.objectRows || []).map((row) => ({
      ...row,
      id: `${property.id}-${row.id}`,
      propertyTitle: property.title,
    })),
  );
}

function isFloorRelevant(propertyType, occupancy) {
  if (propertyType === "Rumah Tinggal" || propertyType === "Kos-kosan") return false;
  if (occupancy === "Warung / Kelontong") return false;
  return propertyType === "Ruko" || propertyType === "Toko" || propertyType === "Kantor";
}

function deriveConstructionClass(form) {
  const wall = form.wallMaterial || form.wall || "";
  const structure = form.structureMaterial || form.structure || "";
  const roof = form.roofMaterial || form.roof || "";
  const flammable = form.flammableMaterial || form.flammable || "";
  if (!wall || !structure || !roof || !flammable) return "";
  if (
    wall === "Bagian bahan mudah terbakar melebihi 20% dari luas dinding" ||
    structure === "Material lain di luar ketentuan kelas 1 dan 2" ||
    roof === "Bahan mudah terbakar lainnya" ||
    flammable === "Ada"
  ) {
    return "Kelas 3";
  }
  if (
    wall === "Ada bagian bahan mudah terbakar, maksimal sekitar 20% dari luas dinding" ||
    structure === "Kayu" ||
    roof === "Sirap kayu keras"
  ) {
    return "Kelas 2";
  }
  return "Kelas 1";
}

function getOccupancyCode(propertyType, occupancy) {
  return OCCUPANCY_CODE_MAP[[propertyType, occupancy].filter(Boolean).join("|")] || "";
}

function getOccupancyOptionsForPropertyTypes(propertyTypes) {
  const options = [];
  propertyTypes.forEach((propertyType) => {
    (OCCUPANCY_MAP[propertyType] || []).forEach((occupancy) => {
      if (!options.includes(occupancy)) options.push(occupancy);
    });
  });
  return options.length ? options : OCCUPANCY_OPTIONS;
}

/**
 * Tarif premi dasar dari jenis properti.
 *
 * Dijadikan satu fungsi karena angka ini sekarang dipakai di DUA tempat: perhitungan premi
 * berjalan, dan kartu usulan koreksi okupasi yang harus menampilkan "premi lama vs premi baru".
 * Kalau salah satunya menyalin angkanya, kartu itu bisa menjanjikan premi yang tidak pernah
 * benar-benar dihitung.
 */
function getBaseRate(propertyType) {
  return propertyType === "Rumah Tinggal" ? 0.00185 : 0.00265;
}

/** Premi dasar untuk satu nilai pertanggungan & jenis properti. Minimum Rp 150.000. */
function hitungPremiDasar(totalValue, propertyType) {
  if (!(totalValue > 0)) return 0;
  return Math.max(Math.round(totalValue * getBaseRate(propertyType)), 150000);
}

function derivePropertyTypeFromOccupancy(occupancy, propertyTypes = PROPERTY_TYPES) {
  if (!occupancy) return "";
  const allowed = propertyTypes.filter((item) => PROPERTY_TYPES.includes(item));
  const candidates = allowed.length ? allowed : PROPERTY_TYPES;
  const preferred = PROPERTY_TYPE_BY_OCCUPANCY[occupancy];
  if (preferred && candidates.includes(preferred) && (OCCUPANCY_MAP[preferred] || []).includes(occupancy)) return preferred;
  return candidates.find((propertyType) => (OCCUPANCY_MAP[propertyType] || []).includes(occupancy)) || "";
}

function selectedFireProtectionItems(uwForm) {
  if (Array.isArray(uwForm.fireProtectionItems)) return uwForm.fireProtectionItems.filter((item) => FIRE_PROTECTION_ITEMS.includes(item));
  if (uwForm.fireProtection === "Lengkap") return FIRE_PROTECTION_ITEMS;
  if (uwForm.fireProtection === "APAR + Hydrant") return ["APAR", "Hydrant"];
  if (FIRE_PROTECTION_ITEMS.includes(uwForm.fireProtection)) return [uwForm.fireProtection];
  return [];
}

function hasValidFireProtection(uwForm) {
  const choice = uwForm.fireProtectionChoice || (uwForm.fireProtection && uwForm.fireProtection !== "Tidak Ada" ? "Ada" : uwForm.fireProtection);
  if (choice === "Tidak Ada") return true;
  if (choice === "Ada") return selectedFireProtectionItems(uwForm).length > 0;
  return false;
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function calculateCoverageEnd(startDate) {
  if (!startDate) return "";
  const date = new Date(startDate + "T00:00:00");
  if (Number.isNaN(date.getTime())) return "";
  date.setFullYear(date.getFullYear() + 1);
  date.setDate(date.getDate() - 1);
  return formatDateInput(date);
}

function SectionCard({ title, subtitle, children, action, headerAlign = "left", className = "", compactHeader = false, heroHeader = false, variant = "default" }) {
  const isEsppaSection = variant === "esppa";
  const isEsppaNotice = variant === "esppaNotice";
  const isEsppaTitle = variant === "esppaTitle";
  const isEsppaPanel = variant === "esppaPanel";
  const isEsppaSummary = variant === "esppaSummary";
  return (
    <section
      className={cls(
        isEsppaTitle
          ? "border-0 bg-transparent px-0 pb-7 pt-1 shadow-none"
          : isEsppaNotice
            ? "rounded-[6px] border border-[#E6D4AE] bg-[#FFF7E6] px-4 py-4 shadow-none"
          : isEsppaSection
            ? "border-t border-dotted border-[#C9D5E3] bg-transparent px-0 pb-0 pt-6 shadow-none"
            : isEsppaPanel
              ? "rounded-[6px] border border-[#D5DDE6] bg-[#FAFBFC] p-4 shadow-none"
              : isEsppaSummary
                ? "h-fit rounded-[6px] border-0 bg-[#004B78] p-5 text-white shadow-none"
              : compactHeader
                ? "rounded-2xl border border-[#D8E1EA] bg-white px-4 py-3.5 md:px-5"
                : "rounded-2xl border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5",
        className
      )}
    >
      <div
        className={cls(
          "flex items-start gap-4",
          action ? "justify-between" : headerAlign === "center" || isEsppaTitle ? "justify-center" : "justify-start"
        )}
      >
        <div className={cls(headerAlign === "center" || isEsppaTitle ? "text-center" : "", heroHeader || isEsppaTitle ? "w-full" : "")}>
          <div
            className={cls(
              isEsppaTitle
                ? "text-[24px] font-bold leading-tight tracking-normal text-[#071323] md:text-[28px]"
                : heroHeader
                ? "text-[26px] font-bold tracking-tight md:text-[30px]"
                : isEsppaSummary
                  ? "text-[18px] font-bold"
                : isEsppaNotice || isEsppaSection || isEsppaPanel
                  ? "text-[18px] font-bold"
                  : compactHeader
                  ? "text-[15px] font-semibold"
                  : "text-[18px] font-bold",
              isEsppaSummary ? "text-white" : "text-slate-900"
            )}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              className={cls(
                isEsppaTitle
                  ? "mx-auto mt-3 max-w-[880px] text-[14px] font-normal leading-[1.65] text-[#47627D] md:mt-3.5 md:text-[16px]"
                  : heroHeader
                  ? "mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-500 md:text-[15px]"
                  : isEsppaNotice
                    ? "mt-2 max-w-none text-[14px] leading-5 text-[#8B8F98]"
                    : isEsppaSection || isEsppaPanel
                      ? "mt-2 text-[14px] leading-5 text-[#8B8F98]"
                  : compactHeader
                    ? "mt-1 text-[13px] leading-5"
                    : "mt-1 text-sm text-slate-500",
                !heroHeader && !compactHeader ? "text-slate-500" : ""
              )}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children ? <div className={cls(isEsppaTitle ? "mt-8" : isEsppaNotice ? "mt-0" : "mt-4")}>{children}</div> : null}
    </section>
  );
}

function FieldLabel({ label, required, helpText, icon = null }) {
  return (
    <div className="mb-1.5 flex items-center gap-2">
      {icon ? <span className="shrink-0 text-[#F5A623]">{icon}</span> : null}
      <label className="text-[13px] font-semibold text-slate-900">
        {label}
        {required ? <span className="text-[#E66A1E]"> *</span> : null}
      </label>
      {helpText ? <span className="text-[11px] font-medium text-slate-500">{helpText}</span> : null}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, icon, type = "text", readOnly = false, disabled = false, invalid = false }) {
  return (
    <div className="relative">
      {icon ? <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</div> : null}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        disabled={disabled}
        className={cls(
          "h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500",
          "focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10",
          invalid && "border-[#D93025] bg-red-50/40 focus:border-[#D93025] focus:ring-[#D93025]/10",
          (readOnly || disabled) && "cursor-not-allowed bg-slate-50 text-slate-500",
          icon && "pl-10"
        )}
      />
    </div>
  );
}

function TextAreaInput({ value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 py-3 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10"
    />
  );
}

function SelectInput({ value, onChange, options, placeholder = "Pilih opsi yang sesuai", invalid = false }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cls(
          "h-[44px] w-full appearance-none rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 pr-10 text-[14px] outline-none transition focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10",
          invalid && "border-[#D93025] bg-red-50/40 focus:border-[#D93025] focus:ring-[#D93025]/10",
          value ? "text-slate-800" : "text-slate-500"
        )}
      >
        <option value="" disabled hidden>{placeholder}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function CurrencyInput({ value, onChange, placeholder = "", invalid = false, prefix = "Rp" }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">{prefix}</span>
      <input
        value={value}
        onChange={(event) => onChange(formatNumber(event.target.value))}
        inputMode="numeric"
        placeholder={placeholder}
        className={cls(
          "h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white pl-10 pr-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10",
          invalid && "border-[#D93025] bg-red-50/40 focus:border-[#D93025] focus:ring-[#D93025]/10"
        )}
      />
    </div>
  );
}

function PropertyActionGroup({ onAddProperty }) {
  return (
    <button
      type="button"
      aria-label="Tambah Properti"
      title="Tambah Properti"
      onClick={onAddProperty}
      className="inline-flex h-10 items-center gap-2 rounded-[12px] border border-[#C8D6E5] bg-white px-4 text-sm font-semibold text-[#0A4D82] shadow-sm transition hover:bg-[#F8FBFE]"
    >
      <Plus className="h-4 w-4" />
      Tambah Properti
    </button>
  );
}

/*
  Daftar objek pertanggungan — SATU komponen dipakai bersama sisi nasabah
  (PropertyCardsEditor) dan sisi petugas. Dulu markup-nya diduplikasi di dua tempat lalu
  pelan-pelan berbeda sendiri: tombolnya salah label di sisi petugas ("Tambah Properti"
  padahal yang ditambah OBJEK), prefiks mata uangnya beda (Rp vs IDR), dan placeholder
  jenis objek beda ("Pilih" vs "Jenis Objek").

  Validasi per baris opsional (getRowErrors/showErrorsFor) — sisi petugas memakainya,
  sisi nasabah belum. Sengaja tidak dipaksakan ke nasabah karena itu perubahan perilaku
  di luar permintaan penyeragaman ini.
*/
function PropertyObjectRows({ rows, onAddRow, onUpdateRow, onRemoveRow, total, getRowErrors = null, showErrorsFor = null }) {
  return (
    <div className="rounded-[10px] border border-[#D5DDE6] bg-[#FAFBFC] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[15px] font-bold text-slate-900">Rincian Properti</div>
        <button type="button" onClick={onAddRow} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50">
          <Plus className="h-4 w-4" />
          Tambah Objek
        </button>
      </div>
      <div className="mt-3 space-y-2.5">
        {rows.map((row) => {
          const errors = getRowErrors ? getRowErrors(row) : null;
          const showErrors = Boolean(errors && showErrorsFor && showErrorsFor(row));
          return (
            <div key={row.id} className="rounded-[10px] border border-[#D5DDE6] bg-white p-3">
              <div className="grid gap-2.5 lg:grid-cols-[170px_minmax(0,1fr)_minmax(0,1.15fr)_40px] lg:items-start">
                <div>
                  <SelectInput value={row.type} onChange={(value) => onUpdateRow(row.id, { type: value })} options={OBJECT_TYPES} placeholder="Jenis Objek" invalid={showErrors && Boolean(errors.typeError)} />
                  {showErrors && errors.typeError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{errors.typeError}</div> : null}
                </div>
                <div>
                  <CurrencyInput value={row.amount} onChange={(value) => onUpdateRow(row.id, { amount: value })} placeholder="Masukkan nilai pertanggungan" prefix="IDR" invalid={showErrors && Boolean(errors.amountError)} />
                  {showErrors && errors.amountError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{errors.amountError}</div> : null}
                </div>
                <TextInput value={row.note} onChange={(value) => onUpdateRow(row.id, { note: value })} placeholder={row.type ? shortObjectLabel(row.type) : "Contoh: rumah tinggal 2 lantai"} />
                {rows.length > 1 ? (
                  <button type="button" onClick={() => onRemoveRow(row.id)} className="inline-flex h-[44px] items-center justify-center rounded-[10px] border border-slate-300 text-slate-500 hover:bg-slate-50" title="Hapus objek">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 rounded-[10px] border border-[#D5DDE6] bg-white px-4 py-3">
        <div className="flex flex-col gap-1.5 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Total Nilai Pertanggungan</span>
          <span className="break-words text-left text-[18px] font-bold text-[#E8A436] sm:text-right">Rp {formatRupiah(total)}</span>
        </div>
      </div>
    </div>
  );
}

/*
  constructionMode:
  - "questions" (nasabah): empat pertanyaan material, kelas konstruksi DISIMPULKAN sistem.
  - "class" (petugas): langsung pilih Kelas 1/2/3.
  Perbedaan ini sengaja dipertahankan — nasabah awam tidak paham istilah kelas konstruksi,
  petugas paham. Selebihnya kedua sisi memakai komponen yang sama persis.
*/
function PropertyCardsEditor({ properties, occupancyOptions, onUpdateProperty, onToggleProperty, onRemoveProperty, onAddObjectRow, onUpdateObjectRow, onRemoveObjectRow, showConstructionGuide, onToggleConstructionGuide, onPickMapLocation, constructionMode = "questions" }) {
  return (
    <div className="space-y-6">
      {properties.map((property, index) => {
        const constructionInfo = CONSTRUCTION_GUIDE.find((item) => item.title === property.constructionClass);
        const propertyTotal = (property.objectRows || []).reduce((sum, row) => sum + parseNumber(row.amount), 0);
        const isSingleProperty = properties.length === 1;
        return (
          <div key={property.id} className={isSingleProperty ? "" : "overflow-hidden rounded-[12px] border border-[#C8D6E5] bg-white"}>
            {!isSingleProperty ? (
              <div className="flex items-center justify-between gap-3 border-b border-[#DDE6F0] bg-[#F8FBFE] px-4 py-3">
                <button type="button" onClick={() => onToggleProperty(property.id)} className="flex min-w-0 items-center gap-2 text-left text-[15px] font-bold text-[#0A4D82]">
                  <Building2 className="h-4 w-4 shrink-0" />
                  <span>{property.title || `Properti ${index + 1}`}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onToggleProperty(property.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-slate-500 hover:bg-white" aria-label={property.detailsOpen ? "Tutup detail properti" : "Buka detail properti"}>
                    <ChevronDown className={cls("h-4 w-4 transition-transform", property.detailsOpen && "rotate-180")} />
                  </button>
                  {properties.length > 1 ? (
                    <button type="button" onClick={() => onRemoveProperty(property.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-300 bg-white text-slate-500 hover:bg-slate-50" aria-label="Hapus properti" title="Hapus properti">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
            {property.detailsOpen ? (
              <>
                <div className={isSingleProperty ? "" : "p-4"}><div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <FieldLabel label="Penggunaan Properti yang Diasuransikan" required icon={<Building2 className="h-4 w-4" />} />
                    {/* Placeholder disamakan dengan sisi petugas — "Pilih jenis bangunan" tidak
                        nyambung dengan labelnya (penggunaan ≠ jenis bangunan). */}
                    <SelectInput value={property.occupancy} onChange={(value) => onUpdateProperty(property.id, { occupancy: value, propertyType: derivePropertyTypeFromOccupancy(value) })} options={occupancyOptions} placeholder="Pilih penggunaan properti yang diasuransikan" />
                  </div>
                  <div className="md:col-span-2 rounded-[10px] border border-[#D5DDE6] bg-white p-4">
                    {constructionMode === "class" ? (
                      <>
                        <FieldLabel label="Kelas Konstruksi" required icon={<Building2 className="h-4 w-4" />} />
                        <SelectInput value={property.constructionClass} onChange={(value) => onUpdateProperty(property.id, { constructionClass: value })} options={CONSTRUCTION_CLASSES} placeholder="Pilih kelas konstruksi bangunan." />
                      </>
                    ) : (
                      <>
                        <div className="text-[15px] font-bold text-slate-900">Material Bangunan</div>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <div><FieldLabel label="Dinding Utama" required icon={<Building2 className="h-4 w-4" />} /><SelectInput value={property.wallMaterial} onChange={(value) => onUpdateProperty(property.id, { wallMaterial: value })} options={WALL_MATERIAL_OPTIONS} placeholder="Pilih jenis dinding utama" /></div>
                          <div><FieldLabel label="Struktur / Lantai Utama" required icon={<Building2 className="h-4 w-4" />} /><SelectInput value={property.structureMaterial} onChange={(value) => onUpdateProperty(property.id, { structureMaterial: value })} options={STRUCTURE_MATERIAL_OPTIONS} placeholder="Pilih struktur lantai utama" /></div>
                          <div><FieldLabel label="Atap Bangunan" required icon={<Building2 className="h-4 w-4" />} /><SelectInput value={property.roofMaterial} onChange={(value) => onUpdateProperty(property.id, { roofMaterial: value })} options={ROOF_MATERIAL_OPTIONS} placeholder="Pilih atap bangunan" /></div>
                          <div><FieldLabel label="Bagian mudah terbakar lainnya?" required icon={<Building2 className="h-4 w-4" />} /><SelectInput value={property.flammableMaterial} onChange={(value) => onUpdateProperty(property.id, { flammableMaterial: value })} options={FLAMMABLE_MATERIAL_OPTIONS} placeholder="Pilih bagian mudah terbakar" /></div>
                        </div>
                      </>
                    )}
                    <button type="button" onClick={onToggleConstructionGuide} className="mt-3 inline-flex h-auto shrink-0 items-center self-start rounded-none border-0 bg-transparent px-0 py-1 text-sm font-medium text-[#0A4D82] underline-offset-2 hover:underline">
                      {showConstructionGuide ? "Sembunyikan panduan kelas konstruksi" : "Lihat panduan kelas konstruksi"}
                    </button>
                    {constructionInfo ? <div className="mt-3 rounded-[10px] border border-[#D5DDE6] bg-[#FAFBFC] px-4 py-3 text-[13px] leading-6 text-slate-700"><span className="font-semibold text-slate-900">{constructionInfo.title}.</span> {constructionInfo.desc}</div> : null}
                    {showConstructionGuide ? <div className="mt-3 overflow-hidden rounded-[10px] border border-[#D5DDE6] bg-white">{CONSTRUCTION_GUIDE.map((item, guideIndex) => <div key={item.title} className={cls("grid gap-1.5 px-4 py-3 md:grid-cols-[84px_minmax(0,1fr)] md:items-start md:gap-x-4", guideIndex !== 0 && "border-t border-[#E2E8F0]")}><div className="text-[13px] font-semibold text-[#0A4D82]">{item.title}</div><div className="text-[12px] leading-6 text-slate-600">{item.desc}</div></div>)}</div> : null}
                  </div>
                  <div className="md:col-span-2">
                    <FieldLabel label="Alamat / Lokasi Objek" required icon={<MapPin className="h-4 w-4" />} />
                    {/* Tombol peta SEJAJAR di kanan kolom alamat (dulu di bawahnya) — pola yang
                        sama seperti NIK + "Unggah KTP" di langkah 2. Di layar sempit turun ke
                        bawah otomatis karena grid-nya baru dua kolom mulai md. */}
                    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                      <TextInput value={property.locationSearch} onChange={(value) => onUpdateProperty(property.id, { locationSearch: value })} placeholder="Masukkan alamat / lokasi objek" />
                      <button type="button" onClick={() => onPickMapLocation(property.id)} className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-[10px] border border-slate-500 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                        <MapPin className="h-4 w-4" />
                        Pilih Di Peta
                      </button>
                    </div>
                  </div>
                </div></div>
                <div className="mt-6 border-t border-dotted border-[#D5DDE6] pt-6">
                  <PropertyObjectRows
                    rows={property.objectRows || []}
                    total={propertyTotal}
                    onAddRow={() => onAddObjectRow(property.id)}
                    onUpdateRow={(rowId, patch) => onUpdateObjectRow(property.id, rowId, patch)}
                    onRemoveRow={(rowId) => onRemoveObjectRow(property.id, rowId)}
                  />
                </div>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1 text-[13px] leading-[1.35]">
      <div className="min-w-0 flex-1 pr-2 text-white/68">{label}</div>
      <div className="max-w-[50%] break-words text-right font-semibold leading-[1.35] text-white/92">{value}</div>
    </div>
  );
}

function PublicEsppaHeader({
  onNavigateProducts = () => {},
  viewerMenuOpen = false,
  selectedViewerMode = "customer",
  onToggleViewerMenu,
  onSelectViewerMode,
}) {
  const canOpenViewerMenu = typeof onToggleViewerMenu === "function" && typeof onSelectViewerMode === "function";
  return (
    <header className="sticky top-0 z-40 bg-[#004B78] shadow-sm">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-12 py-3">
        <div className="flex min-w-0 items-center gap-7">
          <img src="/production-assets/danantara.57629308.png" alt="Danantara Indonesia" className="h-[30px] w-auto object-contain" />
          <img src="/production-assets/jasindo-white-all.814f5299.png" alt="Asuransi Jasindo" className="h-[43px] w-auto object-contain" />
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <button type="button" onClick={() => { window.location.href = "https://esppa.asuransijasindo.co.id/"; }} className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[#00426B] px-4 text-[13px] font-semibold text-white hover:bg-[#063F63]">
            <Home className="h-4 w-4" />
            Beranda
          </button>
          <button type="button" onClick={onNavigateProducts} className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[#F5A623] px-4 text-[13px] font-semibold text-white shadow-sm">
            <Package className="h-4 w-4" />
            Produk
          </button>
        </div>
        <div className="flex items-center justify-end gap-3 text-white">
          {canOpenViewerMenu ? (
            <ToolbarRoleMenu
              title="View as"
              open={viewerMenuOpen}
              onToggle={onToggleViewerMenu}
              options={[
                { key: "internal", label: "Internal" },
                { key: "customer", label: "Calon Tertanggung" },
              ]}
              selectedKey={selectedViewerMode}
              onSelect={onSelectViewerMode}
              menuClassName="w-[220px]"
              icon={<UserCog className="h-4 w-4" aria-hidden="true" />}
            />
          ) : (
            <ToolbarIconButton title="View as" onClick={() => {}}>
              <UserCog className="h-4 w-4" aria-hidden="true" />
            </ToolbarIconButton>
          )}
          <button type="button" className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[#00426B] px-3 text-[13px] font-semibold text-white">
            <span className="inline-flex h-5 w-5 overflow-hidden rounded-full bg-white">
              <span className="block h-1/2 w-full bg-[#E23A34]" />
            </span>
            ID
          </button>
          <button type="button" onClick={() => { window.location.href = "https://esppa.asuransijasindo.co.id/"; }} className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[#00426B] px-4 text-[13px] font-semibold text-white hover:bg-[#063F63]">
            <LogIn className="h-4 w-4" />
            Masuk
          </button>
        </div>
      </div>
    </header>
  );
}

function SummarySidebarShell({ title = "Ringkasan", children }) {
  return (
    <aside className="h-fit w-full self-start rounded-2xl bg-[#0A4D82] p-4 text-white shadow-lg lg:w-[320px] lg:sticky lg:top-28">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[14px] font-bold">
          <FileText className="h-4 w-4" />
          {title}
        </div>
        <ChevronDown className="h-4 w-4 text-white/80" />
      </div>
      <div className="mt-3 space-y-3">{children}</div>
    </aside>
  );
}

function SummarySidebarAlert({ items, successText }) {
  if (items.length) {
    return (
      <div className="rounded-xl border border-[#F0D8A8] bg-[#FFF7E8] p-3 text-[12px] leading-[1.45] text-[#8A6830]">
        <div className="font-semibold text-[#8A6830]">Yang masih perlu dilengkapi</div>
        <div className="mt-1.5 space-y-1.5">
          {items.map((item) => (
            <div key={item} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C1892E]" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!successText) return null;

  return <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-[12px] leading-[1.45] text-green-800">{successText}</div>;
}

function ProposalRow({ label, value, strong = false }) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-slate-100 py-3 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className={cls("max-w-full break-words text-left text-sm text-slate-900 sm:max-w-[60%] sm:text-right", strong && "font-semibold")}>{value || "-"}</div>
    </div>
  );
}

function OfferSummarySection({ title, action, children }) {
  return (
    <div className="rounded-[22px] border border-[#D8E1EA] bg-[linear-gradient(180deg,#FFFFFF_0%,#FBFDFF_100%)] px-4 py-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_16px_34px_rgba(15,23,42,0.07)] md:px-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#EEF3F8] pb-3">
        <div className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</div>
        {action ? action : null}
      </div>
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

function SummaryEditButton({ onClick }) {
  if (!onClick) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-sm font-medium text-[#0A4D82] shadow-sm transition hover:border-[#BFD4E8] hover:bg-[#F8FBFE] hover:shadow-[0_8px_18px_rgba(10,77,130,0.08)]"
    >
      Edit
    </button>
  );
}

function SummaryGuaranteeItem({ title, icon, compact = false }) {
  const IconComponent = icon || Shield;
  return (
    <div className={cls("flex items-start", compact ? "gap-2" : "gap-2.5")}>
      <div className={cls("mt-0.5 flex shrink-0 items-center justify-center border border-[#D6E0EA] bg-[#F8FBFE] text-[#0A4D82]", compact ? "h-6 w-6 rounded-md" : "h-7 w-7 rounded-lg")}>
        {React.createElement(IconComponent, { className: compact ? "h-3.5 w-3.5" : "h-4 w-4" })}
      </div>
      <div className={cls("min-w-0 text-slate-900", compact ? "text-[14px] leading-[1.35]" : "text-[15px] leading-[1.45]")}>{title}</div>
    </div>
  );
}

function PropertyGuaranteeDetailCard({ title, icon, premium, detail, deductible, coverageAmount }) {
  const [expanded, setExpanded] = useState(false);
  const IconComponent = icon || Shield;
  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <button type="button" onClick={() => setExpanded((prev) => !prev)} className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[#0A4D82]">
            {React.createElement(IconComponent, { className: "h-4 w-4 shrink-0" })}
            <div className="text-[14px] font-medium leading-[1.35] text-slate-900">{title}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="whitespace-nowrap text-[12px] font-medium text-slate-600">{premium}</div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", expanded && "rotate-180")} />
        </div>
      </button>
      {expanded ? (
        <div className="border-t border-[#D6E0EA] px-3.5 py-3">
          {coverageAmount ? (
            <div className="mb-2 text-[12px] leading-5 text-slate-600">
              <span className="font-medium text-slate-700">Nilai pertanggungan: </span>
              <span>{coverageAmount}</span>
            </div>
          ) : null}
          <div className="whitespace-pre-line text-[12.5px] leading-5 text-slate-700">{detail}</div>
          {deductible ? (
            <div className="mt-2 text-[12px] leading-5 text-slate-600">
              {deductibleIsDirectText(deductible) ? (
                <span>{String(deductible || "")}</span>
              ) : (
                <>
                  <span className="font-medium text-slate-700">Risiko sendiri: </span>
                  <span>{String(deductible || "")}</span>
                </>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TermsGroupAccordion({ title, items, subtitle, icon = Shield, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const description = subtitle || `${items.length} ketentuan berlaku untuk penawaran ini.`;
  const HeaderIcon = icon;

  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <button type="button" onClick={() => setExpanded((prev) => !prev)} className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[#0A4D82]">
            <HeaderIcon className="h-4 w-4 shrink-0" />
            <div className="text-[14px] font-medium leading-[1.35] text-slate-900">{title}</div>
          </div>
          <div className="mt-1 text-[12px] leading-5 text-slate-500">{description}</div>
        </div>
        <ChevronDown className={cls("mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition", expanded && "rotate-180")} />
      </button>
      {expanded ? (
        <div className="space-y-2 border-t border-[#D6E0EA] px-3.5 py-3">
          {items.map((item) => (
            <div key={item.key} className="rounded-lg border border-[#DDE7F1] bg-white px-3 py-2.5">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A4D82]" />
                <div className="min-w-0">
                  <div className="text-[12.5px] leading-5 text-slate-800">{item.title}</div>
                  {item.english ? <div className="mt-1 text-[12px] leading-5 text-slate-500">{item.english}</div> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SpecialWarrantiesAccordion({ productKey = "property-safe", stockAmount = 0, occupancyCode = "", selectedGuarantees = {} }) {
  const terms = buildPropertyTerms({ productKey, stockAmount, occupancyCode, selectedGuarantees });
  const totalTerms = terms.clauses.length + terms.warranties.length;

  return (
    <div className="space-y-2">
      <div className="text-[12px] leading-5 text-slate-500">
        {terms.clauses.length} klausul tambahan dan {terms.warranties.length} warranty berlaku untuk penawaran ini.
      </div>
      <TermsGroupAccordion
        title="Klausul dan/atau Endorsemen yang melekat"
        items={terms.clauses}
        icon={FileText}
        subtitle="Bagian yang tidak terpisahkan dari polis dan berlaku sebagai ketentuan yang mengikat."
      />
      <TermsGroupAccordion
        title="Warranty"
        items={terms.warranties}
        icon={AlertTriangle}
        subtitle="Kewajiban yang harus dipatuhi selama polis berlaku agar perlindungan asuransi tetap berjalan sesuai ketentuan."
      />
      <div className="text-[11.5px] leading-5 text-slate-500">{totalTerms} syarat dan ketentuan ditampilkan sesuai data penawaran.</div>
    </div>
  );
}

function OfferSummaryKeyValue({ label, value, emphasize = false }) {
  const normalizedLabel = String(label || "").replace(/:\s*$/, "");
  const isEmptyString = typeof value === "string" && (!value.trim() || value.trim() === "-" || value.trim().toLowerCase() === "belum dipilih");
  if (value === null || value === undefined || isEmptyString) return null;
  return (
    <div className={cls("border-t border-slate-100 first:border-t-0 first:pt-0 last:pb-0", emphasize ? "py-2.5" : "py-2")}>
      <div className="space-y-1 md:grid md:grid-cols-[170px_10px_minmax(0,1fr)] md:gap-x-1.5 md:space-y-0">
        <div className="text-[12px] font-normal leading-[1.4] text-slate-500">
          {normalizedLabel}
          <span className="md:hidden">:</span>
        </div>
        <div className="hidden text-[12px] font-normal leading-[1.4] tracking-[0.08em] text-slate-400 md:block">:</div>
        <div className={cls("text-[14px] font-normal leading-[1.45] text-slate-900", emphasize && "leading-[1.75]")}>{value}</div>
      </div>
    </div>
  );
}

function deductibleIsDirectText(value) {
  return ["tanpa biaya sendiri", "tanpa risiko sendiri", "tidak dikenakan risiko sendiri", "tidak ada risiko sendiri"].some((token) =>
    String(value || "").trim().toLowerCase().startsWith(token)
  );
}

function PreviewPropertyGuaranteeOption({ title, icon, premium, checked, expanded, onToggleChecked, onToggleExpand, detail, deductible, coverageAmount }) {
  const IconComponent = icon || Shield;
  return (
    <div
      className={cls(
        "group relative overflow-hidden rounded-xl border px-3 py-2.5 transition-all duration-200",
        checked
          ? "border-[#AFCFEA] bg-[linear-gradient(180deg,#FFFFFF_0%,#F4FAFF_100%)] shadow-[0_12px_26px_rgba(10,77,130,0.10)]"
          : "border-slate-200 bg-white hover:border-[#C8D9EA] hover:bg-[#FBFDFF] hover:shadow-[0_8px_18px_rgba(15,23,42,0.05)]"
      )}
    >
      {checked ? <div className="absolute inset-y-0 left-0 w-1 rounded-l-xl bg-[#0A4D82]" /> : null}
      <div className={cls("flex items-start gap-2.5", checked && "pl-1")}>
        <button
          type="button"
          aria-pressed={checked}
          onClick={onToggleChecked}
          className={cls(
            "mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md border transition-all duration-200",
            checked
              ? "border-[#0A4D82] bg-[#0A4D82] text-white shadow-[0_6px_12px_rgba(10,77,130,0.22)]"
              : "border-[#CAD6E3] bg-white text-transparent hover:border-[#9DB8D4]"
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <button type="button" onClick={onToggleChecked} className="min-w-0 flex-1 text-left">
              <SummaryGuaranteeItem title={title} icon={IconComponent} compact />
            </button>
            <button type="button" onClick={onToggleExpand} className="flex shrink-0 items-center gap-2 text-left">
              <span className={cls("whitespace-nowrap text-[12px] font-medium", checked ? "text-slate-600" : "text-slate-500")}>
                {premium}
              </span>
              <ChevronDown className={cls("mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition duration-200", expanded && "rotate-180")} />
            </button>
          </div>
          {expanded && coverageAmount ? (
            <div className="mt-1.5 pl-[30px] text-[12px] leading-5 text-slate-600">
              <span className="font-medium text-slate-700">Nilai pertanggungan: </span>
              <span>{coverageAmount}</span>
            </div>
          ) : null}
          {expanded ? <div className={cls("text-[12.5px] leading-5 text-slate-600", coverageAmount ? "mt-1 pl-[30px]" : "mt-1.5 pl-[30px]")}>{detail}</div> : null}
          {expanded && deductible ? (
            <div className="mt-2 pl-[30px] text-[12px] leading-5 text-slate-600">
              {deductibleIsDirectText(deductible) ? (
                <span>{String(deductible || "")}</span>
              ) : (
                <>
                  <span className="font-medium text-slate-700">Risiko sendiri: </span>
                  <span>{String(deductible || "")}</span>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ProposalAccordion({ title, subtitle, open, onToggle, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#D8E1EA] bg-white">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/80">
        <div>
          <div className="text-[15px] font-semibold text-slate-900">{title}</div>
          {subtitle ? <div className="mt-1 text-sm text-slate-500">{subtitle}</div> : null}
        </div>
        <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", open && "rotate-180")} />
      </button>
      {open ? <div className="border-t border-slate-100 px-5 py-4">{children}</div> : null}
    </div>
  );
}

function ProposalBadge({ children, tone = "blue" }) {
  const toneClass =
    tone === "amber"
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : tone === "green"
        ? "bg-green-50 text-green-700 ring-green-200"
        : "bg-[#F1F7FD] text-[#0A4D82] ring-[#CFE0F0]";
  return <div className={cls("inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1", toneClass)}>{children}</div>;
}

function ProductCard({ item, onClick }) {
  return (
    <button type="button" onClick={onClick} className="group relative h-[260px] overflow-hidden rounded-xl text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg disabled:cursor-not-allowed">
      <img src={item.image} alt={item.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      <div className="absolute left-3 top-3 rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white backdrop-blur">{item.category}</div>
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <div className="text-[26px] font-bold leading-none">{item.title}</div>
        <div className="mt-1.5 text-sm text-white/85">{item.subtitle}</div>
      </div>
    </button>
  );
}

function VehicleCard({ item }) {
  return <ProductCard item={item} onClick={() => {}} />;
}

function UserMenu({ open, items }) {
  if (!open) return null;
  return (
    <div className="absolute right-0 top-full z-40 mt-2 w-[220px] rounded-[14px] border border-[#D9E1EA] bg-white p-2 shadow-[0_20px_45px_rgba(15,23,42,0.16)]">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className={cls(
            "flex w-full items-center justify-center rounded-[10px] px-3 py-3 text-center text-sm font-semibold hover:bg-[#F7FAFD]",
            item.primary ? "text-[#0A4D82]" : "text-slate-700",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function SentOffersModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <div className="text-[20px] font-bold text-slate-900">Riwayat Penawaran Terkirim</div>
            <div className="mt-1 text-sm text-slate-500">Simulasi daftar penawaran yang pernah dikirim ke calon tertanggung.</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-5">
          {MOCK_SENT_OFFERS.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-200 bg-[#F8FBFE] p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[15px] font-semibold text-slate-900">{item.name}</div>
                  <div className="mt-1 text-sm text-slate-500">{item.product}</div>
                </div>
                <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0A4D82] ring-1 ring-slate-200">{item.id}</div>
              </div>
              <div className="mt-2 text-sm text-slate-700">Status: {item.status}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IndicationModal({ open, onClose, onOpenIndicativeOffer, onOpenFinalOffer, customerName, shareUrl, onShowQrInfo, onCopyLink, copyStatus, shareLabel, shareSubject }) {
  if (!open) return null;
  const recipientName = customerName || "calon tertanggung";
  const shareMessage = encodeURIComponent("Halo " + recipientName + ", berikut tautan simulasi " + shareLabel + ": " + shareUrl);
  return (
    <OfferShareModal
      open={open}
      onClose={onClose}
      recipientName={recipientName}
      shareLabel={shareLabel}
      productIcon={<Home className="h-5 w-5" />}
      onOpenIndicativeOffer={onOpenIndicativeOffer}
      onOpenFinalOffer={onOpenFinalOffer}
      onOpenWhatsApp={() => openShareWindow("https://wa.me/?text=" + shareMessage)}
      onOpenEmail={() => openShareWindow("mailto:?subject=" + encodeURIComponent(shareSubject) + "&body=" + shareMessage)}
      onCopyLink={onCopyLink}
      onShowQrInfo={onShowQrInfo}
      feedback={copyStatus}
    />
  );
}

function RejectModal({ open, onClose, reason, setReason, customReason, setCustomReason, onSubmit }) {
  if (!open) return null;
  const canSubmit = Boolean(reason) && (reason !== "Alasan lainnya" || Boolean(customReason.trim()));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[20px] font-bold text-slate-900">Saya Tidak Melanjutkan Penawaran Ini</div>
            <div className="mt-1 text-sm text-slate-500">Tolong beri tahu alasan utamanya agar tim dapat menindaklanjuti dengan tepat.</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 space-y-3">
          {REJECT_REASONS.map((item) => (
            <label key={item} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
              <input type="radio" name="reject_reason" checked={reason === item} onChange={() => setReason(item)} />
              <span>{item}</span>
            </label>
          ))}
          {reason === "Alasan lainnya" ? <TextAreaInput value={customReason} onChange={setCustomReason} placeholder="Tuliskan alasan Anda" rows={3} /> : null}
        </div>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-[10px] border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</button>
          <button type="button" disabled={!canSubmit} onClick={onSubmit} className={cls("rounded-[10px] px-4 py-2 text-sm font-semibold text-white", canSubmit ? "bg-[#0A4D82] hover:brightness-105" : "bg-slate-300")}>Kirim Alasan</button>
        </div>
      </div>
    </div>
  );
}

function ConsentModal({ open, agreed, onClose, onAgree }) {
  const defaultExpanded = { produk: true, data: false, material: false };
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [reachedBottom, setReachedBottom] = useState(false);
  const resetState = () => {
    setExpanded(defaultExpanded);
    setReachedBottom(false);
  };
  const handleScroll = (event) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 8) setReachedBottom(true);
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <div className="text-[20px] font-bold text-slate-900">Persetujuan Kebijakan</div>
            <div className="mt-1 text-sm text-slate-500">Buka seluruh bagian dan gulir sampai bawah sebelum menyetujui.</div>
          </div>
          <button type="button" onClick={() => { resetState(); onClose(); }} className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto p-5" onScroll={handleScroll}>
          {CONSENT_SECTIONS.map((item) => (
            <div key={item.key} className="rounded-xl border border-slate-200 bg-[#F8FBFE]">
              <button type="button" onClick={() => setExpanded((prev) => ({ ...prev, [item.key]: !prev[item.key] }))} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                <div>
                  <div className="text-[15px] font-semibold text-slate-900">{item.title}</div>
                  <div className="mt-1 text-sm text-slate-500">{item.summary}</div>
                </div>
                <ChevronDown className={cls("h-4 w-4 text-slate-500 transition", expanded[item.key] && "rotate-180")} />
              </button>
              {expanded[item.key] ? <div className="border-t border-slate-200 px-4 py-3 text-sm leading-7 text-slate-700">{item.detail}</div> : null}
            </div>
          ))}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
            Dengan melanjutkan, Anda menyatakan telah membaca persetujuan yang berlaku dan memahami bahwa polis diterbitkan berdasarkan data yang diberikan pada penawaran ini.
          </div>
          <div className="h-3" />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 p-5">
          <div className="text-sm text-slate-500">
            {reachedBottom ? "Persetujuan siap disetujui." : "Gulir sampai bagian paling bawah untuk mengaktifkan tombol setuju."}
          </div>
          <div className="flex items-center gap-2">
          <button type="button" onClick={() => { resetState(); onClose(); }} className="rounded-[10px] border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Tutup</button>
          <button type="button" disabled={!reachedBottom} onClick={() => { resetState(); onAgree(); }} className={cls("rounded-[10px] px-4 py-2 text-sm font-semibold text-white", reachedBottom ? "bg-[#0A4D82] hover:brightness-105" : "bg-slate-300")}>{agreed ? "Sudah Disetujui" : "Saya Setuju"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccordionRiskRow({ title, icon, premium, detail, detailSuffix, deductible, checked, onToggleChecked, expanded, onToggleExpand, alwaysIncluded = false, extra }) {
  const Icon = icon;
  const canToggleChecked = typeof onToggleChecked === "function";
  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <div className="flex items-center gap-3 px-3.5 py-3">
        {alwaysIncluded ? <div className="flex h-5 w-5 items-center justify-center rounded border border-[#0A4D82] bg-[#0A4D82]/10 text-[#0A4D82]"><Icon className="h-3.5 w-3.5" /></div> : <input type="checkbox" checked={checked} onChange={onToggleChecked} disabled={!canToggleChecked} className="h-5 w-5 rounded border-slate-300 text-[#0A4D82] focus:ring-[#0A4D82] disabled:cursor-not-allowed disabled:opacity-50" />}
        <button type="button" onClick={onToggleExpand} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#0A4D82]">{!alwaysIncluded ? <Icon className="h-4 w-4 shrink-0" /> : null}<div className="truncate text-[15px] font-semibold">{title}</div></div>
            <div className="mt-0.5 text-[12px] text-slate-500">Premi: {premium}</div>
          </div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", expanded && "rotate-180")} />
        </button>
      </div>
      {expanded ? <div className="border-t border-[#D6E0EA] px-3.5 py-3"><div className="text-[13px] leading-6 text-slate-700" style={{ textAlign: "justify" }}>{detail}{detailSuffix ? <> {detailSuffix}</> : null}</div><div className="mt-2 text-[12px] leading-6 text-slate-600" style={{ textAlign: "justify" }}>{deductibleIsDirectText(deductible) ? <span>{deductible}</span> : <><span className="font-semibold text-slate-700">Risiko sendiri: </span><span>{deductible}</span></>}</div>{extra ? <div className="mt-3">{extra}</div> : null}</div> : null}
    </div>
  );
}

function InlineExclusionsDisclosure({ items = [] }) {
  const [expanded, setExpanded] = useState(false);
  if (!items.length) return null;

  return (
    <>
      <button type="button" onClick={() => setExpanded((current) => !current)} className="inline-flex items-center gap-1 font-semibold text-[#0A4D82] hover:text-[#0D5B98]">
        {expanded ? "Sembunyikan ringkasan pengecualian." : "Lihat ringkasan pengecualian."}
        <ChevronDown className={cls("h-3.5 w-3.5 transition", expanded && "rotate-180")} />
      </button>
      {expanded ? (
        <div className="mt-2 rounded-[10px] border border-[#D6E0EA] bg-white p-3">
          <div className="mb-2 text-[12px] leading-5 text-slate-500">Ringkasan pengecualian utama. Ketentuan lengkap mengikuti wording polis yang berlaku.</div>
          <div className="space-y-1.5 border-t border-[#E3EAF2] pt-2.5">
          {items.map((item) => (
            <div key={item} className="flex items-start gap-2 text-[12.5px] leading-5 text-slate-700">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A4D82]" />
              <span>{item}</span>
            </div>
          ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * Baris status pemeriksaan mesin untuk SATU slot foto.
 *
 * Keadaan mesin (mesin mati, pemeriksaan gagal) sengaja ditulis dengan nada netral dan warna
 * yang berbeda dari penolakan foto. Kalau keduanya tampak sama, nasabah akan mengira fotonya
 * bermasalah padahal yang tidak jalan adalah alat kita sendiri.
 */
function PropertyPhotoStatus({ state }) {
  if (!state) return null;
  const { status } = state;
  if (status === "no-engine") {
    return <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Mesin pemeriksa foto tidak aktif — foto tetap tersimpan, hanya tidak diperiksa.</div>;
  }
  if (status === "checking" || status === "analyzing") {
    return <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{state.label || "Memeriksa…"}</div>;
  }
  if (status === "rejected") {
    return <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">{state.reason}</div>;
  }
  if (status === "error") {
    return <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Pemeriksaan foto tidak berhasil dijalankan ({state.reason}). Foto tetap tersimpan.</div>;
  }
  if (status === "done") {
    return <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">Foto diperiksa.</div>;
  }
  return null;
}

/**
 * Catatan mesin yang menyertai keputusan apa pun.
 *
 * `tidak_diperiksa` dan `catatan` sengaja dipisahkan dari `alasan` sejak di mesin: yang pertama
 * adalah kemampuan yang tidak terpasang, yang kedua keterangan, dan hanya `alasan` yang benar-
 * benar menahan. Menyatukan ketiganya akan membuat pemasangan yang kurang lengkap terlihat
 * seperti temuan pada pengajuan nasabah.
 */
function PropertyCheckNotes({ tidakDiperiksa = [], catatan = [] }) {
  if (!tidakDiperiksa.length && !catatan.length) return null;
  return (
    <div className="mt-3 space-y-1">
      {tidakDiperiksa.map((teks) => (
        <div key={teks} className="text-[12px] leading-5 text-slate-500">{teks}</div>
      ))}
      {catatan.map((teks) => (
        <div key={teks} className="text-[12px] leading-5 text-slate-500">{teks}</div>
      ))}
    </div>
  );
}

/**
 * HASIL VERIFIKASI OKUPASI — tiga keadaan, dan bentuk kartunya sengaja berbeda-beda.
 *
 * USULAN_KOREKSI bukan tuduhan. Sebagian besar ketidakcocokan diperkirakan KETIDAKTAHUAN:
 * orang awam tidak tahu bahwa teras yang dipakai berjualan gorengan mengubah kode okupasi dan
 * tarifnya. Karena itu kartunya berbentuk PERTANYAAN beserta premi barunya, bukan peringatan.
 * Yang benar-benar curang tetap tertangkap — mereka harus MENOLAK koreksi ini secara sadar,
 * dan penolakan itulah yang dicatat lalu diteruskan ke petugas.
 */
function PropertyOccupancyCheckPanel({
  pemeriksaan,
  mesinMati,
  okupasiFormulir,
  occupancyOptions = [],
  premiSekarang,
  premiUntukOkupasi,
  onTerimaUsulan,
  onTolakUsulan,
  reviewDiajukan,
  onAjukanReview,
}) {
  const [pilihanOkupasi, setPilihanOkupasi] = useState("");
  const [modeTolak, setModeTolak] = useState(false);
  const [alasanNasabah, setAlasanNasabah] = useState("");

  if (mesinMati) {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[13px] text-slate-500">
        Kesesuaian penggunaan properti tidak diperiksa: mesin pemeriksa foto tidak aktif.
      </div>
    );
  }
  if (!pemeriksaan) return null;
  if (pemeriksaan.loading) {
    return <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[13px] text-slate-600">Memeriksa kesesuaian penggunaan properti…</div>;
  }
  if (pemeriksaan.error) {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[13px] text-slate-500">
        Pemeriksaan kesesuaian penggunaan properti tidak berhasil dijalankan ({pemeriksaan.error}). Pengajuan tetap bisa dilanjutkan.
      </div>
    );
  }
  const keputusan = pemeriksaan.keputusan;
  if (!keputusan) return null;

  const tidakDiperiksa = keputusan.tidak_diperiksa || [];
  const catatan = keputusan.catatan || [];

  if (keputusan.hasil === "LOLOS") {
    return (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <div className="text-[13.5px] font-semibold text-emerald-800">Foto sesuai dengan penggunaan properti yang didaftarkan</div>
            <div className="mt-0.5 text-[12.5px] text-emerald-700">Didaftarkan sebagai {okupasiFormulir || "-"}.</div>
          </div>
        </div>
        <PropertyCheckNotes tidakDiperiksa={tidakDiperiksa} catatan={catatan} />
      </div>
    );
  }

  if (keputusan.hasil === "USULAN_KOREKSI") {
    const usulan = keputusan.usulan || {};
    // usulan.ke bisa kosong: bentuk bangunan jelas menunjukkan usaha, tetapi tidak ada nama
    // yang bisa dibaca. Menebak "warung" atau "toko" dari bentuk bangunan tidak punya dasar,
    // jadi nasabah yang memilih — mesin cukup menyodorkan pertanyaannya.
    const pilihanTersedia = (usulan.semua || []).filter((item) => occupancyOptions.includes(item));
    const okupasiTerpilih = usulan.ke || pilihanOkupasi;
    const premiBaru = okupasiTerpilih ? premiUntukOkupasi(okupasiTerpilih) : null;
    const selisih = premiBaru != null ? premiBaru - premiSekarang : null;

    return (
      <div className="mt-4 rounded-xl border border-[#0A4D82]/30 bg-[#F8FBFE] p-4">
        <div className="flex items-start gap-2">
          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A4D82]" />
          <div className="flex-1">
            <div className="text-[13.5px] font-semibold text-[#0A4D82]">Mohon dipastikan: penggunaan properti</div>
            <div className="mt-1 text-[13px] leading-6 text-slate-700">{usulan.pesan}</div>
            {(usulan.bukti || []).length ? (
              <div className="mt-2 space-y-1">
                {usulan.bukti.map((item, index) => (
                  <div key={`${item.sumber}-${index}`} className="text-[12px] leading-5 text-slate-500">
                    <span className="font-medium text-slate-600">{item.sumber}:</span> {item.teks}
                  </div>
                ))}
              </div>
            ) : null}

            {!usulan.ke && pilihanTersedia.length ? (
              <div className="mt-3">
                <div className="text-[12.5px] font-medium text-slate-600">Kalau memang dipakai untuk usaha, usaha apa?</div>
                <div className="mt-2 max-w-xs">
                  <SelectInput value={pilihanOkupasi} onChange={setPilihanOkupasi} options={pilihanTersedia} placeholder="Pilih penggunaan properti" />
                </div>
              </div>
            ) : null}

            {okupasiTerpilih && premiBaru != null ? (
              <div className="mt-3 rounded-lg border border-[#D5DDE6] bg-white px-3 py-2.5">
                <div className="flex items-center justify-between text-[12.5px] text-slate-500">
                  <span>Premi sekarang ({okupasiFormulir || "-"})</span>
                  <span className="font-medium text-slate-700">Rp {formatRupiah(premiSekarang)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[12.5px] text-slate-500">
                  <span>Premi bila dibetulkan ({okupasiTerpilih})</span>
                  <span className="font-bold text-slate-900">Rp {formatRupiah(premiBaru)}</span>
                </div>
                {selisih !== 0 ? (
                  <div className="mt-1.5 text-[12px] text-slate-500">
                    {selisih > 0 ? `Premi bertambah Rp ${formatRupiah(selisih)}.` : `Premi berkurang Rp ${formatRupiah(Math.abs(selisih))}.`} Belum termasuk perluasan jaminan dan bea meterai.
                  </div>
                ) : null}
              </div>
            ) : null}

            {modeTolak ? (
              <div className="mt-3">
                <FieldLabel label="Boleh dijelaskan singkat?" />
                <TextInput value={alasanNasabah} onChange={setAlasanNasabah} placeholder="Contoh: warung itu milik tetangga, bukan bangunan saya" />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onTolakUsulan(alasanNasabah)}
                    className="inline-flex h-10 items-center rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kirim ke petugas
                  </button>
                  <button type="button" onClick={() => setModeTolak(false)} className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-medium text-slate-500 hover:text-slate-700">
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!okupasiTerpilih}
                  onClick={() => onTerimaUsulan(okupasiTerpilih)}
                  className={cls(
                    "inline-flex h-10 items-center rounded-[10px] px-4 text-sm font-semibold text-white",
                    okupasiTerpilih ? "bg-[#0A4D82] hover:brightness-105" : "cursor-not-allowed bg-slate-300",
                  )}
                >
                  Ya, betulkan{okupasiTerpilih ? ` jadi ${okupasiTerpilih}` : ""}
                </button>
                <button
                  type="button"
                  onClick={() => setModeTolak(true)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Tidak, data saya sudah benar
                </button>
              </div>
            )}
          </div>
        </div>
        <PropertyCheckNotes tidakDiperiksa={tidakDiperiksa} catatan={catatan} />
      </div>
    );
  }

  // TERTAHAN. Tingkatnya sengaja tidak dipakai untuk menaikkan nada tulisan: mesin bisa saja
  // keliru (papan nama milik tetangga, atau salah baca), dan yang berhak menuduh tetap manusia.
  return (
    <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="flex-1">
          <div className="text-[13.5px] font-semibold text-amber-900">Perlu diperiksa petugas</div>
          <div className="mt-1 space-y-1">
            {(keputusan.alasan || []).map((teks) => (
              <div key={teks} className="text-[13px] leading-6 text-amber-900">{teks}</div>
            ))}
          </div>
          {reviewDiajukan ? (
            <div className="mt-3 text-[12.5px] font-medium text-amber-800">Sudah diteruskan ke petugas. Pengajuan bisa dilanjutkan.</div>
          ) : (
            <button
              type="button"
              onClick={onAjukanReview}
              className="mt-3 inline-flex h-10 items-center rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white hover:brightness-105"
            >
              Ajukan Review Petugas
            </button>
          )}
        </div>
      </div>
      <PropertyCheckNotes tidakDiperiksa={tidakDiperiksa} catatan={catatan} />
    </div>
  );
}

function CameraCaptureCard({ title, description, image, onCapture, variant = "default", statusNode = null }) {
  const isEsppa = variant === "esppa";
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [showGalleryFallback, setShowGalleryFallback] = useState(false);
  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    };
  }, []);
  const startCamera = async () => {
    try {
      setErrorText("");
      setShowGalleryFallback(false);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorText("Browser ini belum mendukung akses kamera.");
        setShowGalleryFallback(true);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraOn(true);
    } catch {
      setErrorText("Izin kamera belum diberikan atau perangkat kamera tidak tersedia.");
      setShowGalleryFallback(true);
    }
  };
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsCameraOn(false);
  };
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const context = canvas.getContext("2d");
    if (!context || !canvas.width || !canvas.height) {
      setErrorText("Gagal mengambil foto. Coba ulangi.");
      setShowGalleryFallback(true);
      return;
    }
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL("image/png"));
    setErrorText("");
    setShowGalleryFallback(false);
    stopCamera();
  };
  const handleFileChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!String(file.type || "").startsWith("image/")) {
      setErrorText("File yang dipilih harus berupa gambar.");
      event.target.value = "";
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onCapture(dataUrl);
      setErrorText("");
      setShowGalleryFallback(false);
      stopCamera();
    } catch {
      setErrorText("Upload gambar gagal diproses. Silakan coba file lain.");
    } finally {
      event.target.value = "";
    }
  };
  return (
    <div className={cls("border bg-white p-4", isEsppa ? "rounded-[8px] border-[#D5DDE6]" : "rounded-xl border-slate-200")}>
      <div className="flex items-start justify-between gap-3"><div><div className="text-[15px] font-semibold text-slate-900">{title}</div><div className="mt-1 text-sm text-slate-500">{description}</div></div><Camera className="h-5 w-5 text-slate-400" /></div>
      {image ? <img src={image} alt={title} className={cls("mt-3 h-40 w-full object-cover", isEsppa ? "rounded-[8px]" : "rounded-xl")} /> : isCameraOn ? <video ref={videoRef} className={cls("mt-3 h-40 w-full bg-slate-900 object-cover", isEsppa ? "rounded-[8px]" : "rounded-xl")} muted playsInline /> : <div className={cls("mt-3 flex h-40 w-full items-center justify-center border border-dashed border-slate-300 bg-slate-50 px-4 text-center text-sm text-slate-400", isEsppa ? "rounded-[8px]" : "rounded-xl")}>{isEsppa ? <div className="flex flex-col items-center gap-2 text-[#B8B8B8]"><Camera className="h-8 w-8 rounded-full bg-slate-200 p-1.5 text-slate-400" /><span className="text-[12px] font-bold uppercase tracking-[0.08em]">Belum Ada Foto</span></div> : showGalleryFallback ? "Belum ada foto. Kamera tidak bisa dipakai, Anda bisa gunakan upload cadangan." : "Belum ada foto. Aktifkan kamera untuk mengambil foto."}</div>}
      {errorText ? <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">{errorText}</div> : null}
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      <div className={cls("mt-3 flex flex-wrap gap-2", isEsppa && "grid grid-cols-2")}>
        {!isCameraOn ? <button type="button" onClick={startCamera} className={cls("inline-flex h-10 items-center justify-center gap-2 border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50", isEsppa ? "rounded-[6px] text-[12px] font-bold" : "rounded-[10px]")}><Camera className="h-4 w-4" />{isEsppa ? "Kamera" : "Aktifkan Kamera"}</button> : <><button type="button" onClick={capturePhoto} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#0A4D82] px-4 text-sm font-medium text-white hover:brightness-105"><Camera className="h-4 w-4" />Ambil Foto</button><button type="button" onClick={stopCamera} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><CameraOff className="h-4 w-4" />Tutup Kamera</button></>}
        {isEsppa || showGalleryFallback ? <button type="button" onClick={() => fileInputRef.current && fileInputRef.current.click()} className={cls("inline-flex h-10 items-center justify-center gap-2 border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50", isEsppa ? "rounded-[6px] text-[12px] font-bold" : "rounded-[10px]")}><Camera className="h-4 w-4" />{isEsppa ? "Galeri" : "Upload dari Galeri"}</button> : null}
        {image ? <button type="button" onClick={() => onCapture("")} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#D5DDE6] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><Trash2 className="h-4 w-4" />Hapus Foto</button> : null}
      </div>
      {statusNode}
    </div>
  );
}

/** "A", "A dan B", "A, B, dan C" — daftar yang jumlahnya berubah-ubah tetap enak dibaca. */
function gabungDaftar(daftar = []) {
  const isi = (daftar || []).filter(Boolean);
  if (isi.length <= 1) return isi[0] || "";
  if (isi.length === 2) return `${isi[0]} dan ${isi[1]}`;
  return `${isi.slice(0, -1).join(", ")}, dan ${isi[isi.length - 1]}`;
}

/**
 * Field KTP yang TERBACA tapi tidak punya kolom di formulir ini — ditampilkan, tidak dibuang.
 *
 * Semuanya memang tidak dibutuhkan asuransi kebakaran properti (pekerjaan & status perkawinan
 * tidak mempengaruhi risiko kebakaran bangunan), jadi tidak ada kolom yang perlu ditambahkan.
 * Tetap ditampilkan supaya terlihat apa saja yang sebenarnya sudah bisa diambil dari sehelai
 * KTP bila kelak ada produk yang membutuhkannya.
 */
const KTP_FIELD_TAMBAHAN = [
  ["birthPlace", "Tempat lahir"],
  ["birthDate", "Tanggal lahir"],
  ["gender", "Jenis kelamin"],
  ["maritalStatus", "Status perkawinan"],
  ["occupation", "Pekerjaan"],
];

/**
 * NIK / NPWP, dengan OPSI mengisinya dari foto KTP.
 *
 * Sengaja OPSI, bukan langkah wajib, dan bukan pula jalur utama: mengetik lebih cepat daripada
 * memotret bagi sebagian orang, dan foto KTP yang buram tidak boleh menjadi alasan pengajuan
 * berhenti. Kolomnya tetap bisa diketik kapan pun, dan setiap kegagalan pembacaan berakhir
 * sebagai keterangan — tidak pernah sebagai penghalang.
 *
 * KTP TIDAK PERNAH KELUAR DARI MESIN. `/ocr-document` memakai PaddleOCR lokal — mesin yang sama
 * dengan pembaca plat nomor dan papan nama — dan tidak meneruskan foto ke penyedia AI mana pun;
 * fotonya ditulis ke folder sementara lalu dihapus, dan halaman ini tidak menyimpan gambarnya.
 * Ini keharusan, bukan pilihan gaya: satu lembar KTP memuat NIK, nama, tanggal lahir, dan
 * alamat sekaligus.
 *
 * SELURUH field KTP dibaca (lihat `parseKtpFields`), tetapi formulir ini hanya punya dua kolom
 * yang bisa diisi darinya: Nama dan NIK. Sisanya SENGAJA tetap ditampilkan sebagai hasil
 * bacaan, bukan dibuang diam-diam — supaya terlihat apa saja yang sebenarnya sudah bisa diambil
 * bila kelak kolomnya ditambahkan.
 */
function IdentityNumberField({ label, required, value, onChange, placeholder, allowKtpAutofill, onKtpFields = () => {} }) {
  const [status, setStatus] = useState(null);

  const bacaDariKtp = async () => {
    // Pemilih berkas dibuka LEBIH DULU, baru status "sedang membaca" dinyalakan. Kalau dibalik,
    // pemakai yang menutup dialog tanpa memilih akan meninggalkan tulisan "membaca" selamanya.
    const file = await pickImageFile();
    if (!file) return;
    setStatus({ jenis: "proses" });
    if (!(await bridgeHealth())) {
      setStatus({ jenis: "mati" });
      return;
    }
    try {
      const hasil = await ocrDocument(await fileToBase64(file), "ktp");
      const fields = hasil?.fields || {};
      // "Tidak ada satu pun yang terbaca" dibedakan dari "sebagian terbaca". Foto yang
      // menghasilkan nama tanpa NIK tetap berguna; menyebutnya gagal akan membuang hasil itu.
      const terisi = onKtpFields(fields);
      if (!terisi.length) {
        setStatus({ jenis: "gagal" });
        return;
      }
      setStatus({ jenis: "terbaca", terisi, fields });
    } catch (error) {
      setStatus({ jenis: "error", pesan: String(error?.message || error) });
    }
  };

  const keterangan = {
    proses: { nada: "netral", teks: "Membaca foto KTP…" },
    terbaca: { nada: "baik", teks: `${gabungDaftar(status?.terisi)} terisi dari foto KTP. Mohon dicocokkan dengan kartunya.` },
    gagal: { nada: "netral", teks: "Belum ada yang terbaca dari foto itu. Silakan ketik manual, atau coba foto yang lebih terang dan tegak lurus." },
    mati: { nada: "netral", teks: "Mesin pembaca dokumen tidak aktif. Silakan ketik manual." },
    error: { nada: "netral", teks: "Pembacaan tidak berhasil dijalankan. Silakan ketik manual." },
  }[status?.jenis];

  const tambahan = status?.jenis === "terbaca"
    ? KTP_FIELD_TAMBAHAN.filter(([key]) => status.fields?.[key]).map(([key, judul]) => `${judul}: ${status.fields[key]}`)
    : [];

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <FieldLabel label={label} required={required} />
        {allowKtpAutofill ? (
          <button
            type="button"
            onClick={bacaDariKtp}
            disabled={status?.jenis === "proses"}
            className="mb-2 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] border border-[#D5DDE6] bg-white px-2.5 text-[11.5px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE] disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <Camera className="h-3.5 w-3.5" />
            {status?.jenis === "proses" ? "Membaca…" : "Isi dari foto KTP"}
          </button>
        ) : null}
      </div>
      <TextInput value={value} onChange={onChange} placeholder={placeholder} icon={<User className="h-4 w-4" />} />
      {keterangan ? (
        <div className={cls("mt-1.5 text-[11.5px] leading-5", keterangan.nada === "baik" ? "text-emerald-700" : "text-slate-500")}>
          {keterangan.teks}
        </div>
      ) : null}
      {tambahan.length ? (
        <div className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-[11.5px] leading-5 text-slate-500">
          <div className="font-medium text-slate-600">Juga terbaca dari KTP (belum ada kolomnya di formulir ini):</div>
          {tambahan.map((baris) => <div key={baris}>{baris}</div>)}
        </div>
      ) : null}
      {allowKtpAutofill && !status ? (
        <div className="mt-1.5 text-[11.5px] leading-5 text-slate-400">Opsional. Foto KTP hanya dibaca di mesin Jasindo, tidak dikirim ke layanan luar dan tidak disimpan.</div>
      ) : null}
    </div>
  );
}

function UnderwritingSections({
  form,
  customerType,
  selectedCustomer,
  objectRows = [],
  uwForm,
  setUwField,
  uploads,
  setUploads,
  setEvidence,
  external = false,
  variant = "default",
  // Identitas calon pemegang polis dipindah ke langkah ini pada alur nasabah
  // (lihat movePolicyIdentityToStepTwo). Default false supaya pemanggil lain tidak berubah.
  showPolicyIdentity = false,
  setField = () => {},
  setSelectedCustomer = () => {},
  phoneFieldError = "",
  emailFieldError = "",
  // --- Verifikasi okupasi dari foto (lihat PropertyOccupancyCheckPanel) ---
  photoIntake = {},
  onProsesFoto = null,
  pemeriksaanProperti = null,
  mesinPropertiMati = false,
  occupancyOptions = [],
  premiSekarang = 0,
  premiUntukOkupasi = () => 0,
  onTerimaUsulan = () => {},
  onTolakUsulan = () => {},
  reviewPropertiDiajukan = false,
  onAjukanReviewProperti = () => {},
}) {
  const isEsppa = variant === "esppa";
  const identityLabel = customerType === "Badan Usaha" ? "NPWP" : "NIK";
  const insuredName = selectedCustomer ? selectedCustomer.name : form.identity;
  const coverageEndDate = calculateCoverageEnd(uwForm.coverageStartDate);
  // Saat identitas dasar ikut di sini, bagian ini bukan lagi "Lanjutan" — ia menjadi
  // SATU-SATUNYA tempat data calon pemegang polis diisi.
  const customerSectionTitle = showPolicyIdentity
    ? "Informasi Calon Pemegang Polis"
    : isEsppa ? "Informasi Nasabah Lanjutan" : "Informasi Calon Pemegang Polis";
  const propertySectionTitle = isEsppa ? "Informasi Properti Lanjutan" : "Informasi Properti";
  const photoSectionTitle = isEsppa ? "Foto Obyek" : external ? "Lampiran Foto Properti" : "Foto Properti";
  const photoSectionSubtitle = external
    ? "Tambahkan foto properti agar penawaran dapat dilanjutkan ke versi final."
    : "Wajib diisi oleh petugas internal.";
  const fireProtectionChoice = uwForm.fireProtectionChoice || (uwForm.fireProtection && uwForm.fireProtection !== "Tidak Ada" ? "Ada" : "Tidak Ada");
  const fireProtectionItems = selectedFireProtectionItems(uwForm);
  const hasStockObject = objectRows.some((row) => row.type === "Stok");
  const selectedStockTypeMeta = STOCK_TYPE_OPTIONS.find((item) => item.label === uwForm.stockType);
  const setFireProtectionChoice = (value) => {
    setUwField("fireProtectionChoice", value);
    if (value === "Tidak Ada") {
      setUwField("fireProtectionItems", []);
      setUwField("fireProtection", "Tidak Ada");
    } else {
      setUwField("fireProtection", fireProtectionItems.length ? fireProtectionItems.join(" + ") : "");
    }
  };
  const toggleFireProtectionItem = (item) => {
    const nextItems = fireProtectionItems.includes(item)
      ? fireProtectionItems.filter((value) => value !== item)
      : fireProtectionItems.concat(item);
    setUwField("fireProtectionChoice", "Ada");
    setUwField("fireProtectionItems", nextItems);
    setUwField("fireProtection", nextItems.join(" + "));
  };

  return (
    <div className={cls(isEsppa ? "space-y-0" : "space-y-5")}>
      <SectionCard title={customerSectionTitle} variant={isEsppa ? "esppa" : "default"}>
        {/*
          Dua kolom PENUH, tidak ada lagi kolom yang melebar sampai ujung.

          Sebelumnya Nama, Email, dan NIK memakai `md:col-span-2` sehingga kotak isian selebar
          layar hanya untuk menampung selusin karakter — mata harus menempuh jarak jauh dari
          label ke kolom berikutnya, dan bagian ini jadi tampak jauh lebih panjang daripada
          isinya. Semua kolom di sini pendek (nama, nomor, email, 16 angka), jadi tidak ada satu
          pun yang benar-benar membutuhkan lebar penuh.
        */}
        <div className="p-4"><div className="grid gap-4 md:grid-cols-2">
          {showPolicyIdentity ? (
            <>
              <div>
                <FieldLabel label="Nama Calon Pemegang Polis" required icon={<User className="h-4 w-4" />} />
                <TextInput
                  value={form.identity}
                  onChange={(value) => {
                    setSelectedCustomer(null);
                    setField("identity", value);
                  }}
                  placeholder="Masukkan nama calon pemegang polis"
                />
              </div>
              <div>
                <FieldLabel label="Tipe Nasabah" required icon={<Building2 className="h-4 w-4" />} />
                <SelectInput value={form.customerType} onChange={(value) => setField("customerType", value)} options={CUSTOMER_TYPES} placeholder="Nasabah Perorangan" />
              </div>
              <div>
                <FieldLabel label="Nomor Handphone" required icon={<Phone className="h-4 w-4" />} />
                <TextInput value={form.phone} onChange={(value) => setField("phone", value)} placeholder="Contoh: 081234567890" invalid={Boolean(phoneFieldError)} />
              </div>
              <div>
                <FieldLabel label="Alamat Email" required icon={<Mail className="h-4 w-4" />} />
                <TextInput value={form.email} onChange={(value) => setField("email", value)} placeholder="Masukkan alamat email" type="email" invalid={Boolean(emailFieldError)} />
              </div>
            </>
          ) : null}
          <IdentityNumberField
            label={identityLabel}
            required={isEsppa}
            value={uwForm.idNumber}
            onChange={(value) => setUwField("idNumber", onlyDigits(value))}
            placeholder={customerType === "Badan Usaha" ? "Masukkan NPWP" : "Masukkan NIK"}
            // Pembacaan foto hanya ditawarkan untuk KTP. Badan usaha mengisi NPWP, dan NPWP
            // tidak ada di KTP — menawarkannya di sana hanya akan menyesatkan.
            allowKtpAutofill={customerType !== "Badan Usaha"}
            /*
              Mengisi kolom dari hasil bacaan, lalu MENGEMBALIKAN daftar yang benar-benar
              terisi. Daftar itu yang dipakai menulis keterangannya, supaya kalimatnya
              menyebut apa yang sungguh berubah — bukan janji tetap "berhasil dibaca" yang
              tetap muncul walau tidak ada satu kolom pun yang bergerak.

              Nama hanya ditulis bila showPolicyIdentity: pada mode internal & penawaran
              kiriman, kolom nama TIDAK ada di langkah ini, dan mengubah nilai di balik layar
              berarti mengubah data yang tidak sedang dilihat siapa pun.
            */
            onKtpFields={(fields) => {
              const terisi = [];
              if (fields.identityNumber) {
                setUwField("idNumber", onlyDigits(fields.identityNumber));
                terisi.push("NIK");
              }
              if (showPolicyIdentity && fields.fullName) {
                setSelectedCustomer(null);
                setField("identity", fields.fullName);
                terisi.push("Nama");
              }
              if (fields.address) {
                setUwField("insuredAddress", fields.address);
                terisi.push("Alamat");
              }
              return terisi;
            }}
          />
          <div>
            <FieldLabel label="Alamat Calon Pemegang Polis" icon={<MapPin className="h-4 w-4" />} />
            <TextInput value={uwForm.insuredAddress} onChange={(value) => setUwField("insuredAddress", value)} placeholder="Alamat sesuai KTP" />
          </div>
          {customerType === "Badan Usaha" ? <div><FieldLabel label="Kontak di Lokasi" required /><div className="space-y-2"><TextInput value={uwForm.picName} onChange={(value) => setUwField("picName", value)} placeholder={insuredName || "Nama kontak yang bisa dihubungi di lokasi"} icon={<User className="h-4 w-4" />} /><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={uwForm.sameAsInsured} onChange={(event) => setUwField("sameAsInsured", event.target.checked)} />Sama dengan pemegang polis</label></div></div> : null}
        </div>
        </div>
      </SectionCard>

      <SectionCard title={propertySectionTitle} variant={isEsppa ? "esppa" : "default"}>
        <div className="p-4"><div className="grid gap-4 md:grid-cols-2">
          <div><FieldLabel label="Riwayat Klaim 3 Tahun Terakhir?" required /><SelectInput value={uwForm.claimHistory} onChange={(value) => setUwField("claimHistory", value)} options={CLAIM_HISTORY_OPTIONS} placeholder="Pilih jawaban" /></div>
        <div><FieldLabel label="Tanggal Mulai Perlindungan" required /><TextInput type="date" value={uwForm.coverageStartDate} onChange={(value) => setUwField("coverageStartDate", value)} /></div>
        <div><FieldLabel label="Tanggal Berakhir Perlindungan" required={isEsppa} /><TextInput value={coverageEndDate} onChange={() => {}} placeholder="DD-MM-YYYY" readOnly={true} /></div>
          {hasStockObject ? (
            <div>
              <FieldLabel label="Jenis Stok" required />
              <SelectInput value={uwForm.stockType || ""} onChange={(value) => setUwField("stockType", value)} options={STOCK_TYPE_OPTIONS.map((item) => item.label)} placeholder="Pilih jenis stok" />
              {!external && selectedStockTypeMeta ? (
                <div className="mt-1 text-xs leading-5 text-slate-500">
                  Kategori stok: <span className="font-medium text-slate-700">{selectedStockTypeMeta.risk.toLowerCase()}</span>.
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="md:col-span-2">
            <FieldLabel label="Perlindungan kebakaran yang tersedia" required />
            {isEsppa ? (
              <SelectInput value={fireProtectionChoice} onChange={setFireProtectionChoice} options={FIRE_PROTECTION_CHOICES} placeholder="Pilih apakah tersedia perlindungan kebakaran" />
            ) : (
              <>
            <div className="grid gap-3 sm:grid-cols-2">
              {FIRE_PROTECTION_CHOICES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFireProtectionChoice(item)}
                  className={cls(
                    "flex min-h-[46px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition",
                    fireProtectionChoice === item ? "border-[#0A4D82] bg-[#F8FBFE] text-[#0A4D82]" : "border-[#D5DDE6] bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <span>{item}</span>
                  <span className={cls("flex h-5 w-5 items-center justify-center rounded border", fireProtectionChoice === item ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-slate-300 bg-white text-transparent")}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
              </>
            )}
            {fireProtectionChoice === "Ada" ? (
              isEsppa ? (
                <div className="mt-3 rounded-[6px] border border-[#D5DDE6] bg-white p-4">
                  <div className="mb-3 text-[15px] font-medium text-slate-900">Pilih fasilitas yang tersedia</div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {FIRE_PROTECTION_ITEMS.map((item) => {
                      const checked = fireProtectionItems.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleFireProtectionItem(item)}
                          className={cls(
                            "flex min-h-[46px] items-center justify-between gap-3 rounded-[6px] border px-4 py-3 text-left text-[15px] transition",
                            checked ? "border-[#111827] bg-white text-slate-900 shadow-[0_1px_0_rgba(17,24,39,0.05)]" : "border-[#D5DDE6] bg-white text-slate-500 hover:border-slate-400"
                          )}
                        >
                          <span>{item}</span>
                          <span
                            className={cls(
                              "flex h-5 w-5 items-center justify-center rounded-full border",
                              checked ? "border-[#111827] bg-white text-[#111827]" : "border-[#D5DDE6] bg-white text-transparent"
                            )}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 rounded-[6px] border border-[#D5DDE6] bg-white px-4 py-3 text-[15px]">
                    <span className="text-slate-500">Dipilih: </span>
                    <span className="font-medium text-slate-900">{fireProtectionItems.length ? fireProtectionItems.join(", ") : "-"}</span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 grid gap-2 md:grid-cols-3">
                  {FIRE_PROTECTION_ITEMS.map((item) => {
                    const checked = fireProtectionItems.includes(item);
                    return (
                      <label
                        key={item}
                        className={cls(
                          "flex min-h-[46px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-semibold",
                          checked ? "border-[#0A4D82] bg-[#F8FBFE] text-[#0A4D82]" : "border-[#D5DDE6] bg-white text-slate-700",
                        )}
                      >
                        <input type="checkbox" checked={checked} onChange={() => toggleFireProtectionItem(item)} className="h-5 w-5 rounded border-slate-300 text-[#0A4D82] focus:ring-[#0A4D82]" />
                        <span>{item}</span>
                      </label>
                    );
                  })}
                </div>
              )
            ) : null}
          </div>
        </div>
        </div>
      </SectionCard>

      <SectionCard title={photoSectionTitle} subtitle={isEsppa ? "" : photoSectionSubtitle} variant={isEsppa ? "esppa" : "default"}>
        <div className="grid gap-4 md:grid-cols-3">
          {(isEsppa ? PROPERTY_PHOTO_SLOTS.esppa : PROPERTY_PHOTO_SLOTS.default).map((slot) => (
            <CameraCaptureCard
              key={slot.key}
              variant={isEsppa ? "esppa" : "default"}
              title={slot.title}
              description={isEsppa ? "Opsional." : "Wajib diisi."}
              image={uploads[slot.key]}
              statusNode={<PropertyPhotoStatus state={photoIntake[slot.key]} />}
              onCapture={(value) => {
                setUploads((prev) => ({ ...prev, [slot.key]: value }));
                setEvidence((prev) => ({
                  ...prev,
                  photos: {
                    ...prev.photos,
                    [slot.key]: value ? createPhotoEvidence({ label: slot.title, declaredAddress: form.locationSearch }) : null,
                  },
                }));
                // Foto dihapus -> hasil pemeriksaannya ikut hilang, jangan tertinggal sebagai
                // kesimpulan atas foto yang sudah tidak ada.
                if (!value) onProsesFoto?.(slot.key, "");
                else onProsesFoto?.(slot.key, value);
              }}
            />
          ))}
        </div>
        <PropertyOccupancyCheckPanel
          pemeriksaan={pemeriksaanProperti}
          mesinMati={mesinPropertiMati}
          okupasiFormulir={form.occupancy}
          occupancyOptions={occupancyOptions}
          premiSekarang={premiSekarang}
          premiUntukOkupasi={premiUntukOkupasi}
          onTerimaUsulan={onTerimaUsulan}
          onTolakUsulan={onTolakUsulan}
          reviewDiajukan={reviewPropertiDiajukan}
          onAjukanReview={onAjukanReviewProperti}
        />
      </SectionCard>
    </div>
  );
}

function ExternalProposalPage({ mode, customerName, form, setFormField = () => {}, uwForm, propertyType, occupancy, setOccupancy = () => {}, occupancyOptions = OCCUPANCY_OPTIONS, objectRows, updateObjectRow = () => {}, addObjectRow = () => {}, removeObjectRow = () => {}, totalValue, estimatedTotal, basePremium, extensionPremium, stampDuty, selectedGuarantees, setSelectedGuarantees, expandedRows, setExpandedRows, constructionClass, onBack, backLabel = "Kembali", showBackButton = true, onPrimary, onSecondary, canProceed, preparedBy, operatingRecord, transactionAuthority, productConfig, extensionOptions, viewerMode = "customer", senderName = "", onViewerModeChange = () => {}, onNavigateProducts = () => {} }) {
  const isIndicative = mode === "indicative";
  const isInternalPreview = viewerMode === "internal";
  const activeVariant = productConfig || getPropertyVariant("property-safe");
  const PrimaryCoverageIcon = activeVariant.key === "property-all-risk" ? Shield : Flame;
  const operatingStatusValue = operatingRecord?.status;
  const operatingVersion = operatingRecord?.version;
  const operatingValidUntil = operatingRecord?.validUntil;
  const operatingOwner = operatingRecord?.owner;
  const operatingId = operatingRecord?.id;
  const primaryLabel = isIndicative ? "Isi Data" : "Lanjut ke Data";
  const constructionInfo = CONSTRUCTION_GUIDE.find((item) => item.title === constructionClass);
  const [summaryEditing, setSummaryEditing] = useState({ insured: false, property: false });
  const offerMeta = useMemo(() => {
    const now = new Date();
    const validity = resolveOfferValidity(isIndicative, uwForm.coverageStartDate);
    const currentStatus = !isIndicative && operatingStatusValue ? operatingStatusValue : validity.expired ? "Expired" : "Menunggu Data";
    return {
      reference: transactionAuthority?.transactionId || createTransactionAuthority({ productCode: activeVariant.productCode, primaryValue: customerName || propertyType, versionLabel: isIndicative ? "Rev 1" : (operatingVersion || "Rev 2"), preparedBy: operatingOwner || preparedBy || "Tim Jasindo", transactionId: operatingId, validUntil: operatingValidUntil || formatDisplayDateTime(validity.expiresAt) }).transactionId,
      authority: transactionAuthority || null,
      version: isIndicative ? "Rev 1" : operatingVersion || "Rev 2",
      lastUpdated: formatDisplayDateTime(now),
      validUntil: isIndicative ? formatDisplayDate(validity.expiresAt) : operatingValidUntil || formatDisplayDateTime(validity.expiresAt),
      preparedBy: operatingOwner || preparedBy || "Tim Jasindo",
      statusLabel: currentStatus,
      isExpired: validity.expired || currentStatus === "Expired",
    };
  }, [activeVariant.productCode, customerName, isIndicative, operatingId, operatingOwner, operatingStatusValue, operatingValidUntil, operatingVersion, preparedBy, propertyType, transactionAuthority, uwForm.coverageStartDate]);

  const selectedExtensions = extensionOptions.filter((item) => selectedGuarantees[item.key]);
  const occupancyCode = getOccupancyCode(propertyType, occupancy);
  const phoneDisplay = form.phone || "-";
  const emailDisplay = form.email || "-";
  const offerPhoneFieldError = form.phone.trim() && !isValidPhone(form.phone) ? "Nomor handphone harus 10-15 digit angka." : "";
  const offerEmailFieldError = form.email.trim() && !isValidEmail(form.email) ? "Alamat email harus memakai format nama@domain." : "";
  const customerDisplay = customerName || "-";
  const coverageValue = "Rp " + formatRupiah(totalValue);
  const objectTypeSummary = objectRows.length
    ? Array.from(new Set(objectRows.map((row) => String(row.type || "").trim()).filter(Boolean))).join(", ")
    : "Belum ada objek yang dipilih";
  const mainCoverageDeductible = constructionClass === "Kelas 1" ? activeVariant.primaryCoverageDeductibleClassOne : activeVariant.primaryCoverageDeductibleOther;
  const selectedExtensionDetailItems = selectedExtensions.map((item) => ({
    ...item,
    premium: "Rp " + formatRupiah(Math.round(totalValue * item.rate)),
    deductible: item.key === "earthquake" ? "2,5% dari Rp " + formatRupiah(totalValue) : item.deductible,
  }));
  const multipleObjectTerms = objectRows.length > 1
    ? [
        "Setiap objek pertanggungan dijamin sesuai jenis dan nilai yang tercantum pada ringkasan penawaran.",
        "Batas tanggung jawab maksimum per objek mengikuti harga pertanggungan masing-masing objek.",
        "Perubahan, penambahan, atau penghapusan objek dapat mengubah premi dan perluasan jaminan.",
        "Klaim atas salah satu objek tidak otomatis berlaku untuk objek lain di luar daftar objek yang dijamin.",
      ]
    : [];
  const constructionSummaryLabel = constructionClass || "Belum dipilih";
  const hasStockObject = objectRows.some((row) => row.type === "Stok");
  const stockAmount = objectRows
    .filter((row) => row.type === "Stok")
    .reduce((total, row) => total + parseNumber(row.amount), 0);
  const selectedStockTypeMeta = STOCK_TYPE_OPTIONS.find((item) => item.label === uwForm.stockType);
  const stockTypeSummary = selectedStockTypeMeta ? `${selectedStockTypeMeta.label} (${selectedStockTypeMeta.risk})` : uwForm.stockType || "-";
  const [viewerMenuOpen, setViewerMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-900">
      <PublicEsppaHeader
        onNavigateProducts={onNavigateProducts}
        viewerMenuOpen={viewerMenuOpen}
        selectedViewerMode={isInternalPreview ? "internal" : "customer"}
        onToggleViewerMenu={() => setViewerMenuOpen((current) => !current)}
        onSelectViewerMode={(role) => {
          setViewerMenuOpen(false);
          onViewerModeChange(role);
        }}
      />

      <div className="bg-[#0A4D82] pb-8">
        <div className="mx-auto max-w-[1280px] px-4 pt-5 md:px-6">
          {showBackButton ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-[10px] border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </button>
          ) : null}

          <div className="mt-5 text-center text-white">
            <h1 className="text-[32px] font-bold tracking-tight md:text-[40px]">{activeVariant.title}</h1>
            <p className="mx-auto mt-2 max-w-3xl text-[14px] text-white/90 md:text-[17px]">{activeVariant.heroSubtitle}</p>
          </div>

          <div className="mx-auto mt-6 max-w-[960px] rounded-[28px] bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-6 rounded-[18px] border border-[#D8E1EA] bg-[#F8FBFE] px-4 py-5 md:flex-row md:items-center md:gap-4 md:px-6">
              <StepNode step="Langkah 1" title="Tinjau Penawaran" subtitle="Sedang dibuka" active={true} done={false} icon={<FileText className="h-4 w-4" />} />
              <div className="hidden h-px flex-1 self-center bg-slate-300 md:block" />
              <StepNode step="Langkah 2" title="Data" subtitle="Menunggu" active={false} done={false} icon={<FileText className="h-4 w-4" />} />
              {!isInternalPreview ? <div className="hidden h-px flex-1 self-center bg-slate-300 md:block" /> : null}
              {!isInternalPreview ? <StepNode step="Langkah 3" title="Pembayaran" subtitle="Menunggu" active={false} done={false} icon={<Wallet className="h-4 w-4" />} /> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[860px] px-4 py-6 md:px-6">
        <div className="space-y-3">
          <SectionCard
            title="Ringkasan Penawaran Anda"
            subtitle="Anda sedang melanjutkan proses SPAU elektronik berdasarkan penawaran awal yang tersedia. Silakan periksa data yang tercantum dan lakukan perbaikan jika ada informasi yang belum sesuai sebelum melanjutkan."
            headerAlign="center"
          >
            <div className="rounded-[24px] border border-[#D8E1EA] bg-[linear-gradient(180deg,#FBFDFF_0%,#F5F9FD_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              <div className="space-y-3">
                <OfferSummarySection
                  title="Ringkasan Informasi Calon Pemegang Polis"
                  action={!isInternalPreview && !summaryEditing.insured ? <SummaryEditButton onClick={() => setSummaryEditing({ insured: true, property: false })} /> : null}
                >
                  {summaryEditing.insured ? (
                    <div className="space-y-4">
                      <OfferSummaryKeyValue label="Nama Calon Pemegang Polis" value={customerDisplay} />
                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <FieldLabel label="Alamat Email" required />
                          <TextInput value={form.email} onChange={(value) => setFormField("email", value)} placeholder="nama@email.com" icon={<Mail className="h-4 w-4" />} type="email" invalid={Boolean(offerEmailFieldError)} />
                          {offerEmailFieldError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{offerEmailFieldError}</div> : null}
                        </div>
                        <div>
                          <FieldLabel label="Nomor Handphone" required />
                          <TextInput value={form.phone} onChange={(value) => setFormField("phone", value)} placeholder="08xxxxxxxxxx" icon={<Phone className="h-4 w-4" />} invalid={Boolean(offerPhoneFieldError)} />
                          {offerPhoneFieldError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{offerPhoneFieldError}</div> : null}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm text-slate-500">Yang bisa diubah di bagian ini hanya alamat email dan nomor handphone.</div>
                        <button
                          type="button"
                          onClick={() => setSummaryEditing((prev) => ({ ...prev, insured: false }))}
                          className="inline-flex h-9 items-center rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white hover:bg-[#0D5B98]"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <OfferSummaryKeyValue label="Nama Calon Pemegang Polis" value={customerDisplay} />
                      <OfferSummaryKeyValue label="Alamat Email" value={emailDisplay} />
                      <OfferSummaryKeyValue label="Nomor Handphone" value={phoneDisplay} />
                    </div>
                  )}
                </OfferSummarySection>

                <OfferSummarySection
                  title="Ringkasan Informasi Properti"
                  action={!isInternalPreview && !summaryEditing.property ? <SummaryEditButton onClick={() => setSummaryEditing({ insured: false, property: true })} /> : null}
                >
                  {summaryEditing.property ? (
                    <div className="space-y-4">
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="md:col-span-2">
                          <FieldLabel label="Penggunaan Properti yang Diasuransikan" required />
                          <SelectInput value={occupancy} onChange={setOccupancy} options={occupancyOptions} placeholder="Pilih penggunaan properti" />
                        </div>
                        <div>
                          <FieldLabel label="Dinding Utama" required />
                          <SelectInput value={form.wallMaterial} onChange={(value) => setFormField("wallMaterial", value)} options={WALL_MATERIAL_OPTIONS} placeholder="Pilih material dinding" />
                        </div>
                        <div>
                          <FieldLabel label="Struktur / Lantai Utama" required />
                          <SelectInput value={form.structureMaterial} onChange={(value) => setFormField("structureMaterial", value)} options={STRUCTURE_MATERIAL_OPTIONS} placeholder="Pilih material struktur" />
                        </div>
                        <div>
                          <FieldLabel label="Atap Bangunan" required />
                          <SelectInput value={form.roofMaterial} onChange={(value) => setFormField("roofMaterial", value)} options={ROOF_MATERIAL_OPTIONS} placeholder="Pilih material atap" />
                        </div>
                        <div>
                          <FieldLabel label="Bagian mudah terbakar lainnya?" required />
                          <SelectInput value={form.flammableMaterial} onChange={(value) => setFormField("flammableMaterial", value)} options={FLAMMABLE_MATERIAL_OPTIONS} placeholder="Pilih kondisi material" />
                        </div>
                      </div>
                      {constructionInfo ? <div className="rounded-xl border border-[#D5DDE6] bg-[#F8FBFE] px-3 py-2.5 text-sm leading-6 text-slate-600"><span className="font-semibold text-[#0A4D82]">{constructionInfo.title}.</span> {constructionInfo.desc}</div> : null}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-[14px] font-semibold text-slate-900">Properti yang Dijamin</div>
                          <button type="button" onClick={addObjectRow} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#D5DDE6] bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                            <Plus className="h-4 w-4" />
                            Tambah Properti
                          </button>
                        </div>
                        {objectRows.map((row) => {
                          const { typeError, amountError } = getObjectRowFieldErrors(row);
                          const showRowErrors = shouldShowObjectRowErrors(row, objectRows.length);
                          return (
                            <div key={row.id} className="rounded-xl border border-slate-200 bg-white p-3">
                              <div className="grid gap-2.5 lg:grid-cols-[170px_minmax(0,1fr)_minmax(0,1.2fr)_40px] lg:items-start">
                                <div>
                                  <SelectInput value={row.type} onChange={(value) => updateObjectRow(row.id, { type: value })} options={OBJECT_TYPES} placeholder="Jenis Objek" invalid={showRowErrors && Boolean(typeError)} />
                                  {showRowErrors && typeError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{typeError}</div> : null}
                                </div>
                                <div>
                                  <CurrencyInput value={row.amount} onChange={(value) => updateObjectRow(row.id, { amount: value })} placeholder="Harga Pertanggungan" invalid={showRowErrors && Boolean(amountError)} />
                                  {showRowErrors && amountError ? <div className="mt-1.5 text-xs font-medium text-[#D93025]">{amountError}</div> : null}
                                </div>
                                <TextInput value={row.note} onChange={(value) => updateObjectRow(row.id, { note: value })} placeholder={shortObjectLabel(row.type)} />
                                <button type="button" onClick={() => removeObjectRow(row.id)} className="inline-flex h-[44px] items-center justify-center rounded-[10px] border border-slate-300 text-slate-500 hover:bg-slate-50" title="Hapus objek">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm text-slate-500">Harga pertanggungan dan premi akan mengikuti perubahan data properti di bagian ini.</div>
                        <button
                          type="button"
                          onClick={() => setSummaryEditing((prev) => ({ ...prev, property: false }))}
                          className="inline-flex h-9 items-center rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white hover:bg-[#0D5B98]"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <OfferSummaryKeyValue label="Penggunaan Properti yang Diasuransikan" value={occupancy} />
                      <OfferSummaryKeyValue
                        label="Objek yang Dijamin"
                        emphasize
                        value={
                          objectRows.length ? (
                            <div className="space-y-0.5">
                              {objectRows.map((row) => (
                                <div key={row.id}>
                                  <span className="font-semibold">{row.type || "Objek"}</span>
                                  <span>: Rp {formatRupiah(parseNumber(row.amount))}</span>
                                  {row.note ? <span className="text-slate-600">, {row.note}</span> : null}
                                </div>
                              ))}
                            </div>
                          ) : (
                            objectTypeSummary
                          )
                        }
                      />
                      {!isIndicative && hasStockObject ? <OfferSummaryKeyValue label="Jenis Stok" value={stockTypeSummary} /> : null}
                      <OfferSummaryKeyValue
                        label="Kelas Konstruksi"
                        value={constructionInfo ? `${constructionSummaryLabel}: ${constructionInfo.desc}` : constructionSummaryLabel}
                        emphasize
                      />
                      <OfferSummaryKeyValue label="Harga Pertanggungan" value={coverageValue} />
                      <OfferSummaryKeyValue label="Cakupan Polis" value={activeVariant.policyDocumentName || activeVariant.primaryCoverageTitle} />
                    </div>
                  )}
                </OfferSummarySection>

                <OfferSummarySection title="Ringkasan Syarat dan Ketentuan">
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#D8E1EA] bg-[linear-gradient(180deg,#FFFFFF_0%,#F7FAFD_100%)] px-4 py-3">
                      <div className="text-[15px] font-medium leading-[1.4] text-slate-900">{activeVariant.policyDocumentName || activeVariant.primaryCoverageTitle}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-[14px] font-medium text-slate-600">Risiko yang dijamin</div>
                      <PropertyGuaranteeDetailCard
                        title={activeVariant.primaryCoverageTitle}
                        icon={PrimaryCoverageIcon}
                        premium={"Rp " + formatRupiah(basePremium)}
                        detail={activeVariant.primaryCoverageDescription}
                        deductible={mainCoverageDeductible}
                      />
                    </div>
                    {multipleObjectTerms.length ? (
                      <div className="space-y-2">
                        <div className="text-[14px] font-medium text-slate-600">Ketentuan Objek Pertanggungan</div>
                        <div className="rounded-xl border border-[#D8E1EA] bg-white px-4 py-3">
                          <div className="space-y-2">
                            {multipleObjectTerms.map((item) => (
                              <div key={item} className="flex items-start gap-2 text-[13px] leading-5 text-slate-700">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A4D82]" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-[14px] font-medium text-slate-600">Perluasan Jaminan</div>
                        {!isIndicative && !isInternalPreview ? (
                          <button
                            type="button"
                            onClick={onSecondary}
                            className="text-[12px] font-medium text-[#0A4D82] underline underline-offset-2 hover:text-[#0D5B98]"
                          >
                            {selectedExtensionDetailItems.length ? "Ubah Perluasan Jaminan" : "Tambahkan Perluasan Jaminan"}
                          </button>
                        ) : null}
                      </div>
                      {isIndicative ? (
                        <div className="space-y-2">
                          {extensionOptions.map((item) => {
                            const checked = !!selectedGuarantees[item.key];
                            const deductibleValue = item.key === "earthquake" ? "2,5% dari Rp " + formatRupiah(totalValue) : item.deductible;
                            const toggleChecked = isInternalPreview ? undefined : () => setSelectedGuarantees((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
                            return (
                              <PreviewPropertyGuaranteeOption
                                key={item.key}
                                title={item.title}
                                icon={item.icon}
                                premium={"Rp " + formatRupiah(Math.round(totalValue * item.rate))}
                                checked={checked}
                                expanded={!!expandedRows[item.key]}
                                onToggleChecked={toggleChecked || (() => {})}
                                onToggleExpand={() => setExpandedRows((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                                detail={item.detail}
                                deductible={deductibleValue}
                              />
                            );
                          })}
                        </div>
                      ) : selectedExtensionDetailItems.length ? (
                        <div className="space-y-2">
                          {selectedExtensionDetailItems.map((item) => (
                            <PropertyGuaranteeDetailCard
                              key={item.key}
                              title={item.title}
                              icon={item.icon || Shield}
                              premium={item.premium}
                              detail={item.detail}
                              deductible={item.deductible}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="space-y-2">
                      <div className="text-[14px] font-medium text-slate-600">Syarat dan Ketentuan Lainnya</div>
                      <SpecialWarrantiesAccordion productKey={activeVariant.key} stockAmount={stockAmount} occupancyCode={occupancyCode} selectedGuarantees={selectedGuarantees} />
                    </div>
                  </div>
                </OfferSummarySection>

                <OfferSummarySection title="Ringkasan Pembayaran">
                  <PremiumPriceHero
                    label="Total Pembayaran"
                    value={"Rp " + formatRupiah(estimatedTotal)}
                    tooltipText={isIndicative ? "Total pembayaran ini masih perkiraan awal. Setelah data dilengkapi, nilainya dapat dihitung ulang sesuai informasi akhir." : undefined}
                  />
                  <PremiumBreakdown>
                    <ProposalRow label="Premi" value={"Rp " + formatRupiah(basePremium)} />
                    {extensionPremium ? <ProposalRow label="Premi Perluasan" value={"Rp " + formatRupiah(extensionPremium)} /> : null}
                    <ProposalRow label="Biaya Meterai" value={"Rp " + formatRupiah(stampDuty)} />
                  </PremiumBreakdown>
                </OfferSummarySection>

                {!isInternalPreview ? (
                  <div className="rounded-[24px] border border-[#D8E1EA] bg-white p-4 shadow-sm">
                    <div className={cls("grid gap-2", isIndicative ? "sm:grid-cols-1" : "sm:grid-cols-2")}>
                      {!isIndicative ? (
                        <button
                          type="button"
                          onClick={onSecondary}
                          className="flex h-[48px] w-full items-center justify-center rounded-[12px] border border-[#D5DDE6] bg-white px-4 text-sm font-semibold text-[#0A4D82] hover:bg-[#F8FBFE]"
                        >
                          Kembali
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={!canProceed || (!isIndicative && offerMeta.isExpired)}
                        onClick={onPrimary}
                        className={cls(
                          "flex h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm",
                          isIndicative ? "sm:col-span-full" : "sm:col-start-2",
                          canProceed && (isIndicative || !offerMeta.isExpired)
                            ? "bg-[#F5A623] hover:brightness-105"
                            : "cursor-not-allowed bg-slate-400"
                        )}
                      >
                        {primaryLabel}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function ExternalPaymentPage({
  productTitle,
  customerName,
  form,
  uwForm,
  occupancy,
  objectRows,
  selectedGuarantees,
  extensionOptions,
  totalValue,
  estimatedTotal,
  basePremium,
  extensionPremium = 0,
  stampDuty = 0,
  promoCode = "",
  onPromoCodeChange = () => {},
  paymentMethod,
  onSelectMethod,
  onBack,
  onEditExtensions,
  dataConfirmed = false,
  requiresDataConfirmation = true,
  onConfirmData = () => {},
  policyConsentApproved,
  onOpenConsent,
  onConfirmPayment,
  paymentStatus,
  operatingRecord,
  isExpired,
  productConfig,
  onNavigateProducts = () => {},
}) {
  const [openPaymentGroup, setOpenPaymentGroup] = useState("");
  const activeVariant = productConfig || getPropertyVariant("property-safe");
  const operatingBlockedMessage = paymentBlockMessage(operatingRecord);
  const canProceedPayment = canProceedToPaymentFromOperating(operatingRecord);
  const effectiveConstructionClass = form.constructionClass || deriveConstructionClass(form);
  const customerDisplay = customerName || form.identity || uwForm.picName || "Calon Pemegang Polis";
  const coverageEndDate = calculateCoverageEnd(uwForm.coverageStartDate);
  const selectedExtensions = extensionOptions.filter((item) => selectedGuarantees[item.key]);
  const occupancyCode = getOccupancyCode(form.propertyType, occupancy);
  const guaranteeSummaryItems = selectedExtensions.map((item) => ({
    title: item.title,
    icon: item.icon || Shield,
    premium: totalValue > 0 ? `Rp ${formatRupiah(Math.round(totalValue * item.rate))}` : "-",
    detail: item.detail,
    deductible: item.key === "earthquake" ? `2,5% dari Rp ${formatRupiah(totalValue)}` : item.deductible,
  }));
  const fireProtectionItems = selectedFireProtectionItems(uwForm);
  const fireProtectionSummary =
    uwForm.fireProtectionChoice === "Ada"
      ? fireProtectionItems.length
        ? fireProtectionItems.join(", ")
        : "Ada"
      : uwForm.fireProtectionChoice || uwForm.fireProtection || "-";
  const claimHistorySummary = uwForm.claimHistory || "-";
  const stockAmount = objectRows
    .filter((row) => row.type === "Stok")
    .reduce((total, row) => total + parseNumber(row.amount), 0);
  const phoneDisplay = form.phone || "-";
  const emailDisplay = form.email || "-";
  const coverageValue = `Rp ${formatRupiah(totalValue)}`;
  const transactionFee = paymentMethod ? PAYMENT_METHOD_FEE_LOOKUP[paymentMethod] || 0 : 0;
  const totalPayment = estimatedTotal + transactionFee;
  const hasRequiredDataConfirmation = !requiresDataConfirmation || dataConfirmed;
  const hasRequiredSpauConsent = !requiresDataConfirmation || Boolean(policyConsentApproved);
  const canConfirmPayment = hasRequiredDataConfirmation && Boolean(paymentMethod) && hasRequiredSpauConsent && canProceedPayment && !isExpired && !paymentStatus;
  const paymentPendingItems = [];
  if (requiresDataConfirmation && !dataConfirmed) paymentPendingItems.push("Periksa dan konfirmasi seluruh data dalam SPAU elektronik terlebih dahulu.");
  if (!paymentMethod) paymentPendingItems.push("Pilih salah satu metode pembayaran terlebih dahulu.");
  if (requiresDataConfirmation && !policyConsentApproved) paymentPendingItems.push("Buka dan setujui Syarat dan Ketentuan Persetujuan atas SPAU elektronik ini.");
  const terms = buildPropertyTerms({
    productKey: activeVariant.key,
    stockAmount,
    occupancyCode,
    selectedGuarantees,
  });
  const totalTerms = terms.clauses.length + terms.warranties.length;
  const primaryPremium = `Rp ${formatRupiah(basePremium)}`;
  const firstObject = objectRows[0] || { type: "Bangunan", amount: totalValue, note: "" };
  const objectCards = objectRows.length ? objectRows : [firstObject];

  return (
    <div className={cls("min-h-screen bg-[#4E82A1] text-slate-900", activeVariant.key === "property-safe" && "property-fire-form-page", activeVariant.key === "property-all-risk" && "property-par-form-page")}>
      <PublicEsppaHeader onNavigateProducts={onNavigateProducts} />

      <main className="pb-10">
        <div className="mx-auto max-w-[1040px] px-4 pt-[58px] text-center text-white">
          <h1 className="text-[28px] font-bold leading-tight md:text-[32px]">{productTitle || activeVariant.title}</h1>
          <p className="mx-auto mt-3 max-w-[860px] text-[15px] font-semibold leading-6 text-white/92">
            Melindungi bangunan dan isi properti dari risiko kebakaran yang dijamin polis.
          </p>
        </div>

        <div className="mx-auto mt-7 max-w-[880px] rounded-[6px] bg-white p-5 shadow-[0_16px_36px_rgba(15,23,42,0.18)]">
          <div className="rounded-[6px] border border-[#BCD4E8] bg-[#EDF5FC] px-8 pb-5 pt-4">
            <div className="relative flex items-start justify-between">
              <div className="absolute left-[15%] right-[15%] top-[23px] h-[3px] bg-[#004B78]" />
              <StepNode step="LANGKAH 1" title="Simulasi Premi" subtitle="Selesai" active={false} done={true} variant="esppa" icon={<Calculator className="h-[15px] w-[15px]" />} />
              <StepNode step="LANGKAH 2" title="Data" subtitle="Selesai" active={false} done={true} variant="esppa" icon={<FileText className="h-[15px] w-[15px]" />} />
              <StepNode step="LANGKAH 3" title="Pembayaran" subtitle="Dalam proses" active={true} done={false} variant="esppa" icon={<CreditCard className="h-[15px] w-[15px]" />} />
            </div>
          </div>

          {requiresDataConfirmation && !dataConfirmed ? (
            <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5 text-left">
              <div className="mb-3 flex items-center gap-2 text-[18px] font-bold text-slate-900">
                <Check className="h-4 w-4" />
                Konfirmasi Data SPAU Elektronik
              </div>
              <button
                type="button"
                onClick={onConfirmData}
                className="flex w-full items-start gap-3 rounded-[6px] border border-[#D5DDE6] bg-white px-4 py-4 text-left transition hover:border-[#004B78] hover:bg-[#F8FBFE]"
              >
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#C8D4E0] bg-white text-transparent">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-6 text-slate-900">Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini.</span>
                  <span className="mt-1 block text-[13px] leading-6 text-slate-600">
                    Konfirmasi ini mencakup data yang telah terisi sebelumnya, data yang saya ubah, serta data yang saya lengkapi atau tambahkan. Saya menyatakan data tersebut benar dan sesuai keadaan sebenarnya menurut pengetahuan saya.
                  </span>
                </span>
              </button>
            </section>
          ) : null}

          <div className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5">
            <div className="rounded-[6px] border border-[#E6D4AE] bg-[#FFF7E6] px-5 py-4">
              <div className="text-left text-[16px] font-bold leading-tight text-[#071323]">Ringkasan Sebelum Pembayaran</div>
              <p className="mt-2 max-w-[760px] text-left text-[13px] leading-5 text-[#69788A]">
                Tinjau kembali ringkasan SPAU elektronik, pilihan jaminan, premi, dan data pendukung sebelum menyetujui persyaratan dan melanjutkan pembayaran.
              </p>
            </div>
          </div>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5">
            <div className="mb-4 flex items-center gap-2 text-[18px] font-bold text-slate-900">
              <User className="h-4 w-4" />
              Informasi Calon Pemegang Polis
            </div>
            <div className="grid gap-x-12 gap-y-4 text-left md:grid-cols-3">
              <div><div className="text-[12px] font-medium text-slate-500">Nama Calon Pemegang Polis</div><div className="mt-1 text-[14px] font-bold text-slate-900">{customerDisplay}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">Email</div><div className="mt-1 text-[14px] font-bold text-slate-900">{emailDisplay}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">No. Handphone</div><div className="mt-1 text-[14px] font-bold text-slate-900">{phoneDisplay}</div></div>
              <div className="md:col-span-3"><div className="text-[12px] font-medium text-slate-500">Alamat Calon Pemegang Polis</div><div className="mt-1 text-[14px] font-bold leading-5 text-slate-900">{form.locationSearch || "-"}</div></div>
            </div>
          </section>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5">
            <div className="mb-4 flex items-center gap-2 text-[18px] font-bold text-slate-900">
              <Building2 className="h-4 w-4" />
              Informasi Properti
            </div>
            <div className="grid gap-x-12 gap-y-4 text-left md:grid-cols-3">
              <div><div className="text-[12px] font-medium text-slate-500">Penggunaan Properti</div><div className="mt-1 text-[14px] font-bold text-slate-900">{occupancy || "-"}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">Total Harga Pertanggungan</div><div className="mt-1 text-[14px] font-bold text-slate-900">{coverageValue}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">Kelas Konstruksi</div><div className="mt-1 text-[14px] font-bold text-slate-900">{effectiveConstructionClass || "-"}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">Perlindungan Kebakaran</div><div className="mt-1 text-[14px] font-bold text-slate-900">{fireProtectionSummary}</div></div>
              <div><div className="text-[12px] font-medium text-slate-500">Riwayat Klaim 3 Tahun Terakhir</div><div className="mt-1 text-[14px] font-bold text-slate-900">{claimHistorySummary}</div></div>
              <div>
                <div className="text-[12px] font-medium text-slate-500">Jangka Waktu Pertanggungan</div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {uwForm.coverageStartDate ? <span className="rounded-[4px] bg-[#004B78] px-2 py-1 text-[13px] font-bold text-white">{formatDisplayDate(new Date(`${uwForm.coverageStartDate}T00:00:00`))}</span> : null}
                  {coverageEndDate ? <><span className="text-slate-500">-</span><span className="rounded-[4px] bg-[#004B78] px-2 py-1 text-[13px] font-bold text-white">{formatDisplayDate(new Date(`${coverageEndDate}T00:00:00`))}</span></> : null}
                </div>
              </div>
              <div className="md:col-span-3">
                <div className="mb-2 text-[12px] font-medium text-slate-500">Objek Pertanggungan</div>
                <div className="grid max-w-[420px] gap-2">
                  {objectCards.map((row, index) => (
                    <div key={row.id || index} className="rounded-[6px] border border-[#D5DDE6] bg-white p-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div><div className="text-[12px] text-slate-500">Nama Objek</div><div className="mt-1 text-[14px] font-bold text-slate-900">{row.type || "Bangunan"}</div></div>
                        <div><div className="text-[12px] text-slate-500">Keterangan</div><div className="mt-1 text-[14px] font-bold text-slate-900">{row.note || "-"}</div></div>
                        <div className="col-span-2"><div className="text-[12px] text-slate-500">Pertanggungan</div><div className="mt-1 text-[14px] font-bold text-slate-900">Rp {formatRupiah(parseNumber(row.amount) || totalValue)}</div></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5">
            <div className="mb-4 flex items-center gap-2 text-[18px] font-bold text-slate-900">
              <Shield className="h-4 w-4" />
              Ringkasan Syarat dan Ketentuan
            </div>
            <div className="mb-2 text-left text-[12px] font-medium text-slate-500">Risiko yang dijamin</div>
            <PropertyGuaranteeDetailCard
              title={activeVariant.primaryCoverageTitle}
              icon={Flame}
              premium={`Premi : ${primaryPremium}`}
              detail={activeVariant.primaryCoverageDescription}
              deductible={effectiveConstructionClass === "Kelas 1" ? activeVariant.primaryCoverageDeductibleClassOne : activeVariant.primaryCoverageDeductibleOther}
            />
            <div className="mb-2 mt-4 flex items-center justify-between text-[12px]">
              <span className="font-medium text-slate-500">Perluasan Jaminan</span>
              <button type="button" onClick={onEditExtensions} className="font-bold text-[#004B78] underline underline-offset-2">Tambah Perluasan Jaminan</button>
            </div>
            <div className="space-y-2">
              {guaranteeSummaryItems.map((item) => (
                <PropertyGuaranteeDetailCard
                  key={item.title}
                  title={item.title}
                  icon={item.icon}
                  premium={`Premi : ${item.premium}`}
                  detail={item.detail}
                  deductible={item.deductible}
                />
              ))}
            </div>
            <div className="mt-4 space-y-2 text-left">
              <div className="text-[13px] font-bold text-slate-900">Syarat dan Ketentuan Lainnya</div>
              <TermsGroupAccordion title="Klausul dan/atau Endorsement yang Melekat" items={terms.clauses} icon={Shield} defaultExpanded={true} subtitle={`${terms.clauses.length} Klausul dan/atau endorsement berlaku untuk penawaran ini.`} />
              <TermsGroupAccordion title="Ketentuan Tambahan" items={terms.warranties} icon={AlertTriangle} defaultExpanded={false} subtitle={`${terms.warranties.length} Ketentuan berlaku untuk penawaran ini.`} />
              <div className="text-[12px] text-slate-500">{totalTerms} syarat dan ketentuan ditampilkan berdasarkan data penawaran</div>
            </div>
          </section>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5 text-left">
            <div className="mb-2 text-[18px] font-bold text-slate-900">Kode Promo</div>
            <div className="mb-3 text-[13px] leading-5 text-slate-500">Masukkan kode promo yang tersedia untuk penawaran ini.</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={promoCode}
                onChange={(event) => onPromoCodeChange(event.target.value)}
                className="h-11 min-w-0 flex-1 rounded-[6px] border border-[#D5DDE6] px-3 text-[13px] outline-none placeholder:text-slate-400 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10"
                placeholder="Masukkan kode promo yang tersedia"
              />
              <button type="button" className="h-11 rounded-[6px] bg-[#F5A623] px-4 text-[13px] font-bold text-white">Cek Promo</button>
            </div>
          </section>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5 text-left">
            <div className="mb-3 flex items-center gap-2 text-[18px] font-bold text-slate-900">
              <CreditCard className="h-4 w-4" />
              Metode Pembayaran
            </div>
            <button type="button" onClick={() => setOpenPaymentGroup((current) => current ? "" : "payment-options")} className="flex h-11 w-full items-center justify-between rounded-[6px] border border-[#D5DDE6] bg-white px-4 text-[13px] font-bold text-slate-900">
              Pilih Opsi Pembayaran
              <ChevronDown className={cls("h-4 w-4 transition-transform", openPaymentGroup && "rotate-180")} />
            </button>
            {openPaymentGroup ? (
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {PAYMENT_METHOD_GROUPS.flatMap((group) => group.methods).map((method) => (
                  <button key={method.label} type="button" onClick={() => onSelectMethod(method.label)} className={cls("min-h-[48px] rounded-[6px] border px-3 text-left text-[13px]", paymentMethod === method.label ? "border-[#004B78] bg-[#F2F8FC]" : "border-[#D5DDE6] bg-white")}>
                    <div className="font-bold text-slate-900">{method.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">+IDR {formatRupiah(method.feeAmount)}</div>
                  </button>
                ))}
              </div>
            ) : null}
            {operatingBlockedMessage ? <div className="mt-4 rounded-[6px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">{operatingBlockedMessage}</div> : null}
            {isExpired ? <div className="mt-4 rounded-[6px] border border-red-200 bg-red-50 p-3 text-[13px] text-red-700">Masa berlaku penawaran ini sudah berakhir. Silakan minta versi penawaran terbaru sebelum melanjutkan pembayaran.</div> : null}
            {paymentStatus ? <div className="mt-4 rounded-[6px] border border-[#CFE0F0] bg-[#F8FBFE] p-3 text-[13px] text-[#0A4D82]">{paymentStatus}</div> : null}
          </section>

          <section className="mt-5 border-t border-dotted border-[#C8D4E0] pt-5 text-left">
            <div className="mb-3 text-[18px] font-bold text-slate-900">Lanjutkan Pembayaran</div>
            {requiresDataConfirmation ? <div className="rounded-[6px] border border-[#D5DDE6] bg-white px-3 py-3">
              <div className="flex items-start gap-3">
                <button type="button" disabled className={cls("mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border", policyConsentApproved ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#C8D4E0] bg-white text-transparent")} aria-label={policyConsentApproved ? "Persetujuan kebijakan sudah disetujui" : "Persetujuan kebijakan belum disetujui"}>
                  <Check className="h-3 w-3" />
                </button>
                <div className="text-[12px] leading-5 text-slate-700">
                  <span>Saya telah membaca dan menyetujui </span>
                  <button type="button" onClick={onOpenConsent} className="font-bold text-[#004B78] underline underline-offset-2">Syarat dan Ketentuan Persetujuan</button>
                  <span> atas SPAU elektronik ini.</span>
                </div>
              </div>
            </div> : <div className="rounded-[6px] border border-[#D5DDE6] bg-white px-3 py-3 text-[12px] leading-5 text-slate-600">Pilih metode pembayaran untuk melanjutkan proses polis.</div>}
          </section>

          <section className="mt-4 rounded-[6px] bg-[#004B78] p-5 text-white">
            <button type="button" className="flex w-full items-center justify-between border-b border-white/20 pb-3 text-left">
              <span className="flex items-center gap-2 text-[17px] font-bold"><FileText className="h-4 w-4" />Ringkasan</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            <div className="mt-4 rounded-[6px] bg-white/12 p-4">
              <div className="space-y-2 border-b border-white/15 pb-3 text-[13px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/75">Premi</span>
                  <span className="font-bold text-white">IDR {formatRupiah(basePremium)}</span>
                </div>
                {extensionPremium > 0 ? (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-white/75">Premi Perluasan</span>
                    <span className="font-bold text-white">IDR {formatRupiah(extensionPremium)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/75">Biaya Meterai</span>
                  <span className="font-bold text-white">IDR {formatRupiah(stampDuty)}</span>
                </div>
                {transactionFee > 0 ? (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-white/75">Biaya Transaksi</span>
                    <span className="font-bold text-white">IDR {formatRupiah(transactionFee)}</span>
                  </div>
                ) : null}
              </div>
              <div className="text-[13px] font-semibold text-white/85">Total Pembayaran</div>
              <div className="mt-2 text-[19px] font-bold text-white">IDR {formatRupiah(totalPayment)}</div>
            </div>
            {!paymentStatus ? <div className="mt-3"><SummarySidebarAlert items={paymentPendingItems} /></div> : null}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <button type="button" onClick={onBack} className="h-11 rounded-[6px] border border-[#F5A623] bg-transparent text-[13px] font-bold uppercase text-[#F5A623]">Kembali</button>
              <button type="button" disabled={!canConfirmPayment} onClick={onConfirmPayment} className={cls("h-11 rounded-[6px] text-[13px] font-bold uppercase text-white", canConfirmPayment ? "bg-[#F5A623]" : "cursor-not-allowed bg-[#9D8942] text-white/55")}>
                Pembayaran
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-white">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-12 py-9 md:grid-cols-[1fr_1.1fr_1fr]">
          <div>
            <img src="/production-assets/Jasindo_Positive-2.adb9525c.png" alt="Asuransi Jasindo" className="h-[58px] w-auto" />
            <div className="mt-7 flex gap-3">
              {["ig", "f", "x"].map((item) => <span key={item} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[12px] font-bold text-slate-500">{item}</span>)}
            </div>
          </div>
          <div>
            <div className="text-[18px] font-bold text-slate-900">Hubungi Kami</div>
            <div className="mt-4 text-[14px] font-bold text-slate-900">Graha Jasindo</div>
            <div className="mt-1 text-[13px] text-slate-600">Jln. Menteng Raya No. 21 Jakarta Pusat, 10340</div>
            <div className="mt-4 text-[14px] font-bold text-slate-900">Contact Center</div>
            <div className="mt-1 text-[13px] font-bold text-slate-900">1500073</div>
          </div>
          <div>
            <div className="text-[18px] font-bold text-slate-900">Tautan Cepat</div>
            <div className="mt-4 space-y-2 text-[13px] text-slate-600">
              <div>Website Asuransi Jasindo</div>
              <div>Representative Office</div>
              <div>Pusat Privasi</div>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <img src="/production-assets/iso-jasindo.0f9f4aa7.png" alt="ISO Jasindo" className="h-12 w-auto object-contain" />
              <img src="/production-assets/logo-mari-berasuransi.803b8b56.png" alt="Pahami & Miliki Asuransi" className="h-12 w-auto object-contain" />
            </div>
          </div>
        </div>
        <div className="bg-[#004B78] px-12 py-4 text-[12px] font-semibold text-white">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6">
            <span>Copyright 2026 PT. Asuransi Jasa Indonesia, Hak Cipta Dilindungi Undang-undang</span>
            <span>PT Asuransi Jasa Indonesia Berizin dan Diawasi oleh OJK</span>
          </div>
        </div>
      </footer>
    </div>
  );

}

function ExternalDeclinedPage({ customerName, reason, onBackHome }) {
  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-900">
      <div className="bg-[linear-gradient(135deg,#0A4D82_0%,#0F5F9C_60%,#1B78B6_100%)] pb-10">
        <div className="mx-auto max-w-[960px] px-4 pt-10 md:px-6">
          <div className="rounded-[28px] border border-white/15 bg-white/10 p-6 text-white shadow-2xl shadow-[#08355A]/30 backdrop-blur md:p-8">
            <div className="inline-flex rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium text-white/90">Terima kasih atas respons Anda</div>
            <h1 className="mt-4 text-[30px] font-bold tracking-tight md:text-[38px]">Penawaran tidak dilanjutkan.</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-white/90 md:text-[17px]">
              {customerName ? `${customerName}, ` : ""}terima kasih sudah meninjau penawaran ini. Tim kami sudah menerima feedback Anda dan akan menggunakannya untuk tindak lanjut yang lebih tepat.
            </p>
            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4">
              <div className="text-sm text-white/70">Alasan yang tercatat</div>
            <div className="mt-2 text-[16px] font-semibold text-white">{reason || "Calon nasabah memilih tidak melanjutkan penawaran ini."}</div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onBackHome} className="inline-flex h-[48px] items-center justify-center rounded-[12px] bg-[#F5A623] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm hover:brightness-105">
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PropertyStepOneFrontendCompact({
  embedded = false,
  entryMode = "internal",
  productVariant = "property-safe",
  onExit,
  allowedPropertyTypes = PROPERTY_TYPES,
  sessionName = "Taqwim (Internal)",
  operatingRecord = null,
  onOperatingSignal = () => {},
  sessionProfile = null,
  sessionRole = "external",
  onSelectRole = null,
}) {
  const availablePropertyTypes = useMemo(() => {
    const filtered = allowedPropertyTypes.filter((item) => PROPERTY_TYPES.includes(item));
    return filtered.length ? filtered : PROPERTY_TYPES;
  }, [allowedPropertyTypes]);
  const availableOccupancyOptions = useMemo(
    () => getOccupancyOptionsForPropertyTypes(availablePropertyTypes),
    [availablePropertyTypes],
  );
  const [currentProductVariant, setCurrentProductVariant] = useState(productVariant);
  const activeVariant = getPropertyVariant(currentProductVariant);
  const isPropertySafeVariant = activeVariant.key === "property-safe";
  const isPropertyAllRiskVariant = activeVariant.key === "property-all-risk";
  const PrimaryCoverageIcon = activeVariant.key === "property-all-risk" ? Shield : Flame;
  const isInternalMode = entryMode === "internal";
  const activeGuarantees = useMemo(
    () =>
      getPropertyExtensions(currentProductVariant).map((item) => ({
        ...item,
        icon: ICON_MAP[item.iconKey] || Shield,
      })),
    [currentProductVariant],
  );
  const initialFlowUrlState = useMemo(() => readPropertyFlowUrlState(), []);
  const [screen, setScreen] = useState(embedded ? "property" : "catalog");
  const [internalStep, setInternalStep] = useState(initialFlowUrlState.step);
  const [externalView, setExternalView] = useState(initialFlowUrlState.view);
  const [quoted, setQuoted] = useState(false);
  const [showConstructionGuide, setShowConstructionGuide] = useState(false);
  const [showIndicationModal, setShowIndicationModal] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [showSentOffers, setShowSentOffers] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectCustomReason, setRejectCustomReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [policyConsentApproved, setPolicyConsentApproved] = useState(false);
  const [propertyDataConfirmed, setPropertyDataConfirmed] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [showDataLanjutanSummaryBreakdown, setShowDataLanjutanSummaryBreakdown] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [rejectionStatus, setRejectionStatus] = useState("");
  const [qrInfoVisible, setQrInfoVisible] = useState(false);
  const [helpRequestSent, setHelpRequestSent] = useState(false);
  const [externalViewerMode, setExternalViewerMode] = useState("customer");
  const [sharedReferralCode, setSharedReferralCode] = useState("");
  const [sharedSenderName, setSharedSenderName] = useState("");
  const [sharedCustomerName, setSharedCustomerName] = useState("");
  const [sharedOfferSnapshot, setSharedOfferSnapshot] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedGuarantees, setSelectedGuarantees] = useState({ riot: false, flood: false, tsfwd: false, earthquake: false });
  const [expandedRows, setExpandedRows] = useState({ fire: false, riot: false, flood: false, tsfwd: false, earthquake: false, exclusions: false, optionalUw: false });
  const [floorCount, setFloorCount] = useState("");
  const [form, setForm] = useState({
    identity: "",
    phone: "",
    email: "",
    propertyType: "",
    occupancy: "",
    locationSearch: "",
    constructionClass: "",
    wallMaterial: "",
    structureMaterial: "",
    roofMaterial: "",
    flammableMaterial: "",
    customerType: "Nasabah Perorangan",
  });
  useEffect(() => {
    setCurrentProductVariant(productVariant);
  }, [productVariant]);
  useEffect(() => {
    setSelectedGuarantees({
      riot: false,
      flood: false,
      tsfwd: false,
      earthquake: false,
    });
    setExpandedRows((prev) => ({
      ...prev,
      fire: false,
      riot: false,
      flood: false,
      tsfwd: false,
      earthquake: false,
      exclusions: false,
    }));
  }, [currentProductVariant]);
  const today = formatDateInput(new Date());
  const [objectRows, setObjectRows] = useState([{ id: "obj-1", type: "", amount: "", note: "" }]);
  const [propertyCards, setPropertyCards] = useState([createPropertyCardDraft(0)]);
  const nextObjectRowIdRef = useRef(2);
  useEffect(() => {
    replacePropertyFlowUrlState({ step: internalStep, view: externalView });
  }, [externalView, internalStep]);
  const pushFlowState = (nextState = {}) => {
    if (typeof window === "undefined") return;
    pushPropertyFlowUrlState(nextState);
  };
  const goBackInHistory = (fallback) => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
      return;
    }
    if (typeof fallback === "function") fallback();
  };
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handlePopState = () => {
      const nextFlowState = readPropertyFlowUrlState();
      setInternalStep(nextFlowState.step);
      setExternalView(nextFlowState.view);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  const [uwForm, setUwForm] = useState({
    idNumber: "",
    // Alamat calon pemegang polis — BEDA dari alamat objek yang diasuransikan (form.locationSearch).
    // Orang bisa mengasuransikan ruko yang bukan tempat tinggalnya, jadi keduanya tidak boleh
    // saling mengisi. Sengaja OPSIONAL: ia tidak ikut menahan langkah 2, supaya penambahan
    // kolom ini tidak diam-diam menghentikan pengajuan yang selama ini bisa lanjut.
    insuredAddress: "",
    sameAsInsured: true,
    picName: "",
    coverageStartDate: today,
    fireProtection: "Tidak Ada",
    fireProtectionChoice: "Tidak Ada",
    fireProtectionItems: [],
    claimHistory: "Tidak Ada",
    stockType: "",
    surroundingRisk: "",
    additionalNotes: "",
  });
  const [uploads, setUploads] = useState({ frontView: "", sideRightView: "", sideLeftView: "" });
  /**
   * Hasil pemeriksaan mesin per slot foto: { status, label, reason, pengamatan, papanNamaLokal }.
   * status: "checking" | "analyzing" | "done" | "rejected" | "error" | "no-engine"
   *
   * "no-engine" WAJIB dibedakan dari "rejected". Halaman ini juga dipakai untuk peragaan tanpa
   * mesin analisa menyala; kalau keduanya disamakan, tidak adanya mesin akan terlihat seperti
   * foto nasabah yang ditolak.
   */
  const [photoIntake, setPhotoIntake] = useState({});
  /** Hasil /properti/final-check: { keputusan: { hasil, usulan, ... } }. */
  const [pemeriksaanProperti, setPemeriksaanProperti] = useState(null);
  /** Jawaban nasabah atas usulan koreksi: null | { diterima, alasanNasabah? }. */
  const [tanggapanUsulan, setTanggapanUsulan] = useState(null);
  /** Nasabah/petugas sudah menekan "Ajukan review petugas" pada hasil TERTAHAN. */
  const [reviewPropertiDiajukan, setReviewPropertiDiajukan] = useState(false);
  const finalCheckPropertiRef = useRef("");
  const [documentChecks] = useState({ ktp: createEmptyDocumentCheck("KTP") });
  const [evidence, setEvidence] = useState({ location: null, photos: { frontView: null, sideRightView: null, sideLeftView: null } });
  const resultsRef = useRef(null);
  const floorFieldRef = useRef(null);
  const previousFloorFieldVisibleRef = useRef(false);
  const propertyDataSignatureRef = useRef("");
  const effectivePropertyType = (form.occupancy && derivePropertyTypeFromOccupancy(form.occupancy, availablePropertyTypes)) || form.propertyType;
  const propertyDataSignature = useMemo(
    () => JSON.stringify({
      form,
      uwForm,
      objectRows,
      propertyCards,
      selectedGuarantees,
      floorCount,
      uploads,
    }),
    [floorCount, form, objectRows, propertyCards, selectedGuarantees, uploads, uwForm],
  );

  useEffect(() => {
    const previousSignature = propertyDataSignatureRef.current;
    if (propertyDataConfirmed && previousSignature && previousSignature !== propertyDataSignature) {
      setPropertyDataConfirmed(false);
    }
    propertyDataSignatureRef.current = propertyDataSignature;
  }, [propertyDataConfirmed, propertyDataSignature]);

  const showFloorInput = selectedGuarantees.earthquake && isFloorRelevant(effectivePropertyType, form.occupancy);
  const fraudAlerts = useMemo(() => summarizeFraudSignals({ documentChecks: [documentChecks.ktp], evidenceChecks: [evidence.location, evidence.photos.frontView, evidence.photos.sideRightView, evidence.photos.sideLeftView] }), [documentChecks, evidence]);
  const operatingVersion = operatingRecord?.version;
  const operatingOwner = operatingRecord?.owner;
  const operatingId = operatingRecord?.id;
  const operatingValidUntil = operatingRecord?.validUntil;
  const transactionAuthority = useMemo(
    () =>
      createTransactionAuthority({
        productCode: activeVariant.productCode,
        primaryValue: selectedCustomer?.name || form.identity || form.occupancy || effectivePropertyType,
        versionLabel: operatingVersion || (internalStep === 1 ? "Rev 1" : "Rev 2"),
        preparedBy: operatingOwner || sessionName || "Tim Jasindo",
        transactionId: operatingId,
        validUntil: operatingValidUntil || "",
      }),
    [activeVariant.productCode, effectivePropertyType, form.identity, form.occupancy, internalStep, operatingId, operatingOwner, operatingValidUntil, operatingVersion, selectedCustomer?.name, sessionName],
  );
  useEffect(() => {
    if (!fraudAlerts.length) return;
    onOperatingSignal({
      status: "Pending Review Internal",
      reason: fraudAlerts[0],
      notes: "Transaksi perlu review internal berdasarkan hasil verifikasi dokumen atau evidence.",
      flags: fraudAlerts,
    });
  }, [fraudAlerts, onOperatingSignal]);
  useEffect(() => {
    onOperatingSignal({ authority: transactionAuthority });
  }, [onOperatingSignal, transactionAuthority]);
  useEffect(() => {
    if (form.occupancy && !availableOccupancyOptions.includes(form.occupancy)) {
      setForm((prev) => ({ ...prev, occupancy: "", propertyType: "" }));
      return;
    }
    if (form.occupancy) {
      const derivedPropertyType = derivePropertyTypeFromOccupancy(form.occupancy, availablePropertyTypes);
      if (derivedPropertyType && form.propertyType !== derivedPropertyType) {
        setForm((prev) => ({ ...prev, propertyType: derivedPropertyType }));
      }
    }
  }, [availableOccupancyOptions, availablePropertyTypes, form.occupancy, form.propertyType]);
  useEffect(() => {
    if (selectedCustomer) {
      setForm((prev) => ({
        ...prev,
        customerType: selectedCustomer.type,
        phone: selectedCustomer.phone || prev.phone,
        email: selectedCustomer.email || prev.email,
      }));
    }
  }, [selectedCustomer]);
  useEffect(() => {
    if (uwForm.sameAsInsured) {
      const insuredName = selectedCustomer ? selectedCustomer.name : form.identity;
      setUwForm((prev) => ({ ...prev, picName: insuredName }));
    }
  }, [uwForm.sameAsInsured, form.identity, selectedCustomer]);
  useEffect(() => {
    if (!showIndicationModal) setShareFeedback("");
  }, [showIndicationModal]);
  useEffect(() => {
    const { view, viewer, referral, sender, customer, offer } = readShareContextFromUrl();
    const isSharedOfferView = view === "offer-indicative" || view === "offer-final" || view === "external-underwriting" || view === "payment";
    if (isSharedOfferView) {
      setExternalView(view);
    }
    if (viewer === "internal" || viewer === "customer") {
      setExternalViewerMode(viewer);
    }
    setSharedReferralCode(referral);
    setSharedSenderName(sender);
    setSharedCustomerName(customer);
    setSharedOfferSnapshot(offer);
  }, []);
  useEffect(() => {
    if (!sharedOfferSnapshot) return;
    setSelectedCustomer(null);
    setForm((prev) => ({
      ...prev,
      identity: sharedOfferSnapshot.identity || prev.identity,
      customerType: sharedOfferSnapshot.customerType || prev.customerType,
      phone: sharedOfferSnapshot.phone || prev.phone,
      email: sharedOfferSnapshot.email || prev.email,
      propertyType: sharedOfferSnapshot.propertyType || prev.propertyType,
      occupancy: sharedOfferSnapshot.occupancy || prev.occupancy,
      constructionClass: sharedOfferSnapshot.constructionClass || prev.constructionClass,
      wallMaterial: sharedOfferSnapshot.wallMaterial || prev.wallMaterial,
      structureMaterial: sharedOfferSnapshot.structureMaterial || prev.structureMaterial,
      roofMaterial: sharedOfferSnapshot.roofMaterial || prev.roofMaterial,
      flammableMaterial: sharedOfferSnapshot.flammableMaterial || prev.flammableMaterial,
      locationSearch: sharedOfferSnapshot.locationSearch || prev.locationSearch,
    }));
    if (Array.isArray(sharedOfferSnapshot.objectRows) && sharedOfferSnapshot.objectRows.length) {
      setObjectRows(sharedOfferSnapshot.objectRows);
    }
    if (sharedOfferSnapshot.selectedGuarantees) {
      setSelectedGuarantees((prev) => ({ ...prev, ...sharedOfferSnapshot.selectedGuarantees }));
    }
    if (sharedOfferSnapshot.floorCount) {
      setFloorCount(String(sharedOfferSnapshot.floorCount));
    }
  }, [sharedOfferSnapshot]);
  useEffect(() => {
    if (!sharedOfferSnapshot || externalView) return;
    const { view } = readShareContextFromUrl();
    const fallbackView = view === "offer-final" || view === "external-underwriting" || view === "payment"
      ? view
      : "offer-indicative";
    setExternalView(fallbackView);
  }, [externalView, sharedOfferSnapshot]);
  useEffect(() => {
    const shouldShowFloorField = selectedGuarantees.earthquake && showFloorInput && (quoted || externalView === "offer-indicative" || externalView === "offer-final");
    if (shouldShowFloorField) {
      setExpandedRows((prev) => (prev.earthquake ? prev : { ...prev, earthquake: true }));
    }
  }, [selectedGuarantees.earthquake, showFloorInput, quoted, externalView]);
  useEffect(() => {
    const shouldShowFloorField = selectedGuarantees.earthquake && showFloorInput && (quoted || externalView === "offer-indicative" || externalView === "offer-final");
    if (shouldShowFloorField && !previousFloorFieldVisibleRef.current) {
      const timer = window.setTimeout(() => {
        if (floorFieldRef.current) floorFieldRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 180);
      previousFloorFieldVisibleRef.current = true;
      return () => window.clearTimeout(timer);
    }
    if (!shouldShowFloorField) previousFloorFieldVisibleRef.current = false;
  }, [selectedGuarantees.earthquake, showFloorInput, quoted, externalView, form.occupancy]);

  const setField = (key, value) =>
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "occupancy") {
        next.propertyType = derivePropertyTypeFromOccupancy(value, availablePropertyTypes);
      }
      if (["wallMaterial", "structureMaterial", "roofMaterial", "flammableMaterial"].includes(key)) {
        next.constructionClass = deriveConstructionClass(next);
      }
      return next;
    });
  const setUwField = (key, value) => setUwForm((prev) => ({ ...prev, [key]: value }));
  const syncPropertyCards = (nextProperties) => {
    setPropertyCards(nextProperties);
    setObjectRows(flattenPropertyObjectRows(nextProperties));
    const firstProperty = nextProperties[0];
    if (firstProperty) {
      setForm((prev) => ({
        ...prev,
        propertyType: firstProperty.propertyType,
        occupancy: firstProperty.occupancy,
        locationSearch: firstProperty.locationSearch,
        constructionClass: firstProperty.constructionClass,
        wallMaterial: firstProperty.wallMaterial,
        structureMaterial: firstProperty.structureMaterial,
        roofMaterial: firstProperty.roofMaterial,
        flammableMaterial: firstProperty.flammableMaterial,
      }));
    }
  };
  const updatePropertyCard = (propertyId, patch) => {
    const nextProperties = propertyCards.map((property) => {
      if (property.id !== propertyId) return property;
      const nextProperty = { ...property, ...patch };
      if (["wallMaterial", "structureMaterial", "roofMaterial", "flammableMaterial"].some((key) => Object.prototype.hasOwnProperty.call(patch, key))) {
        nextProperty.constructionClass = deriveConstructionClass(nextProperty);
      }
      return nextProperty;
    });
    syncPropertyCards(nextProperties);
  };
  const togglePropertyCard = (propertyId) => {
    syncPropertyCards(propertyCards.map((property) => (property.id === propertyId ? { ...property, detailsOpen: !property.detailsOpen } : property)));
  };
  const pickPropertyMapLocation = (propertyId) => {
    updatePropertyCard(propertyId, { locationSearch: SIMULATED_MAP_LOCATION });
  };
  const addPropertyCard = () => {
    const nextProperty = createPropertyCardDraft(propertyCards.length, { detailsOpen: true });
    syncPropertyCards(propertyCards.map((property) => ({ ...property, detailsOpen: false })).concat(nextProperty));
  };
  const removePropertyCard = (propertyId) => {
    if (propertyCards.length === 1) return;
    const nextProperties = propertyCards
      .filter((property) => property.id !== propertyId)
      .map((property, index) => ({ ...property, title: `Properti ${index + 1}`, detailsOpen: index === 0 ? true : property.detailsOpen }));
    syncPropertyCards(nextProperties);
  };
  const addPropertyObjectRow = (propertyId) => {
    const nextProperties = propertyCards.map((property) => {
      if (property.id !== propertyId) return property;
      const rows = property.objectRows || [];
      let nextIndex = rows.length + 1;
      while (rows.some((row) => row.id === `${property.id}-obj-${nextIndex}`)) nextIndex += 1;
      return { ...property, objectRows: rows.concat(createObjectRowDraft(nextIndex, `${property.id}-obj`)) };
    });
    syncPropertyCards(nextProperties);
  };
  const updatePropertyObjectRow = (propertyId, rowId, patch) => {
    const nextProperties = propertyCards.map((property) =>
      property.id === propertyId ? { ...property, objectRows: (property.objectRows || []).map((row) => (row.id === rowId ? { ...row, ...patch } : row)) } : property
    );
    syncPropertyCards(nextProperties);
  };
  const removePropertyObjectRow = (propertyId, rowId) => {
    const nextProperties = propertyCards.map((property) => {
      if (property.id !== propertyId) return property;
      const rows = property.objectRows || [];
      return { ...property, objectRows: rows.length === 1 ? rows : rows.filter((row) => row.id !== rowId) };
    });
    syncPropertyCards(nextProperties);
  };
  const updateObjectRow = (id, patch) => setObjectRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const addObjectRow = () =>
    setObjectRows((prev) => {
      const existingIds = prev
        .map((row) => Number(String(row.id || "").replace("obj-", "")))
        .filter(Number.isFinite);
      const nextId = Math.max(nextObjectRowIdRef.current, existingIds.length ? Math.max(...existingIds) + 1 : 1);
      nextObjectRowIdRef.current = nextId + 1;
      return prev.concat({ id: `obj-${nextId}`, type: "", amount: "", note: "" });
    });
  const removeObjectRow = (id) => setObjectRows((prev) => (prev.length === 1 ? prev : prev.filter((row) => row.id !== id)));
  const totalValue = useMemo(() => objectRows.reduce((sum, row) => sum + parseNumber(row.amount), 0), [objectRows]);
  const hasQuoteBasis = Boolean(form.occupancy) && Boolean(form.constructionClass) && totalValue > 0;
  const basePremiumNumber = hasQuoteBasis ? hitungPremiDasar(totalValue, effectivePropertyType) : 0;
  const stampDutyNumber = hasQuoteBasis ? 10000 + (selectedGuarantees.earthquake ? 10000 : 0) : 0;
  const guaranteeBreakdown = activeGuarantees.filter((item) => selectedGuarantees[item.key]).map((item) => ({ ...item, premium: Math.round(totalValue * item.rate) }));
  const additionalPremiumNumber = guaranteeBreakdown.reduce((sum, item) => sum + item.premium, 0);
  const estimatedTotalNumber = hasQuoteBasis ? basePremiumNumber + additionalPremiumNumber + stampDutyNumber : 0;

  /* ------------------------------------------------------------------------------------
   * VERIFIKASI OKUPASI DARI FOTO (Langkah 2).
   *
   * Yang diperiksa: apakah foto memperlihatkan peruntukan yang SAMA dengan yang diisi di
   * Langkah 1 — "rumah memang benar rumah, jangan sampai rumah tapi ada jualan di depannya
   * tetap dianggap rumah".
   *
   * Okupasi ditanya di Langkah 1 dan preminya SUDAH dihitung sebelum foto masuk. Karena itu
   * ketidakcocokan tidak cukup ditahan: angka yang sudah dilihat nasabah jadi salah, dan dia
   * tidak tahu harus berbuat apa. Mesin mengembalikan TIGA keadaan, dan tampilannya mengikuti:
   *   LOLOS           lanjut biasa
   *   USULAN_KOREKSI  tawarkan okupasi yang benar BESERTA premi barunya
   *   TERTAHAN        ajukan review petugas
   *
   * SENGAJA TIDAK memberi tahu nasabah di muka bahwa jualan di depan rumah ikut diperiksa —
   * kalau diberitahu sebelum memotret, orang akan memotret dari sudut yang menyembunyikannya.
   * ------------------------------------------------------------------------------------ */

  /** Premi dasar seandainya okupasinya diganti — dipakai kartu usulan koreksi. */
  const premiUntukOkupasi = (okupasi) => {
    const jenis = derivePropertyTypeFromOccupancy(okupasi, availablePropertyTypes) || effectivePropertyType;
    return hitungPremiDasar(totalValue, jenis);
  };

  /**
   * Jalankan pemeriksaan satu foto properti.
   *
   * Menunggu HANYA pemeriksaan lokal (gerbang + papan nama), lalu mengembalikan kendali supaya
   * nasabah bisa langsung memotret slot berikutnya. Pengamatan VLM menyusul di latar belakang.
   */
  const prosesFotoProperti = async (slotKey, imageBase64) => {
    // Mengganti atau menghapus foto berarti seluruh kesimpulan lama tidak berlaku lagi —
    // termasuk jawaban nasabah atas usulan koreksi. Tanpa ini, memotret ulang tidak akan pernah
    // mengubah kesimpulan, dan pengajuan yang tertahan tidak bisa diperbaiki sendiri oleh
    // nasabah — hanya lewat review petugas.
    setPemeriksaanProperti(null);
    setTanggapanUsulan(null);
    setReviewPropertiDiajukan(false);
    if (!imageBase64) {
      setPhotoIntake((prev) => {
        const next = { ...prev };
        delete next[slotKey];
        return next;
      });
      return;
    }
    setPhotoIntake((prev) => ({ ...prev, [slotKey]: { status: "checking", label: "Menyiapkan…" } }));

    if (!(await bridgeHealth())) {
      setPhotoIntake((prev) => ({ ...prev, [slotKey]: { status: "no-engine" } }));
      return;
    }
    try {
      const hasil = await intakeFotoProperti(
        imageBase64,
        slotKey,
        (_stage, label) => setPhotoIntake((prev) => ({
          ...prev,
          // Progres yang datang SETELAH pemeriksaan lokal selesai hanya boleh mengganti label,
          // jangan menurunkan "analyzing" kembali ke "checking".
          [slotKey]: { ...prev[slotKey], status: prev[slotKey]?.status === "analyzing" ? "analyzing" : "checking", label },
        })),
        (local) => setPhotoIntake((prev) => ({
          ...prev,
          [slotKey]: { ...prev[slotKey], ...local, status: "analyzing", label: "Mengamati bangunan…" },
        })),
      );
      if (!hasil?.accepted) {
        setPhotoIntake((prev) => ({ ...prev, [slotKey]: { status: "rejected", reason: hasil?.reason || "Foto ditolak." } }));
        return;
      }
      setPhotoIntake((prev) => ({
        ...prev,
        [slotKey]: {
          status: "done",
          // `versi` = penanda bahwa ISI slot ini berganti. Kunci pemeriksaan akhir hanya memuat
          // nama slot, jadi tanpa penanda ini mengganti foto di slot yang sama tidak memicu
          // pemeriksaan ulang.
          versi: Date.now(),
          pengamatan: hasil.pengamatan || null,
          papanNamaLokal: hasil.papanNamaLokal || null,
          gerbang: hasil.gerbang || null,
          analisaAwan: hasil.analisaAwan || null,
        },
      }));
    } catch (error) {
      setPhotoIntake((prev) => ({ ...prev, [slotKey]: { status: "error", reason: String(error?.message || error) } }));
    }
  };

  const fotoPropertiSiap = SLOT_FOTO_PROPERTI.every((key) => photoIntake[key]?.status === "done");
  /** Mesin tidak aktif pada salah satu slot -> verifikasi okupasi memang tidak berjalan. */
  const mesinPropertiMati = SLOT_FOTO_PROPERTI.some((key) => photoIntake[key]?.status === "no-engine");

  useEffect(() => {
    if (!fotoPropertiSiap || !form.occupancy) return;
    // Kunci memuat versi tiap foto DAN okupasi formulir: membetulkan okupasi harus memicu
    // penilaian ulang, kalau tidak kesimpulan lama bertahan padahal datanya sudah berubah.
    const kunci = [
      SLOT_FOTO_PROPERTI.map((k) => `${k}:${photoIntake[k]?.versi ?? 0}`).join("|"),
      form.occupancy,
      tanggapanUsulan ? JSON.stringify(tanggapanUsulan) : "",
    ].join("~");
    if (finalCheckPropertiRef.current === kunci) return;
    finalCheckPropertiRef.current = kunci;

    const photos = SLOT_FOTO_PROPERTI.map((k) => ({
      slot: k,
      pengamatan: photoIntake[k]?.pengamatan || null,
      papanNamaLokal: photoIntake[k]?.papanNamaLokal || null,
    }));
    setPemeriksaanProperti({ loading: true });
    finalCheckProperti(photos, form.occupancy, tanggapanUsulan)
      .then((hasil) => setPemeriksaanProperti(hasil))
      .catch((error) => setPemeriksaanProperti({ error: String(error?.message || error) }));
  }, [fotoPropertiSiap, photoIntake, form.occupancy, tanggapanUsulan]);

  const keputusanProperti = pemeriksaanProperti?.keputusan || null;
  /** Nasabah menerima usulan: okupasi dibetulkan, premi dihitung ulang, lalu diperiksa lagi. */
  const terimaUsulanOkupasi = (okupasiBaru) => {
    if (!okupasiBaru) return;
    const kartuPertama = propertyCards[0];
    if (kartuPertama) {
      updatePropertyCard(kartuPertama.id, {
        occupancy: okupasiBaru,
        propertyType: derivePropertyTypeFromOccupancy(okupasiBaru, availablePropertyTypes),
      });
    } else {
      setField("occupancy", okupasiBaru);
    }
    // Sengaja dikosongkan, bukan diisi {diterima:true}: okupasi formulir yang baru sudah
    // menjadi jawabannya, dan pemeriksaan ulang normalnya langsung LOLOS.
    setTanggapanUsulan(null);
  };
  /** Nasabah menegaskan datanya sudah benar -> TERTAHAN & diteruskan ke review petugas. */
  const tolakUsulanOkupasi = (alasanNasabah) => {
    setTanggapanUsulan({ diterima: false, alasanNasabah: String(alasanNasabah || "").trim() || null });
  };

  const customerName = selectedCustomer ? selectedCustomer.name : form.identity;
  const effectiveCustomerName = customerName || sharedCustomerName;
  // constructionInfo tingkat-halaman dihapus: keterangan kelas konstruksi sekarang dihitung
  // PER KARTU PROPERTI di dalam PropertyCardsEditor, bukan sekali dari form.constructionClass
  // (yang hanya berisi properti pertama).
  const currentExternalTarget = "offer-indicative";
  const isSharedOfferUrl = Boolean(readShareContextFromUrl().view);
  const requiresSharedOfferDataConfirmation = Boolean(sharedOfferSnapshot);
  const allowCustomerLookup = isInternalMode;
  const referralCode = createReferralCode(sessionName, transactionAuthority.transactionId);
  const shareSnapshot = encodeShareSnapshot({
    identity: customerName,
    customerType: form.customerType,
    phone: form.phone,
    email: form.email,
    propertyType: effectivePropertyType,
    occupancy: form.occupancy,
    constructionClass: form.constructionClass,
    wallMaterial: form.wallMaterial,
    structureMaterial: form.structureMaterial,
    roofMaterial: form.roofMaterial,
    flammableMaterial: form.flammableMaterial,
    locationSearch: form.locationSearch,
    objectRows,
    selectedGuarantees,
    floorCount,
  });
  const externalJourneyKey = activeVariant.key === "property-all-risk" ? "property-all-risk-external" : "property-external";
  const shareUrl = getShareUrl(currentExternalTarget, {
    journey: externalJourneyKey,
    role: "guest",
    viewer: "customer",
    referral: referralCode,
    sender: sessionName,
    customer: customerName,
    offer: shareSnapshot,
  });
  const effectiveReferralCode = sharedReferralCode || referralCode;
  const effectiveSenderName = sharedSenderName || sessionName;
  /*
    Identitas calon pemegang polis (nama/tipe nasabah/HP/email) dipindah ke LANGKAH 2 pada alur
    nasabah — sama seperti yang sudah dilakukan di alur kendaraan. Langkah 1 dikembalikan ke
    desain awalnya: hanya informasi MINIMUM yang dibutuhkan untuk menghitung premi, sehingga
    nasabah bisa melihat indikasi harga dulu sebelum menyerahkan data dirinya.

    Dua pengecualian sengaja tetap menampilkannya di langkah 1:
    - INTERNAL: petugas memulai dari pencarian/pemilihan nasabah, jadi identitas justru pintu masuknya.
    - penawaran kiriman (sharedOfferSnapshot): nasabah sedang MENINJAU data yang sudah disiapkan
      internal — data itu harus terlihat untuk diperiksa, bukan disembunyikan ke langkah berikutnya.
  */
  const movePolicyIdentityToStepTwo = !isInternalMode && !sharedOfferSnapshot;
  const hasValidStepOneIdentity = Boolean(form.identity.trim());
  const hasValidPhoneContact = Boolean(form.phone.trim()) && isValidPhone(form.phone);
  const hasValidEmailContact = Boolean(form.email.trim()) && isValidEmail(form.email);
  const phoneFieldError = form.phone.trim() && !hasValidPhoneContact ? "Nomor handphone harus 10-15 digit angka." : "";
  const emailFieldError = form.email.trim() && !hasValidEmailContact ? "Alamat email harus memakai format nama@domain." : "";
  const hasValidStepOneContact = hasValidPhoneContact && hasValidEmailContact;
  const propertyCardsAreValid = propertyCards.length > 0 && propertyCards.every((property) => {
    const rows = property.objectRows || [];
    return (
      Boolean(property.occupancy) &&
      Boolean(String(property.locationSearch || "").trim()) &&
      Boolean(property.constructionClass) &&
      rows.length > 0 &&
      rows.every((row) => String(row.type || "").trim() && parseNumber(row.amount) > 0)
    );
  });
  /*
    Validasi dibaca dari propertyCards untuk KEDUA mode — sejak petugas juga memakai editor
    kartu properti, memeriksa `form.*` (yang hanya berisi properti PERTAMA hasil sinkronisasi
    syncPropertyCards) akan meloloskan properti kedua yang datanya belum lengkap.
  */
  const hasValidStepOneOccupancy = propertyCards.every((property) => Boolean(property.occupancy));
  const hasValidStepOneLocation = propertyCards.every((property) => Boolean(String(property.locationSearch || "").trim()));
  const hasValidConstruction = propertyCards.every((property) => Boolean(property.constructionClass));
  const hasValidObjects = propertyCardsAreValid && totalValue > 0;
  const hasStockObject = objectRows.some((row) => row.type === "Stok");
  const hasRequiredFloorCount = !showFloorInput || Number(floorCount) > 0;
  // Identitas & kontak hanya menahan langkah 1 bila memang MASIH ada di langkah 1.
  const stepOneRequiresIdentity = !movePolicyIdentityToStepTwo;
  const canAdvanceInternalStepOne = (!stepOneRequiresIdentity || (hasValidStepOneIdentity && hasValidStepOneContact)) && hasValidStepOneOccupancy && hasValidStepOneLocation && hasValidConstruction && hasValidObjects && hasRequiredFloorCount;
  const hasValidUwIdentity = !uwForm.idNumber.trim() || isValidIdNumber(form.customerType, uwForm.idNumber);
  const hasValidPicName = form.customerType !== "Badan Usaha" || Boolean(uwForm.picName.trim());
  const hasValidStockType = !hasStockObject || Boolean(String(uwForm.stockType || "").trim());
  const hasValidUnderwriting = Boolean(uwForm.coverageStartDate) && hasValidFireProtection(uwForm) && Boolean(uwForm.claimHistory) && hasValidStockType;
  const hasCompleteUploads = hasRequiredUploads(uploads);
  /*
    Verifikasi okupasi ikut menahan langkah 2, tapi HANYA pada dua keadaan yang memang menuntut
    jawaban manusia:

    - USULAN_KOREKSI belum dijawab. Menahannya di sini adalah inti fiturnya: preminya sudah
      terlanjur dihitung dari okupasi Langkah 1, jadi melewatinya berarti melanjutkan dengan
      angka yang kemungkinan besar salah.
    - TERTAHAN dan review petugas belum diajukan.

    Yang TIDAK menahan: mesin mati, foto ditolak, pengamatan tidak terpasang, dan pemeriksaan
    yang masih berjalan. Semuanya adalah keadaan MESIN, bukan temuan pada pengajuan nasabah;
    menahannya berarti menghukum nasabah untuk pemasangan yang kebetulan tidak lengkap —
    kekeliruan yang sudah pernah terjadi di jalur kendaraan.
  */
  const okupasiPerluDijawab = keputusanProperti?.hasil === "USULAN_KOREKSI";
  const okupasiTertahan = keputusanProperti?.hasil === "TERTAHAN" && !reviewPropertiDiajukan;
  // Identitas hanya BERPINDAH, bukan hilang — begitu ada di langkah 2, langkah 2 yang wajib menahannya.
  const stepTwoIdentityComplete = !movePolicyIdentityToStepTwo || (hasValidStepOneIdentity && hasValidStepOneContact);
  const canAdvanceUnderwriting = hasValidUwIdentity && hasValidPicName && hasValidUnderwriting && hasCompleteUploads && stepTwoIdentityComplete && !okupasiPerluDijawab && !okupasiTertahan;
  const stepOnePendingItems = [];
  if (stepOneRequiresIdentity && !hasValidStepOneIdentity) stepOnePendingItems.push(isInternalMode ? "Isi nama calon pemegang polis atau pilih CIF." : "Isi nama calon pemegang polis.");
  if (!hasValidStepOneOccupancy) stepOnePendingItems.push("Pilih penggunaan properti yang diasuransikan.");
  if (!hasValidStepOneLocation) stepOnePendingItems.push("Isi lokasi properti atau gunakan tombol lokasi cepat.");
  if (!hasValidConstruction) stepOnePendingItems.push("Pilih kelas konstruksi.");
  if (!hasRequiredFloorCount) stepOnePendingItems.push("Lengkapi jumlah lantai pada perluasan Risiko Gempa Bumi.");
  const underwritingPendingItems = [];
  if (movePolicyIdentityToStepTwo) {
    if (!hasValidStepOneIdentity) underwritingPendingItems.push("Isi nama calon pemegang polis.");
    if (!hasValidPhoneContact) underwritingPendingItems.push("Lengkapi nomor handphone yang valid.");
    if (!hasValidEmailContact) underwritingPendingItems.push("Lengkapi alamat email yang valid.");
  }
  if (uwForm.idNumber.trim() && !hasValidUwIdentity) underwritingPendingItems.push(form.customerType === "Badan Usaha" ? "NPWP yang diisi minimal 15 digit." : "NIK yang diisi harus 16 digit.");
  if (!hasValidPicName) underwritingPendingItems.push("Lengkapi kontak di lokasi.");
  if (!hasValidUnderwriting) underwritingPendingItems.push("Lengkapi data tambahan yang wajib.");
  if (!hasValidStockType) underwritingPendingItems.push("Pilih jenis stok agar sistem bisa mengkategorikan stok mudah terbakar atau tidak mudah terbakar.");
  if (!hasCompleteUploads) underwritingPendingItems.push("Unggah tiga foto properti: depan, samping kanan, dan samping kiri.");
  if (okupasiPerluDijawab) underwritingPendingItems.push("Jawab pertanyaan penggunaan properti pada hasil pemeriksaan foto.");
  if (okupasiTertahan) underwritingPendingItems.push("Ajukan review petugas untuk hasil pemeriksaan foto.");
  const shouldShowQuotedPricing = quoted && hasQuoteBasis;
  const shouldShowSidebarPricing = (quoted || internalStep > 1 || externalView === "offer-indicative" || externalView === "offer-final" || externalView === "payment") && hasQuoteBasis;
  const showStepOneSummarySidebar = false;
  const pricingSummaryValue = shouldShowSidebarPricing ? "Rp " + formatRupiah(basePremiumNumber) : "-";
  const extensionPremiumSummaryValue = shouldShowSidebarPricing && additionalPremiumNumber > 0 ? "Rp " + formatRupiah(additionalPremiumNumber) : null;
  const stampDutySummaryValue = shouldShowSidebarPricing ? "Rp " + formatRupiah(stampDutyNumber) : "-";

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setShareFeedback("Link berhasil disalin.");
    } catch {
      setShareFeedback("Copy otomatis gagal. Silakan gunakan QR info atau salin tautan secara manual.");
    }
  };

  const guaranteeList = useMemo(() => {
    const items = [
      {
        title: activeVariant.primaryCoverageTitle,
        detail: activeVariant.primaryCoverageDescription,
        deductible: form.constructionClass === "Kelas 1" ? activeVariant.primaryCoverageDeductibleClassOne : activeVariant.primaryCoverageDeductibleOther,
      },
    ];
    guaranteeBreakdown.forEach((item) => items.push({ title: item.title, detail: item.detail, deductible: item.key === "earthquake" ? "2,5% dari Rp " + formatRupiah(totalValue) : item.deductible }));
    return items;
  }, [activeVariant, guaranteeBreakdown, form.constructionClass, totalValue]);

  const fillStepOneDemoData = () => {
    const demoCustomer = MOCK_CIF[0];
    const demoAddress = "Jl. Sudirman Kav. 44, Jakarta Selatan";
    const propertyFixtures = [
      {
        occupancy: "Hunian",
        locationSearch: "Jl. Sudirman Kav. 44, Jakarta Selatan",
        wallMaterial: WALL_MATERIAL_OPTIONS[0],
        structureMaterial: STRUCTURE_MATERIAL_OPTIONS[0],
        roofMaterial: ROOF_MATERIAL_OPTIONS[0],
        flammableMaterial: FLAMMABLE_MATERIAL_OPTIONS[0],
        objectRows: [
          { type: "Bangunan", amount: "350000000", note: "Rumah tinggal 2 lantai dengan renovasi ringan" },
        ],
      },
      {
        occupancy: "Kantor",
        locationSearch: "Jl. HR Rasuna Said Kav. C-17, Jakarta Selatan",
        wallMaterial: WALL_MATERIAL_OPTIONS[0],
        structureMaterial: STRUCTURE_MATERIAL_OPTIONS[0],
        roofMaterial: ROOF_MATERIAL_OPTIONS[0],
        flammableMaterial: FLAMMABLE_MATERIAL_OPTIONS[0],
        objectRows: [
          { type: "Bangunan", amount: "500000000", note: "Ruko 3 lantai untuk operasional kantor" },
          { type: "Inventaris / Isi", amount: "120000000", note: "Meja kerja, kursi, komputer, dan AC" },
        ],
      },
      {
        occupancy: "Warung / Kelontong",
        locationSearch: "Jl. Boulevard Raya Blok A3, Kelapa Gading",
        wallMaterial: WALL_MATERIAL_OPTIONS[0],
        structureMaterial: STRUCTURE_MATERIAL_OPTIONS[0],
        roofMaterial: ROOF_MATERIAL_OPTIONS[0],
        flammableMaterial: FLAMMABLE_MATERIAL_OPTIONS[0],
        objectRows: [
          { type: "Bangunan", amount: "275000000", note: "Ruko 2 lantai untuk warung dan tempat tinggal" },
          { type: "Stok", amount: "85000000", note: "Stok barang dagangan sembako" },
        ],
      },
    ];

    setInternalStep(1);
    setExternalView("");

    /*
      Identitas calon pemegang polis hanya diisi bila ia MEMANG ada di langkah 1.

      Pada alur nasabah, keempat kolom ini (nama, tipe nasabah, nomor HP, email) dipindah ke
      LANGKAH 2 — lihat `movePolicyIdentityToStepTwo`. Dulu fungsi ini mengisinya tanpa syarat,
      sehingga menekan "Simulasi" di langkah 1 ikut mengisi kolom-kolom di langkah 2 yang belum
      dibuka sama sekali. Tombol contoh data seharusnya hanya menyentuh halaman yang sedang
      dilihat; kalau tidak, tidak ada lagi cara menguji langkah 2 dalam keadaan kosong.
    */
    if (!movePolicyIdentityToStepTwo) {
      setSelectedCustomer(demoCustomer);
      setField("identity", `${demoCustomer.name} - ${demoCustomer.cif}`);
      setField("phone", demoCustomer.phone);
      setField("email", demoCustomer.email);
      setField("customerType", demoCustomer.type);
    }

    if (!isInternalMode) {
      const nextProperties = propertyCards.map((property, index) => {
        const fixture = propertyFixtures[index] || propertyFixtures[propertyFixtures.length - 1];
        const objectRows = fixture.objectRows.map((row, rowIndex) => ({
          id: `${property.id}-obj-${rowIndex + 1}`,
          type: row.type,
          amount: row.amount,
          note: row.note,
        }));
        const nextProperty = {
          ...property,
          detailsOpen: index === 0,
          occupancy: fixture.occupancy,
          propertyType: derivePropertyTypeFromOccupancy(fixture.occupancy),
          locationSearch: fixture.locationSearch,
          wallMaterial: fixture.wallMaterial,
          structureMaterial: fixture.structureMaterial,
          roofMaterial: fixture.roofMaterial,
          flammableMaterial: fixture.flammableMaterial,
          objectRows,
        };
        nextProperty.constructionClass = deriveConstructionClass(nextProperty);
        return nextProperty;
      });
      syncPropertyCards(nextProperties);
    } else {
      setField("occupancy", "Hunian");
      setField("wallMaterial", WALL_MATERIAL_OPTIONS[0]);
      setField("structureMaterial", STRUCTURE_MATERIAL_OPTIONS[0]);
      setField("roofMaterial", ROOF_MATERIAL_OPTIONS[0]);
      setField("flammableMaterial", FLAMMABLE_MATERIAL_OPTIONS[0]);
      setField("constructionClass", "Kelas 1");
      setField("locationSearch", demoAddress);
      setObjectRows([
        {
          id: "obj-1",
          type: "Bangunan",
          amount: "350000000",
          note: "Rumah tinggal 2 lantai dengan renovasi ringan",
        },
      ]);
    }

    setEvidence((prev) => ({ ...prev, location: createLocationEvidence({ declaredAddress: demoAddress, source: "demo" }) }));
    setSelectedGuarantees({
      riot: false,
      flood: false,
      tsfwd: false,
      earthquake: false,
    });
    setExpandedRows((prev) => ({ ...prev, fire: false, riot: false, flood: false, tsfwd: false, earthquake: false }));
    setFloorCount("");
  };

  const fillStepTwoDemoData = () => {
    const demoCustomer = MOCK_CIF[0];
    const selectedCoverageDate = formatDateInput(new Date());
    const demoAddress = "Jl. Sudirman Kav. 44, Jakarta Selatan";
    const declarationTime = formatDateInput(new Date());

    // Sisi lain dari pemisahan di `fillStepOneDemoData`: bila identitas memang berada di
    // langkah 2, tombol contoh data langkah 2-lah yang harus mengisinya. Tanpa ini, alur
    // nasabah kehilangan cara mengisi nama/HP/email dengan cepat, padahal ketiganya wajib.
    if (movePolicyIdentityToStepTwo) {
      setSelectedCustomer(demoCustomer);
      setField("identity", `${demoCustomer.name} - ${demoCustomer.cif}`);
      setField("phone", demoCustomer.phone);
      setField("email", demoCustomer.email);
      setField("customerType", demoCustomer.type);
    }

    setUwForm({
      idNumber: "3173010101010001",
      insuredAddress: demoAddress,
      sameAsInsured: true,
      picName: demoCustomer.name,
      coverageStartDate: selectedCoverageDate,
      fireProtection: "APAR + Hydrant",
      fireProtectionChoice: "Ada",
      fireProtectionItems: ["APAR", "Hydrant"],
      claimHistory: "Tidak Ada",
      stockType: "",
      surroundingRisk: "",
      additionalNotes: "Isi otomatis prototype untuk verifikasi proses.",
    });
    setUploads({
      frontView: "data:demo/photo-front",
      sideRightView: "data:demo/photo-right",
      sideLeftView: "data:demo/photo-left",
    });
    setEvidence({
      location: createLocationEvidence({ declaredAddress: demoAddress, source: "demo" }),
      photos: {
        frontView: createPhotoEvidence({ label: "Foto Tampak Depan", declaredAddress: demoAddress, declarationTime }),
        sideRightView: createPhotoEvidence({ label: "Foto Samping Kanan", declaredAddress: demoAddress, declarationTime }),
        sideLeftView: createPhotoEvidence({ label: "Foto Samping Kiri", declaredAddress: demoAddress, declarationTime }),
      },
    });
  };

  const fillDemoForCurrentStep = () => {
    if (internalStep === 1) {
      fillStepOneDemoData();
      return;
    }
    fillStepTwoDemoData();
  };
  const handleNavigateProducts = () => {
    if (embedded && onExit) {
      onExit();
      return;
    }
    setExternalView("");
  };
  if (externalView === "offer-indicative") {
    return (
      <>
        <RejectModal open={showRejectModal} onClose={() => setShowRejectModal(false)} reason={rejectReason} setReason={setRejectReason} customReason={rejectCustomReason} setCustomReason={setRejectCustomReason} onSubmit={() => { const finalReason = rejectReason === "Alasan lainnya" ? rejectCustomReason.trim() : rejectReason; setRejectionStatus("Alasan penolakan tersimpan: " + finalReason + ". Ini masih simulasi untuk handoff ke tim IT."); setShowRejectModal(false); }} />
        <ExternalProposalPage
          mode="indicative"
          customerName={effectiveCustomerName || uwForm.picName}
          customerType={form.customerType}
          form={form}
          setFormField={setField}
          uwForm={uwForm}
          uploads={uploads}
          propertyType={effectivePropertyType}
          occupancy={form.occupancy}
          setOccupancy={(value) => setField("occupancy", value)}
          occupancyOptions={availableOccupancyOptions}
          objectRows={objectRows}
          updateObjectRow={updateObjectRow}
          addObjectRow={addObjectRow}
          removeObjectRow={removeObjectRow}
          totalValue={totalValue}
          estimatedTotal={estimatedTotalNumber}
          basePremium={basePremiumNumber}
          extensionPremium={additionalPremiumNumber}
          stampDuty={stampDutyNumber}
          guarantees={guaranteeList}
          selectedGuarantees={selectedGuarantees}
          setSelectedGuarantees={setSelectedGuarantees}
          expandedRows={expandedRows}
          setExpandedRows={setExpandedRows}
          constructionClass={form.constructionClass}
          floorCount={floorCount}
          setFloorCount={setFloorCount}
          canProceed={hasRequiredFloorCount}
          blockingMessage={!hasRequiredFloorCount ? "Isi jumlah lantai jika Anda memilih perlindungan gempa bumi untuk bangunan bertingkat." : ""}
          showFloorInput={showFloorInput}
          floorFieldRef={floorFieldRef}
          onEditObject={() => {}}
          onEditInsured={() => {
            pushFlowState({ step: 2, view: "external-underwriting" });
            setExternalView("external-underwriting");
          }}
          onBack={() => {
            if (isSharedOfferUrl) {
              setExternalView("offer-indicative");
              window.scrollTo({ top: 0, behavior: "smooth" });
              return;
            }
            if (embedded && entryMode === "external") {
              if (onExit) onExit();
              return;
            }
            setExternalView("");
          }}
          backLabel="Kembali ke Penawaran"
          showBackButton={!isSharedOfferUrl}
          onPrimary={() => {
            pushFlowState({ step: 2, view: "external-underwriting" });
            setExternalView("external-underwriting");
          }}
          onSecondary={() => setHelpRequestSent(true)}
          onReject={() => setShowRejectModal(true)}
          helpRequestSent={helpRequestSent}
          preparedBy={sessionName}
          operatingRecord={operatingRecord}
          transactionAuthority={transactionAuthority}
          productConfig={activeVariant}
          extensionOptions={activeGuarantees}
          viewerMode={externalViewerMode}
          referralCode={effectiveReferralCode}
          senderName={effectiveSenderName}
          onViewerModeChange={(mode) => {
            setExternalViewerMode(mode);
            replaceViewerModeInUrl(mode);
          }}
          onNavigateProducts={handleNavigateProducts}
          onSimulate={fillDemoForCurrentStep}
        />
      </>
    );
  }

  if (externalView === "offer-final") {
    return (
      <>
        <RejectModal open={showRejectModal} onClose={() => setShowRejectModal(false)} reason={rejectReason} setReason={setRejectReason} customReason={rejectCustomReason} setCustomReason={setRejectCustomReason} onSubmit={() => { const finalReason = rejectReason === "Alasan lainnya" ? rejectCustomReason.trim() : rejectReason; setRejectionStatus("Alasan penolakan tersimpan: " + finalReason + ". Ini masih simulasi untuk handoff ke tim IT."); setShowRejectModal(false); }} />
        <ExternalProposalPage
          mode="final"
          customerName={effectiveCustomerName || uwForm.picName}
          customerType={form.customerType}
          form={form}
          setFormField={setField}
          uwForm={uwForm}
          uploads={uploads}
          propertyType={effectivePropertyType}
          occupancy={form.occupancy}
          setOccupancy={(value) => setField("occupancy", value)}
          occupancyOptions={availableOccupancyOptions}
          objectRows={objectRows}
          updateObjectRow={updateObjectRow}
          addObjectRow={addObjectRow}
          removeObjectRow={removeObjectRow}
          totalValue={totalValue}
          estimatedTotal={estimatedTotalNumber}
          basePremium={basePremiumNumber}
          extensionPremium={additionalPremiumNumber}
          stampDuty={stampDutyNumber}
          guarantees={guaranteeList}
          selectedGuarantees={selectedGuarantees}
          setSelectedGuarantees={setSelectedGuarantees}
          expandedRows={expandedRows}
          setExpandedRows={setExpandedRows}
          constructionClass={form.constructionClass}
          floorCount={floorCount}
          setFloorCount={setFloorCount}
          canProceed={hasRequiredFloorCount}
          blockingMessage={!hasRequiredFloorCount ? "Isi jumlah lantai jika Anda memilih perlindungan gempa bumi untuk bangunan bertingkat." : ""}
          showFloorInput={showFloorInput}
          floorFieldRef={floorFieldRef}
          onEditObject={() => {
            pushFlowState({ step: 1, view: "offer-indicative" });
            setExternalView("offer-indicative");
          }}
          onEditInsured={() => {
            pushFlowState({ step: 2, view: "external-underwriting" });
            setExternalView("external-underwriting");
          }}
          onBack={() => {
            if (isSharedOfferUrl) {
              setExternalView("offer-indicative");
              window.scrollTo({ top: 0, behavior: "smooth" });
              return;
            }
            if (embedded && entryMode === "external") {
              if (onExit) onExit();
              return;
            }
            setExternalView("");
          }}
          backLabel={isSharedOfferUrl ? "Kembali ke Penawaran" : "Kembali"}
          onPrimary={() => {
            pushFlowState({ step: 2, view: "external-underwriting" });
            setExternalView("external-underwriting");
          }}
          onSecondary={() => {
            pushFlowState({ step: 1, view: "offer-indicative" });
            setExternalView("offer-indicative");
          }}
          onReject={() => setShowRejectModal(true)}
          helpRequestSent={helpRequestSent}
          preparedBy={sessionName}
          operatingRecord={operatingRecord}
          transactionAuthority={transactionAuthority}
          productConfig={activeVariant}
          extensionOptions={activeGuarantees}
          viewerMode={externalViewerMode}
          referralCode={effectiveReferralCode}
          senderName={effectiveSenderName}
          onViewerModeChange={(mode) => {
            setExternalViewerMode(mode);
            replaceViewerModeInUrl(mode);
          }}
          onNavigateProducts={handleNavigateProducts}
          onSimulate={fillDemoForCurrentStep}
        />
      </>
    );
  }

  if (externalView === "payment") {
    return (
      <>
        <ConsentModal
          agreed={policyConsentApproved}
          open={showConsentModal}
          onClose={() => setShowConsentModal(false)}
          onAgree={() => {
            setShowConsentModal(false);
            setPolicyConsentApproved(true);
          }}
        />
        <ExternalPaymentPage
          productTitle={activeVariant.title}
          customerName={effectiveCustomerName || uwForm.picName}
          form={form}
          uwForm={uwForm}
          occupancy={form.occupancy}
          objectRows={objectRows}
          selectedGuarantees={selectedGuarantees}
          extensionOptions={activeGuarantees}
          totalValue={totalValue}
          estimatedTotal={estimatedTotalNumber}
          basePremium={basePremiumNumber}
          extensionPremium={additionalPremiumNumber}
          stampDuty={stampDutyNumber}
          promoCode={promoCode}
          onPromoCodeChange={setPromoCode}
          paymentMethod={paymentMethod}
          onSelectMethod={(value) => {
            setPaymentMethod(value);
            setPaymentStatus("");
          }}
          onBack={() => goBackInHistory(() => setExternalView("external-underwriting"))}
          onEditExtensions={() => {
            setPaymentStatus("");
            setExternalView(sharedOfferSnapshot ? "offer-indicative" : "");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          dataConfirmed={propertyDataConfirmed}
          requiresDataConfirmation={requiresSharedOfferDataConfirmation}
          onConfirmData={() => setPropertyDataConfirmed(true)}
          policyConsentApproved={policyConsentApproved}
          onOpenConsent={() => setShowConsentModal(true)}
          onConfirmPayment={() => setPaymentStatus(`${activeVariant.paymentSuccessMessage} Integrasi pembayaran online akan disambungkan pada tahap berikutnya.`)}
          paymentStatus={paymentStatus}
          operatingRecord={operatingRecord}
          isExpired={operatingRecord?.status === "Expired"}
          productConfig={activeVariant}
          stepOneTitle="Tinjau Penawaran"
          guestMode={entryMode === "external"}
          onSimulate={() => {
            setPaymentMethod(PAYMENT_OPTIONS[0]);
            setPaymentStatus("");
          }}
          onNavigateProducts={handleNavigateProducts}
        />
      </>
    );
  }

  if (externalView === "external-underwriting") {
    const externalDataValidity = resolveOfferValidity(true, uwForm.coverageStartDate);
    const externalDataObjectLabel =
      form.occupancy ||
      (objectRows.length ? `${objectRows.length} objek dilindungi` : "-");
    const externalDataOfferMeta = {
      reference: transactionAuthority.transactionId,
      version: "Rev 1",
      validUntil: formatDisplayDate(externalDataValidity.expiresAt),
      statusLabel: underwritingPendingItems.length ? "Menunggu data tambahan" : "Siap ditinjau",
    };

    return (
      <CustomerDataJourneyShell
        backgroundClassName={activeVariant.key === "property-safe" ? "property-fire-form-page" : activeVariant.key === "property-all-risk" ? "property-par-form-page" : ""}
        productName={activeVariant.title}
        heroDescription="Lengkapi data singkat berikut agar penawaran ini siap diperbarui menjadi penawaran final yang rapi dan siap dibayar."
        customerName={effectiveCustomerName || "Calon tertanggung"}
        objectLabel={externalDataObjectLabel}
        sumInsuredLabel="Nilai yang Dilindungi"
        sumInsuredValue={`Rp ${formatRupiah(totalValue)}`}
        premiumLabel="Estimasi Premi 1 Tahun"
        premiumValue={`Rp ${formatRupiah(estimatedTotalNumber)}`}
        offerReference={externalDataOfferMeta.reference}
        version={externalDataOfferMeta.version}
        validUntil={externalDataOfferMeta.validUntil}
        statusLabel={externalDataOfferMeta.statusLabel}
        contentDescription="Lengkapi dan konfirmasi data yang diperlukan dalam SPAU elektronik. Data yang telah terisi sebelumnya, data yang Anda ubah, serta data yang Anda tambahkan akan digunakan sebagai dasar underwriting, perhitungan premi, penerbitan polis, dan layanan klaim sesuai ketentuan polis."
        guidanceText={requiresSharedOfferDataConfirmation ? "Konfirmasi data SPAU elektronik diperlukan sebelum melanjutkan ke pembayaran." : "Data sudah lengkap dan siap dilanjutkan ke pembayaran."}
        summaryRows={[
          { label: activeVariant.primaryCoveragePremiumLabel, value: `Rp ${formatRupiah(basePremiumNumber)}` },
          ...(additionalPremiumNumber > 0 ? [{ label: "Premi Perluasan", value: `Rp ${formatRupiah(additionalPremiumNumber)}` }] : []),
          { label: "Biaya Meterai", value: `Rp ${formatRupiah(stampDutyNumber)}` },
        ]}
        pendingItems={underwritingPendingItems}
        canContinue={canAdvanceUnderwriting && (!requiresSharedOfferDataConfirmation || propertyDataConfirmed)}
        continueLabel="Lanjut ke Pembayaran"
        onContinue={() => {
          pushFlowState({ step: 2, view: "payment" });
          setExternalView("payment");
        }}
        dataConfirmationChecked={propertyDataConfirmed}
        onToggleDataConfirmation={requiresSharedOfferDataConfirmation ? () => setPropertyDataConfirmed((current) => !current) : null}
        onBack={() => goBackInHistory(() => setExternalView("offer-indicative"))}
        showSidebar={false}
        stepOneTitle="Tinjau Penawaran"
        bottomBackLabel="Kembali ke Tinjau Penawaran"
        topActionLabel="Simulasi"
        onTopAction={fillStepTwoDemoData}
      >
        <UnderwritingSections
          form={form}
          customerType={form.customerType}
          selectedCustomer={selectedCustomer}
          uwForm={uwForm}
          setUwField={setUwField}
          uploads={uploads}
          setUploads={setUploads}
          setEvidence={setEvidence}
          objectRows={objectRows}
          external={true}
          photoIntake={photoIntake}
          onProsesFoto={prosesFotoProperti}
          pemeriksaanProperti={pemeriksaanProperti}
          mesinPropertiMati={mesinPropertiMati}
          occupancyOptions={availableOccupancyOptions}
          premiSekarang={basePremiumNumber}
          premiUntukOkupasi={premiUntukOkupasi}
          onTerimaUsulan={terimaUsulanOkupasi}
          onTolakUsulan={tolakUsulanOkupasi}
          reviewPropertiDiajukan={reviewPropertiDiajukan}
          onAjukanReviewProperti={() => setReviewPropertiDiajukan(true)}
        />
      </CustomerDataJourneyShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-900">
      <SentOffersModal open={showSentOffers} onClose={() => setShowSentOffers(false)} />
      <IndicationModal open={showIndicationModal} onClose={() => { setShowIndicationModal(false); setShareFeedback(""); }} onOpenIndicativeOffer={() => { setExternalViewerMode("customer"); setShowIndicationModal(false); setExternalView("offer-indicative"); openShareWindow(shareUrl); }} onOpenFinalOffer={internalStep === 2 ? () => { setExternalViewerMode("customer"); setShowIndicationModal(false); setExternalView("offer-indicative"); openShareWindow(shareUrl); } : null} customerName={effectiveCustomerName} shareUrl={shareUrl} onShowQrInfo={() => setQrInfoVisible((prev) => !prev)} onCopyLink={handleCopyLink} copyStatus={shareFeedback} shareLabel={activeVariant.shareLabel} shareSubject={activeVariant.shareSubject} />

      <ProductionHeader
        sessionRole={isInternalMode ? "internal" : sessionProfile?.authenticated ? sessionRole : "guest"}
        sessionName={isInternalMode ? sessionName : sessionProfile?.authenticated ? sessionName : "Tamu (Tanpa Login)"}
        onOpenProducts={() => {
          if (embedded && onExit) onExit();
          else setScreen("catalog");
        }}
        onSelectRole={(nextRole) => {
          if (onSelectRole) {
            onSelectRole(nextRole);
            return;
          }
          const url = new URL(window.location.href);
          url.searchParams.set("role", nextRole);
          window.location.href = url.toString();
        }}
        onGuestLogin={() => {
          const url = new URL(window.location.href);
          url.searchParams.set("role", "external");
          window.location.href = url.toString();
        }}
        onOpenJourney={() => {}}
        onSimulate={fillDemoForCurrentStep}
      />

      {screen === "catalog" ? (
        <div className="mx-auto max-w-[1800px] px-4 py-8 md:px-6">
          <div className="text-center text-[28px] font-bold text-slate-900 md:text-[32px]">Pilihan Produk Asuransi Jasindo</div>
          <div className="mt-6 rounded-2xl bg-[#F1F3F5] p-5 md:p-6"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3 text-[#0A4D82]"><Shield className="h-8 w-8" /><div><div className="text-[22px] font-bold">Asuransi Kecelakaan Diri</div><div className="text-[15px] text-slate-600">Perlindungan biaya pengobatan akibat kecelakaan</div></div></div><ChevronDown className="h-6 w-6 text-slate-500" /></div><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{PERSONAL_PRODUCTS.map((item) => <ProductCard key={item.title} item={item} onClick={() => {}} />)}</div></div>
            <div className="mt-6 rounded-2xl bg-[#F1F3F5] p-5 md:p-6"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3 text-[#0A4D82]"><Building2 className="h-8 w-8" /><div><div className="text-[22px] font-bold">Asuransi Harta Benda</div><div className="text-[15px] text-slate-600">Perlindungan bangunan dan isi properti dengan simulasi premi dan penawaran digital.</div></div></div><ChevronDown className="h-6 w-6 text-slate-500" /></div><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{PROPERTY_PRODUCTS.map((item) => <ProductCard key={item.title} item={item} onClick={item.active ? () => { setCurrentProductVariant(item.variantKey); setScreen("property"); } : () => {}} />)}</div></div>
          <div className="mt-6 rounded-2xl bg-[#F1F3F5] p-5 md:p-6"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3 text-[#0A4D82]"><Car className="h-8 w-8" /><div><div className="text-[22px] font-bold">Asuransi Kendaraan Bermotor</div><div className="text-[15px] text-slate-600">Card kendaraan disiapkan sebagai placeholder.</div></div></div><ChevronDown className="h-6 w-6 text-slate-500" /></div><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{VEHICLE_PRODUCTS.map((item) => <VehicleCard key={item.title} item={item} />)}</div></div>
        </div>
      ) : (
        <div className={cls("pb-12", !isInternalMode && "bg-[#4F83A4]", isPropertySafeVariant && "property-fire-form-page", isPropertyAllRiskVariant && "property-par-form-page")}>
          <div className={cls(!isInternalMode ? "bg-[#4F83A4] pb-7" : "bg-[#0A4D82] pb-10", isPropertySafeVariant && "property-fire-form-hero", isPropertyAllRiskVariant && "property-par-form-hero")}>
            <div className="mx-auto max-w-[1280px] px-4 pt-6 md:px-6">
              {/* Judul & subjudul disamakan PERSIS dengan halaman kendaraan (MotorLatestExact.tsx)
                  — dulu properti memakai judul lebih kecil (32px vs 40px) dan subjudul tebal
                  (semibold, putih 95%) sementara kendaraan normal/putih 90%. */}
              <div className={cls("text-center text-white", isInternalMode ? "mt-2" : "mt-12")}>
                <h1 className="text-[32px] font-bold tracking-tight md:text-[40px]">{activeVariant.title}</h1>
                <p className="mx-auto mt-2 max-w-3xl text-[14px] text-white/90 md:text-[17px]">{activeVariant.heroSubtitle}</p>
              </div>
              {/*
                Kotak langkah SUDAH TIDAK dirender di hero untuk mode mana pun — sekarang
                selalu berada di DALAM kartu form (lihat blok stepper di internalStep === 1
                dan === 2 di bawah), samakan internal dengan nasabah/ESPPA. Kelas
                Kotak langkahnya memakai komponen bersama EsppaStepperBox.
              */}
            </div>
          </div>

          {rejectionStatus ? <div className="mx-auto mt-6 max-w-[1280px] rounded-2xl border border-[#CFE0F0] bg-[#F8FBFE] px-4 py-3 text-sm text-[#0A4D82]">{rejectionStatus}</div> : null}
          {qrInfoVisible ? <div className="mx-auto mt-4 max-w-[1280px] rounded-2xl border border-[#CFE0F0] bg-white px-4 py-4 text-sm text-slate-700 shadow-sm"><div className="font-semibold text-slate-900">QR Code belum digenerate otomatis.</div><div className="mt-1">Untuk handoff ke IT, tautan yang akan diencode adalah: <span className="break-all text-[#0A4D82]">{shareUrl}</span></div></div> : null}
          {internalStep === 1 ? (
            <div className={cls("mx-auto px-4 md:px-6", !isInternalMode ? "max-w-[1200px] pb-10" : showStepOneSummarySidebar ? "max-w-[1280px]" : "max-w-4xl", isPropertySafeVariant && isInternalMode && "property-fire-form-content", isPropertyAllRiskVariant && isInternalMode && "property-par-form-content")}>
              {/* Satu kartu putih berisi bagian-bagian yang BERSAMBUNG untuk kedua mode.
                  Dulu internal memakai "mt-6 gap-5" tanpa kartu, dan tiap SectionCard-nya
                  jadi kartu sendiri — terlihat seperti bagian-bagian terpisah, bukan satu
                  formulir yang mengalir. */}
              <div className={cls("grid items-start rounded-[8px] bg-white p-6 shadow-[0_16px_36px_rgba(15,23,42,0.18)] md:p-7", showStepOneSummarySidebar && isInternalMode ? "lg:grid-cols-[minmax(0,1fr)_320px]" : "lg:grid-cols-1", isPropertySafeVariant && isInternalMode && "property-fire-form-card", isPropertyAllRiskVariant && isInternalMode && "property-par-form-card")}>
                <div className="space-y-0">
                  {/* Kotak langkah: komponen BERSAMA dengan halaman kendaraan (EsppaStepperBox),
                      dipakai untuk kedua mode. "LANGKAH 3 Pembayaran" tetap hanya untuk nasabah —
                      alur internal memang berhenti di Data. */}
                  <EsppaStepperBox className="mb-5">
                    <StepNode step="LANGKAH 1" title="Simulasi Premi" subtitle={internalStep === 1 ? "Dalam proses" : "Selesai"} active={internalStep === 1} done={internalStep > 1} variant="esppa" icon={<Calculator className="h-[15px] w-[15px]" />} onClick={() => goBackInHistory(() => { setInternalStep(1); pushFlowState({ step: 1, view: externalView }); })} />
                    <StepNode step="LANGKAH 2" title="Data" subtitle={internalStep === 2 ? "Dalam proses" : internalStep > 2 ? "Selesai" : "Tertunda"} active={internalStep === 2} done={!isInternalMode && internalStep > 2} variant="esppa" icon={<FileText className="h-[15px] w-[15px]" />} onClick={() => { if (quoted) { pushFlowState({ step: 2, view: externalView }); setInternalStep(2); } }} />
                    {!isInternalMode ? (
                      <StepNode step="LANGKAH 3" title="Pembayaran" subtitle="Tertunda" active={false} done={false} variant="esppa" icon={<CreditCard className="h-[15px] w-[15px]" />} />
                    ) : null}
                  </EsppaStepperBox>
                  <SectionCard
                    title="Simulasi Premi"
                    subtitle={isInternalMode
                      ? "Gunakan informasi awal calon tertanggung dan objek properti untuk menghitung indikasi premi. Data pada tahap ini belum menjadi konfirmasi final dari calon tertanggung dan perlu ditinjau kembali sebelum proses dilanjutkan."
                      : "Data simulasi ini disusun sebagai bagian awal SPAU elektronik dan mengacu pada informasi awal calon tertanggung serta objek properti sebagai dasar indikasi premi dan langkah berikutnya."}
                    variant="esppaTitle"
                  />

                  {/* Dipindah ke langkah 2 pada alur nasabah — lihat movePolicyIdentityToStepTwo. */}
                  {!movePolicyIdentityToStepTwo ? (
                  <SectionCard title="Informasi Calon Pemegang Polis" variant="esppa">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <FieldLabel label="Nama Calon Pemegang Polis" required icon={<User className="h-4 w-4" />} />
                        <TextInput
                          value={form.identity}
                          onChange={(value) => {
                            setSelectedCustomer(null);
                            setField("identity", value);
                          }}
                          placeholder="Masukkan nama calon pemegang polis"
                        />
                      </div>
                      <div>
                        <FieldLabel label="Tipe Nasabah" required icon={<Building2 className="h-4 w-4" />} />
                        <SelectInput
                          value={form.customerType}
                          onChange={(value) => setField("customerType", value)}
                          options={CUSTOMER_TYPES}
                          placeholder="Nasabah Perorangan"
                        />
                      </div>
                      <div>
                        <FieldLabel label="Nomor Handphone" required icon={<User className="h-4 w-4" />} />
                        <TextInput value={form.phone} onChange={(value) => setField("phone", value)} placeholder="Contoh: 081234567890" invalid={Boolean(phoneFieldError)} />
                      </div>
                      <div className="md:col-span-2">
                        <FieldLabel label="Alamat Email" required icon={<User className="h-4 w-4" />} />
                        <TextInput value={form.email} onChange={(value) => setField("email", value)} placeholder="Masukkan alamat email" type="email" invalid={Boolean(emailFieldError)} />
                      </div>
                    </div>
                  </SectionCard>
                  ) : null}

                  <SectionCard title="Informasi Properti" variant="esppa" action={<PropertyActionGroup onAddProperty={addPropertyCard} />}>
                    {/*
                      Sisi PETUGAS kini memakai editor kartu properti yang SAMA dengan sisi
                      nasabah, sehingga petugas juga bisa menangani lebih dari satu properti
                      (dulu hanya satu set field, tidak ada cara menambah properti kedua).
                      Bedanya hanya cara mengisi kelas konstruksi — lihat constructionMode.
                    */}
                    <PropertyCardsEditor
                      properties={propertyCards}
                      occupancyOptions={availableOccupancyOptions}
                      onUpdateProperty={updatePropertyCard}
                      onToggleProperty={togglePropertyCard}
                      onRemoveProperty={removePropertyCard}
                      onAddObjectRow={addPropertyObjectRow}
                      onUpdateObjectRow={updatePropertyObjectRow}
                      onRemoveObjectRow={removePropertyObjectRow}
                      showConstructionGuide={showConstructionGuide}
                      onToggleConstructionGuide={() => setShowConstructionGuide((prev) => !prev)}
                      onPickMapLocation={pickPropertyMapLocation}
                      constructionMode={isInternalMode ? "class" : "questions"}
                    />
                  </SectionCard>

                  {!quoted ? (
                    <div className="flex justify-stretch gap-3 sm:justify-end sm:gap-3">
                      <button type="button" disabled={!canAdvanceInternalStepOne} onClick={() => setQuoted(true)} className={cls("inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition", canAdvanceInternalStepOne ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}>Cek Premi</button>
                    </div>
                  ) : null}

                  {quoted ? (
                    <div ref={resultsRef} className={cls(!isInternalMode ? "grid gap-4 border-t border-dotted border-[#C9D5E3] pt-6 lg:grid-cols-[minmax(0,1fr)_320px]" : "space-y-5")}>
                      <SectionCard title="Rincian Jaminan" subtitle="Klik setiap baris untuk melihat penjelasan detailnya." variant={!isInternalMode ? "esppaPanel" : "default"}>
                        <div className="space-y-5">
                          <div>
                            <div className="text-[15px] font-semibold tracking-tight text-slate-900">{activeVariant.insuredRisksSectionTitle}</div>
                            <div className="mt-3">
                              <AccordionRiskRow title={activeVariant.primaryCoverageTitle} icon={PrimaryCoverageIcon} premium={shouldShowQuotedPricing ? "Rp " + formatRupiah(basePremiumNumber) : "-"} detail={activeVariant.primaryCoverageDescription} detailSuffix={<InlineExclusionsDisclosure items={activeVariant.importantExclusions} />} deductible={form.constructionClass === "Kelas 1" ? activeVariant.primaryCoverageDeductibleClassOne : activeVariant.primaryCoverageDeductibleOther} alwaysIncluded={true} expanded={expandedRows.fire} onToggleExpand={() => setExpandedRows((prev) => ({ ...prev, fire: !prev.fire }))} />
                            </div>
                          </div>
                          <div>
                            <div className="text-[15px] font-semibold tracking-tight text-slate-900">Perluasan Jaminan</div>
                            <div className="mt-3 space-y-2.5">{activeGuarantees.map((item) => { const checked = selectedGuarantees[item.key]; const premiumValue = Math.round(totalValue * item.rate); const deductibleValue = item.key === "earthquake" ? "2,5% dari Rp " + formatRupiah(totalValue) : item.deductible; return <AccordionRiskRow key={item.key} title={item.title} icon={item.icon} premium={shouldShowQuotedPricing ? "Rp " + formatRupiah(premiumValue) : "-"} detail={item.detail} deductible={deductibleValue} checked={checked} onToggleChecked={() => setSelectedGuarantees((prev) => ({ ...prev, [item.key]: !prev[item.key] }))} expanded={expandedRows[item.key]} onToggleExpand={() => setExpandedRows((prev) => ({ ...prev, [item.key]: !prev[item.key] }))} extra={item.key === "earthquake" && checked && isFloorRelevant(effectivePropertyType, form.occupancy) ? <div ref={floorFieldRef} className="max-w-sm rounded-xl border border-amber-200 bg-white p-3"><FieldLabel label="Jumlah lantai bangunan yang diasuransikan" required helpText="Diisi hanya bila objek bertingkat dan gempa bumi dipilih." /><TextInput value={floorCount} onChange={(value) => setFloorCount(onlyDigits(value))} placeholder="Masukkan jumlah lantai" icon={<Building2 className="h-4 w-4" />} /></div> : null} />; })}</div>
                          </div>
                        </div>
                      </SectionCard>
                      <SectionCard title="Ringkasan" variant={!isInternalMode ? "esppaSummary" : "default"}>
                        {!isInternalMode ? (
                          <div className="space-y-4">
                            <div className="space-y-3 text-[14px]">
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-white/85">Premi</span>
                                <span className="font-bold text-white">IDR {formatRupiah(basePremiumNumber)}</span>
                              </div>
                              {additionalPremiumNumber > 0 ? (
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-white/85">Premi Perluasan</span>
                                  <span className="font-bold text-white">IDR {formatRupiah(additionalPremiumNumber)}</span>
                                </div>
                              ) : null}
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-white/85">Biaya Materai</span>
                                <span className="font-bold text-white">IDR {formatRupiah(stampDutyNumber)}</span>
                              </div>
                            </div>
                            <div className="border-t border-white/20 pt-4">
                              <div className="rounded-[6px] bg-white/12 p-4">
                                <div className="text-[14px] font-semibold text-white">Total Pembayaran</div>
                                <div className="mt-2 text-[20px] font-bold text-white">IDR {formatRupiah(estimatedTotalNumber)}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canAdvanceInternalStepOne}
                            onClick={() => { setQuoted(true); pushFlowState({ step: 2, view: externalView }); setInternalStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                              className={cls("flex h-[48px] w-full items-center justify-center rounded-[6px] text-sm font-bold uppercase tracking-wide text-white shadow-sm", canAdvanceInternalStepOne ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
                            >
                              Isi Data
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="rounded-2xl border border-[#D8E1EA] bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F8FD_100%)] px-4 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.04)] md:px-6 md:py-4">
                              <div className="mx-auto flex max-w-[460px] flex-col items-center text-center">
                                <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Total Pembayaran</div>
                                <div className="mt-2 text-[20px] font-bold tracking-tight text-[#0A4D82] md:text-[22px]">Rp {formatRupiah(estimatedTotalNumber)}</div>
                              </div>
                            </div>
                            <div className="mt-3 border-t border-slate-100 pt-2.5">
                              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Rincian</div>
                              <div className="mt-2 divide-y divide-slate-100">
                                <div className="flex items-start justify-between gap-4 py-3 text-sm">
                                  <div className="text-slate-500">Premi</div>
                                  <div className="text-right font-semibold text-slate-900">Rp {formatRupiah(basePremiumNumber)}</div>
                                </div>
                                {additionalPremiumNumber > 0 ? (
                                  <div className="flex items-start justify-between gap-4 py-3 text-sm">
                                    <div className="text-slate-500">Premi Perluasan</div>
                                    <div className="text-right font-semibold text-slate-900">Rp {formatRupiah(additionalPremiumNumber)}</div>
                                  </div>
                                ) : null}
                                <div className="flex items-start justify-between gap-4 py-3 text-sm">
                                  <div className="text-slate-500">Biaya Meterai</div>
                                  <div className="text-right font-semibold text-slate-900">Rp {formatRupiah(stampDutyNumber)}</div>
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </SectionCard>
                    </div>
                  ) : null}

                  {quoted && isInternalMode ? (
                    <div className="flex justify-stretch gap-3 sm:justify-end">
                      {isInternalMode ? (
                        <button
                          type="button"
                          disabled={!canAdvanceInternalStepOne}
                          onClick={() => {
                            setShowIndicationModal(true);
                          }}
                          className={cls("inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition", canAdvanceInternalStepOne ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
                        >
                          Kirim Penawaran Awal
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={!canAdvanceInternalStepOne}
                        onClick={() => { setQuoted(true); pushFlowState({ step: 2, view: externalView }); setInternalStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        className={cls("inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition", canAdvanceInternalStepOne ? "bg-[#0A4D82] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
                      >
                        Isi Data
                      </button>
                    </div>
                  ) : null}
                </div>
                {showStepOneSummarySidebar ? <SummarySidebarShell title="Ringkasan">
                  <div className="border-t border-white/15 pt-3">
                    <SummaryRow label={allowCustomerLookup && (selectedCustomer || isDigitsOnly(form.identity.trim())) ? "Kode CIF / Nama" : "Nama Calon Pemegang Polis"} value={form.identity || "-"} />
                    <SummaryRow label="Penggunaan Properti yang Diasuransikan" value={form.occupancy} />
                    <SummaryRow label="Kelas Konstruksi" value={form.constructionClass} />
                  </div>
                  <div className="border-t border-white/15 pt-3">
                    <SummaryRow label={activeVariant.primaryCoveragePremiumLabel} value={pricingSummaryValue} />
                    {extensionPremiumSummaryValue ? <SummaryRow label="Premi Perluasan" value={extensionPremiumSummaryValue} /> : null}
                    <SummaryRow label="Biaya Meterai" value={stampDutySummaryValue} />
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {isInternalMode ? (
                      <button
                        type="button"
                        disabled={!canAdvanceInternalStepOne}
                        onClick={() => {
                          setQuoted(true);
                          setShowIndicationModal(true);
                        }}
                        className={cls("flex h-[46px] w-full items-center justify-center rounded-[12px] text-sm font-bold uppercase tracking-wide text-white shadow-sm", canAdvanceInternalStepOne ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
                      >
                        Kirim Penawaran Awal
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={!canAdvanceInternalStepOne}
                      onClick={() => {
                        setQuoted(true);
                        pushFlowState({ step: 1, view: externalView });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={cls("flex h-[46px] w-full items-center justify-center rounded-[12px] text-sm font-bold uppercase tracking-wide text-white shadow-sm", canAdvanceInternalStepOne ? "bg-[#0A4D82] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
                    >
                      Isi Data
                    </button>
                  </div>
                  <SummarySidebarAlert items={stepOnePendingItems} />
                </SummarySidebarShell> : null}
              </div>
            </div>
          ) : (
            <div className={cls("mx-auto px-4 md:px-6", !isInternalMode ? "max-w-[1200px] pb-10" : "mt-6 max-w-4xl", isPropertySafeVariant && isInternalMode && "property-fire-form-content", isPropertyAllRiskVariant && isInternalMode && "property-par-form-content")}>
              <div className={cls("rounded-[8px] bg-white p-6 shadow-[0_16px_36px_rgba(15,23,42,0.18)] md:p-7", isPropertySafeVariant && isInternalMode && "property-fire-form-card", isPropertyAllRiskVariant && isInternalMode && "property-par-form-card")}>
                {/* Komponen stepper BERSAMA dengan halaman kendaraan (EsppaStepperBox). */}
                <EsppaStepperBox className="mb-5">
                  <StepNode step="LANGKAH 1" title="Simulasi Premi" subtitle="Selesai" active={false} done={true} variant="esppa" icon={<Calculator className="h-[15px] w-[15px]" />} onClick={() => goBackInHistory(() => { setInternalStep(1); pushFlowState({ step: 1, view: externalView }); })} />
                  <StepNode step="LANGKAH 2" title="Data" subtitle="Dalam proses" active={true} done={false} variant="esppa" icon={<FileText className="h-[15px] w-[15px]" />} onClick={() => { pushFlowState({ step: 2, view: externalView }); setInternalStep(2); }} />
                  {!isInternalMode ? (
                    <StepNode step="LANGKAH 3" title="Pembayaran" subtitle="Tertunda" active={false} done={false} variant="esppa" icon={<CreditCard className="h-[15px] w-[15px]" />} />
                  ) : null}
                </EsppaStepperBox>
                <SectionCard
                  title="Data"
                  subtitle={isInternalMode
                    ? "Lengkapi dan verifikasi fakta material, data properti, serta dokumen pendukung sebelum penawaran final dikirim. Data yang telah diverifikasi menjadi dasar underwriting, penetapan syarat dan kondisi polis, premi final, serta penerbitan polis."
                    : "Lengkapi dan konfirmasi data yang diperlukan dalam SPAU elektronik. Data yang telah terisi sebelumnya, data yang Anda ubah, serta data yang Anda tambahkan akan digunakan sebagai dasar underwriting, perhitungan premi, penerbitan polis, dan layanan klaim sesuai ketentuan polis."}
                  variant="esppaTitle"
                />

                <UnderwritingSections form={form} customerType={form.customerType} selectedCustomer={selectedCustomer} objectRows={objectRows} uwForm={uwForm} setUwField={setUwField} uploads={uploads} setUploads={setUploads} setEvidence={setEvidence} external={!isInternalMode} variant="esppa" showPolicyIdentity={movePolicyIdentityToStepTwo} setField={setField} setSelectedCustomer={setSelectedCustomer} phoneFieldError={phoneFieldError} emailFieldError={emailFieldError} photoIntake={photoIntake} onProsesFoto={prosesFotoProperti} pemeriksaanProperti={pemeriksaanProperti} mesinPropertiMati={mesinPropertiMati} occupancyOptions={availableOccupancyOptions} premiSekarang={basePremiumNumber} premiUntukOkupasi={premiUntukOkupasi} onTerimaUsulan={terimaUsulanOkupasi} onTolakUsulan={tolakUsulanOkupasi} reviewPropertiDiajukan={reviewPropertiDiajukan} onAjukanReviewProperti={() => setReviewPropertiDiajukan(true)} />
                {!isInternalMode && requiresSharedOfferDataConfirmation ? (
                  <button
                    type="button"
                    onClick={() => setPropertyDataConfirmed((current) => !current)}
                    className={cls(
                      "mt-6 flex w-full items-start gap-3 rounded-[6px] border px-4 py-4 text-left transition",
                      propertyDataConfirmed ? "border-[#0A4D82] bg-[#F8FBFE]" : "border-[#D5DDE6] bg-white hover:border-[#0A4D82] hover:bg-[#F8FBFE]",
                    )}
                  >
                    <span className={cls("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition", propertyDataConfirmed ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#C8D4E0] bg-white text-transparent")}>
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-6 text-slate-900">Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini.</span>
                      <span className="mt-1 block text-[13px] leading-6 text-slate-600">
                        Konfirmasi ini mencakup data yang telah terisi sebelumnya, data yang saya ubah, serta data yang saya lengkapi atau tambahkan. Saya menyatakan data tersebut benar dan sesuai keadaan sebenarnya menurut pengetahuan saya.
                      </span>
                    </span>
                  </button>
                ) : null}
                <div className={cls(!isInternalMode ? "mt-6 rounded-[6px] bg-[#004B78] p-5 text-white" : "rounded-2xl border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5")}>
                {!isInternalMode ? (
                  <div className="mb-4 border-b border-white/20 pb-3">
                      <button
                        type="button"
                        onClick={() => setShowDataLanjutanSummaryBreakdown((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-3 text-left"
                        aria-expanded={showDataLanjutanSummaryBreakdown}
                        aria-label={showDataLanjutanSummaryBreakdown ? "Sembunyikan rincian ringkasan" : "Tampilkan rincian ringkasan"}
                      >
                        <div className="text-[18px] font-bold text-white">Ringkasan</div>
                        <ChevronDown className={cls("h-4 w-4 text-white/90 transition-transform", showDataLanjutanSummaryBreakdown && "rotate-180")} />
                      </button>
                  </div>
                ) : null}
                {!isInternalMode ? (
                    <div className="mb-4 space-y-2.5">
                      <SummaryRow label={activeVariant.primaryCoveragePremiumLabel} value={"IDR " + formatRupiah(basePremiumNumber)} />
                      {additionalPremiumNumber > 0 ? <SummaryRow label="Premi Perluasan" value={"IDR " + formatRupiah(additionalPremiumNumber)} /> : null}
                      <SummaryRow label="Biaya Meterai" value={"IDR " + formatRupiah(stampDutyNumber)} />
                    </div>
                ) : null}
                {!isInternalMode ? (
                    <div className="mb-4 rounded-[6px] bg-white/12 p-4">
                      <div className="text-[14px] font-semibold text-white/85">Total Pembayaran</div>
                      <div className="mt-2 text-[18px] font-bold text-white">IDR {formatRupiah(estimatedTotalNumber)}</div>
                    </div>
                ) : null}
                  <div className="grid gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => goBackInHistory(() => { setInternalStep(1); pushFlowState({ step: 1, view: externalView }); })}
                      className={cls("flex h-[48px] w-full items-center justify-center px-5 text-center text-sm font-semibold uppercase shadow-sm", !isInternalMode ? "rounded-[6px] border border-[#F5A623] bg-transparent text-[#F5A623] hover:bg-white/5" : "rounded-[12px] border border-[#D5DEEA] bg-white text-[#0A4D82] hover:bg-[#F8FBFE]")}
                    >
                      {isInternalMode ? "Kembali ke Simulasi Premi" : "Kembali"}
                    </button>
                    <button
                      type="button"
                      disabled={isInternalMode ? !canAdvanceUnderwriting : !(canAdvanceUnderwriting && (!requiresSharedOfferDataConfirmation || propertyDataConfirmed))}
                      onClick={() => {
                        if (isInternalMode) setShowIndicationModal(true);
                        else {
                          pushFlowState({ step: 2, view: "payment" });
                          setExternalView("payment");
                        }
                      }}
                      className={cls(
                        "flex h-[48px] w-full items-center justify-center px-5 text-center text-sm font-semibold uppercase text-white shadow-sm transition",
                        !isInternalMode ? "rounded-[6px]" : "rounded-[12px]",
                        (isInternalMode ? canAdvanceUnderwriting : canAdvanceUnderwriting && (!requiresSharedOfferDataConfirmation || propertyDataConfirmed)) ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400",
                      )}
                    >
                      {isInternalMode ? "Kirim Penawaran Final" : "Pembayaran"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}




























