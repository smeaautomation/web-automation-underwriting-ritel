import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, Shield, Wallet } from "lucide-react";
import { OfferShareModal } from "./components/OfferShareModal.jsx";
import { PersonalDataConfirmation, PersonalExternalCheckout } from "./components/PersonalExternalCheckout.jsx";
import ProductionHeader from "./app/ProductionHeader.jsx";
import { buildPersonalOfferUrl } from "./app/personalOfferRoutes.js";

function cls() {
  return Array.from(arguments).filter(Boolean).join(" ");
}

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID").format(Number(String(value || 0).replace(/\D/g, "")) || 0);
}

function formatCurrencyAmount(value, currency) {
  const amount = Number(String(value || 0).replace(/[^\d.-]/g, "")) || 0;
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return formatRupiah(amount);
}

function formatCurrencyDisplay(value, currency) {
  return `${currency} ${formatCurrencyAmount(value, currency)}`;
}

function toNumericValue(value) {
  const numeric = Number(String(value || "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

const MAX_COVERAGE_DAYS = 30;

function addCoverageEndDate(dateInput, days = MAX_COVERAGE_DAYS) {
  const base = new Date(`${dateInput}T00:00:00`);
  if (Number.isNaN(base.getTime())) return dateInput;
  base.setDate(base.getDate() + days);
  const pad = (value) => String(value).padStart(2, "0");
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}`;
}

function StepNode({ step, title, subtitle, active, done, icon, onClick }) {
  const content = (
    <>
      <div
        className={cls(
          "grid h-10 w-10 place-items-center rounded-full border-2 bg-white",
          active
            ? "border-[#0A4D82] text-[#0A4D82] shadow-[0_0_0_4px_rgba(10,77,130,0.10)]"
            : done
              ? "border-[#0A4D82] bg-[#0A4D82] text-white"
              : "border-[#C7D5E3] text-[#8AA0B6]",
        )}
      >
        {done ? <CheckCircle2 className="h-4.5 w-4.5" /> : icon}
      </div>
      <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7C92A8]">{step}</div>
      <div className={cls("mt-0.5 text-[15px] font-bold leading-tight", active || done ? "text-[#041E42]" : "text-[#5C7289]")}>{title}</div>
      <div className={cls("mt-0.5 text-[12px] leading-5", active ? "text-[#F5A623]" : "text-[#7C92A8]")}>{subtitle}</div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="relative flex flex-1 flex-col items-center text-center">
        {content}
      </button>
    );
  }

  return <div className="relative flex flex-1 flex-col items-center text-center">{content}</div>;
}

function SectionCard({ title, subtitle, children, action = null, className = "" }) {
  return (
    <section className={cls("rounded-[24px] border border-[#D8E1EA] bg-white p-4 shadow-sm md:p-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[18px] font-bold tracking-tight text-[#041E42]">{title}</div>
          {subtitle ? <div className="mt-1 text-[13px] leading-5 text-[#5F7A99]">{subtitle}</div> : null}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function FieldLabel({ label, required = false, icon = null }) {
  return (
    <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#041E42]">
      {icon}
      <span>{label}</span>
      {required ? <span className="text-[#E05A47]">*</span> : null}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text", prefix = null }) {
  return (
    <div className="flex h-[46px] items-center rounded-[10px] border border-[#D5DDE6] bg-white px-3 text-[14px] text-[#041E42] focus-within:border-[#0A4D82] focus-within:ring-4 focus-within:ring-[#0A4D82]/10">
      {prefix ? <span className="mr-2 rounded-md bg-[#EEF5FA] px-2 py-1 text-[12px] font-semibold text-[#5F7A99]">{prefix}</span> : null}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        className="h-full min-w-0 flex-1 border-0 bg-transparent outline-none placeholder:text-[#9AAAC0]"
      />
    </div>
  );
}

function SelectInput({ value, onChange, options = [] }) {
  return (
    <div className="flex h-[46px] items-center rounded-[10px] border border-[#D5DDE6] bg-white px-3 text-[14px] text-[#041E42] focus-within:border-[#0A4D82] focus-within:ring-4 focus-within:ring-[#0A4D82]/10">
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-full w-full border-0 bg-transparent outline-none">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function Button({ children, variant = "primary", onClick, disabled = false, className = "" }) {
  const base = "flex h-[50px] min-w-0 items-center justify-center rounded-[14px] px-5 text-sm font-bold uppercase tracking-wide transition";
  const styles =
    variant === "secondary"
      ? "border border-[#F5A623] bg-white text-[#F5A623] hover:bg-[#FFF6E7]"
      : "bg-[#F5A623] text-white hover:brightness-105";

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cls(base, styles, disabled && "cursor-not-allowed opacity-50", className)}>
      {children}
    </button>
  );
}

const TRAVEL_TYPES = ["Domestik", "Internasional (Non-Schengen)", "Internasional (Schengen)"];

const TRAVEL_SAFE_PACKAGES = [
  {
    code: "lite",
    title: "Lite",
    premium: 4.5,
    description: "Perlindungan dasar untuk perjalanan singkat",
    coverageLabel: "USD 100,000.00",
  },
  {
    code: "pro",
    title: "Pro",
    premium: 19.86,
    description: "Perlindungan lengkap untuk perjalanan aman",
    coverageLabel: "USD 100,000.00",
  },
  {
    code: "max",
    title: "Max",
    premium: 39.97,
    description: "Perlindungan maksimal untuk ketenangan penuh",
    coverageLabel: "USD 100,000.00",
  },
  {
    code: "custom",
    title: "Custom",
    premium: null,
    description: "Sesuaikan paket dengan kebutuhan Anda",
    coverageLabel: "USD 100,000.00",
  },
];

const TRAVEL_SAFE_PACKAGE_DETAILS = {
  lite: {
    kind: "list",
    title: "Tambahan Perlindungan (Opsional) Lite",
    items: [
      { label: "Perlindungan Bagasi Pribadi", amount: 750 },
      { label: "Kehilangan Uang, Dokumen Perjalanan", amount: 750 },
      { label: "Kehilangan Barang Elektronik dan Barang Fashion", amount: 750 },
      { label: "Penundaan Perjalanan (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 20 },
      { label: "Biaya Hotel karena Penundaan (min delay 6 jam)", amount: 50 },
      { label: "Biaya Perjalanan Pengganti", amount: 50 },
      { label: "Penundaan Bagasi (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 10 },
      { label: "Pembatalan Perjalanan (Tiket/Hotel)", amount: 50 },
      { label: "Pengurangan Perjalanan / Kepulangan Lebih Awal", amount: 50 },
      { label: "Kehilangan Transportasi Lanjutan", amount: 50 },
      { label: "Ketidaksesuaian Fasilitas Hotel", amount: 50 },
      { label: "Kehilangan Reservasi Hotel", amount: 50 },
      { label: "Kebakaran Rumah Tinggal", amount: 1000 },
      { label: "Kehilangan Isi Rumah karena Pencurian", amount: 1000 },
      { label: "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", amount: 70 },
      { label: "Tanggungjawab Pribadi *", amount: 10000 },
      { label: "Biaya Risiko Sendiri Atas Kendaraan Sewaaan", amount: 100 },
      { label: "Penolakan Visa", amount: 50 },
    ],
  },
  pro: {
    kind: "list",
    title: "Tambahan Perlindungan (Opsional) Pro",
    items: [
      { label: "Perlindungan Bagasi Pribadi", amount: 2500 },
      { label: "Kehilangan Uang, Dokumen Perjalanan", amount: 2500 },
      { label: "Kehilangan Barang Elektronik dan Barang Fashion", amount: 2500 },
      { label: "Penundaan Perjalanan (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 75 },
      { label: "Biaya Hotel karena Penundaan (min delay 6 jam)", amount: 250 },
      { label: "Biaya Perjalanan Pengganti", amount: 500 },
      { label: "Penundaan Bagasi (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 50 },
      { label: "Pembatalan Perjalanan (Tiket/Hotel)", amount: 2500 },
      { label: "Pengurangan Perjalanan / Kepulangan Lebih Awal", amount: 1500 },
      { label: "Kehilangan Transportasi Lanjutan", amount: 2500 },
      { label: "Ketidaksesuaian Fasilitas Hotel", amount: 150 },
      { label: "Kehilangan Reservasi Hotel", amount: 150 },
      { label: "Kebakaran Rumah Tinggal", amount: 3500 },
      { label: "Kehilangan Isi Rumah karena Pencurian", amount: 3500 },
      { label: "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", amount: 200 },
      { label: "Tanggungjawab Pribadi *", amount: 50000 },
      { label: "Biaya Risiko Sendiri Atas Kendaraan Sewaaan", amount: 300 },
      { label: "Penolakan Visa", amount: 150 },
    ],
  },
  max: {
    kind: "list",
    title: "Tambahan Perlindungan (Opsional) Max",
    items: [
      { label: "Perlindungan Bagasi Pribadi", amount: 5000 },
      { label: "Kehilangan Uang, Dokumen Perjalanan", amount: 5000 },
      { label: "Kehilangan Barang Elektronik dan Barang Fashion", amount: 5000 },
      { label: "Penundaan Perjalanan (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 140 },
      { label: "Biaya Hotel karena Penundaan (min delay 6 jam)", amount: 500 },
      { label: "Biaya Perjalanan Pengganti", amount: 1000 },
      { label: "Penundaan Bagasi (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 140 },
      { label: "Pembatalan Perjalanan (Tiket/Hotel)", amount: 5000 },
      { label: "Pengurangan Perjalanan / Kepulangan Lebih Awal", amount: 3000 },
      { label: "Kehilangan Transportasi Lanjutan", amount: 5000 },
      { label: "Ketidaksesuaian Fasilitas Hotel", amount: 300 },
      { label: "Kehilangan Reservasi Hotel", amount: 300 },
      { label: "Kebakaran Rumah Tinggal", amount: 7000 },
      { label: "Kehilangan Isi Rumah karena Pencurian", amount: 7000 },
      { label: "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", amount: 750 },
      { label: "Tanggungjawab Pribadi *", amount: 100000 },
      { label: "Biaya Risiko Sendiri Atas Kendaraan Sewaaan", amount: 600 },
      { label: "Penolakan Visa", amount: 350 },
    ],
  },
  custom: {
    kind: "accordion",
    title: "Custom",
    sections: [
      {
        title: "Ketidaknyamanan Perjalanan/Travel Inconvinience",
        icon: "TS",
        items: [
          { label: "Perlindungan Bagasi Pribadi", amount: 1.33 },
          { label: "Kehilangan Uang, Dokumen Perjalanan", amount: 1.33 },
          { label: "Kehilangan Barang Elektronik dan Barang Fashion", amount: 9.38 },
          { label: "Penundaan Perjalanan (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 0.06 },
          { label: "Biaya Hotel karena Penundaan (min delay 6 jam)", amount: 0.41 },
          { label: "Biaya Perjalanan Pengganti", amount: 0.41 },
          { label: "Penundaan Bagasi (min delay 6 jam, setiap 6 jam mendapatkan 25% of HP)", amount: 0.06 },
          { label: "Pembatalan Perjalanan (Tiket/Hotel)", amount: 0.19 },
          { label: "Pengurangan Perjalanan / Kepulangan Lebih Awal", amount: 0.19 },
          { label: "Kehilangan Transportasi Lanjutan", amount: 0.19 },
          { label: "Ketidaksesuaian Fasilitas Hotel", amount: 0.19 },
          { label: "Kehilangan Reservasi Hotel", amount: 0.19 },
        ],
      },
      {
        title: "Perlindungan Rumah",
        icon: "HR",
        items: [
          { label: "Kebakaran Rumah Tinggal", amount: 0.63 },
          { label: "Kehilangan Isi Rumah karena Pencurian", amount: 4.7 },
        ],
      },
      {
        title: "Perlindungan Kegiatan Hiburan",
        icon: "KH",
        items: [
          { label: "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", amount: 0.2 },
        ],
      },
      {
        title: "Manfaat Lain-lain",
        icon: "ML",
        items: [
          { label: "Tanggungjawab Pribadi *", amount: 19 },
          { label: "Perpanjangan Polis secara Otomatis", amount: 0 },
          { label: "Biaya Risiko Sendiri Atas Kendaraan Sewaaan", amount: 0.4 },
          { label: "Penolakan Visa", amount: 0.16 },
        ],
      },
    ],
  },
};

export default function TravelSafeInternalPrototype({
  entryMode = "internal",
  sessionRole = "internal",
  sessionName = "Internal",
  onExit,
  onSelectRole,
  onGuestLogin,
  onOpenJourney,
}) {
  const isInternalMode = entryMode !== "external";
  const [step, setStep] = useState(1);
  const [quoted, setQuoted] = useState(!isInternalMode);
  const [travelType, setTravelType] = useState("Domestik");
  const [sumInsured, setSumInsured] = useState("100000000");
  const [startDate, setStartDate] = useState("2026-06-24");
  const [endDate, setEndDate] = useState("2026-07-24");
  const [buyer, setBuyer] = useState({
    nik: "",
    email: "",
    name: "",
    address: "",
  });
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [useBuyerAsParticipant, setUseBuyerAsParticipant] = useState(false);
  const [participants, setParticipants] = useState([
    { id: "p-1", nik: "", name: "", birthDate: "", beneficiary: "", selected: false },
  ]);
  const [statusMessage, setStatusMessage] = useState("");
  const [showOfferShareModal, setShowOfferShareModal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [participantFileKey, setParticipantFileKey] = useState(0);
  const [customBenefitValues, setCustomBenefitValues] = useState({});
  const [customBenefitChecked, setCustomBenefitChecked] = useState({});
  const [customBenefitExpanded, setCustomBenefitExpanded] = useState({});
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const travelCurrency = travelType === "Domestik" ? "IDR" : "USD";
  useEffect(() => {
    setEndDate(addCoverageEndDate(startDate));
  }, [startDate]);

  useEffect(() => {
    if (step === 2) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const premium = useMemo(() => Math.round((Number(digits(sumInsured) || 0) * 15329) / 100000000), [sumInsured]);
  const selectedPackageBasePremium = useMemo(() => Number(selectedPackage?.premium || 0), [selectedPackage]);
  const selectedPackageOptionalPremium = useMemo(() => {
    if (!selectedPackage) return 0;
    const detail = TRAVEL_SAFE_PACKAGE_DETAILS[selectedPackage.code];
    if (!detail || detail.kind !== "list") return 0;
    return detail.items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [selectedPackage]);
  const customTotalFromInputs = useMemo(() => {
    if (!selectedPackage || selectedPackage.code !== "custom") return 0;
    const detail = TRAVEL_SAFE_PACKAGE_DETAILS.custom;
    if (!detail?.sections) return 0;
    return detail.sections.reduce((sectionTotal, section) => {
      return (
        sectionTotal +
        section.items.reduce((itemTotal, item) => {
          const isChecked = Boolean(customBenefitChecked?.[section.title]?.[item.label]);
          if (!isChecked) return itemTotal;
          const enteredValue = toNumericValue(customBenefitValues?.[section.title]?.[item.label]);
          return itemTotal + (enteredValue || Number(item.amount || 0));
        }, 0)
      );
    }, 0);
  }, [selectedPackage, customBenefitChecked, customBenefitValues]);
  const selectedPackagePremium = useMemo(() => {
    if (!selectedPackage) return 0;
    if (selectedPackage.code === "custom") {
      return customTotalFromInputs;
    }
    return selectedPackageBasePremium + selectedPackageOptionalPremium;
  }, [selectedPackage, selectedPackageBasePremium, selectedPackageOptionalPremium, customTotalFromInputs]);
  const totalPremium = useMemo(() => premium + selectedPackagePremium, [premium, selectedPackagePremium]);
  const canQuote = Boolean(digits(sumInsured)) && Boolean(startDate) && Boolean(endDate);
  const canContinue = Boolean(buyer.nik && buyer.email && buyer.name && buyer.address);
  const canProceedToPayment = canContinue && dataConfirmed;

  function updateParticipant(id, patch) {
    setParticipants((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addParticipant() {
    setParticipants((current) => [...current, { id: `p-${current.length + 1}`, nik: "", name: "", birthDate: "", beneficiary: "", selected: false }]);
  }

  function removeParticipant(id) {
    setParticipants((current) => (current.length > 1 ? current.filter((item) => item.id !== id) : current));
  }

  function fillAutoStepOne() {
    setTravelType("Internasional (Non-Schengen)");
    setSumInsured("150000000");
    setStartDate("2026-06-24");
    setEndDate(addCoverageEndDate("2026-06-24"));
    setStatusMessage("Data simulasi premi terisi otomatis.");
  }

  function fillAutoStepTwo() {
    setBuyer({
      nik: "3174020405010001",
      email: "agent.internal@example.com",
      name: "Budi Hartono",
      address: "Jl. Contoh No. 12, Jakarta",
    });
    setUseBuyerAsParticipant(true);
    setParticipants([
      {
        id: "p-1",
        nik: "3174020405010001",
        name: "Budi Hartono",
        birthDate: "1990-01-01",
        beneficiary: "Siti Aminah",
        selected: true,
      },
    ]);
    setStatusMessage("Data isi lanjutan terisi otomatis.");
  }

  function fillAutoCurrentPage() {
    if (step === 1) {
      fillAutoStepOne();
      return;
    }

    fillAutoStepTwo();
  }

  function checkPremium() {
    if (!canQuote) return;
    setQuoted(true);
    setStatusMessage(`Penawaran awal siap. Estimasi premi IDR ${formatRupiah(premium)}.`);
  }

  function openInitialOfferModal() {
    if (!canQuote) return;
    setQuoted(true);
    setShowOfferShareModal(true);
  }

  function sendFinalOffer() {
    if (!canContinue) return;
    setShowOfferShareModal(true);
  }

  function openSharedOffer() {
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  async function handleCopyLink() {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback("Link penawaran berhasil disalin.");
      return;
    }
    setShareFeedback(shareUrl);
  }

  function handleDownloadOffer() {
    const fileName = step === 1 ? "Penawaran_Travel_Safe_Awal.txt" : "Penawaran_Travel_Safe_Final.txt";
    const content = [
      "Penawaran Travel Safe",
      `Tahap: ${step === 1 ? "Awal" : "Final"}`,
      `Penerima: ${recipientName}`,
      `Pilihan Perjalanan: ${travelType}`,
      `Paket Perlindungan: ${selectedPackage ? selectedPackage.title : "Tidak dipilih"}`,
      `Harga Pertanggungan: ${formatCurrencyDisplay(sumInsured, travelCurrency)}`,
      `Jangka Waktu Pertanggungan: ${startDate} s.d. ${endDate}`,
      `Estimasi Premi: IDR ${formatRupiah(premium)}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.URL.revokeObjectURL(url);
    setShareFeedback("Penawaran berhasil diunduh.");
  }

  function handleTemplateDownload() {
    const csv = "NIK,Nama Lengkap,Tanggal Lahir,Ahli Waris\n3174020405010001,Budi Hartono,1990-01-01,Siti Aminah\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "template_peserta_travel_safe.csv";
    link.click();
    window.URL.revokeObjectURL(url);
  }

  function parseCsvRows(text) {
    const rows = String(text || "")
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    if (!rows.length) return [];
    const headers = rows[0].split(",").map((item) => item.trim().toLowerCase());
    return rows.slice(1).map((row, index) => {
      const cells = row.split(",").map((item) => item.trim());
      const data = {};
      headers.forEach((header, headerIndex) => {
        data[header] = cells[headerIndex] || "";
      });
      return {
        id: `csv-${Date.now()}-${index}`,
        nik: data.nik || "",
        name: data["nama lengkap"] || data.nama || "",
        birthDate: data["tanggal lahir"] || data.tanggal || "",
        beneficiary: data["ahli waris"] || "",
        selected: false,
      };
    });
  }

  function handleImportParticipants(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imported = parseCsvRows(String(reader.result || ""));
      if (!imported.length) {
        setShareFeedback("CSV peserta belum berisi data yang bisa diimpor.");
        return;
      }
      setParticipants((current) => [...current, ...imported]);
      setShareFeedback(`${imported.length} peserta berhasil diimpor dari CSV.`);
    };
    reader.readAsText(file);
    event.target.value = "";
    setParticipantFileKey((current) => current + 1);
  }

  function updateCustomBenefitValue(sectionTitle, itemLabel, value) {
    setCustomBenefitValues((current) => ({
      ...current,
      [sectionTitle]: {
        ...(current[sectionTitle] || {}),
        [itemLabel]: value,
      },
    }));
  }

  function updateCustomBenefitChecked(sectionTitle, itemLabel, checked) {
    setCustomBenefitChecked((current) => ({
      ...current,
      [sectionTitle]: {
        ...(current[sectionTitle] || {}),
        [itemLabel]: checked,
      },
    }));
  }

  useEffect(() => {
    if (selectedPackage?.code !== "custom") {
      setCustomBenefitChecked({});
      setCustomBenefitExpanded({});
    }
  }, [selectedPackage]);

  useEffect(() => {
    if (!selectedPackage) return;
    if (selectedPackage.code !== "custom") return;
    const detail = TRAVEL_SAFE_PACKAGE_DETAILS.custom;
    if (!detail?.sections) return;
    setCustomBenefitExpanded((current) => {
      const hasOpen = Object.keys(current).length > 0;
      if (hasOpen) return current;
      const next = {};
      detail.sections.forEach((section) => {
        next[section.title] = {};
      });
      return next;
    });
  }, [selectedPackage]);

  const recipientName = buyer.name || "Calon tertanggung";
  const shareLabel = "Asuransi Perjalanan - Travel Safe";
  const shareUrl = buildPersonalOfferUrl("travel-safe-external", {
    view: step === 2 ? "offer-final" : "offer-indicative",
    recipientName,
  });
  const selectedPackageDetail = selectedPackage ? TRAVEL_SAFE_PACKAGE_DETAILS[selectedPackage.code] : null;

  function OfferShareDialog() {
    if (!showOfferShareModal) return null;

    return (
      <OfferShareModal
        open={showOfferShareModal}
        onClose={() => {
          setShowOfferShareModal(false);
          setShareFeedback("");
        }}
        recipientName={recipientName}
        shareLabel={shareLabel}
        productIcon={<Shield className="h-5 w-5" />}
        onOpenIndicativeOffer={() => {
          setShowOfferShareModal(false);
          setQuoted(true);
          setStep(1);
          openSharedOffer();
        }}
        onOpenFinalOffer={
          step === 2
            ? () => {
                setShowOfferShareModal(false);
                setStatusMessage("Penawaran final berhasil disiapkan dan dibuka untuk calon tertanggung.");
                openSharedOffer();
              }
            : null
        }
        onOpenWhatsApp={() => setShareFeedback("Bagikan via WhatsApp belum diaktifkan pada prototype ini.")}
        onOpenEmail={() => setShareFeedback("Bagikan via email belum diaktifkan pada prototype ini.")}
        onPrintPdf={handleDownloadOffer}
        onCopyLink={handleCopyLink}
        onShowQrInfo={() => setShareFeedback("QR belum digenerate otomatis di prototype ini.")}
        feedback={shareFeedback}
        shareUrl={shareUrl}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-900">
      <ProductionHeader
        sessionRole={sessionRole}
        sessionName={sessionName}
        onOpenProducts={onExit || (() => {})}
        onSelectRole={onSelectRole || (() => {})}
        onGuestLogin={onGuestLogin || (() => {})}
        onOpenJourney={onOpenJourney || (() => {})}
        onSimulate={fillAutoCurrentPage}
      />
      <div className="bg-[#0A4D82] pt-6">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6">
          <button
            type="button"
            onClick={onExit || (() => {})}
            className="inline-flex items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Produk
          </button>
        </div>
      </div>
      <OfferShareDialog />

      <div className="bg-[linear-gradient(135deg,#0A4D82_0%,#0B5A92_55%,#1B78B6_100%)] pb-10 pt-8">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6">
          <div className="mx-auto max-w-[920px] text-center text-white">
            <div className="text-[26px] font-bold leading-tight md:text-[30px]">Travel Safe</div>
            <div className="mt-2 text-[15px] font-semibold text-white/90">Perlindungan lengkap untuk perjalanan aman dan nyaman ke seluruh dunia.</div>
          </div>

          <div className="mx-auto mt-7 max-w-[980px] rounded-[28px] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.18)] md:p-5">
            <div className="rounded-[18px] border border-[#CBD9E7] bg-[#EDF4FB] px-3 py-4 md:px-6 md:py-5">
              <div className="relative flex flex-col gap-5 md:flex-row md:gap-0">
                <div className="pointer-events-none absolute left-[10%] right-[10%] top-[21px] hidden h-[3px] bg-[#CDDCEB] md:block" aria-hidden="true" />
                <StepNode
                  step="LANGKAH 1"
                  title="Simulasi Premi"
                  subtitle={step === 1 ? "Dalam proses" : "Selesai"}
                  active={step === 1}
                  done={step > 1}
                  icon={<Wallet className="h-4 w-4" />}
                  onClick={() => setStep(1)}
                />
                <StepNode
                  step="LANGKAH 2"
                  title="Data Lanjutan"
                  subtitle={step === 2 ? "Dalam proses" : step > 2 ? "Selesai" : "Tertunda"}
                  active={step === 2}
                  done={step > 2}
                  icon={<ClipboardList className="h-4 w-4" />}
                  onClick={quoted ? () => setStep(2) : undefined}
                />
                {!isInternalMode ? (
                  <StepNode
                    step="LANGKAH 3"
                    title="Pembayaran"
                    subtitle={step === 3 ? "Dalam proses" : "Tertunda"}
                    active={step === 3}
                    done={Boolean(paymentStatus)}
                    icon={<Wallet className="h-4 w-4" />}
                    onClick={canProceedToPayment ? () => setStep(3) : undefined}
                  />
                ) : null}
              </div>
            </div>

            {step === 1 ? (
              <div className="mt-5 space-y-5">
                  <SectionCard title="Simulasi Premi" subtitle="Gunakan informasi awal calon tertanggung dan rencana perjalanan untuk menghitung indikasi premi. Data pada tahap ini belum menjadi konfirmasi final dari calon tertanggung dan perlu ditinjau kembali sebelum proses dilanjutkan.">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <FieldLabel label="Pilihan Perjalanan" required icon={<span className="text-[#F5A623]">◌</span>} />
                        <SelectInput value={travelType} onChange={setTravelType} options={TRAVEL_TYPES} />
                      </div>
                      <div className="md:col-span-2">
                        <FieldLabel label="Harga Pertanggungan" required icon={<span className="text-[#F5A623]">•</span>} />
                        <TextInput
                          value={formatCurrencyAmount(sumInsured, travelCurrency)}
                          onChange={(value) => setSumInsured(digits(value))}
                          placeholder={travelCurrency === "IDR" ? "100.000.000" : "100,000"}
                          prefix={travelCurrency}
                        />
                        <div className="mt-1 text-xs text-[#7C92A8]">
                          {travelType === "Domestik"
                            ? "Harga pertanggungan otomatis menggunakan IDR."
                            : "Harga pertanggungan otomatis menggunakan USD."}
                        </div>
                      </div>
                      <div>
                        <FieldLabel label="Jangka Waktu Pertanggungan (Mulai)" required icon={<CalendarDays className="h-4 w-4 text-[#F5A623]" />} />
                        <TextInput value={startDate} onChange={(value) => setStartDate(value)} type="date" />
                      </div>
                      <div>
                        <FieldLabel label="Jangka Waktu Pertanggungan (Akhir)" required icon={<CalendarDays className="h-4 w-4 text-[#F5A623]" />} />
                        <TextInput value={endDate} onChange={(value) => setEndDate(value)} type="date" />
                      </div>
                    </div>
                    <div className="mt-4 text-[12px] italic text-[#304B68]">* Maksimal 30 hari</div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button
                        onClick={checkPremium}
                        disabled={!canQuote}
                        className="flex-1"
                      >
                        Cek Premi
                      </Button>
                    </div>
                  </SectionCard>

                  {quoted ? (
                    <>
                      {statusMessage ? (
                        <div className="rounded-[12px] bg-[#EEF5FA] px-4 py-3 text-[13px] text-[#0A4D82]">{statusMessage}</div>
                      ) : null}

                      <div className="rounded-[14px] border border-[#D5DDE6] bg-white p-4">
                        <div className="inline-flex rounded-full border border-[#D9E2EC] bg-[#F3F7FB] px-3 py-1 text-[12px] font-medium text-[#3A5877]">
                          Pricing Plan
                        </div>
                        <div className="mt-4 text-[22px] font-bold tracking-tight text-[#041E42]">Pilih Paket Perlindungan</div>
                        <div className="mt-1 text-[13px] leading-5 text-[#5F7A99]">Pilih paket yang sesuai dengan kebutuhan Anda</div>
                        <div className="mt-4 border-t border-dashed border-[#D8E1EA]" />

                        <div className="mt-6 rounded-[12px] border border-[#D6E3F2] bg-[#F7FBFF] p-4">
                          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5D7493]">Premi Keseluruhan</div>
                          <div className="mt-2 text-[24px] font-extrabold leading-tight text-[#041E42]">{formatCurrencyDisplay(totalPremium, travelCurrency)}</div>
                                <div className="mt-3 space-y-1 text-[12px] text-[#667B94]">
                                  <div className="flex justify-between">
                                    <span>Premi Dasar</span>
                                    <span className="font-semibold text-[#041E42]">{formatCurrencyDisplay(premium, travelCurrency)}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Paket ({selectedPackage ? selectedPackage.title : "Belum dipilih"})</span>
                                    <span className="font-semibold text-[#041E42]">
                                      {formatCurrencyDisplay(selectedPackage ? selectedPackagePremium : 0, travelCurrency)}
                                    </span>
                                  </div>
                                </div>
                        </div>

                        <div className="mt-6">
                          <div className="text-[18px] font-bold tracking-tight text-[#041E42]">Tambahan Perlindungan (Opsional)</div>
                          <div className="mt-1 text-[13px] leading-5 text-[#5F7A99]">Tingkatkan perlindungan Anda dengan layanan ekstra</div>
                          <div className="mt-4 rounded-[12px] border border-[#BFD0E4] bg-[#EAF1F8] px-4 py-3">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <label className="flex items-start gap-3 text-[14px]">
                                <input type="checkbox" className="mt-1 h-4 w-4 rounded border-[#BFD0E4]" />
                                <span>
                                  <span className="block font-semibold text-[#0A4D82]">Bantuan Medis di Seluruh Dunia</span>
                                  <span className="mt-2 block text-[12px] leading-5 text-[#24507A]">
                                    Evakuasi & Repatriasi medis darurat, repatriasi jenazah, layanan transportasi bagi anggota keluarga, 24 jam hotline bantuan darurat, pemulangan anak dan pendampingan pengasuh, pemantauan medis
                                  </span>
                                </span>
                              </label>
                              <div className="pl-7 text-[14px] font-semibold text-[#F5A623] sm:pl-0">Sesuai biaya</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-8">
                          <div className="text-[18px] font-bold tracking-tight text-[#041E42]">Manfaat Perlindungan</div>
                          <div className="mt-1 text-[13px] leading-5 text-[#5F7A99]">Perlindungan utama yang tersedia di semua paket</div>
                          <div className="mt-4 grid gap-3 md:grid-cols-2">
                            <div className="rounded-[12px] bg-[#F4F4F4] p-4">
                              <div className="text-[14px] font-semibold text-[#041E42]">Perlindungan Medis Darurat / Sickness & Injury</div>
                              <div className="mt-5 text-[12px] text-[#5F7A99]">Nilai Pertanggungan</div>
                              <div className="mt-1 text-[18px] font-bold text-[#F5A623]">
                                {digits(sumInsured) ? formatCurrencyDisplay(sumInsured, travelCurrency) : "-"}
                              </div>
                            </div>
                            <div className="rounded-[12px] bg-[#F4F4F4] p-4">
                              <div className="text-[14px] font-semibold text-[#041E42]">Kecelakaan Diri / Travel Accident</div>
                              <div className="mt-5 text-[12px] text-[#5F7A99]">Nilai Pertanggungan</div>
                              <div className="mt-1 text-[18px] font-bold text-[#F5A623]">
                                {digits(sumInsured) ? formatCurrencyDisplay(sumInsured, travelCurrency) : "-"}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-8">
                          <div className="text-[18px] font-bold tracking-tight text-[#041E42]">Pilih Paket Perlindungan Sesuai Perjalananmu</div>
                          <div className="mt-1 text-[13px] leading-5 text-[#5F7A99]">Sesuaikan kebutuhan perjalanan dengan pilihan paket asuransi yang fleksibel dan manfaat menyeluruh.</div>
                          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            {TRAVEL_SAFE_PACKAGES.map((item) => {
                              const isSelected = selectedPackage?.code === item.code;
                              return (
                                <div
                                  key={item.code}
                                  onClick={() => setSelectedPackage((current) => (current?.code === item.code ? null : item))}
                                  role="button"
                                  tabIndex={0}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                      event.preventDefault();
                                      setSelectedPackage((current) => (current?.code === item.code ? null : item));
                                    }
                                  }}
                                  className={cls(
                                    "rounded-[10px] border bg-white p-2 shadow-sm transition",
                                    isSelected ? "border-[#0A4D82] ring-2 ring-[#0A4D82]/10" : "border-[#D9E2EC]",
                                    "cursor-pointer hover:border-[#0A4D82] hover:bg-[#F7FBFF]",
                                  )}
                                >
                                  <div className="flex h-full flex-col rounded-[8px] border border-[#E8EEF4] bg-white p-4">
                                    <div className="text-center text-[14px] font-semibold text-[#3A3A3A]">{item.title}</div>
                                    <div className="mt-4 text-center text-[22px] font-bold text-[#2C2C2C]">{item.premium === null ? "Custom" : formatCurrencyDisplay(item.premium, travelCurrency)}</div>
                                    <div className="mt-4 text-center text-[12px] leading-5 text-[#A0A0A0]">{item.description}</div>
                                    <button
                                      type="button"
                                      className={cls(
                                        "mt-4 inline-flex h-9 items-center justify-center rounded-[8px] px-3 text-[12px] font-semibold transition",
                                        isSelected ? "bg-[#0A4D82] text-white" : "border border-[#D9E2EC] bg-white text-[#0A4D82]",
                                      )}
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      {isSelected ? "Batal Pilih" : "Pilih Paket"}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {selectedPackageDetail ? (
                          selectedPackageDetail.kind === "accordion" ? (
                              <div className="mt-4 space-y-3">
                              {selectedPackageDetail.sections.map((section) => (
                                <details
                                  key={section.title}
                                  className="group rounded-[10px] border border-[#D9D9D9] bg-white"
                                  open={section.title === "Ketidaknyamanan Perjalanan/Travel Inconvinience"}
                                >
                                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      <div className="grid h-6 w-6 place-items-center rounded-[4px] bg-[#0A4D82] text-[12px] text-white">
                                        {section.icon}
                                      </div>
                                      <div className="text-[14px] font-semibold text-[#041E42]">{section.title}</div>
                                    </div>
                                    <div className="text-[#6E7F92] transition group-open:rotate-180">v</div>
                                  </summary>
                                <div className="border-t border-[#E5E5E5] px-4 py-4">
                                    {section.items.length ? (
                                      <div className="space-y-2">
                                        {section.items.map((item) => {
                                          const storedValue = customBenefitValues?.[section.title]?.[item.label] || "";
                                          const isChecked = Boolean(customBenefitChecked?.[section.title]?.[item.label]);
                                          const isOpen = Boolean(customBenefitExpanded?.[section.title]?.[item.label]);
                                          const displayValue = storedValue || (isChecked ? formatCurrencyAmount(item.amount, travelCurrency) : "");
                                          return (
                                            <div key={item.label} className="overflow-hidden rounded-[4px] border border-[#E8E8E8] bg-white">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextChecked = !isChecked;
                                                  updateCustomBenefitChecked(section.title, item.label, nextChecked);
                                                  setCustomBenefitExpanded((current) => ({
                                                    ...current,
                                                    [section.title]: {
                                                      ...(current[section.title] || {}),
                                                      [item.label]: true,
                                                    },
                                                  }));
                                                }}
                                                className="flex w-full items-center justify-between gap-3 px-3 py-2.5"
                                              >
                                                <div className="flex min-w-0 items-center gap-2">
                                                  <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={(event) => {
                                                      const nextChecked = event.target.checked;
                                                      updateCustomBenefitChecked(section.title, item.label, nextChecked);
                                                      setCustomBenefitExpanded((current) => ({
                                                        ...current,
                                                        [section.title]: {
                                                          ...(current[section.title] || {}),
                                                          [item.label]: nextChecked,
                                                        },
                                                      }));
                                                    }}
                                                    onClick={(event) => event.stopPropagation()}
                                                    className="h-4 w-4 rounded border-[#B9C7D8]"
                                                  />
                                                  <div className="min-w-0 text-[12px] leading-5 text-[#5F5F5F]">{item.label}</div>
                                                </div>
                                                <div className="ml-auto flex items-center gap-2">
                                                  <span className="rounded-[4px] border border-[#F6A41A] px-2 py-1 text-[11px] font-bold text-[#F6A41A]">
                                                    {formatCurrencyDisplay(item.amount, travelCurrency)}
                                                  </span>
                                                </div>
                                              </button>
                                              {isOpen && isChecked ? (
                                                <div className="border-t border-[#F0F0F0] px-3 py-3">
                                                  <div className="flex items-center gap-2 text-[12px] font-semibold text-[#041E42]">
                                                    <span className="grid h-4 w-4 place-items-center rounded-full bg-[#F6A41A] text-[10px] text-white">✓</span>
                                                    <span>Masukan Nilai Pertanggungan</span>
                                                  </div>
                                                  <input
                                                    value={displayValue}
                                                    onChange={(event) => updateCustomBenefitValue(section.title, item.label, event.target.value)}
                                                    className="mt-2 h-10 w-full rounded-[4px] border border-[#F6A41A] px-3 text-[13px] outline-none"
                                                  />
                                                  <div className="mt-1 text-[10px] text-[#6E7F92]">
                                                    {formatCurrencyDisplay(item.amount, travelCurrency)} - {formatCurrencyDisplay(item.amount * 10, travelCurrency)}
                                                  </div>
                                                </div>
                                              ) : null}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="text-[12px] leading-5 text-[#7B7B7B]">Detail manfaat dapat diisi nanti sesuai kebutuhan paket custom.</div>
                                    )}
                                  </div>
                                </details>
                              ))}
                            </div>
                          ) : (
                            <div className="mt-4 rounded-[10px] border border-[#D9D9D9] bg-white">
                              <div className="border-b border-[#D9D9D9] px-4 py-3">
                                <div className="text-[14px] font-semibold text-[#041E42]">
                                  {selectedPackageDetail.title} {selectedPackage ? selectedPackage.title : ""}
                                </div>
                              </div>
                              <div className="divide-y divide-[#F0F0F0]">
                                {selectedPackageDetail.items.map((item) => (
                                  <div key={item.label} className="flex items-center justify-between gap-4 px-4 py-2.5">
                                    <div className="text-[12px] leading-5 text-[#7B7B7B]">{item.label}</div>
                                    <div className="shrink-0 text-[13px] font-semibold text-[#0A4D82]">
                                      {formatCurrencyDisplay(item.amount, travelCurrency)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        ) : null}
                      </div>

                      <div className="flex flex-col gap-3 md:flex-row">
                        {isInternalMode ? (
                          <Button onClick={openInitialOfferModal} className="flex-1">
                            Kirim Penawaran Awal
                          </Button>
                        ) : null}
                        <Button variant={isInternalMode ? "secondary" : "primary"} onClick={() => setStep(2)} className="flex-1">
                          Isi Data Lanjutan
                        </Button>
                      </div>
                    </>
                  ) : null}
                    </div>
            ) : step === 2 ? (
                <div className="mt-5 space-y-5">
                  <SectionCard title="Data Lanjutan" subtitle="Lengkapi dan verifikasi fakta material, data pembeli, data peserta, serta informasi perjalanan sebelum penawaran final dikirim. Data yang telah diverifikasi menjadi dasar underwriting, premi final, serta penerbitan polis.">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <FieldLabel label="Nomor Induk Kependudukan (NIK)" required icon={<span className="text-[#F5A623]">•</span>} />
                        <TextInput value={buyer.nik} onChange={(value) => setBuyer((current) => ({ ...current, nik: value }))} placeholder="Masukkan NIK" />
                      </div>
                      <div>
                        <FieldLabel label="Alamat Email" required icon={<span className="text-[#F5A623]">@</span>} />
                        <TextInput value={buyer.email} onChange={(value) => setBuyer((current) => ({ ...current, email: value }))} placeholder="Masukkan email" type="email" />
                      </div>
                      <div>
                        <FieldLabel label="Nama Lengkap Sesuai NIK" required icon={<span className="text-[#F5A623]">•</span>} />
                        <TextInput value={buyer.name} onChange={(value) => setBuyer((current) => ({ ...current, name: value }))} placeholder="Masukkan nama lengkap sesuai dengan NIK" />
                      </div>
                      <div>
                        <FieldLabel label="Alamat Lengkap" required icon={<span className="text-[#F5A623]">#</span>} />
                        <TextInput value={buyer.address} onChange={(value) => setBuyer((current) => ({ ...current, address: value }))} placeholder="Masukkan alamat lengkap" />
                      </div>
                    </div>
                  </SectionCard>

                  <SectionCard title="Data Peserta" subtitle="Tambahkan peserta yang akan diasuransikan di dalam polis.">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <label className="flex items-center gap-3 text-[13px] text-[#5F7A99]">
                        <input type="checkbox" checked={useBuyerAsParticipant} onChange={(event) => setUseBuyerAsParticipant(event.target.checked)} />
                        Gunakan data pembeli sebagai peserta
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleTemplateDownload}
                          className="inline-flex h-10 items-center rounded-[14px] border border-[#D5DDE6] bg-white px-4 text-sm font-bold uppercase tracking-wide text-[#5F7A99] transition hover:bg-[#F8FBFE]"
                        >
                          Template CSV
                        </button>
                        <label className="inline-flex h-10 cursor-pointer items-center rounded-[14px] border border-[#D5DDE6] bg-white px-4 text-sm font-bold uppercase tracking-wide text-[#5F7A99] transition hover:bg-[#F8FBFE]">
                          Impor CSV
                          <input key={participantFileKey} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportParticipants} />
                        </label>
                        <Button onClick={addParticipant} className="h-10 px-4">
                          Tambah Peserta
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-4">
                      {participants.map((participant, index) => (
                        <div key={participant.id} className="rounded-[18px] border border-[#E4EAF0] bg-[#F8FAFC] p-4">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div className="text-[14px] font-bold text-[#041E42]">Peserta {index + 1}</div>
                            <button type="button" onClick={() => removeParticipant(participant.id)} className="text-[12px] font-semibold text-[#E05A47]">
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-4 md:grid-cols-2">
                            <div>
                              <FieldLabel label="NIK" required />
                              <TextInput value={participant.nik} onChange={(value) => updateParticipant(participant.id, { nik: value })} placeholder="Masukkan NIK" />
                            </div>
                            <div>
                              <FieldLabel label="Nama Lengkap" required />
                              <TextInput value={participant.name} onChange={(value) => updateParticipant(participant.id, { name: value })} placeholder="Masukkan nama lengkap" />
                            </div>
                            <div>
                              <FieldLabel label="Tanggal Lahir" required />
                              <TextInput value={participant.birthDate} onChange={(value) => updateParticipant(participant.id, { birthDate: value })} type="date" />
                            </div>
                            <div>
                              <FieldLabel label="Ahli Waris" required />
                              <TextInput value={participant.beneficiary} onChange={(value) => updateParticipant(participant.id, { beneficiary: value })} placeholder="Masukkan ahli waris" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>

                  {!isInternalMode ? (
                    <SectionCard title="Konfirmasi Data SPAU Elektronik" subtitle="Periksa dan konfirmasi data yang tercantum sebelum melanjutkan ke pembayaran.">
                      <PersonalDataConfirmation checked={dataConfirmed} onToggle={() => setDataConfirmed((current) => !current)} />
                    </SectionCard>
                  ) : null}

                  <div className="flex flex-col gap-3 md:flex-row">
                    <Button variant="secondary" onClick={() => setStep(1)} className="flex-1">
                      Kembali ke Simulasi Premi
                    </Button>
                    <Button
                      onClick={() => {
                        if (isInternalMode) sendFinalOffer();
                        else if (canProceedToPayment) setStep(3);
                      }}
                      disabled={isInternalMode ? !canContinue : !canProceedToPayment}
                      className="flex-1"
                    >
                      {isInternalMode ? "Kirim Penawaran Final" : "Lanjut ke Pembayaran"}
                    </Button>
                  </div>
              </div>
            ) : (
              <PersonalExternalCheckout
                productName="Asuransi Perjalanan - Travel Safe"
                premiumLabel={`IDR ${formatRupiah(totalPremium)}`}
                paymentMethod={paymentMethod}
                paymentStatus={paymentStatus}
                onSelectPaymentMethod={(method) => {
                  setPaymentMethod(method);
                  setPaymentStatus("");
                }}
                onBack={() => setStep(2)}
                onConfirmPayment={() => setPaymentStatus("Pembayaran Travel Safe berhasil disimulasikan. Integrasi payment gateway akan disambungkan pada tahap berikutnya.")}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

