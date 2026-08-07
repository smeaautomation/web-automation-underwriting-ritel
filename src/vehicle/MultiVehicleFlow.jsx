import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bike,
  Calculator,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  User,
  Wallet,
  X,
} from "lucide-react";

import { PLATES, getExtensionFee, getRegion } from "../motorDomain.js";
import { getCarExtensionFee } from "../carDomain.js";
import { VehicleYearPicker } from "../components/VehicleYearPicker.jsx";
import { PremiumBreakdown, PremiumPriceHero, ProposalRow } from "../components/PremiumSummaryBlocks.jsx";
import { findVehicleSuggestions, getVehicleCatalogItem } from "../vehicleCatalog.js";
import {
  calculateMultiVehiclePolicy,
  createMultiVehicleDraft,
  getMultiVehicleReviewPendingItems,
  getMultiVehicleStepOnePendingItems,
  getMultiVehicleStepTwoPendingItems,
  getMinimumVehicleCoverageEndDate,
  MULTI_VEHICLE_UPLOAD_SLOTS,
  onlyDigits,
} from "./multiVehicleDomain.js";
import { ConsentModal } from "../vehicleFlowUi";
import { temuanBerat, temuanIniBerat, sisiTerlihat, peringatanSisiSlot, peringatanProfil, labelSudutLokal, labelTemuan } from "./photoIntakeAnalysis.js";
import { StepNode, EsppaStepperBox } from "../components/EsppaStepNode.jsx";

const CUSTOMER_TYPES = ["Pribadi", "Perusahaan / Badan Usaha"];
const CURRENT_YEAR = 2026;
const MIN_YEAR_TLO = CURRENT_YEAR - 20;
const MIN_YEAR_COMP = CURRENT_YEAR - 15;
const PAYMENT_OPTIONS = ["Virtual Account", "Kartu Kredit", "Transfer Bank"];
const VEHICLE_USAGES = ["Pribadi", "Komersial"];
const COMMERCIAL_USAGE_OPTIONS = [
  "Angkutan Umum Bertrayek",
  "Transportasi Online",
  "Taksi / Charter / Antar-Jemput Berbayar",
  "Travel / Shuttle",
  "Rental/Sewa dengan Pengemudi",
  "Rental/Sewa Lepas Kunci",
  "Kurir / Delivery Berbayar",
  "Lainnya",
];
const DEFAULT_CAR_TPL_AMOUNT = 25000000;
const DEFAULT_CAR_PA_AMOUNT = 10000000;
const DEFAULT_MOTOR_TPL_AMOUNT = 1000000;
const VEHICLE_USAGE_HELP_TEXT = "Pilih Pribadi bila kendaraan dipakai untuk keperluan pribadi. Pilih Komersial bila kendaraan disewakan atau digunakan untuk menerima balas jasa.";

const EXTENSION_INFO = {
  tpl: "Menjamin tanggung jawab hukum Tertanggung atas kerugian pihak ketiga yang secara langsung disebabkan oleh Kendaraan Bermotor yang dipertanggungkan akibat risiko yang dijamin polis, termasuk kerusakan harta benda, biaya pengobatan, cedera badan, dan/atau kematian.",
  srcc: "Menjamin kerugian atau kerusakan kendaraan yang secara langsung disebabkan oleh kerusuhan, pemogokan, penghalangan bekerja, tawuran, huru-hara, pembangkitan rakyat tanpa penggunaan senjata api, revolusi tanpa penggunaan senjata api, pencegahan terkait risiko tersebut, serta penjarahan yang terjadi selama kerusuhan atau huru-hara.",
  ts: "Menjamin kerugian atau kerusakan kendaraan yang secara langsung disebabkan oleh makar, terorisme, sabotase, atau tindakan pencegahan yang berkaitan dengan risiko tersebut.",
  flood: "Menjamin kerugian atau kerusakan kendaraan yang secara langsung disebabkan oleh angin topan, badai, hujan es, banjir, genangan air, dan/atau tanah longsor.",
  quake: "Menjamin kerugian atau kerusakan kendaraan yang secara langsung disebabkan oleh gempa bumi, tsunami, dan/atau letusan gunung berapi.",
  driverPa: "Menjamin cedera badan, kematian, dan/atau biaya pengobatan terhadap pengemudi di dalam kendaraan yang secara langsung disebabkan oleh kecelakaan Kendaraan Bermotor akibat risiko yang dijamin polis.",
  passengerPa: "Menjamin cedera badan, kematian, dan/atau biaya pengobatan terhadap penumpang di dalam kendaraan yang secara langsung disebabkan oleh kecelakaan Kendaraan Bermotor akibat risiko yang dijamin polis.",
  equipment: "Menjamin peralatan atau perlengkapan non-standar yang dirinci jenis, jumlah, dan harga pertanggungannya dalam polis sebagai bagian dari kendaraan yang dipertanggungkan.",
  authorizedWorkshop: "Memberikan fasilitas perbaikan kendaraan di bengkel resmi sesuai merek kendaraan.",
};

const EXTENSION_GROUPS = {
  motor: [
    { id: "tpl", label: "Tanggung Jawab Hukum Pihak Ketiga", type: "amount" },
    { id: "srcc", label: "Kerusuhan dan Huru-Hara", type: "toggle" },
    { id: "ts", label: "Terorisme dan Sabotase", type: "toggle" },
    { id: "flood", label: "Banjir dan Angin Topan", type: "toggle" },
    { id: "quake", label: "Gempa dan Tsunami", type: "toggle" },
  ],
  carTlo: [
    { id: "tpl", label: "Tanggung Jawab Hukum Pihak Ketiga", type: "amount" },
    { id: "driverPa", label: "Kecelakaan Diri Pengemudi", type: "amount" },
    { id: "passengerPa", label: "Kecelakaan Diri Penumpang", type: "amount-seat" },
    { id: "srcc", label: "Kerusuhan dan Huru-Hara", type: "toggle" },
    { id: "ts", label: "Terorisme dan Sabotase", type: "toggle" },
    { id: "flood", label: "Banjir dan Angin Topan", type: "toggle" },
    { id: "quake", label: "Gempa dan Tsunami", type: "toggle" },
  ],
  carComp: [
    { id: "tpl", label: "Tanggung Jawab Hukum Pihak Ketiga", type: "amount" },
    { id: "driverPa", label: "Kecelakaan Diri Pengemudi", type: "amount" },
    { id: "passengerPa", label: "Kecelakaan Diri Penumpang", type: "amount-seat" },
    { id: "srcc", label: "Kerusuhan dan Huru-Hara", type: "toggle" },
    { id: "ts", label: "Terorisme dan Sabotase", type: "toggle" },
    { id: "flood", label: "Banjir dan Angin Topan", type: "toggle" },
    { id: "quake", label: "Gempa dan Tsunami", type: "toggle" },
    { id: "authorizedWorkshop", label: "Perbaikan di Bengkel Authorized", type: "toggle" },
  ],
};

function cls(...args) {
  return args.filter(Boolean).join(" ");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value || 0));
}

function parseNumber(value) {
  return Number(onlyDigits(value) || "0");
}

function FieldLabel({ label, required, helpText, icon }) {
  return (
    <div className="mb-1.5 flex items-center gap-1.5">
      {/* Samakan dengan ESPPA: ikon field ada di SEBELAH label (bukan di dalam kolom
          input, lihat TextInput di bawah — ESPPA input-nya polos tanpa ikon). */}
      {icon ? <span className="text-[#E6A23C]">{icon}</span> : null}
      <label className="text-[13px] font-semibold text-slate-800">
        {label}
        {required ? <span className="whitespace-nowrap text-[#E66A1E]">&nbsp;*</span> : null}
      </label>
      {helpText ? (
        <button
          type="button"
          title={helpText}
          aria-label={helpText}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#BFD0E0] bg-white text-[12px] font-semibold text-[#5E7BA6]"
        >
          i
        </button>
      ) : null}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text", inputMode, listId, min, prefix }) {
  // Ikon dipindah ke FieldLabel (samakan dengan ESPPA) — kolom input di sini sengaja
  // polos tanpa ikon di dalamnya. `prefix` beda dari ikon: badge teks (mis. "IDR") di
  // dalam kolom, dipakai khusus field mata uang — samakan dengan ESPPA.
  return (
    <div className="relative">
      {prefix ? (
        <span className="pointer-events-none absolute left-0 top-0 flex h-[44px] w-11 items-center justify-center border-r border-[#D5DDE6] text-[12px] font-semibold text-slate-500">
          {prefix}
        </span>
      ) : null}
      <input
        type={type}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        list={listId}
        min={min}
        className={cls(
          "h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10",
          prefix && "pl-14",
        )}
      />
    </div>
  );
}

function SelectInput({ value, onChange, options, placeholder }) {
  return (
    <div className="relative">
      <select
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        className={cls(
          "h-[44px] w-full appearance-none rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 pr-10 text-[14px] outline-none transition focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10",
          value ? "text-slate-800" : "text-slate-500",
        )}
      >
        <option value="" disabled hidden>
          {placeholder}
        </option>
        {options.map((option) => {
          const optionValue = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;
          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function CurrencyInput({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">Rp</span>
      <input
        value={value ? formatRupiah(parseNumber(value)) : ""}
        onChange={(event) => onChange(String(parseNumber(event.target.value)))}
        inputMode="numeric"
        placeholder={placeholder}
        className="h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white pl-10 pr-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10"
      />
    </div>
  );
}

function VehicleSumInsuredHint() {
  const [open, setOpen] = useState(false);
  const termClass = "rounded-[4px] px-0.5 font-semibold text-[#0A4D82] underline decoration-[#0A4D82]/30 underline-offset-2 hover:bg-[#EAF4FD] focus:bg-[#EAF4FD] focus:outline-none focus:ring-2 focus:ring-[#0A4D82]/20";
  const trigger = (
    <button
      type="button"
      className={termClass}
      onClick={() => setOpen(true)}
      onMouseEnter={() => setOpen(true)}
      onFocus={() => setOpen(true)}
      aria-expanded={open}
    >
      harga jual kendaraan Anda saat ini
    </button>
  );

  return (
    <div className="relative mt-1.5" onMouseLeave={() => setOpen(false)}>
      <div className="text-[11px] leading-4 text-slate-500">
        Isi sesuai perkiraan {trigger}.
      </div>
      {open ? (
        <div className="absolute bottom-[calc(100%+6px)] right-0 z-30 w-[min(760px,calc(100vw-48px))] rounded-[10px] border border-[#C8D6E5] bg-white px-3 py-2 text-[11px] leading-4 text-slate-600 shadow-[0_14px_34px_rgba(15,23,42,0.16)]">
          <div className="font-semibold text-slate-800">Harga jual kendaraan Anda saat ini</div>
          <div className="mt-1">Perkiraan nilai kendaraan di pasar bebas dengan merek, tipe, model, tahun, dan kondisi yang sama.</div>
          <div className="mt-1.5 font-medium text-slate-700">Jika nilainya terlalu rendah, klaim dapat dibayar secara proporsional. Jika terlalu tinggi, premi bisa lebih besar, tetapi pembayaran klaim tetap mengikuti nilai kendaraan yang sebenarnya sesuai polis.</div>
        </div>
      ) : null}
    </div>
  );
}

function VehicleUsageHint({ usage }) {
  const [open, setOpen] = useState(false);
  if (usage !== "Pribadi" && usage !== "Komersial") return null;
  const content = usage === "Pribadi"
    ? {
        title: "Penggunaan Pribadi",
        summary: "Digunakan untuk keperluan pribadi dan bukan untuk disewakan atau menerima balas jasa.",
        consequence: "Contoh yang bukan penggunaan pribadi: ojek, kurir berbayar, layanan antar berbayar, atau sewa kendaraan.",
      }
    : {
        title: "Penggunaan Komersial",
        summary: "Digunakan untuk disewakan atau menerima balas jasa.",
        consequence: "Contohnya ojek, kurir berbayar, layanan antar berbayar, atau sewa kendaraan.",
      };
  const triggerClass = "rounded-[4px] px-0.5 font-semibold text-[#0A4D82] underline decoration-[#0A4D82]/30 underline-offset-2 hover:bg-[#EAF4FD] focus:bg-[#EAF4FD] focus:outline-none focus:ring-2 focus:ring-[#0A4D82]/20";

  return (
    <div className="relative mt-1.5" onMouseLeave={() => setOpen(false)}>
      <div className="text-[11px] leading-4 text-slate-500">
        <button
          type="button"
          className={`${triggerClass} text-left`}
          onClick={() => setOpen(true)}
          onMouseEnter={() => setOpen(true)}
          onFocus={() => setOpen(true)}
          aria-expanded={open}
        >
          {content.summary}
        </button>
      </div>
      {open ? (
        <div className="absolute bottom-[calc(100%+6px)] left-0 z-30 w-[min(520px,calc(100vw-48px))] rounded-[10px] border border-[#C8D6E5] bg-white px-3 py-2 text-[11px] leading-4 text-slate-600 shadow-[0_14px_34px_rgba(15,23,42,0.16)]">
          <div className="font-semibold text-slate-800">{content.title}</div>
          <div className="mt-1 font-medium text-slate-700">{content.consequence}</div>
        </div>
      ) : null}
    </div>
  );
}

function SectionCard({ title, subtitle, action, children }) {
  return (
    <section className="rounded-[24px] border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[18px] font-bold text-slate-900">{title}</div>
          {subtitle ? <div className="mt-1 text-sm leading-6 text-slate-500">{subtitle}</div> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ActionCard({ children }) {
  return <div className="rounded-2xl border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5">{children}</div>;
}

function SummaryRow({ label, value, strong = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <div className="text-slate-500">{label}</div>
      <div className={cls("max-w-[58%] break-words text-right text-slate-900", strong && "font-semibold")}>{value || "-"}</div>
    </div>
  );
}

function OfferSummarySection({ title, children }) {
  return (
    <div className="rounded-[22px] border border-[#D8E1EA] bg-[linear-gradient(180deg,#FFFFFF_0%,#FBFDFF_100%)] px-4 py-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.04)] md:px-5">
      <div className="border-b border-[#EEF3F8] pb-3 text-[15px] font-semibold tracking-tight text-slate-900">{title}</div>
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

function OfferSummaryKeyValue({ label, value }) {
  const normalizedValue = typeof value === "string" ? value.trim() : value;
  if (!normalizedValue || normalizedValue === "-" || normalizedValue === "") return null;
  return (
    <div className="border-t border-slate-100 py-2 first:border-t-0 first:pt-0 last:pb-0">
      <div className="space-y-1 md:grid md:grid-cols-[170px_10px_minmax(0,1fr)] md:gap-x-1.5 md:space-y-0">
        <div className="text-[12px] font-normal leading-[1.4] text-slate-500">
          {label}
          <span className="md:hidden">:</span>
        </div>
        <div className="hidden text-[12px] font-normal leading-[1.4] tracking-[0.08em] text-slate-400 md:block">:</div>
        <div className="text-[14px] font-normal leading-[1.45] text-slate-900">{value}</div>
      </div>
    </div>
  );
}

function TermsGroupAccordion({ title, items, subtitle, icon: Icon = Shield, defaultExpanded = false }) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const description = subtitle || `${items.length} ketentuan berlaku untuk penawaran ini.`;

  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <button type="button" onClick={() => setExpanded((value) => !value)} className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[#0A4D82]">
            <Icon className="h-4 w-4 shrink-0" />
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
                <div className="min-w-0 text-[12.5px] leading-5 text-slate-800">{item.title}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function buildMultiVehicleTerms(flowType, vehicles = []) {
  const clauses = [
    { key: "spau-definition", title: "Klausul Definisi Surat Permohonan Asuransi Umum (SPAU)" },
    { key: "communicable-disease", title: "Klausul Endorsemen Penyakit Menular (LMA 5393)" },
    { key: "electronic-policy", title: "Klausul Polis Elektronik" },
  ];
  const hasExtension = (id) => vehicles.some((vehicle) => Boolean(vehicle?.quote?.extensions?.[id]?.enabled));

  if (hasExtension("srcc") || hasExtension("ts")) {
    clauses.push({ key: "rscc-endorsement", title: "Endorsemen Kerusuhan, Pemogokan, Perbuatan Jahat, dan Huru-Hara" });
  }
  if (hasExtension("flood")) {
    clauses.push({ key: "flood-endorsement", title: "Endorsemen Banjir, Angin Topan, Badai dan Kerusakan Akibat Air" });
  }
  if (hasExtension("quake")) {
    clauses.push({ key: "quake-endorsement", title: "Endorsemen Gempa Bumi, Tsunami, dan Letusan Gunung Berapi" });
  }
  if (flowType !== "motor" && hasExtension("authorizedWorkshop")) {
    clauses.push({ key: "authorized-workshop", title: "Klausul Perbaikan di Bengkel Authorized sesuai merek kendaraan" });
  }

  const claimHistoryValues = vehicles
    .map((vehicle, index) => {
      const value = String(vehicle?.underwriting?.claimHistory || "").trim();
      if (!value) return "";
      return `${vehicle.title || `Kendaraan ${index + 1}`}: ${value}`;
    })
    .filter(Boolean);

  const warranties = [
    { key: "vehicle-use", title: "Setiap kendaraan digunakan sesuai peruntukan dan penggunaan yang dicantumkan dalam SPAU." },
    { key: "vehicle-condition", title: "Tertanggung wajib menjaga kondisi kendaraan dan menyampaikan perubahan fakta material yang dapat memengaruhi risiko." },
    { key: "claim-history", title: claimHistoryValues.length ? `Riwayat klaim 3 tahun terakhir dicatat sebagai bagian dari penilaian risiko: ${claimHistoryValues.join("; ")}.` : "Riwayat klaim 3 tahun terakhir dicatat sebagai bagian dari penilaian risiko." },
  ];

  return { clauses, warranties };
}

function compactVehiclePendingItems(items = []) {
  const grouped = new Map();
  const compacted = [];
  items.forEach((item) => {
    const text = String(item || "").trim();
    const match = text.match(/^(Kendaraan \d+):\s*(.+)$/);
    if (!match) {
      compacted.push(text);
      return;
    }
    const vehicleLabel = match[1];
    const detail = match[2].replace(/\.$/, "");
    if (!grouped.has(vehicleLabel)) grouped.set(vehicleLabel, []);
    grouped.get(vehicleLabel).push(detail);
  });
  grouped.forEach((details, vehicleLabel) => {
    compacted.push(`${vehicleLabel}: ${details.join(", ")}.`);
  });
  return compacted;
}

function PendingItems({ items }) {
  const [expanded, setExpanded] = React.useState(false);
  const compacted = compactVehiclePendingItems(items);
  if (!compacted.length) return null;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 text-sm text-amber-900">
      <button type="button" onClick={() => setExpanded((value) => !value)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Yang masih perlu dilengkapi</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">{compacted.length}</span>
          </div>
          {!expanded ? <div className="mt-1 truncate text-[12px] text-amber-800">{compacted[0]}</div> : null}
        </div>
        <ChevronDown className={cls("mt-0.5 h-4 w-4 shrink-0 text-amber-800 transition", expanded && "rotate-180")} />
      </button>
      {expanded ? (
        <div className="space-y-2 border-t border-amber-200 px-4 py-3">
          {compacted.map((item) => (
            <div key={item} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function mainCoverTitle(flowType) {
  if (flowType === "carComp") return "Jaminan Utama Komprehensif";
  return "Jaminan Utama TLO";
}

function mainCoverText(flowType) {
  if (flowType === "carComp") {
    return "Menjamin kerugian atau kerusakan pada kendaraan bermotor yang secara langsung disebabkan oleh tabrakan, benturan, terbalik, tergelincir, perbuatan jahat, pencurian, dan kebakaran sesuai ketentuan polis.";
  }
  if (flowType === "motor") {
    return "Menjamin kerugian total pada sepeda motor yang secara langsung disebabkan oleh tabrakan, benturan, terbalik, tergelincir, terperosok, perbuatan jahat, pencurian, dan kebakaran, apabila biaya perbaikan, penggantian, atau pemulihan mencapai sekurang-kurangnya 75% dari harga sebenarnya sesaat sebelum kejadian. Kehilangan karena pencurian dijamin bila sepeda motor tidak ditemukan dalam waktu 60 hari sejak terjadinya pencurian.";
  }
  return "Menjamin kerugian total per kendaraan bermotor akibat tabrakan, benturan, terbalik, tergelincir, perbuatan jahat, pencurian, dan kebakaran apabila biaya perbaikan atau penggantian mencapai sekurang-kurangnya 75% dari harga sebenarnya sesaat sebelum kejadian.";
}

function mainDeductibleText(flowType) {
  if (flowType === "motor") return "Kerugian total: Rp150.000. Kehilangan karena pencurian: 5% dari harga pertanggungan.";
  return "Kerugian Sebagian / Kerugian Total Konstruktif: Rp300.000; Kerugian Total Akibat Pencurian: 5% dari harga pertanggungan.";
}

function extensionDeductibleText(flowType, itemId) {
  if (itemId === "tpl" || itemId === "driverPa" || itemId === "passengerPa") return "Tidak dikenakan.";
  if (itemId === "srcc" || itemId === "ts") return "10% dari nilai yang disetujui, paling sedikit Rp500.000,- per kejadian.";
  if (itemId === "flood" || itemId === "quake") return "10% dari nilai kerugian, minimum Rp500.000,-- untuk setiap kejadian.";
  if (itemId === "equipment" || itemId === "authorizedWorkshop") return "Mengikuti ketentuan pertanggungan utama.";
  return flowType === "motor" ? "" : "Mengikuti ketentuan pertanggungan utama.";
}

function VehicleAutocomplete({ flowType, vehicle, onUpdateQuote }) {
  const catalogType = flowType === "motor" ? "motor" : "car";
  const suggestions = findVehicleSuggestions(catalogType, vehicle.quote.vehicleName || "", 7);
  const listId = `${vehicle.id}-vehicle-options`;
  const updateVehicleName = (value) => {
    const matched = getVehicleCatalogItem(catalogType, value);
    onUpdateQuote({
      vehicleName: value,
      vehicleType: matched?.ojkCategory || "",
      vehicleFuelType: matched?.fuelType || "",
      vehicleBodyType: matched?.bodyType || "",
    });
  };
  return (
    <>
      <TextInput value={vehicle.quote.vehicleName} onChange={updateVehicleName} placeholder="Ketik untuk mencari kendaraan..." listId={listId} />
      <datalist id={listId}>
        {suggestions.map((item) => (
          <option key={item.label} value={item.label} />
        ))}
      </datalist>
    </>
  );
}

function getTariffRegionLabel(plateRegion) {
  const directRegion = String(plateRegion || "").match(/Wilayah\s+[123]/i)?.[0];
  if (directRegion) return directRegion.replace(/wilayah/i, "Wilayah");
  return plateRegion ? `Wilayah ${getRegion(plateRegion)}` : "";
}

function getTariffCategoryLabel(flowType, quote) {
  if (flowType === "motor") return "Kategori 8";
  const category = String(quote.vehicleType || "");
  if (category === "Angkutan Barang") return "Kategori 6";
  if (category === "Bis") return "Kategori 7";
  const value = Number(quote.marketValue || 0);
  if (value <= 125000000) return "Kategori 1";
  if (value <= 200000000) return "Kategori 2";
  if (value <= 400000000) return "Kategori 3";
  if (value <= 800000000) return "Kategori 4";
  return "Kategori 5";
}

function ToggleExtensionButton({ checked, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls(
        "flex min-h-[42px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition",
        checked ? "border-[#0A4D82] bg-[#F8FBFE] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
      )}
    >
      <span>{label}</span>
      {checked ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
    </button>
  );
}

function VehicleExtensionEditor({ flowType, vehicle, onUpdateQuote }) {
  const extensions = vehicle.quote.extensions || {};
  const updateExtension = (key, patch) => onUpdateQuote({ extensions: { ...extensions, [key]: { ...(extensions[key] || {}), ...patch } } });
  return (
    <div className="rounded-xl border border-[#D5DDE6] bg-[#FAFBFC] p-4">
      <div className="text-[15px] font-bold text-slate-900">Perluasan Jaminan</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {(EXTENSION_GROUPS[flowType] || EXTENSION_GROUPS.motor).map((item) => {
          const current = extensions[item.id] || {};
          const enabled = Boolean(current.enabled);
          return (
            <div key={item.id} className="space-y-2">
              <ToggleExtensionButton checked={enabled} onClick={() => updateExtension(item.id, { enabled: !enabled })} label={item.label} />
              {enabled && item.type === "amount" ? (
                <CurrencyInput
                  value={current.amount || (flowType === "motor" ? DEFAULT_MOTOR_TPL_AMOUNT : item.id === "tpl" ? DEFAULT_CAR_TPL_AMOUNT : DEFAULT_CAR_PA_AMOUNT)}
                  onChange={(value) => updateExtension(item.id, { amount: value })}
                  placeholder="Nilai pertanggungan"
                />
              ) : null}
              {enabled && item.type === "amount-seat" ? (
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_90px]">
                  <CurrencyInput value={current.amount || DEFAULT_CAR_PA_AMOUNT} onChange={(value) => updateExtension(item.id, { amount: value })} placeholder="Nilai per penumpang" />
                  <TextInput value={current.seats || "4"} onChange={(value) => updateExtension(item.id, { seats: onlyDigits(value) || "1" })} placeholder="Kursi" inputMode="numeric" />
                </div>
              ) : null}
              {enabled && item.type === "equipment" ? (
                <div className="grid gap-2">
                  <TextInput value={current.description || ""} onChange={(value) => updateExtension(item.id, { description: value })} placeholder="Rincian perlengkapan tambahan" />
                  <CurrencyInput value={current.amount || ""} onChange={(value) => updateExtension(item.id, { amount: value, inclusion: "additional" })} placeholder="Nilai perlengkapan tambahan" />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function VehicleQuoteCard({ flowType, vehicle, quote, index, canRemove, disabled = false, onUpdateVehicle, onRemoveVehicle }) {
  const detailsOpen = vehicle.detailsOpen !== false;
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const vehicleLabel = String(vehicle.quote.vehicleName || "").trim() || vehicle.title || `Kendaraan ${index + 1}`;
  const VehicleIcon = flowType === "motor" ? Bike : Car;
  const usageSummary = vehicle.quote.usage === "Komersial" && vehicle.quote.commercialUsage ? `${vehicle.quote.usage}: ${vehicle.quote.commercialUsage}` : vehicle.quote.usage;
  const closedSummary = [vehicle.quote.vehicleName, vehicle.quote.plateRegion, usageSummary, quote.marketValue > 0 ? `Rp ${formatRupiah(quote.marketValue)}` : ""].filter(Boolean).join(" - ");
  const updateQuote = (patch) => onUpdateVehicle({ quote: { ...vehicle.quote, ...patch } });
  const tariffRegionLabel = getTariffRegionLabel(vehicle.quote.plateRegion);
  const tariffCategoryLabel = getTariffCategoryLabel(flowType, vehicle.quote);
  const tariffInfoSummary = tariffRegionLabel && (flowType === "motor" || vehicle.quote.vehicleType) ? `Kendaraan ini termasuk dalam ${tariffRegionLabel} dengan ${tariffCategoryLabel}.` : "";
  /*
    Saat kendaraannya cuma SATU, judul accordion "Kendaraan 1" beserta bingkainya tidak
    ditampilkan — sama seperti properti, yang baru memunculkan "Properti 1 / 2" begitu
    jumlahnya bertambah. Menamai sesuatu "Kendaraan 1" padahal tidak ada Kendaraan 2 hanya
    menambah lapisan tanpa guna. `canRemove` sudah bernilai vehicles.length > 1, jadi dipakai
    juga sebagai penanda "banyak kendaraan" tanpa perlu prop baru.
  */
  const isSingleVehicle = !canRemove;
  return (
    <fieldset disabled={disabled} data-vehicle-accordion className={cls("min-w-0 disabled:opacity-75", !isSingleVehicle && "rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]")}>
      {!isSingleVehicle ? (
      <div className="flex items-center gap-3 px-3.5 py-3">
        <button type="button" onClick={() => onUpdateVehicle({ detailsOpen: !detailsOpen }, false)} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
          <div className="flex min-w-0 items-center gap-2 text-[#0A4D82]">
            <VehicleIcon className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold">{vehicleLabel}</div>
              {!detailsOpen && closedSummary ? <div className="mt-0.5 truncate text-[12px] text-slate-500">{closedSummary}</div> : null}
            </div>
          </div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", detailsOpen && "rotate-180")} />
        </button>
        {canRemove ? (
          confirmRemove ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[12px] font-medium text-rose-600">Hapus?</span>
              <button
                type="button"
                onClick={onRemoveVehicle}
                title={`Konfirmasi hapus ${vehicleLabel}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                title={`Batal hapus ${vehicleLabel}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-300 bg-white text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRemove((prev) => !prev)}
              title={`Hapus ${vehicleLabel}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-300 bg-white text-slate-500 hover:bg-slate-50"
              aria-expanded={confirmRemove}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )
        ) : null}
      </div>
      ) : null}

      {detailsOpen || isSingleVehicle ? (
        <div className={cls(!isSingleVehicle && "border-t border-[#D6E0EA] bg-white/70 px-3.5 py-4 md:px-4")}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              {/*
                Samakan dengan ESPPA: "Merk / Tipe Kendaraan" (bukan "Merek / Tipe Mobil").
                Label MOTOR sengaja TIDAK diubah — belum ada bukti tampilan ESPPA untuk motor.
              */}
              <FieldLabel label={flowType === "motor" ? "Merek / Tipe Motor" : "Merk / Tipe Kendaraan"} required icon={<Search className="h-3.5 w-3.5" />} />
              <VehicleAutocomplete flowType={flowType} vehicle={vehicle} onUpdateQuote={updateQuote} />
            </div>
            <div>
              <FieldLabel label="Kode Nomor Polisi / TNKB" required icon={<MapPin className="h-3.5 w-3.5" />} />
              <TextInput value={vehicle.quote.plateRegion} onChange={(value) => updateQuote({ plateRegion: value })} placeholder="Ketik untuk mencari wilayah..." listId={`${vehicle.id}-plate-list`} />
              <datalist id={`${vehicle.id}-plate-list`}>
                {PLATES.map((plate) => (
                  <option key={plate} value={plate} />
                ))}
              </datalist>
            </div>
            <div>
              <FieldLabel label="Tahun Pembuatan Kendaraan" required helpText="Sesuai tahun pembuatan/manufacture year pada STNK." />
              <VehicleYearPicker
                value={vehicle.quote.year}
                onChange={(value) => updateQuote({ year: value })}
                minYear={flowType === "carComp" ? MIN_YEAR_COMP : MIN_YEAR_TLO}
                maxYear={CURRENT_YEAR}
                placeholder="Pilih Tahun Pembuatan Kendaraan"
              />
            </div>
            <div>
              <FieldLabel label="Harga Pertanggungan" required helpText="Harga pertanggungan adalah nilai kendaraan yang diasuransikan. Isi sesuai harga pasar wajar kendaraan saat ini, karena nilai ini menjadi dasar perhitungan premi dan batas ganti rugi sesuai ketentuan polis." />
              <TextInput
                value={vehicle.quote.marketValue ? formatRupiah(Number(String(vehicle.quote.marketValue).replace(/[^0-9]/g, ""))) : ""}
                onChange={(value) => updateQuote({ marketValue: String(value).replace(/[^0-9]/g, "") })}
                placeholder="Masukkan Harga Pertanggungan"
                inputMode="numeric"
                prefix="IDR"
              />
              <VehicleSumInsuredHint />
            </div>
            <div className="md:col-span-2">
              <div className="md:max-w-[760px]">
                <div className={cls("grid gap-3", vehicle.quote.usage === "Komersial" && "md:grid-cols-2")}>
                  <div className="min-w-0">
                    <FieldLabel label="Penggunaan" required helpText={VEHICLE_USAGE_HELP_TEXT} />
                    <SelectInput
                      value={vehicle.quote.usage}
                      onChange={(value) => updateQuote({ usage: value, commercialUsage: value === "Komersial" ? vehicle.quote.commercialUsage : "" })}
                      options={VEHICLE_USAGES}
                      placeholder="Pilih Penggunaan Kendaraan"
                    />
                  </div>
                  {vehicle.quote.usage === "Komersial" ? (
                    <div className="min-w-0">
                      <FieldLabel label="Detail penggunaan komersial" required />
                      <SelectInput
                        value={vehicle.quote.commercialUsage}
                        onChange={(value) => updateQuote({ commercialUsage: value })}
                        options={COMMERCIAL_USAGE_OPTIONS}
                        placeholder="Pilih jenis komersial"
                      />
                    </div>
                  ) : null}
                </div>
                <VehicleUsageHint usage={vehicle.quote.usage} />
                {tariffInfoSummary ? (
                  <div className="mt-3 rounded-xl border border-[#D5DDE6] bg-[#F8FBFE] px-3 py-2 text-sm leading-6 text-slate-600">
                    <span className="font-semibold text-[#0A4D82]">{tariffInfoSummary}</span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}

function GuaranteeCard({ title, premium, expanded, onToggle, children }) {
  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <div className="flex h-5 w-5 items-center justify-center rounded border border-[#0A4D82] bg-[#0A4D82]/10 text-[#0A4D82]">
          <Shield className="h-3.5 w-3.5" />
        </div>
        <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#0A4D82]">
              <div className="truncate text-[14px] font-medium leading-[1.35]">{title}</div>
            </div>
            {premium ? <div className="mt-0.5 text-[12px] font-normal text-slate-500">Premi: {premium}</div> : null}
          </div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", expanded && "rotate-180")} />
        </button>
      </div>
      {expanded ? <div className="border-t border-[#D6E0EA] px-3.5 py-3">{children}</div> : null}
    </div>
  );
}

function ExtensionGuaranteeRow({ item, premium, coverageAmount, enabled, expanded, onToggleChecked, onToggleExpand, detail, deductible, extra }) {
  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <input type="checkbox" checked={enabled} onChange={onToggleChecked} aria-label={`${enabled ? "Hapus" : "Pilih"} ${item.label}`} className="h-5 w-5 rounded border-slate-300 text-[#0A4D82] focus:ring-[#0A4D82]" />
        <button type="button" onClick={onToggleExpand} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#0A4D82]">
              <Shield className="h-4 w-4 shrink-0" />
              <div className="truncate text-[14px] font-medium leading-[1.35]">{item.label}</div>
            </div>
            <div className="mt-0.5 text-[12px] font-normal text-slate-500">Premi: {premium}</div>
            {coverageAmount ? <div className="mt-0.5 text-[12px] font-normal text-slate-500">Nilai pertanggungan: {coverageAmount}</div> : null}
          </div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", expanded && "rotate-180")} />
        </button>
      </div>
      {expanded ? (
        <div className="border-t border-[#D6E0EA] px-3.5 py-3">
          <div className="whitespace-pre-line text-[12.5px] leading-5 text-slate-700">{detail}</div>
          {deductible ? (
            <div className="mt-2 text-[12px] leading-5 text-slate-600">
              <span className="font-medium text-slate-700">Risiko sendiri saat klaim:</span> {deductible}
            </div>
          ) : null}
          {extra ? <div className="mt-3 rounded-xl border border-[#D8E1EA] bg-white/85 p-3">{extra}</div> : null}
        </div>
      ) : null}
    </div>
  );
}

function MultiVehicleCoverageSection({ flowType, vehicles, policyTotals, onUpdateVehicle }) {
  const [expandedRows, setExpandedRows] = useState({ main: false });
  const toggleRow = (key) => setExpandedRows((prev) => ({ ...prev, [key]: !prev[key] }));
  const extensionItems = EXTENSION_GROUPS[flowType] || EXTENSION_GROUPS.motor;
  /*
    Pratinjau premi perluasan HARUS terlihat sebelum dicentang (persis ESPPA) — bukan
    Rp 0 sampai nasabah mencentangnya sendiri. Bug lama: hanya motor yang pernah dihitung
    lewat getExtensionFee (rumus independen dari status enabled); mobil masih memakai
    getExtensionPremium yang membaca `details.<id>Fee` dari HASIL PERHITUNGAN polis — dan
    field itu SENGAJA 0 untuk perluasan yang belum aktif (lihat calcCarTloPremium/
    calcCarCompPremium di carDomain.js). Sekarang mobil ikut memakai getCarExtensionFee,
    padanan car dari getExtensionFee.
  */
  const getExtensionPreviewPremium = (id) => {
    if (flowType === "motor") {
      return vehicles.reduce((sum, vehicle) => sum + Number(getExtensionFee(vehicle.quote, id) || 0), 0);
    }
    return vehicles.reduce((sum, vehicle) => sum + Number(getCarExtensionFee(vehicle.quote, id) || 0), 0);
  };
  const isExtensionEnabledForAll = (id) => vehicles.some((vehicle) => Boolean(vehicle.quote.extensions?.[id]?.enabled));
  const getFirstExtensionValue = (id, field, fallback = "") => {
    const firstVehicle = vehicles.find((vehicle) => vehicle.quote.extensions?.[id]);
    return firstVehicle?.quote.extensions?.[id]?.[field] || fallback;
  };
  const getExtensionCoverageAmount = (item) => {
    if (item.id === "tpl") return getFirstExtensionValue(item.id, "amount", flowType === "motor" ? DEFAULT_MOTOR_TPL_AMOUNT : DEFAULT_CAR_TPL_AMOUNT);
    if (item.id === "driverPa" || item.id === "passengerPa") return getFirstExtensionValue(item.id, "amount", DEFAULT_CAR_PA_AMOUNT);
    if (item.id === "equipment") return getFirstExtensionValue(item.id, "amount", "");
    return "";
  };
  const getExtensionCoverageText = (item) => {
    if (!["tpl", "driverPa", "passengerPa", "equipment"].includes(item.id)) return "";
    const amount = parseNumber(getExtensionCoverageAmount(item));
    return amount > 0 ? `Rp ${formatRupiah(amount)}` : "";
  };
  const getCoverageInputLabel = (item) => {
    if (item.id === "tpl") return "Nilai pertanggungan pihak ketiga";
    if (item.id === "driverPa") return "Nilai pertanggungan pengemudi";
    if (item.id === "passengerPa") return "Nilai pertanggungan per penumpang";
    if (item.id === "equipment") return "Nilai perlengkapan";
    return "Nilai pertanggungan";
  };
  const updateExtensionForAll = (item, patch) => {
    vehicles.forEach((vehicle) => {
      const extensions = vehicle.quote.extensions || {};
      const current = extensions[item.id] || {};
      onUpdateVehicle(
        vehicle.id,
        {
          quote: {
            ...vehicle.quote,
            extensions: {
              ...extensions,
              [item.id]: {
                ...current,
                ...patch,
              },
            },
          },
        },
        false,
      );
    });
  };
  const toggleExtensionForAll = (item) => {
    const nextEnabled = !isExtensionEnabledForAll(item.id);
    const defaults =
      item.type === "amount"
        ? { amount: getExtensionCoverageAmount(item) || (flowType === "motor" ? DEFAULT_MOTOR_TPL_AMOUNT : DEFAULT_CAR_TPL_AMOUNT) }
        : item.type === "amount-seat"
          ? { amount: getExtensionCoverageAmount(item) || DEFAULT_CAR_PA_AMOUNT, seats: getFirstExtensionValue(item.id, "seats", "4") }
          : {};
    updateExtensionForAll(item, { ...defaults, enabled: nextEnabled });
  };

  return (
      <div className="space-y-4">
        <div>
          {/* Judul "Risiko yang Dijamin" dihapus — samakan dengan ESPPA, yang langsung
              menampilkan kartu Jaminan Utama tanpa sub-judul di atasnya. */}
          <div>
            <GuaranteeCard title={mainCoverTitle(flowType)} premium={`Rp ${formatRupiah(policyTotals.mainPremium)}`} expanded={Boolean(expandedRows.main)} onToggle={() => toggleRow("main")}>
              <div className="whitespace-pre-line text-[12.5px] leading-5 text-slate-700">{mainCoverText(flowType)}</div>
              <div className="mt-3 border-t border-slate-200 pt-3">
                <div className="divide-y divide-slate-100">
                  {vehicles.map((vehicle, index) => {
                    const quote = policyTotals.vehicleQuotes[index] || {};
                    const label = String(vehicle.quote.vehicleName || "").trim() || vehicle.title || `Kendaraan ${index + 1}`;
                    return (
                      <div key={vehicle.id} className="grid grid-cols-[minmax(0,1fr)_145px] items-center gap-3 py-1 text-[12px] leading-4 sm:grid-cols-[minmax(0,1fr)_160px]">
                        <div className="min-w-0 truncate font-medium text-slate-700">{label}</div>
                        <div className="grid grid-cols-[42px_minmax(0,1fr)] gap-1 text-right text-slate-500">
                          <span>Premi</span>
                          <span className="font-medium text-[#0A4D82]">Rp {formatRupiah(quote.mainPremium)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1.5 border-t border-slate-100 pt-1.5 text-[12px] leading-5 text-slate-500">
                  <span className="font-medium text-slate-700">Risiko sendiri:</span> {mainDeductibleText(flowType)}
                </div>
              </div>
            </GuaranteeCard>
          </div>
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight text-slate-900">Perluasan Jaminan</div>
          <div className="mt-1 text-[13px] leading-5 text-slate-500">Pilih perluasan jaminan yang sesuai dengan kebutuhan Anda.</div>
          <div className="mt-4 space-y-2.5">
            {extensionItems.map((item) => {
              const coverageAmount = getExtensionCoverageAmount(item);
              return (
                <ExtensionGuaranteeRow
                  key={item.id}
                  item={item}
                  premium={`Rp ${formatRupiah(getExtensionPreviewPremium(item.id))}`}
                  coverageAmount={getExtensionCoverageText(item)}
                  enabled={isExtensionEnabledForAll(item.id)}
                  expanded={Boolean(expandedRows[item.id])}
                  onToggleChecked={() => toggleExtensionForAll(item)}
                  onToggleExpand={() => toggleRow(item.id)}
                  detail={EXTENSION_INFO[item.id] || "Perluasan ini berlaku untuk kendaraan yang dipilih dalam polis dan dihitung dari profil masing-masing kendaraan."}
                  deductible={extensionDeductibleText(flowType, item.id)}
                  extra={item.type === "amount" ? (
                    <div className="max-w-md">
                      <FieldLabel label={getCoverageInputLabel(item)} required={false} />
                      <CurrencyInput value={coverageAmount} onChange={(value) => updateExtensionForAll(item, { amount: value })} placeholder="Nilai pertanggungan" />
                    </div>
                  ) : item.type === "amount-seat" ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <FieldLabel label={getCoverageInputLabel(item)} required={false} />
                        <CurrencyInput value={coverageAmount} onChange={(value) => updateExtensionForAll(item, { amount: value })} placeholder="Nilai pertanggungan" />
                      </div>
                      <div>
                        <FieldLabel label="Jumlah penumpang yang dijamin" required={false} />
                        <TextInput value={getFirstExtensionValue(item.id, "seats", "4")} onChange={(value) => updateExtensionForAll(item, { seats: onlyDigits(value) || "1" })} placeholder="Kursi" inputMode="numeric" />
                      </div>
                    </div>
                  ) : null}
                />
              );
            })}
          </div>
        </div>
      </div>
  );
}

function getVehiclePhotoTitle(label = "") {
  if (label === "Ambil foto bagian depan") return "Tampak depan + plat nomor";
  if (label === "Ambil foto bagian belakang") return "Tampak belakang + plat nomor";
  if (label === "Ambil foto bagian samping kanan") return "Sisi kanan penuh";
  if (label === "Ambil foto bagian samping kiri") return "Sisi kiri penuh";
  if (label === "Foto interior dashboard dan odometer") return "Dashboard + odometer";
  if (label === "Foto nomor rangka / VIN") return "Nomor rangka / VIN";
  if (label === "Foto motor dari sudut depan samping") return "Tampak depan + plat nomor";
  if (label === "Foto salah satu sisi motor secara penuh") return "Sisi motor penuh";
  if (label === "Foto panel speedometer saat kontak ON") return "Panel speedometer + odometer";
  return label || "Foto kendaraan";
}

function getVehiclePhotoHelper(label = "") {
  if (label === "Ambil foto bagian depan") return "Foto tampak depan kendaraan dengan plat nomor terbaca jelas.";
  if (label === "Ambil foto bagian belakang") return "Foto tampak belakang kendaraan dengan plat nomor terbaca jelas.";
  if (label === "Ambil foto bagian samping kanan") return "Foto sisi kanan kendaraan utuh, dari ujung depan sampai belakang.";
  if (label === "Ambil foto bagian samping kiri") return "Foto sisi kiri kendaraan utuh, dari ujung depan sampai belakang.";
  if (label === "Foto interior dashboard dan odometer") return "Foto dashboard dengan angka odometer terbaca jelas.";
  if (label === "Foto nomor rangka / VIN") return "Foto nomor rangka/VIN jika aman dan mudah diakses.";
  if (label === "Foto motor dari sudut depan samping") return "Foto bagian depan motor dari sudut yang menunjukkan kondisi dan plat nomor.";
  if (label === "Foto salah satu sisi motor secara penuh") return "Foto sisi motor secara utuh dari depan sampai belakang.";
  if (label === "Foto panel speedometer saat kontak ON") return "Foto panel speedometer dengan angka odometer terbaca jelas.";
  return "Foto kondisi kendaraan saat ini.";
}

function VehiclePhotoSlot({ slot, intake, onCapture, onUpload, onRemove, onEnlargeImage }) {
  const status = intake?.status;
  const done = status === "done";
  const busy = status === "checking" || status === "analyzing";
  const semua = intake?.damages || [];
  // Berat/ringan DINILAI MESIN (field `berat`), bukan dihitung ulang di sini — supaya
  // penyaringan di mesin dan tampilan di layar tidak bisa berbeda pendapat.
  const berat = semua.filter(temuanIniBerat);
  const ringan = semua.filter((d) => !berat.includes(d));
  const peringatanSlot = intake?.identity ? peringatanSisiSlot(slot.label, intake.identity) : null;
  const peringatanProfilFoto = intake?.identity ? peringatanProfil(slot.label, intake.identity) : null;
  const sisi = intake?.identity ? sisiTerlihat(intake.identity) : null;

  return (
    <div className={cls("rounded-[9px] border px-2.5 py-2", done ? "border-[#D8E1EA] bg-[#F8FBFE]" : "border-slate-200 bg-white")}>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2">
          <span className={cls("mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", done ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent")}>
            <Check className="h-3 w-3" />
          </span>
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold leading-4 tracking-tight text-slate-900">{getVehiclePhotoTitle(slot.label)}</span>
            <span className="block text-[12px] leading-4 text-slate-500">{getVehiclePhotoHelper(slot.label)}</span>
          </span>
        </div>
        <div className="flex shrink-0 gap-1.5 sm:justify-end">
          <button
            type="button"
            onClick={onCapture}
            disabled={busy}
            className={cls(
              "inline-flex h-7 items-center justify-center gap-1 rounded-[7px] border px-2 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
              done ? "border-[#D5DDE6] bg-white text-slate-700 hover:bg-slate-50" : "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82] hover:bg-[#E5F1FA]",
            )}
          >
            <Camera className="h-3 w-3" />
            {done ? "Ulangi foto" : "Buka kamera"}
          </button>
          <button
            type="button"
            onClick={onUpload}
            disabled={busy}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-[7px] border border-[#D5DDE6] bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="h-3 w-3" />
            Unggah
          </button>
          {done ? (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-[7px] border border-transparent bg-transparent px-2 text-[11px] font-medium text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-700"
            >
              <Trash2 className="h-3 w-3" />
              Hapus
            </button>
          ) : null}
        </div>
      </div>

      {status ? (
        <div className="mt-1.5 space-y-1 pl-6 text-[11px] leading-4">
          {busy ? (
            <div className="flex items-center gap-2 text-slate-500">
              <span className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-[#0A4D82]" />
              {intake?.label || "Memeriksa…"}
            </div>
          ) : status === "rejected" ? (
            <div className="rounded-[8px] border border-red-300 bg-red-50 px-2 py-1 font-semibold text-red-800">
              ✕ Foto ditolak{intake?.reason ? `: ${intake.reason}` : "."}
            </div>
          ) : status === "no-engine" ? (
            <div className="rounded-[8px] border border-amber-300 bg-amber-50 px-2 py-1 text-amber-800">
              ⚠ Mesin analisa foto tidak aktif. Foto disimpan tanpa pemeriksaan otomatis.
            </div>
          ) : status === "error" ? (
            <div className="rounded-[8px] border border-red-300 bg-red-50 px-2 py-1 text-red-800">
              ⚠ Pemeriksaan gagal{intake?.reason ? `: ${intake.reason}` : "."}
            </div>
          ) : done ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[72px_minmax(0,1fr)]">
              {intake.forwardImageBase64 ? (
                <button
                  type="button"
                  onClick={() => onEnlargeImage(intake.forwardImageBase64)}
                  className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[8px] border border-slate-200"
                  title="Lihat foto"
                >
                  <img src={intake.forwardImageBase64} alt="Pratinjau foto" className="h-full w-full object-cover" />
                </button>
              ) : null}
              {/*
                Dua kotak BERLABEL — "Pemeriksaan lokal" (di mesin sendiri) dan "Analisa AI"
                (VLM). Saat pipeline foto dipindahkan ke alur ini, labelnya sempat hilang
                sehingga hasil AI tampil sebagai satu baris polos dan pemakai mengira
                analisanya tidak jalan sama sekali. Memisahkan keduanya juga penting supaya
                jelas mana yang dihitung lokal dan mana yang dari AI.
              */}
              <div className="space-y-1.5">
                {peringatanSlot ? (
                  <div className="rounded-[8px] border border-red-300 bg-red-50 px-2 py-1 font-semibold text-red-800">✕ {peringatanSlot}</div>
                ) : null}
                {peringatanProfilFoto ? (
                  <div className="rounded-[8px] border border-amber-300 bg-amber-50 px-2 py-1 font-semibold text-amber-800">⚠ {peringatanProfilFoto}</div>
                ) : null}

                <div className="rounded-[8px] border border-slate-200 bg-white px-2 py-1.5">
                  <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">Pemeriksaan lokal</div>
                  <div className="text-slate-700">
                    Sudut: <span className="font-semibold">{labelSudutLokal(intake.angleDetail)}</span>
                    {intake.wasMasked ? <span className="ml-2 text-emerald-700">&bull; plat disamarkan</span> : null}
                    {sisi ? <span className="ml-1 text-slate-500">— sisi <span className="font-semibold">{sisi}</span></span> : null}
                  </div>
                  <div className="text-slate-500">
                    Metadata foto: {intake.exif?.ada
                      ? `${intake.exif.merk || "kamera"}${intake.exif.waktu ? ` · ${intake.exif.waktu}` : ""}`
                      : "tidak ada (indikasi bukan foto kamera)"}
                  </div>
                </div>

                <div className="rounded-[8px] border border-slate-200 bg-white px-2 py-1.5">
                  <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">Analisa AI</div>
                  {semua.length === 0 ? (
                    /* Dulu berbunyi "Tidak ada area yang perlu dicek." — terbaca seolah ada
                       bagian foto yang TIDAK diperiksa. Padahal seluruh foto memang diperiksa;
                       yang nol itu TEMUANNYA. */
                    <div className="text-emerald-700">Sudah diperiksa, tidak ditemukan indikasi kerusakan.</div>
                  ) : (
                    <>
                      {berat.length > 0 ? (
                        <div className="font-semibold text-red-700">{berat.length} indikasi kerusakan BERAT: {berat.map(labelTemuan).join("; ")}</div>
                      ) : (
                        <div className="text-emerald-700">Tidak ada indikasi kerusakan berat.</div>
                      )}
                      {ringan.length > 0 ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-[10px] text-slate-500">{ringan.length} kemungkinan lecet/baret halus — tidak menentukan untuk TLO (klik untuk lihat)</summary>
                          <ul className="ml-4 mt-0.5 list-disc text-slate-500">
                            {ringan.map((d, i) => <li key={i}>{labelTemuan(d)}</li>)}
                          </ul>
                          <div className="mt-0.5 text-[10px] italic text-slate-400">
                            Sekitar separuh foto mobil bersih pun memunculkan temuan seperti ini
                            (pantulan cat, list bodi, emblem). Perlu dilihat mata petugas.
                            Angka dalam kurung adalah berapa kali temuan itu muncul dari
                            beberapa kali pemeriksaan atas foto yang sama — makin kecil, makin goyah.
                          </div>
                        </details>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function VehicleFinalCheckSummary({ flowType, photoIntake, finalCheck, onPeriksaUlang, onOpenLog }) {
  if (!finalCheck) return null;
  if (finalCheck.loading) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-[10px] border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        <span className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-[#0A4D82]" />
        Menyusun kesimpulan pemeriksaan…
      </div>
    );
  }
  if (finalCheck.error) {
    return (
      <div className="mt-2 rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
        <span className="font-semibold">Pemeriksaan gagal.</span> {finalCheck.error}
        <button type="button" onClick={onPeriksaUlang} className="ml-2 inline-flex h-6 items-center rounded-[6px] border border-current px-2 text-[10px] font-semibold">
          Coba lagi
        </button>
      </div>
    );
  }
  if (!finalCheck.keputusan) return null;

  const R = finalCheck;
  const lolos = R.keputusan.hasil === "LOLOS";
  const kuat = R.keputusan.tingkat === "indikasi_kuat";
  const isTlo = flowType === "carTlo";
  const berat = temuanBerat(photoIntake);
  const kondisi = String(R.vlm?.kondisi_keseluruhan || "").toUpperCase();
  const rusakBerat = R.vlm?.kerusakan_struktural === true || /RUSAK BERAT|BANGKAI|TOTAL LOSS/.test(kondisi) || berat.length > 0;
  const fotoSelesai = Object.keys(photoIntake).filter((k) => photoIntake[k]?.status === "done");

  const dasar = [];
  if (R.vlm?.cocok_data_pengajuan === true) dasar.push("kendaraan pada foto sesuai data pengajuan");
  if (R.platCocok === true) dasar.push("nomor polisi pada foto cocok dengan formulir");
  if (fotoSelesai.length >= 4) dasar.push("keempat sisi kendaraan terekam lengkap, sisi kiri dan kanan terbukti berbeda");
  if (R.vlm?.satu_kendaraan !== false) dasar.push("seluruh foto menampilkan satu kendaraan yang sama");
  if (R.sesi?.status === "wajar") dasar.push("foto diambil dalam satu sesi pemotretan");
  if (!rusakBerat) dasar.push("tidak ditemukan indikasi kerusakan berat atau struktural");

  const belum = [];
  if (R.platCocok === null || R.platCocok === undefined) {
    belum.push(
      R.platSebab === "formulir_kosong"
        ? "nomor polisi belum diisi di formulir, jadi tidak ada yang bisa dibandingkan dengan foto"
        : R.platSebab === "formulir_kosong_dan_plat_tak_terbaca"
          ? "nomor polisi belum diisi di formulir dan juga tidak terbaca pada foto"
          : "nomor polisi tidak terbaca pada foto",
    );
  }
  if (R.sesi?.status === "tidak_tersedia") belum.push("waktu pengambilan foto tidak dapat dipastikan (foto diunggah, bukan dijepret di aplikasi)");

  return (
    <div className={cls(
      "mt-2 overflow-hidden rounded-[10px] border text-[11px]",
      lolos ? "border-emerald-300 bg-emerald-50/70 text-emerald-950" : kuat ? "border-red-300 bg-red-50/70 text-red-950" : "border-amber-300 bg-amber-50/70 text-amber-950",
    )}>
      <div className="flex flex-wrap items-center gap-2 px-3 pb-1.5 pt-2">
        <span className="text-[10px] font-bold uppercase tracking-wide opacity-60">Kesimpulan pemeriksaan foto{isTlo ? " — TLO" : ""}</span>
        <span className={cls("rounded-full px-2 py-0.5 text-[10px] font-bold text-white", lolos ? "bg-emerald-600" : kuat ? "bg-red-600" : "bg-amber-500")}>
          {lolos ? "DAPAT TERBIT STP" : kuat ? "PERLU SURVEI FISIK" : "PERLU REVIEW PETUGAS"}
        </span>
        <span className="ml-auto text-[10px] opacity-60">{fotoSelesai.length} foto diperiksa</span>
      </div>
      <div className="px-3 pb-2 leading-5">
        {lolos ? (
          <>Mempertimbangkan {dasar.join(", ")} — pengajuan ini <b>dapat diterbitkan secara STP</b> tanpa survei fisik.</>
        ) : (
          <>Mempertimbangkan {R.keputusan.alasan.join("; ").replace(/\.$/, "")} — pengajuan ini <b>belum dapat diterbitkan secara STP</b> dan diteruskan untuk {kuat ? "survei fisik" : "review petugas"}.</>
        )}
        {belum.length ? <div className="mt-1 opacity-80">Tidak dapat dinilai: {belum.join("; ")}.</div> : null}
        {isTlo ? <div className="mt-1 text-[10px] opacity-70">Lecet dan baret halus tidak menjadi pertimbangan pada TLO karena kerusakan sebagian tidak dijamin.</div> : null}
      </div>
      {rusakBerat ? (
        <div className="border-t border-current/15 px-3 py-2">
          <span className="font-semibold text-red-700">Indikasi kerusakan berat{kondisi ? ` (${kondisi})` : ""}:</span>{" "}
          {berat.length ? berat.slice(0, 4).map((t) => `${t.type} pada ${t.panel}`).join("; ") : "terdeteksi dari penilaian keseluruhan foto"}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 border-t border-current/15 bg-white/50 px-3 py-1.5">
        <button type="button" onClick={onPeriksaUlang} className="inline-flex h-7 items-center rounded-[7px] border border-current bg-white px-3 text-[11px] font-semibold">
          Periksa ulang
        </button>
        <button type="button" onClick={onOpenLog} className="inline-flex h-7 items-center rounded-[7px] border border-current bg-white px-3 text-[11px] font-semibold">
          Rincian
        </button>
      </div>
    </div>
  );
}

function VehicleUnderwritingCard({
  flowType,
  vehicle,
  index,
  onUpdateVehicle,
  photoIntake = {},
  finalCheck = null,
  onOpenCamera = () => {},
  onUploadPhoto = () => {},
  onRemovePhoto = () => {},
  onPeriksaUlang = () => {},
  onEnlargeImage = () => {},
  onOpenLog = () => {},
}) {
  const detailsOpen = vehicle.uwDetailsOpen !== false;
  const vehicleLabel = String(vehicle.quote?.vehicleName || "").trim() || vehicle.title || `Kendaraan ${index + 1}`;
  const existingDamageStatus = vehicle.underwriting.existingDamageStatus || "";
  const claimHistoryValue = vehicle.underwriting.claimHistory || "";
  const hasClaimHistory = Boolean(claimHistoryValue && claimHistoryValue !== "Tidak Ada");
  const equipmentState = vehicle.quote.extensions?.equipment || {};
  const equipmentStatus = equipmentState.status || (equipmentState.enabled || equipmentState.amount || equipmentState.description || equipmentState.inclusion ? "yes" : "");
  const equipmentInclusion = equipmentState.inclusion || "";
  const updateVehicleData = (patch) => onUpdateVehicle({ vehicle: { ...vehicle.vehicle, ...patch } }, false);
  const updateUnderwriting = (patch) => onUpdateVehicle({ underwriting: { ...vehicle.underwriting, ...patch } }, false);
  const stnkUploaded = Boolean(vehicle.uploads?.stnk);
  const captureStnk = () => {
    const fallbackData = {
      motor: [
        { plateNumber: "B 4123 UYT", ownerNameOnStnk: "Rama Pratama", chassisNumber: "MH1JM8112PK123456", engineNumber: "JM81E1234567" },
        { plateNumber: "D 2218 RMA", ownerNameOnStnk: "Nadia Permata", chassisNumber: "MH3SG5620RJ234567", engineNumber: "G3L8E2345678" },
      ],
      carComp: [
        { plateNumber: "B 1458 NZX", ownerNameOnStnk: "Bimo Santoso", chassisNumber: "LGXCE4CB8R1234567", engineNumber: "ATTO3EV123456" },
        { plateNumber: "D 2205 ION", ownerNameOnStnk: "Karina Putri", chassisNumber: "KMHKR81EVPJ234567", engineNumber: "EVION2345678" },
      ],
      carTlo: [
        { plateNumber: "B 1724 AQA", ownerNameOnStnk: "Bimo Santoso", chassisNumber: "MHKK1BA3JPK123456", engineNumber: "2NRFKE7654321" },
        { plateNumber: "D 1189 BRV", ownerNameOnStnk: "Karina Putri", chassisNumber: "MHRDG3850NJ234567", engineNumber: "L15ZF2345678" },
      ],
    };
    const extractedData = fallbackData[flowType]?.[index % 2] || fallbackData.motor[0];
    onUpdateVehicle(
      {
        vehicle: {
          ...vehicle.vehicle,
          ...extractedData,
        },
        uploads: {
          ...vehicle.uploads,
          stnk: true,
        },
      },
      false,
    );
  };
  const updateEquipment = (patch) => onUpdateVehicle(
    {
      quote: {
        ...vehicle.quote,
        extensions: {
          ...vehicle.quote.extensions,
          equipment: {
            ...equipmentState,
            ...patch,
          },
        },
      },
    },
    false,
  );
  const slots = MULTI_VEHICLE_UPLOAD_SLOTS[flowType] || MULTI_VEHICLE_UPLOAD_SLOTS.motor;
  const uploadCount = slots.filter((slot) => vehicle.uploads?.[slot.key]).length;
  const missingCoreItems = [
    !String(vehicle.vehicle.plateNumber || "").trim() ? "TNKB belum diisi" : "",
    !String(vehicle.vehicle.chassisNumber || "").trim() ? "rangka belum diisi" : "",
    !String(vehicle.vehicle.engineNumber || "").trim() ? "mesin belum diisi" : "",
  ].filter(Boolean);
  const materialFactItems = [
    flowType !== "motor" && !String(equipmentStatus || "").trim() ? "aksesori belum dipilih" : "",
    flowType === "carComp" && !String(existingDamageStatus || "").trim() ? "kondisi belum dipilih" : "",
    !String(claimHistoryValue || "").trim() ? "klaim belum dipilih" : "",
  ].filter(Boolean);
  const missingDataCount = missingCoreItems.length + materialFactItems.length;
  const closedSummary = `${missingDataCount ? `${missingDataCount} data belum lengkap` : "Data lengkap"} · ${uploadCount}/${slots.length} foto`;
  return (
    <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <button type="button" onClick={() => onUpdateVehicle({ uwDetailsOpen: !detailsOpen }, false)} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
          <div className="flex min-w-0 items-center gap-2 text-[#0A4D82]">
            <FileText className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold">{vehicleLabel}</div>
              <div className="mt-0.5 truncate text-[12px] text-slate-500">{closedSummary}</div>
            </div>
          </div>
          <ChevronDown className={cls("h-4 w-4 shrink-0 text-slate-500 transition", detailsOpen && "rotate-180")} />
        </button>
      </div>
      {detailsOpen ? (
        <div className="border-t border-[#D6E0EA] bg-white/70 px-3.5 py-4 md:px-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel label="Nomor Polisi / TNKB" required />
              <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <TextInput value={vehicle.vehicle.plateNumber} onChange={(value) => updateVehicleData({ plateNumber: value.toUpperCase() })} placeholder="Contoh: B 1234 XYZ" />
                <button
                  type="button"
                  onClick={captureStnk}
                  className="inline-flex h-10 w-[124px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#D5DDE6] bg-white px-3 text-[13px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE]"
                >
                  <Upload className="h-4 w-4" />
                  {stnkUploaded ? "Unggah ulang" : "Unggah STNK"}
                </button>
              </div>
            </div>
            <div>
              <FieldLabel label="Nama Pemilik sesuai STNK" />
              <TextInput value={vehicle.vehicle.ownerNameOnStnk || ""} onChange={(value) => updateVehicleData({ ownerNameOnStnk: value })} placeholder="Masukkan nama pemilik sesuai STNK" />
            </div>
            <div>
              <FieldLabel label="Nomor Rangka" required />
              <TextInput value={vehicle.vehicle.chassisNumber} onChange={(value) => updateVehicleData({ chassisNumber: value.toUpperCase() })} placeholder="Masukkan nomor rangka" />
            </div>
            <div>
              <FieldLabel label="Nomor Mesin" required />
              <TextInput value={vehicle.vehicle.engineNumber} onChange={(value) => updateVehicleData({ engineNumber: value.toUpperCase() })} placeholder="Masukkan nomor mesin" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="text-[14px] font-semibold tracking-tight text-slate-900">Kondisi & riwayat kendaraan</div>
          {flowType !== "motor" ? (
            <div className="rounded-[10px] border border-[#D8E1EA] bg-white px-2.5 py-2">
              <div className="space-y-2.5">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium leading-5 text-slate-700 md:text-[13px]">Aksesori/perlengkapan non-standar pada kendaraan?<span className="text-[#F5A623]"> *</span></div>
                    <div className="mt-0.5 text-[11px] leading-4 text-slate-500">Contoh: dashcam, audio tambahan, velg non-standar.</div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 md:w-[176px]">
                    <button
                      type="button"
                      onClick={() => updateEquipment({ status: "none", enabled: false, amount: "", inclusion: "", declaredValue: "", description: "" })}
                      className={cls(
                        "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                      equipmentStatus === "none" ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                      )}
                    >
                      Tidak ada
                    </button>
                    <button
                      type="button"
                      onClick={() => updateEquipment({ status: "yes", enabled: false, amount: "", inclusion: "", description: equipmentState.description || "" })}
                      className={cls(
                        "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                        equipmentStatus === "yes" ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                      )}
                    >
                      Ada
                    </button>
                  </div>
                </div>
              </div>
              {equipmentStatus === "yes" ? (
                <div className="mt-2.5 grid gap-2.5 md:grid-cols-2">
                  <div>
                    <FieldLabel label="Rincian" required />
                    <TextInput value={equipmentState.description || ""} onChange={(value) => updateEquipment({ description: value })} placeholder="Dashcam, audio tambahan, velg" />
                  </div>
                  <div>
                    <FieldLabel label="Total nilai" required />
                    <CurrencyInput
                      value={equipmentInclusion === "additional" ? equipmentState.amount : equipmentState.declaredValue}
                      onChange={(value) => {
                        if (equipmentInclusion === "additional") updateEquipment({ amount: value, enabled: parseNumber(value) > 0 });
                        else updateEquipment({ declaredValue: value });
                      }}
                      placeholder="Masukkan total nilai"
                    />
                  </div>
                  <div className="grid gap-2 md:col-span-2 md:flex md:items-center md:gap-3">
                    <div className="text-[12px] font-semibold text-slate-800 md:w-[76px] md:shrink-0">Nilai ini <span className="text-[#F5A623]">*</span></div>
                    <div className="grid gap-2 md:flex md:w-auto md:items-center">
                      <button
                        type="button"
                        onClick={() => updateEquipment({ inclusion: "included", enabled: false, amount: "", declaredValue: equipmentState.declaredValue || equipmentState.amount || "" })}
                        className={cls(
                          "flex min-h-10 items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition md:min-w-[220px] md:justify-center",
                          equipmentInclusion === "included" ? "border-[#0A4D82] bg-[#F0F7FD]" : "border-slate-200 bg-white hover:border-[#A9C7E3]",
                        )}
                      >
                        <span className={cls("inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", equipmentInclusion === "included" ? "border-[#0A4D82] bg-[#0A4D82]" : "border-slate-300")}>
                          {equipmentInclusion === "included" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                        </span>
                        <span className="text-[13px] font-semibold text-slate-900">Sudah masuk nilai kendaraan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateEquipment({ inclusion: "additional", amount: equipmentState.amount || equipmentState.declaredValue || "", enabled: parseNumber(equipmentState.amount || equipmentState.declaredValue) > 0 })}
                        className={cls(
                          "flex min-h-10 items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition md:min-w-[220px] md:justify-center",
                          equipmentInclusion === "additional" ? "border-[#0A4D82] bg-[#F0F7FD]" : "border-slate-200 bg-white hover:border-[#A9C7E3]",
                        )}
                      >
                        <span className={cls("inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", equipmentInclusion === "additional" ? "border-[#0A4D82] bg-[#0A4D82]" : "border-slate-300")}>
                          {equipmentInclusion === "additional" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                        </span>
                        <span className="text-[13px] font-semibold text-slate-900">Tambahkan ke pertanggungan</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {flowType === "carComp" ? (
            <div className="rounded-[10px] border border-[#D8E1EA] bg-white px-2.5 py-2">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium leading-5 text-slate-700 md:text-[13px]">Kerusakan pada kendaraan saat ini?<span className="text-[#F5A623]"> *</span></div>
                  <div className="mt-0.5 text-[11px] leading-4 text-slate-500">Contoh: baret, penyok, retak kaca, lampu pecah.</div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 md:w-[176px]">
                  <button
                    type="button"
                    onClick={() => updateUnderwriting({ existingDamageStatus: "none", existingDamageDescription: "" })}
                    className={cls(
                      "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                      existingDamageStatus === "none" ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                    )}
                  >
                    Tidak ada
                  </button>
                  <button
                    type="button"
                    onClick={() => updateUnderwriting({ existingDamageStatus: "yes", existingDamageDescription: vehicle.underwriting.existingDamageDescription || "" })}
                    className={cls(
                      "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                      existingDamageStatus === "yes" ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                    )}
                  >
                    Ada
                  </button>
                </div>
              </div>
              {existingDamageStatus === "yes" ? (
                <div className="mt-2.5">
                  <FieldLabel label="Area kerusakan" required />
                  <TextInput
                    value={vehicle.underwriting.existingDamageDescription || ""}
                    onChange={(value) => updateUnderwriting({ existingDamageDescription: value })}
                    placeholder="Contoh: bumper depan kiri, pintu kanan, kaca depan"
                  />
                  <div className="mt-1 text-[11px] leading-4 text-slate-500">
                    Kerusakan dicatat sebagai kondisi awal; klaim mengikuti ketentuan polis.
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="rounded-[10px] border border-[#D8E1EA] bg-white px-2.5 py-2">
            <div className="space-y-2.5">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium leading-5 text-slate-700 md:text-[13px]">Klaim asuransi kendaraan dalam 3 tahun terakhir?<span className="text-[#F5A623]"> *</span></div>
                  <div className="mt-0.5 text-[11px] leading-4 text-slate-500">Termasuk klaim yang disetujui, ditolak, atau masih diproses.</div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 md:w-[176px]">
                  <button
                    type="button"
                    onClick={() => updateUnderwriting({ claimHistory: "Tidak Ada" })}
                    className={cls(
                      "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                      claimHistoryValue === "Tidak Ada" ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                    )}
                  >
                    Tidak ada
                  </button>
                  <button
                    type="button"
                    onClick={() => updateUnderwriting({ claimHistory: hasClaimHistory ? claimHistoryValue : "Ada 1 Klaim" })}
                    className={cls(
                      "h-8 rounded-[8px] border px-2 text-[12px] font-medium transition",
                      hasClaimHistory ? "border-[#0A4D82] bg-[#F0F7FD] text-[#0A4D82]" : "border-slate-200 bg-white text-slate-700 hover:border-[#A9C7E3]",
                    )}
                  >
                    Ada
                  </button>
                </div>
              </div>

              {hasClaimHistory ? (
                <div className="grid gap-2 md:grid-cols-[140px_minmax(0,1fr)] md:items-center">
                  <div className="text-[12px] font-semibold text-slate-800">Jumlah klaim <span className="text-[#F5A623]">*</span></div>
                  <div className="grid gap-2 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => updateUnderwriting({ claimHistory: "Ada 1 Klaim" })}
                      className={cls(
                        "flex min-h-10 items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition",
                        claimHistoryValue === "Ada 1 Klaim" ? "border-[#0A4D82] bg-[#F0F7FD]" : "border-slate-200 bg-white hover:border-[#A9C7E3]",
                      )}
                    >
                      <span className={cls("inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", claimHistoryValue === "Ada 1 Klaim" ? "border-[#0A4D82] bg-[#0A4D82]" : "border-slate-300")}>
                        {claimHistoryValue === "Ada 1 Klaim" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                      </span>
                      <span className="text-[13px] font-semibold text-slate-900">1 klaim</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateUnderwriting({ claimHistory: "Ada Lebih dari 1 Klaim" })}
                      className={cls(
                        "flex min-h-10 items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition",
                        claimHistoryValue === "Ada Lebih dari 1 Klaim" ? "border-[#0A4D82] bg-[#F0F7FD]" : "border-slate-200 bg-white hover:border-[#A9C7E3]",
                      )}
                    >
                      <span className={cls("inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", claimHistoryValue === "Ada Lebih dari 1 Klaim" ? "border-[#0A4D82] bg-[#0A4D82]" : "border-slate-300")}>
                        {claimHistoryValue === "Ada Lebih dari 1 Klaim" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                      </span>
                      <span className="text-[13px] font-semibold text-slate-900">Lebih dari 1 klaim</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          </div>
          <div className="space-y-2 pt-1">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[14px] font-semibold tracking-tight text-slate-900">Foto Kondisi Kendaraan Saat Ini<span className="text-[#F5A623]"> *</span></div>
              <div className={cls("text-[11px] font-semibold leading-4", uploadCount === slots.length ? "text-emerald-700" : "text-slate-500")}>
                {uploadCount}/{slots.length} foto lengkap
              </div>
            </div>
            <div className="space-y-1.5" aria-label="Daftar foto kendaraan standar">
              {slots.map((slot) => (
                <VehiclePhotoSlot
                  key={slot.key}
                  slot={slot}
                  intake={photoIntake[slot.label]}
                  onCapture={() => onOpenCamera(slot.label)}
                  onUpload={() => onUploadPhoto(slot.label)}
                  onRemove={() => onRemovePhoto(slot.label)}
                  onEnlargeImage={onEnlargeImage}
                />
              ))}
            </div>
            <VehicleFinalCheckSummary flowType={flowType} photoIntake={photoIntake} finalCheck={finalCheck} onPeriksaUlang={onPeriksaUlang} onOpenLog={onOpenLog} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/*
  Panel "Ringkasan" setelah Cek Premi — disamakan PERSIS dengan properti: hanya Premi,
  Premi Perluasan (bila ada), dan Biaya Meterai, lalu kotak Total Pembayaran, lalu tombol
  lanjut DI DALAM panel. Versi lama (PolicySummaryPanel) menampilkan Jumlah Kendaraan &
  Total Harga Pertanggungan dan tombolnya terpisah di bawah halaman — itu yang membuatnya
  terlihat beda sendiri dari properti.
*/
function VehicleSummaryPanel({ policyTotals, canContinue, onContinue }) {
  return (
    <aside className="h-fit rounded-[6px] bg-[#004B78] p-5 text-white">
      <div className="flex items-center gap-2 text-[16px] font-bold">
        <Wallet className="h-4 w-4" />
        Ringkasan
      </div>
      <div className="mt-4 space-y-3 text-[14px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/85">Premi</span>
          <span className="font-bold text-white">IDR {formatRupiah(policyTotals.mainPremium)}</span>
        </div>
        {policyTotals.extensionPremium > 0 ? (
          <div className="flex items-center justify-between gap-4">
            <span className="text-white/85">Premi Perluasan</span>
            <span className="font-bold text-white">IDR {formatRupiah(policyTotals.extensionPremium)}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/85">Biaya Meterai</span>
          <span className="font-bold text-white">IDR {formatRupiah(policyTotals.stampDuty)}</span>
        </div>
      </div>
      <div className="mt-4 border-t border-white/20 pt-4">
        <div className="rounded-[6px] bg-white/12 p-4">
          <div className="text-[14px] font-semibold text-white">Total Pembayaran</div>
          <div className="mt-2 text-[20px] font-bold text-white">IDR {formatRupiah(policyTotals.totalPremium)}</div>
        </div>
      </div>
      <button
        type="button"
        disabled={!canContinue}
        onClick={onContinue}
        className={cls(
          "mt-4 flex h-[48px] w-full items-center justify-center rounded-[6px] text-sm font-bold uppercase tracking-wide text-white shadow-sm",
          canContinue ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400",
        )}
      >
        Isi Data
      </button>
    </aside>
  );
}

function PolicySummaryPanel({ title, policyTotals, showPricing }) {
  return (
    <aside className="h-fit rounded-2xl bg-[#0A4D82] p-5 text-white shadow-lg">
      <div className="flex items-center gap-2 text-[18px] font-bold">
        <Wallet className="h-5 w-5" />
        Ringkasan Polis
      </div>
      <div className="mt-1 text-sm text-white/75">{title}</div>
      <div className="mt-4 border-t border-white/15 pt-3">
        <div className="flex justify-between py-2 text-sm"><span className="text-white/70">Jumlah Kendaraan</span><span>{String(policyTotals.vehicleQuotes.length)}</span></div>
        <div className="flex justify-between py-2 text-sm"><span className="text-white/70">Total Harga Pertanggungan</span><span>Rp {formatRupiah(policyTotals.marketValue)}</span></div>
      </div>
      <div className="mt-3 border-t border-white/15 pt-3">
        <div className="flex justify-between py-2 text-sm"><span className="text-white/70">Premi</span><span>{showPricing ? `Rp ${formatRupiah(policyTotals.mainPremium)}` : "-"}</span></div>
        <div className="flex justify-between py-2 text-sm"><span className="text-white/70">Premi Perluasan</span><span>{showPricing ? `Rp ${formatRupiah(policyTotals.extensionPremium)}` : "-"}</span></div>
        <div className="flex justify-between py-2 text-sm"><span className="text-white/70">Biaya Meterai</span><span>{showPricing ? `Rp ${formatRupiah(policyTotals.stampDuty)}` : "-"}</span></div>
      </div>
      <div className="mt-4 rounded-xl bg-white/10 p-4">
        <div className="text-sm text-white/75">Total Pembayaran</div>
        <div className="mt-2 text-right text-[28px] font-bold leading-tight">Rp {showPricing ? formatRupiah(policyTotals.totalPremium) : "-"}</div>
      </div>
    </aside>
  );
}

export default function MultiVehicleFlow({
  step,
  setStep,
  entryMode,
  flowType,
  productTitle,
  policyForm,
  setPolicyForm,
  vehicles,
  setVehicles,
  customerOptions = [],
  flowModeAction = null,
  sharedPreview = false,
  onSendIndicativeOffer = null,
  onSendFinalOffer = null,
  photoIntakeByVehicle = {},
  finalCheckByVehicle = {},
  onOpenCamera = () => {},
  onUploadPhoto = () => {},
  onRemovePhoto = () => {},
  onPeriksaUlang = () => {},
  onEnlargeImage = () => {},
  onOpenLog = () => {},
}) {
  const isInternalMode = entryMode === "internal";
  /*
    Identitas calon pemegang polis (nama/tipe nasabah/HP/email) ditempatkan di LANGKAH 2
    untuk alur nasabah — mengembalikan desain awal: langkah 1 hanya berisi informasi
    MINIMUM yang dibutuhkan untuk menghitung premi, sehingga nasabah bisa mendapat indikasi
    harga dulu sebelum menyerahkan data dirinya.

    Dua pengecualian sengaja tetap di langkah 1:
    - INTERNAL: petugas memulai dari pencarian CIF nasabah, jadi identitas justru pintu masuknya.
    - sharedPreview: nasabah sedang MENINJAU penawaran yang sudah disiapkan internal —
      datanya harus terlihat untuk diperiksa, bukan disembunyikan ke langkah berikutnya.
  */
  const movePolicyIdentityToStepTwo = !isInternalMode && !sharedPreview;
  const policyTotals = useMemo(() => calculateMultiVehiclePolicy(flowType, vehicles), [flowType, vehicles]);
  const vehicleTerms = useMemo(() => buildMultiVehicleTerms(flowType, vehicles), [flowType, vehicles]);
  const totalVehicleTerms = vehicleTerms.clauses.length + vehicleTerms.warranties.length;
  const stepOnePendingItems = useMemo(
    () =>
      getMultiVehicleStepOnePendingItems({
        flowType,
        insuredName: policyForm.insuredName,
        phone: policyForm.phone,
        email: policyForm.email,
        vehicles,
        requireCustomerIdentity: !movePolicyIdentityToStepTwo,
      }),
    [flowType, movePolicyIdentityToStepTwo, policyForm.email, policyForm.insuredName, policyForm.phone, vehicles],
  );
  const stepTwoPendingItems = useMemo(
    () =>
      getMultiVehicleStepTwoPendingItems({
        flowType,
        customerType: policyForm.customerType,
        idNumber: policyForm.idNumber,
        insuredName: policyForm.insuredName,
        address: policyForm.address,
        email: policyForm.email,
        phone: policyForm.phone,
        coverageStartDate: policyForm.coverageStartDate,
        coverageEndDate: policyForm.coverageEndDate,
        vehicles,
      }),
    [flowType, policyForm.address, policyForm.coverageEndDate, policyForm.coverageStartDate, policyForm.customerType, policyForm.email, policyForm.idNumber, policyForm.insuredName, policyForm.phone, vehicles],
  );
  const showPricing = Boolean(policyForm.quoted || step > 1);
  /*
    Panel ringkasan di kolom kanan hanya untuk alur NASABAH — sama seperti properti, yang
    di mode internal menumpuk ke bawah dan memakai tombol aksi di bagian bawah halaman
    (petugas punya aksi tambahan "Kirim Penawaran Awal" yang tidak muat di panel).
  */
  const showSummarySidebar = showPricing && !isInternalMode;
  const reviewPendingItems = useMemo(() => getMultiVehicleReviewPendingItems(policyTotals.status), [policyTotals.status]);
  const stepTwoBlockingItems = useMemo(() => stepTwoPendingItems.concat(reviewPendingItems), [reviewPendingItems, stepTwoPendingItems]);
  const canQuote = stepOnePendingItems.length === 0;
  const canAdvanceStepOne = canQuote && policyForm.quoted;
  const dataConfirmed = Boolean(policyForm.dataConfirmed);
  const requiresSharedOfferDataConfirmation = !isInternalMode && Boolean(sharedPreview || policyForm.requiresDataConfirmation || policyForm.preparedByInternal || policyForm.sharedOfferSnapshot);
  const requiresPolicyConsent = !isInternalMode;
  const hasRequiredDataConfirmation = !requiresSharedOfferDataConfirmation || dataConfirmed;
  const hasRequiredSpauConsent = !requiresPolicyConsent || Boolean(policyForm.consentApproved);
  const canAdvanceStepTwo = stepTwoBlockingItems.length === 0;
  const canCustomerProceedToPayment = canAdvanceStepTwo && hasRequiredDataConfirmation;
  const dataConfirmationSignatureRef = React.useRef("");
  const dataConfirmationSignature = useMemo(
    () => JSON.stringify({
      policy: {
        insuredName: policyForm.insuredName,
        selectedCustomerCif: policyForm.selectedCustomerCif,
        customerType: policyForm.customerType,
        idNumber: policyForm.idNumber,
        address: policyForm.address,
        phone: policyForm.phone,
        email: policyForm.email,
        coverageStartDate: policyForm.coverageStartDate,
        coverageEndDate: policyForm.coverageEndDate,
      },
      vehicles,
    }),
    [
      policyForm.address,
      policyForm.coverageEndDate,
      policyForm.coverageStartDate,
      policyForm.customerType,
      policyForm.email,
      policyForm.idNumber,
      policyForm.insuredName,
      policyForm.phone,
      policyForm.selectedCustomerCif,
      vehicles,
    ],
  );
  const [quoteAttempted, setQuoteAttempted] = React.useState(false);
  const [stepTwoSubmitAttempted, setStepTwoSubmitAttempted] = React.useState(false);
  const [editingSection, setEditingSection] = React.useState("");
  const [policyConsentOpen, setPolicyConsentOpen] = React.useState(false);
  const paymentPendingItems = [];
  if (requiresSharedOfferDataConfirmation && !dataConfirmed) paymentPendingItems.push("Periksa dan konfirmasi seluruh data dalam SPAU elektronik terlebih dahulu.");
  if (!policyForm.paymentMethod) paymentPendingItems.push("Pilih salah satu metode pembayaran terlebih dahulu.");
  if (requiresPolicyConsent && !policyForm.consentApproved) paymentPendingItems.push("Buka dan setujui Syarat dan Ketentuan Persetujuan atas SPAU elektronik ini.");
  const canPay = Boolean(hasRequiredDataConfirmation && hasRequiredSpauConsent && policyForm.paymentMethod && !policyForm.paymentStatus);
  const customerKeyword = String(policyForm.insuredName || "").trim().toLowerCase();
  const allowCustomerLookup = customerOptions.length > 0;
  const selectedCustomer = Boolean(policyForm.selectedCustomerCif);
  const policySectionLocked = sharedPreview && editingSection !== "policy";
  const vehicleSectionLocked = sharedPreview && editingSection !== "vehicle";
  const sharedEditButton = (section) => (
    <button
      type="button"
      onClick={() => setEditingSection(editingSection === section ? "" : section)}
      className="inline-flex h-9 items-center rounded-[10px] bg-[#0A4D82] px-4 text-sm font-semibold text-white hover:bg-[#0D5B98]"
    >
      {editingSection === section ? "Selesai Edit" : "Edit Data"}
    </button>
  );
  const customerSuggestions = customerKeyword
    ? customerOptions.filter((item) => item.name.toLowerCase().includes(customerKeyword) || item.cif.toLowerCase().includes(customerKeyword)).slice(0, 5)
    : [];
  const updatePolicy = (patch) => setPolicyForm((prev) => ({ ...prev, ...patch }));

  /*
    Field identitas calon pemegang polis — SATU sumber, dipakai di langkah 1 (alur internal &
    tinjau-penawaran) maupun langkah 2 (alur nasabah). Sengaja fungsi biasa yang DIPANGGIL
    ({renderPolicyIdentityFields()}), bukan komponen <X /> yang dibuat saat render — pola yang
    sama seperti sharedEditButton di atas, dan menghindari state field ter-reset tiap render.
    Menduplikasi JSX-nya ke dua tempat berisiko keduanya lama-lama berbeda diam-diam.
  */
  const renderPolicyIdentityFields = () => (
    <>
      <div className="md:col-span-2">
        <FieldLabel label="Nama Calon Pemegang Polis" required icon={<User className="h-3.5 w-3.5" />} />
        <div className="relative">
          <TextInput
            value={policyForm.insuredName || ""}
            onChange={(value) => updatePolicy(
              // `quoted: false` hanya saat field ini ada di LANGKAH 1: mengubah nama di sana
              // membatalkan indikasi premi sehingga harus dihitung ulang. Di langkah 2 premi
              // sudah terkunci — meresetnya akan melempar nasabah mundur ke langkah 1 hanya
              // karena membetulkan ejaan namanya.
              movePolicyIdentityToStepTwo
                ? { insuredName: value, selectedCustomerCif: "" }
                : { insuredName: value, selectedCustomerCif: "", quoted: false },
            )}
            placeholder={allowCustomerLookup ? "Masukkan nama calon pemegang polis atau kode CIF" : "Masukkan nama calon pemegang polis"}
          />
          {allowCustomerLookup && !policySectionLocked && policyForm.insuredName && customerSuggestions.length > 0 && !selectedCustomer ? (
            <div className="absolute z-20 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-lg">
              {customerSuggestions.map((item) => (
                <button
                  key={item.cif}
                  type="button"
                  onClick={() =>
                    updatePolicy({
                      insuredName: `${item.name} - ${item.cif}`,
                      selectedCustomerCif: item.cif,
                      customerType: item.type,
                      phone: item.phone || policyForm.phone,
                      email: item.email || policyForm.email,
                      ...(movePolicyIdentityToStepTwo ? {} : { quoted: false }),
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-slate-50"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">{item.type}</div>
                  </div>
                  <div className="rounded-full bg-[#F8FBFE] px-3 py-1 text-xs font-semibold text-[#0A4D82]">{item.cif}</div>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {allowCustomerLookup && selectedCustomer ? (
          <div className="mt-1 text-xs text-green-600">Data CIF terpilih. Anda akan melanjutkan sebagai nasabah yang sudah terdaftar.</div>
        ) : allowCustomerLookup && policyForm.insuredName ? (
          <div className="mt-1 text-xs text-slate-500">Nama belum cocok dengan CIF simulasi. Sistem akan memperlakukan sebagai nasabah baru.</div>
        ) : null}
      </div>
      {/*
        Samakan dengan ESPPA asli: "Tipe Nasabah" baru muncul SETELAH nama diisi — bukti
        dari tangkapan layar langsung (esppadev.asuransijasindo.co.id), yang kebetulan
        berlawanan dengan asumsi sebelumnya (dulu disamakan "selalu tampil" berdasar
        tangkapan layar lama yang keliru). Layout tetap md:grid-cols-2, jadi begitu field
        ini muncul ia menempati slot yang sama seperti sebelumnya, tidak menggeser field
        lain.
      */}
      {policyForm.insuredName ? (
        <div>
          <FieldLabel label="Tipe Nasabah" required />
          <SelectInput value={policyForm.customerType || ""} onChange={(value) => updatePolicy({ customerType: value })} options={CUSTOMER_TYPES} placeholder="Pilih tipe nasabah" />
        </div>
      ) : null}
      <div>
        <FieldLabel label="Nomor Handphone" required icon={<Phone className="h-3.5 w-3.5" />} />
        <TextInput value={policyForm.phone || ""} onChange={(value) => updatePolicy({ phone: value })} placeholder="Contoh: 081234567890" />
      </div>
      {/* Di langkah 2 email dibuat selebar penuh supaya tidak menyisakan kolom kosong
          sebelum NIK/alamat yang juga selebar penuh. */}
      <div className={movePolicyIdentityToStepTwo ? "md:col-span-2" : undefined}>
        <FieldLabel label="Alamat Email" required icon={<Mail className="h-3.5 w-3.5" />} />
        <TextInput value={policyForm.email || ""} onChange={(value) => updatePolicy({ email: value })} placeholder="Masukkan alamat email" type="email" />
      </div>
    </>
  );

  /*
    Stepper "Langkah 1/2/3" — samakan dengan properti/ESPPA: kotak biru muda di DALAM
    kartu form (EsppaStepperBox), bukan kartu terapung terpisah di hero. Dipakai untuk
    KEDUA mode (nasabah & internal); kartu terapung lama di MotorLatestExact.tsx sudah
    dihapus. Fungsi biasa yang dipanggil ({renderEsppaStepper()}) supaya bisa dipasang
    identik di ketiga kartu step (1/2/3) tanpa menduplikasi markup-nya tiga kali.

    "Langkah 3 Pembayaran" hanya untuk NASABAH — alur internal berhenti di Data
    lalu penawaran dikirim, sama seperti properti.
  */
  const stepTwoLabel = step === 2 ? (canAdvanceStepTwo ? "Siap dibayar" : "Sedang diisi") : step > 2 ? "Selesai" : "Menunggu";
  const stepThreeLabel = step === 3 ? "Dalam proses" : canAdvanceStepTwo ? "Menunggu" : "Tertunda";
  const renderEsppaStepper = () => (
    <EsppaStepperBox>
      <StepNode
        step="Langkah 1"
        title={sharedPreview ? "Tinjau Penawaran" : "Simulasi Premi"}
        subtitle={step === 1 ? "Dalam proses" : "Selesai"}
        active={step === 1}
        done={step > 1}
        variant="esppa"
        icon={<Calculator className="h-[15px] w-[15px]" />}
        onClick={step > 1 ? () => setStep(1) : undefined}
      />
      <StepNode
        step="Langkah 2"
        title="Data"
        subtitle={stepTwoLabel}
        active={step === 2}
        done={!isInternalMode && step > 2}
        variant="esppa"
        icon={<FileText className="h-[15px] w-[15px]" />}
        onClick={canAdvanceStepOne ? () => setStep(2) : undefined}
      />
      {!isInternalMode ? (
        <StepNode
          step="Langkah 3"
          title="Pembayaran"
          subtitle={stepThreeLabel}
          active={step === 3}
          done={false}
          variant="esppa"
          icon={<CreditCard className="h-[15px] w-[15px]" />}
          onClick={canAdvanceStepTwo ? () => setStep(3) : undefined}
        />
      ) : null}
    </EsppaStepperBox>
  );

  React.useEffect(() => {
    const previousSignature = dataConfirmationSignatureRef.current;
    if (dataConfirmed && previousSignature && previousSignature !== dataConfirmationSignature) {
      setPolicyForm((prev) => (prev.dataConfirmed ? { ...prev, dataConfirmed: false } : prev));
    }
    dataConfirmationSignatureRef.current = dataConfirmationSignature;
  }, [dataConfirmationSignature, dataConfirmed, setPolicyForm]);
  React.useEffect(() => {
    if (step !== 2) setStepTwoSubmitAttempted(false);
  }, [flowType, step]);
  const updateVehicle = (vehicleId, patch, resetQuote = true) => {
    setVehicles((prev) =>
      prev.map((vehicle) => {
        if (vehicle.id === vehicleId) return { ...vehicle, ...patch };
        if (patch.detailsOpen) return { ...vehicle, detailsOpen: false };
        if (patch.uwDetailsOpen) return { ...vehicle, uwDetailsOpen: false };
        return vehicle;
      }),
    );
    if (resetQuote) updatePolicy({ quoted: false, paymentStatus: "" });
  };
  const addVehicle = () => {
    setVehicles((prev) => {
      const nextNumericId = prev.reduce((max, vehicle) => {
        const match = String(vehicle.id || "").match(/^vehicle-(\d+)$/);
        return Math.max(max, match ? Number(match[1]) : 0);
      }, 0) + 1;
      return prev.map((vehicle) => ({ ...vehicle, detailsOpen: false })).concat(createMultiVehicleDraft(flowType, prev.length, { id: `vehicle-${nextNumericId}`, detailsOpen: true }));
    });
    updatePolicy({ quoted: false, paymentStatus: "" });
  };
  const removeVehicle = (vehicleId) => {
    setVehicles((prev) =>
      (prev.length === 1 ? prev : prev.filter((vehicle) => vehicle.id !== vehicleId))
        .map((vehicle, index) => ({ ...vehicle, title: `Kendaraan ${index + 1}`, detailsOpen: index === 0 ? vehicle.detailsOpen !== false : vehicle.detailsOpen })),
    );
    updatePolicy({ quoted: false, paymentStatus: "" });
  };
  const scrollToQuoteNotice = () => {
    window.setTimeout(() => {
      document.getElementById("multi-vehicle-quote-notice")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };
  const runQuoteSimulation = () => {
    if (stepOnePendingItems.length) {
      setQuoteAttempted(true);
      updatePolicy({ notice: "", quoted: false, paymentStatus: "" });
      scrollToQuoteNotice();
      return;
    }
    setQuoteAttempted(false);
    updatePolicy({ quoted: true, paymentStatus: "", notice: "" });
  };
  const showStepTwoPendingPrompt = stepTwoSubmitAttempted && !(isInternalMode ? canAdvanceStepTwo : canCustomerProceedToPayment);

  if (step === 2) {
    return (
      <div className="space-y-5">
        {/*
          Samakan dengan ESPPA: "Data", "Informasi Calon Pemegang Polis Lanjutan", dan
          "Informasi Kendaraan Lanjutan" disatukan jadi satu kartu bersambung, pola yang sama
          seperti yang dipakai di step 1 — bukan tiga kotak terpisah berjarak.
        */}
        <div className="vehicle-form-primary-card rounded-2xl border border-[#D8E1EA] bg-white shadow-sm">
        <div className="border-b border-[#D8E1EA] p-4 md:p-5">{renderEsppaStepper()}</div>
        <div className="p-4 text-center md:p-5">
          <div className="text-[26px] font-bold tracking-tight text-slate-900 md:text-[30px]">Data</div>
          <div className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-500 md:text-[15px]">
            {isInternalMode
              ? "Lengkapi dan verifikasi fakta material, data kendaraan, serta dokumen pendukung sebelum penawaran final dikirim. Data yang telah diverifikasi menjadi dasar underwriting, penetapan syarat dan kondisi polis, premi final, serta penerbitan polis."
              : "Lengkapi dan konfirmasi data yang diperlukan dalam SPAU elektronik. Data yang telah terisi sebelumnya, data yang Anda ubah, serta data yang Anda tambahkan akan digunakan sebagai dasar underwriting, perhitungan premi, penerbitan polis, dan layanan klaim sesuai ketentuan polis."}
          </div>
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          {/* Judul tanpa "Lanjutan" saat identitas dasar ikut di sini — bagian ini menjadi
              SATU-SATUNYA tempat data calon pemegang polis diisi, bukan lanjutan dari langkah 1. */}
          <div className="text-[18px] font-bold text-slate-900">
            {movePolicyIdentityToStepTwo ? "Informasi Calon Pemegang Polis" : "Informasi Calon Pemegang Polis Lanjutan"}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {movePolicyIdentityToStepTwo ? renderPolicyIdentityFields() : null}
            <div className="md:col-span-2">
              <FieldLabel label={policyForm.customerType === "Perusahaan / Badan Usaha" ? "NPWP" : "NIK"} required icon={<User className="h-3.5 w-3.5" />} />
              <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <TextInput
                  value={policyForm.idNumber || ""}
                  onChange={(value) => updatePolicy({ idNumber: onlyDigits(value) })}
                  placeholder={policyForm.customerType === "Perusahaan / Badan Usaha" ? "NPWP" : "NIK"}
                />
                <button
                  type="button"
                  onClick={() => updatePolicy({ idNumber: policyForm.idNumber || "3173010101010001" })}
                  className="inline-flex h-10 w-[124px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#D5DDE6] bg-white px-3 text-[13px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE]"
                >
                  <Upload className="h-4 w-4" />
                  Unggah KTP
                </button>
              </div>
            </div>
            <div className="md:col-span-2">
              <FieldLabel label="Alamat Calon Pemegang Polis" required icon={<MapPin className="h-3.5 w-3.5" />} />
              <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <TextInput value={policyForm.address || ""} onChange={(value) => updatePolicy({ address: value })} placeholder="Ketik alamat calon pemegang polis" />
                <button
                  type="button"
                  onClick={() => updatePolicy({ address: policyForm.address || "Jl. Kemang Raya No. 18, Jakarta Selatan" })}
                  className="inline-flex h-10 w-[124px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#D5DDE6] bg-white px-3 text-[13px] font-semibold text-[#0A4D82] hover:bg-[#F8FBFE]"
                >
                  <MapPin className="h-4 w-4" />
                  Pilih di Peta
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Informasi Kendaraan Lanjutan</div>
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <FieldLabel label="Jangka Waktu Pertanggungan (Mulai)" required />
                <TextInput
                  value={policyForm.coverageStartDate || ""}
                  onChange={(value) => updatePolicy({ coverageStartDate: value })}
                  type="date"
                />
              </div>
              <div>
                <FieldLabel label="Jangka Waktu Pertanggungan (Akhir)" required />
                <TextInput
                  value={policyForm.coverageEndDate || ""}
                  onChange={(value) => updatePolicy({ coverageEndDate: value })}
                  type="date"
                  min={getMinimumVehicleCoverageEndDate(policyForm.coverageStartDate)}
                />
                {policyForm.coverageStartDate ? <div className="mt-1.5 text-[11px] leading-4 text-slate-500">Minimal 6 bulan sejak tanggal mulai. Boleh lebih dari 1 tahun.</div> : null}
              </div>
            </div>
            {vehicles.map((vehicle, index) => (
              <VehicleUnderwritingCard
                key={vehicle.id}
                flowType={flowType}
                vehicle={vehicle}
                index={index}
                onUpdateVehicle={(patch, resetQuote) => updateVehicle(vehicle.id, patch, resetQuote)}
                photoIntake={photoIntakeByVehicle[vehicle.id] || {}}
                finalCheck={finalCheckByVehicle[vehicle.id] || null}
                onOpenCamera={(slot) => onOpenCamera(vehicle.id, slot)}
                onUploadPhoto={(slot) => onUploadPhoto(vehicle.id, vehicle, slot)}
                onRemovePhoto={(slot) => onRemovePhoto(vehicle.id, slot)}
                onPeriksaUlang={() => onPeriksaUlang(vehicle.id)}
                onEnlargeImage={onEnlargeImage}
                onOpenLog={onOpenLog}
              />
            ))}
          </div>
        </div>
        </div>
        {showStepTwoPendingPrompt ? <PendingItems items={stepTwoBlockingItems} /> : null}
        {policyForm.notice ? <div className="rounded-xl border border-[#CFE0F0] bg-[#F8FBFE] p-4 text-sm text-[#0A4D82]">{policyForm.notice}</div> : null}
        {!isInternalMode && requiresSharedOfferDataConfirmation ? (
          <button
            type="button"
            onClick={() => updatePolicy({ dataConfirmed: !dataConfirmed })}
            className={cls(
              "flex w-full items-start gap-3 rounded-[16px] border px-4 py-4 text-left transition",
              dataConfirmed ? "border-[#0A4D82] bg-[#F8FBFE]" : "border-[#D8E1EA] bg-white hover:border-[#A9C7E3]",
            )}
          >
            <span className={cls("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition", dataConfirmed ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent")}>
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
        <div className="grid gap-3 md:grid-cols-2">
          <button type="button" onClick={() => setStep(1)} className="flex h-[48px] w-full items-center justify-center rounded-[12px] border border-[#D5DEEA] bg-white px-5 text-sm font-semibold text-[#0A4D82] shadow-sm hover:bg-[#F8FBFE]">
            Kembali ke Simulasi Premi
          </button>
          <button
            type="button"
            onClick={() => {
              if (isInternalMode && !canAdvanceStepTwo) {
                setStepTwoSubmitAttempted(true);
                return;
              }
              if (!isInternalMode && !canCustomerProceedToPayment) {
                setStepTwoSubmitAttempted(true);
                return;
              }
              if (isInternalMode) {
                if (onSendFinalOffer) onSendFinalOffer();
                else updatePolicy({ notice: "Penawaran final beberapa kendaraan siap dikirim ke calon pemegang polis." });
              }
              else setStep(3);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={cls("flex h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm transition", (isInternalMode ? canAdvanceStepTwo : canCustomerProceedToPayment) ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
          >
            {isInternalMode ? "Kirim Penawaran Final" : "Lanjut ke Pembayaran"}
          </button>
        </div>
      </div>
    );
  }

  if (step === 3 && !isInternalMode) {
    return (
      <div className="space-y-5">
        {/*
          Samakan dengan ESPPA: kelima bagian di halaman 3 ("Ringkasan Sebelum Pembayaran",
          "Detail Kendaraan Pertanggungan", "Kode Promo", "Pilih Metode Pembayaran",
          "Lanjutkan Pembayaran") disatukan jadi satu kartu bersambung — pola yang sama seperti
          halaman 1 dan 2. `PolicySummaryPanel` (kotak ringkasan gelap) TIDAK ikut disatukan
          karena itu memang gaya visual yang berbeda (hero/CTA), bukan bagian form.
        */}
        <div className="vehicle-form-primary-card rounded-2xl border border-[#D8E1EA] bg-white shadow-sm">
        {/* step === 3 khusus nasabah (lihat guard "step === 3 && !isInternalMode" di atas), jadi stepper selalu tampil di sini. */}
        <div className="border-b border-[#D8E1EA] p-4 md:p-5">{renderEsppaStepper()}</div>
        <div className="p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Ringkasan Sebelum Pembayaran</div>
          <div className="mt-1 text-sm leading-6 text-slate-500">Tinjau kembali ringkasan SPAU elektronik, pilihan jaminan, premi, dan data pendukung sebelum menyetujui persyaratan dan melanjutkan pembayaran.</div>
          <div className="mt-4 rounded-[24px] border border-[#D8E1EA] bg-[linear-gradient(180deg,#FBFDFF_0%,#F5F9FD_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <div className="space-y-3">
              <OfferSummarySection title="Ringkasan Informasi Calon Pemegang Polis">
                <div className="space-y-2.5">
                  <OfferSummaryKeyValue label="Nama Calon Pemegang Polis" value={policyForm.insuredName || "-"} />
                  <OfferSummaryKeyValue label={policyForm.customerType === "Perusahaan / Badan Usaha" ? "NPWP" : "NIK"} value={policyForm.idNumber || "-"} />
                  <OfferSummaryKeyValue label="Alamat Calon Pemegang Polis" value={policyForm.address || "-"} />
                  <OfferSummaryKeyValue label="Alamat Email" value={policyForm.email || "-"} />
                  <OfferSummaryKeyValue label="Nomor Handphone" value={policyForm.phone || "-"} />
                </div>
              </OfferSummarySection>

              <OfferSummarySection title="Ringkasan Informasi Kendaraan">
                <div className="space-y-2.5">
                  <OfferSummaryKeyValue label="Jumlah Kendaraan" value={String(vehicles.length)} />
                  <OfferSummaryKeyValue label="Total Harga Pertanggungan" value={`Rp ${formatRupiah(policyTotals.marketValue)}`} />
                  <OfferSummaryKeyValue label="Total Premi" value={`Rp ${formatRupiah(policyTotals.totalPremium)}`} />
                  <OfferSummaryKeyValue label="Periode Perlindungan" value={policyForm.coverageStartDate && policyForm.coverageEndDate ? `${policyForm.coverageStartDate} - ${policyForm.coverageEndDate}` : "-"} />
                </div>
              </OfferSummarySection>

              <OfferSummarySection title="Ringkasan Syarat dan Ketentuan">
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 text-left text-[12px] font-medium text-slate-500">Risiko yang dijamin</div>
                    <div className="rounded-xl border border-[#D8E1EA] bg-white px-3.5 py-3">
                      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-slate-900">{mainCoverTitle(flowType)}</div>
                          <div className="mt-1 whitespace-pre-line text-[12.5px] leading-5 text-slate-600">{mainCoverText(flowType)}</div>
                          <div className="mt-2 text-[12px] leading-5 text-slate-500">
                            <span className="font-medium text-slate-700">Risiko sendiri:</span> {mainDeductibleText(flowType)}
                          </div>
                        </div>
                        <div className="shrink-0 text-left md:text-right">
                          <div className="text-[12px] text-slate-500">Premi</div>
                          <div className="font-bold text-[#0A4D82]">Rp {formatRupiah(policyTotals.mainPremium)}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="text-[13px] font-medium text-slate-500">Perluasan Jaminan</div>
                      <button
                        type="button"
                        onClick={() => {
                          setStep(1);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="text-[12px] font-medium text-[#0A4D82] underline underline-offset-2 hover:text-[#0D5B98]"
                      >
                        Ubah Perluasan Jaminan
                      </button>
                    </div>
                    <div className="text-[12.5px] leading-5 text-slate-600">
                      {policyTotals.extensionPremium ? `Premi perluasan yang dipilih: Rp ${formatRupiah(policyTotals.extensionPremium)}.` : "Tidak ada perluasan yang dipilih."}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[13px] font-medium text-slate-500">Syarat dan Ketentuan Lainnya</div>
                    <TermsGroupAccordion
                      title="Klausul dan/atau Endorsement yang Melekat"
                      items={vehicleTerms.clauses}
                      icon={Shield}
                      defaultExpanded={true}
                      subtitle={`${vehicleTerms.clauses.length} klausul dan/atau endorsement berlaku untuk penawaran ini.`}
                    />
                    <TermsGroupAccordion
                      title="Ketentuan Tambahan"
                      items={vehicleTerms.warranties}
                      icon={AlertTriangle}
                      defaultExpanded={false}
                      subtitle={`${vehicleTerms.warranties.length} Ketentuan berlaku untuk penawaran ini.`}
                    />
                    <div className="text-[12px] text-slate-500">{totalVehicleTerms} syarat dan ketentuan ditampilkan berdasarkan data penawaran.</div>
                  </div>
                </div>
              </OfferSummarySection>

              <OfferSummarySection title="Ringkasan Pembayaran">
                <PremiumPriceHero label="Total Pembayaran" value={`Rp ${formatRupiah(policyTotals.totalPremium)}`} />
                <PremiumBreakdown>
                  <ProposalRow label="Premi" value={`Rp ${formatRupiah(policyTotals.mainPremium)}`} />
                  {policyTotals.extensionPremium ? <ProposalRow label="Premi Perluasan" value={`Rp ${formatRupiah(policyTotals.extensionPremium)}`} /> : null}
                  <ProposalRow label="Biaya Meterai" value={`Rp ${formatRupiah(policyTotals.stampDuty)}`} />
                </PremiumBreakdown>
              </OfferSummarySection>
            </div>
          </div>
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Detail Kendaraan Pertanggungan</div>
          <div className="mt-4 space-y-3">
            {vehicles.map((vehicle, index) => {
              const quote = policyTotals.vehicleQuotes[index];
              const usageSummary = vehicle.quote.usage === "Komersial" && vehicle.quote.commercialUsage ? `${vehicle.quote.usage}: ${vehicle.quote.commercialUsage}` : vehicle.quote.usage;
              return (
                <div key={vehicle.id} className="rounded-xl border border-[#D8E1EA] bg-[#F8FBFE] px-4 py-4">
                  <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <div className="font-bold text-slate-900">{vehicle.title}</div>
                    <div className="text-sm font-bold text-[#0A4D82]">Premi: Rp {formatRupiah(quote.totalBeforeStamp)}</div>
                  </div>
                  <div className="space-y-2.5">
                    <OfferSummaryKeyValue label={flowType === "motor" ? "Merek / Tipe Motor" : "Merek / Tipe Kendaraan"} value={vehicle.quote.vehicleName || "-"} />
                    <OfferSummaryKeyValue label="Nomor Polisi / TNKB" value={vehicle.vehicle.plateNumber || "-"} />
                    <OfferSummaryKeyValue label="Kode wilayah plat / TNKB" value={vehicle.quote.plateRegion || "-"} />
                    <OfferSummaryKeyValue label="Tahun Pembuatan Kendaraan" value={vehicle.quote.year || "-"} />
                    <OfferSummaryKeyValue label="Penggunaan Kendaraan" value={usageSummary || "-"} />
                    <OfferSummaryKeyValue label="Harga Pertanggungan" value={`Rp ${formatRupiah(quote.marketValue)}`} />
                    <OfferSummaryKeyValue label="Riwayat Klaim 3 Tahun Terakhir" value={vehicle.underwriting?.claimHistory || "-"} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Kode Promo</div>
          <div className="mt-1 text-sm leading-6 text-slate-500">Masukkan kode promo yang tersedia untuk penawaran ini.</div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={policyForm.promoCode || ""}
              onChange={(event) => updatePolicy({ promoCode: event.target.value })}
              placeholder="Masukkan kode promo yang tersedia"
              className="h-11 min-w-0 flex-1 rounded-[6px] border border-[#D5DDE6] px-3 text-[13px] outline-none placeholder:text-slate-400 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10"
            />
            <button type="button" className="h-11 rounded-[6px] bg-[#F5A623] px-4 text-[13px] font-bold text-white">
              Cek Promo
            </button>
          </div>
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Pilih Metode Pembayaran</div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {PAYMENT_OPTIONS.map((item) => (
              <button key={item} type="button" onClick={() => updatePolicy({ paymentMethod: item, paymentStatus: "" })} className={cls("rounded-xl border px-4 py-4 text-left text-sm font-bold", policyForm.paymentMethod === item ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}>
                {item}
              </button>
            ))}
          </div>
          {policyForm.paymentStatus ? <div className="mt-4 rounded-xl border border-[#CFE0F0] bg-[#F8FBFE] p-4 text-sm text-[#0A4D82]">{policyForm.paymentStatus}</div> : null}
        </div>
        <div className="border-t border-[#D8E1EA] p-4 md:p-5">
          <div className="text-[18px] font-bold text-slate-900">Lanjutkan Pembayaran</div>
          <div className="mt-1 text-sm leading-6 text-slate-500">{requiresPolicyConsent ? "Selesaikan persetujuan atas SPAU elektronik ini terlebih dahulu, lalu lanjutkan pembayaran." : "Pilih metode pembayaran untuk melanjutkan proses polis."}</div>
          <div className="mt-4">
          {requiresPolicyConsent ? <div className="rounded-2xl border border-[#D8E1EA] bg-white px-4 py-4">
            <div className="flex items-start gap-3">
              <button type="button" onClick={() => (policyForm.consentApproved ? updatePolicy({ consentApproved: false }) : setPolicyConsentOpen(true))} className={cls("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition", policyForm.consentApproved ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent hover:border-[#0A4D82]")} aria-label="Setujui SPAU elektronik">
                <Check className="h-3.5 w-3.5" />
              </button>
              <div className="min-w-0 text-sm leading-6 text-slate-700">
                <span>Saya telah membaca dan menyetujui </span>
                <button type="button" onClick={() => setPolicyConsentOpen(true)} className="inline p-0 font-medium text-[#0A4D82] underline underline-offset-2 hover:text-[#0D5B98]">Syarat dan Ketentuan Persetujuan</button>
                <span> atas SPAU elektronik ini.</span>
              </div>
            </div>
          </div> : null}
          {!policyForm.paymentStatus ? <div className="mt-4"><PendingItems items={paymentPendingItems} /></div> : null}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <button type="button" onClick={() => setStep(2)} className="flex h-[48px] w-full items-center justify-center rounded-[12px] border border-[#D5DEEA] bg-white px-5 text-sm font-semibold text-[#0A4D82] shadow-sm hover:bg-[#F8FBFE]">
              Kembali ke Data
            </button>
            <button
              type="button"
              disabled={!canPay}
              onClick={() => updatePolicy({ paymentStatus: `Pembayaran ${productTitle} berhasil disimulasikan. Total pembayaran beberapa kendaraan Rp ${formatRupiah(policyTotals.totalPremium)}.` })}
              className={cls("flex h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm transition", canPay ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
            >
              {policyForm.paymentStatus ? "Pembayaran Selesai" : "Lanjutkan Pembayaran"}
            </button>
          </div>
          </div>
        </div>
        </div>
        <div className="space-y-3">
          <PolicySummaryPanel title={productTitle} policyTotals={policyTotals} showPricing={showPricing} />
        </div>
        <ConsentModal
          open={policyConsentOpen}
          agreed={policyForm.consentApproved}
          onClose={() => setPolicyConsentOpen(false)}
          onAgree={() => {
            updatePolicy({ consentApproved: true });
            setPolicyConsentOpen(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/*
        Samakan dengan ESPPA: "Simulasi Premi", "Informasi Calon Pemegang Polis", dan
        "Informasi Kendaraan" ada di SATU kartu yang sama, disambung garis tipis antar bagian —
        bukan tiga kotak terpisah berjarak dengan bayangan masing-masing. Pola sama persis
        seperti yang sudah diterapkan di jalur single-vehicle lama (MotorLatestExact.tsx),
        sekarang dipasang di sini karena INI yang benar-benar dilihat nasabah sejak
        vehicleObjectMode default-nya "multi".
      */}
      <div className="vehicle-form-primary-card rounded-2xl border border-[#D8E1EA] bg-white shadow-sm">
      <div className="border-b border-[#D8E1EA] p-4 md:p-5">{renderEsppaStepper()}</div>
      <div className="p-4 text-center md:p-5">
        {/* Warna latar disamakan kembali jadi putih polos — sempat dibuat krem/peach, diminta dibatalkan. */}
        <div className="text-[26px] font-bold tracking-tight text-slate-900 md:text-[30px]">{sharedPreview ? "Tinjau Penawaran" : "Simulasi Premi"}</div>
        <div className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-500 md:text-[15px]">
          {sharedPreview
            ? "Data berikut dikirim oleh pihak internal. Gunakan Edit Data hanya pada section yang perlu dikoreksi."
            : isInternalMode
            ? "Gunakan informasi awal calon tertanggung dan objek kendaraan untuk menghitung indikasi premi. Data pada tahap ini belum menjadi konfirmasi final dari calon tertanggung dan perlu ditinjau kembali sebelum proses dilanjutkan."
            // Disamakan kata demi kata dengan ESPPA (esppadev.asuransijasindo.co.id).
            : "Data simulasi ini disusun sebagai bagian awal dari SPAU (Surat Permohonan Asuransi Umum) elektronik yang Anda isi dan lengkapi, serta menjadi dasar simulasi premi dan langkah berikutnya."}
        </div>
      </div>
      {!movePolicyIdentityToStepTwo ? (
        <div className="border-t border-dotted border-[#C7D2DE] p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[18px] font-bold text-slate-900">Informasi Calon Pemegang Polis</div>
            {sharedPreview ? sharedEditButton("policy") : null}
          </div>
          <fieldset disabled={policySectionLocked} className="mt-5 min-w-0 border-0 p-0 disabled:opacity-75">
            <div className="grid gap-4 md:grid-cols-2">
              {renderPolicyIdentityFields()}
            </div>
          </fieldset>
        </div>
      ) : null}
      {/* Saat identitas pindah ke langkah 2, bagian ini jadi yang PERTAMA di bawah judul —
          pembatasnya ikut memakai garis putus-putus supaya tampilannya tetap sama. */}
      <div className={cls("p-4 md:p-5", movePolicyIdentityToStepTwo ? "border-t border-dotted border-[#C7D2DE]" : "border-t border-[#D8E1EA]")}>
        <div className="flex items-start justify-between gap-4">
          <div className="text-[18px] font-bold text-slate-900">Informasi Kendaraan</div>
          {sharedPreview ? sharedEditButton("vehicle") : (
          /*
            Samakan dengan ESPPA: TIDAK ADA saklar "Beberapa Kendaraan" / "Satu Kendaraan", dan
            TIDAK ADA "Upload CSV/Excel" — ESPPA hanya punya satu tombol "+" untuk menambah
            kendaraan ke accordion "Rincian Kendaraan". Ketiga tombol lain dihapus.
          */
          <button
            type="button"
            title="Tambah Kendaraan"
            aria-label="Tambah Kendaraan"
            onClick={addVehicle}
            className="inline-flex h-11 w-12 items-center justify-center rounded-[14px] border border-[#D5DDE6] bg-[#F8FBFE] text-[#0A4D82] shadow-sm transition hover:bg-white"
          >
            <Plus className="h-5 w-5" />
          </button>
          )}
        </div>
        <div className="mt-4">
        {/* Samakan dengan ESPPA: label "Rincian Kendaraan" + footer "Total Kendaraan". */}
        <div className="mb-2 text-[13px] font-semibold text-slate-500">Rincian Kendaraan</div>
        <div className="overflow-hidden rounded-[14px] border border-[#D8E1EA]">
          <div className="space-y-4 p-3.5 md:p-4">
            {vehicles.map((vehicle, index) => (
              <VehicleQuoteCard
                key={vehicle.id}
                flowType={flowType}
                vehicle={vehicle}
                quote={policyTotals.vehicleQuotes[index]}
                index={index}
                canRemove={vehicles.length > 1}
                disabled={vehicleSectionLocked}
                onUpdateVehicle={(patch, resetQuote) => updateVehicle(vehicle.id, patch, resetQuote)}
                onRemoveVehicle={() => removeVehicle(vehicle.id)}
              />
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-[#D8E1EA] bg-[#F8FBFE] px-4 py-2.5 text-[13px]">
            <span className="text-slate-500">Total Kendaraan</span>
            <span className="font-semibold text-[#0A4D82]">{vehicles.length} Kendaraan</span>
          </div>
        </div>
        </div>
      </div>
      {/*
        Samakan dengan ESPPA: "Rincian Jaminan" dan "Ringkasan Pembayaran" ikut disambung ke
        kartu yang sama (bukan kotak terpisah di bawahnya) — diperluas atas permintaan pemakai
        setelah "Total Kendaraan" masih terlihat terpisah dari "Rincian Jaminan" di bawahnya.
      */}
      {/*
        Setelah Cek Premi: HANYA bagian hasil yang pecah jadi dua kolom — "Rincian Jaminan"
        di kiri, panel "Ringkasan" gelap di kanan. Persis pola properti. Sebelumnya seluruh
        halaman yang dibungkus grid, sehingga panel ringkasannya melayang jauh di atas
        (sejajar stepper) dan kartu formnya jadi sempit.
      */}
      {showPricing ? (
        <div className={cls("border-t border-[#D8E1EA] p-4 md:p-5", showSummarySidebar && "grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start")}>
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#D8E1EA] bg-[#F8FBFE] px-2.5 py-1 text-[11px] font-medium text-slate-600">
              <FileText className="h-3 w-3" />
              Pricing Plan
            </div>
            <div className="text-[18px] font-bold text-slate-900">Rincian Jaminan</div>
            <div className="mt-1 text-sm leading-6 text-slate-500">Klik setiap baris untuk melihat penjelasan detailnya.</div>
            <div className="mt-4">
              <MultiVehicleCoverageSection flowType={flowType} vehicles={vehicles} policyTotals={policyTotals} onUpdateVehicle={updateVehicle} />
            </div>
          </div>
          {showSummarySidebar ? (
            <div id="multi-vehicle-payment-summary" className="lg:sticky lg:top-5">
              <VehicleSummaryPanel
                policyTotals={policyTotals}
                canContinue={canAdvanceStepOne}
                onContinue={() => {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      </div>
      {policyForm.notice ? <div className="rounded-xl border border-[#CFE0F0] bg-[#F8FBFE] p-4 text-sm text-[#0A4D82]">{policyForm.notice}</div> : null}
      <div>
        <div className={cls("flex justify-stretch gap-3", showPricing ? "justify-stretch sm:justify-end" : "sm:justify-end sm:gap-3")}>
          {!showPricing ? (
            <button
              type="button"
              onClick={runQuoteSimulation}
              className={cls(
                "inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm transition",
                "bg-[#F5A623] hover:brightness-105",
              )}
            >
              CEK PREMI
            </button>
          ) : null}
          {showPricing ? (
            <>
              {isInternalMode ? (
                <button
                  type="button"
                  disabled={!canAdvanceStepOne}
                  onClick={() => {
                    if (onSendIndicativeOffer) onSendIndicativeOffer();
                    else updatePolicy({ notice: "Penawaran awal beberapa kendaraan siap dikirim ke calon pemegang polis." });
                  }}
                  className={cls(
                    "inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm transition",
                    canAdvanceStepOne ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400",
                  )}
                >
                  Kirim Penawaran Awal
                </button>
              ) : null}
              {/* Disembunyikan bila panel Ringkasan sudah memuat tombol yang sama —
                  jangan ada dua "Isi Data" di satu halaman. */}
              {!showSummarySidebar ? (
              <button
                type="button"
                disabled={!canAdvanceStepOne}
                onClick={() => {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={cls(
                  "inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-semibold text-white shadow-sm transition",
                  canAdvanceStepOne ? "bg-[#0A4D82] hover:brightness-105" : "cursor-not-allowed bg-slate-400",
                )}
              >
                Isi Data
              </button>
              ) : null}
            </>
          ) : null}
        </div>
        {quoteAttempted && !policyForm.quoted ? (
          <div id="multi-vehicle-quote-notice" className="mt-3">
            <PendingItems items={stepOnePendingItems} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
