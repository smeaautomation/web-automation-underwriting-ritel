import { useState } from "react";
import { ArrowLeft, CheckCircle2, ClipboardList, GraduationCap, Wallet } from "lucide-react";
import { OfferShareModal } from "./components/OfferShareModal.jsx";
import { PersonalDataConfirmation, PersonalExternalCheckout } from "./components/PersonalExternalCheckout.jsx";
import ProductionHeader from "./app/ProductionHeader.jsx";
import { buildPersonalOfferUrl } from "./app/personalOfferRoutes.js";

function cls() {
  return Array.from(arguments).filter(Boolean).join(" ");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID").format(Number(String(value || 0).replace(/\D/g, "")) || 0);
}

const toIsoDate = (date) => {
  const value = date instanceof Date ? date : new Date(date);
  const pad = (number) => String(number).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

const MAX_COVERAGE_DAYS = 30;

const parseCoverageDays = (duration) => {
  const dayMatch = String(duration || "").match(/(\d+)\s*hari/i);
  if (dayMatch) return Math.min(Number(dayMatch[1]), MAX_COVERAGE_DAYS);
  const yearMatch = String(duration || "").match(/(\d+)\s*tahun/i);
  return yearMatch ? Math.min(Number(yearMatch[1]) * 365, MAX_COVERAGE_DAYS) : 0;
};

const calculateCoverageEnd = (startDate, selectedPackage) => {
  const days = parseCoverageDays(selectedPackage?.duration);
  if (!startDate || !days) return "";
  const base = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(base.getTime())) return "";
  const next = new Date(base);
  next.setDate(base.getDate() + days);
  return toIsoDate(next);
};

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

function TextInput({ value, onChange, placeholder, type = "text", prefix = null, readOnly = false }) {
  return (
    <div
      className={cls(
        "flex h-[46px] items-center rounded-[10px] border border-[#D5DDE6] bg-white px-3 text-[14px] text-[#041E42]",
        readOnly && "bg-slate-50 text-slate-500",
        "focus-within:border-[#0A4D82] focus-within:ring-4 focus-within:ring-[#0A4D82]/10",
      )}
    >
      {prefix ? <span className="mr-2 rounded-md bg-[#EEF5FA] px-2 py-1 text-[12px] font-semibold text-[#5F7A99]">{prefix}</span> : null}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        readOnly={readOnly}
        className="h-full min-w-0 flex-1 border-0 bg-transparent outline-none placeholder:text-[#9AAAC0]"
      />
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

const EDU_PACKAGES = [
  {
    code: "BASIC",
    title: "Paket Basic",
    duration: "1 Tahun",
    premium: 7500,
    benefits: [
      { label: "Biaya Pengobatan", value: 500000 },
      { label: "Cacat Tetap", value: 1750000 },
      { label: "Meninggal Dunia", value: 3500000 },
      { label: "Santunan Pemakaman", value: 500000 },
      { label: "Biaya Ambulance", value: 500000 },
      { label: "Santunan Rawat Inap (Maksimum 5 Hari)", value: 200000 },
    ],
  },
  {
    code: "ACTIVE",
    title: "Paket Active",
    duration: "1 Tahun",
    premium: 10000,
    benefits: [
      { label: "Biaya Pengobatan", value: 1000000 },
      { label: "Cacat Tetap", value: 2000000 },
      { label: "Meninggal Dunia", value: 5000000 },
      { label: "Santunan Pemakaman", value: 750000 },
      { label: "Biaya Ambulance", value: 750000 },
      { label: "Santunan Rawat Inap (Maksimum 5 Hari)", value: 250000 },
    ],
  },
  {
    code: "BRIGHT",
    title: "Paket Bright",
    duration: "1 Tahun",
    premium: 15000,
    benefits: [
      { label: "Biaya Pengobatan", value: 1000000 },
      { label: "Cacat Tetap", value: 3000000 },
      { label: "Meninggal Dunia", value: 7500000 },
      { label: "Santunan Pemakaman", value: 1000000 },
      { label: "Biaya Ambulance", value: 1000000 },
      { label: "Santunan Rawat Inap (Maksimum 5 Hari)", value: 350000 },
    ],
  },
  {
    code: "PRIME",
    title: "Paket Prime",
    duration: "1 Tahun",
    premium: 30000,
    benefits: [
      { label: "Biaya Pengobatan", value: 2000000 },
      { label: "Cacat Tetap", value: 10000000 },
      { label: "Meninggal Dunia", value: 15000000 },
      { label: "Santunan Pemakaman", value: 1500000 },
      { label: "Biaya Ambulance", value: 1000000 },
      { label: "Santunan Rawat Inap (Maksimum 5 Hari)", value: 1000000 },
    ],
  },
  {
    code: "CHAMPION",
    title: "Paket Champion",
    duration: "1 Tahun",
    premium: 50000,
    benefits: [
      { label: "Biaya Pengobatan", value: 3000000 },
      { label: "Cacat Tetap", value: 20000000 },
      { label: "Meninggal Dunia", value: 30000000 },
      { label: "Santunan Pemakaman", value: 2000000 },
      { label: "Biaya Ambulance", value: 1000000 },
      { label: "Santunan Rawat Inap (Maksimum 5 Hari)", value: 1250000 },
    ],
  },
];

const defaultEduCoverageStart = toIsoDate(new Date());
const defaultEduCoverageEnd = calculateCoverageEnd(defaultEduCoverageStart, EDU_PACKAGES[0]);

export default function EduProtectInternalPrototype({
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
  const [selectedPackage, setSelectedPackage] = useState(EDU_PACKAGES[0]);
  const [buyer, setBuyer] = useState({
    nik: "",
    email: "",
    name: "",
    address: "",
  });
  const [useBuyerAsParticipant, setUseBuyerAsParticipant] = useState(false);
  const [participants, setParticipants] = useState([
    { id: "p-1", nik: "", name: "", birthDate: "", beneficiary: "", selected: false },
  ]);
  const [coverageStartDate, setCoverageStartDate] = useState(defaultEduCoverageStart);
  const [coverageEndDate, setCoverageEndDate] = useState(defaultEduCoverageEnd);
  const [showOfferShareModal, setShowOfferShareModal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [participantFileKey, setParticipantFileKey] = useState(0);
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  function updateParticipant(id, patch) {
    setParticipants((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addParticipant() {
    setParticipants((current) => [...current, { id: `p-${current.length + 1}`, nik: "", name: "", birthDate: "", beneficiary: "", selected: false }]);
  }

  function removeParticipant(id) {
    setParticipants((current) => (current.length > 1 ? current.filter((item) => item.id !== id) : current));
  }

  function updateCoverageStart(date) {
    setCoverageStartDate(date);
    setCoverageEndDate(calculateCoverageEnd(date, selectedPackage));
  }

  function fillAutoStepOne() {
    const nextPackage = EDU_PACKAGES[1];
    setSelectedPackage(nextPackage);
    setCoverageEndDate(calculateCoverageEnd(coverageStartDate, nextPackage));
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
    setCoverageStartDate(defaultEduCoverageStart);
    setCoverageEndDate(defaultEduCoverageEnd);
  }

  function fillAutoCurrentPage() {
    if (step === 1) {
      fillAutoStepOne();
      return;
    }

    fillAutoStepTwo();
  }

  function selectPackage(item) {
    setSelectedPackage(item);
    setCoverageEndDate(calculateCoverageEnd(coverageStartDate, item));
  }

  function openInitialOfferModal() {
    setShowOfferShareModal(true);
  }

  function sendFinalOffer() {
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
    const fileName = step === 1 ? "Penawaran_Edu_Protect_Awal.txt" : "Penawaran_Edu_Protect_Final.txt";
    const content = [
      "Penawaran Edu Protect",
      `Tahap: ${step === 1 ? "Awal" : "Final"}`,
      `Penerima: ${recipientName}`,
      `Paket: ${selectedPackage.title}`,
      `Jangka Waktu Pertanggungan: ${coverageStartDate} s.d. ${coverageEndDate}`,
      `Premi: IDR ${formatRupiah(selectedPackage.premium)}`,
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
    link.download = "template_peserta_edu_protect.csv";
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

  const canContinue = Boolean(buyer.nik && buyer.email && buyer.name && buyer.address && coverageStartDate && coverageEndDate);
  const canProceedToPayment = canContinue && dataConfirmed;
  const recipientName = buyer.name || "Calon tertanggung";
  const shareLabel = "Asuransi Kecelakaan Diri - Edu Protect";
  const shareUrl = buildPersonalOfferUrl("edu-protect-external", {
    view: step === 2 ? "offer-final" : "offer-indicative",
    recipientName,
  });

  const offerShareDialog = showOfferShareModal ? (
    <OfferShareModal
      open={showOfferShareModal}
      onClose={() => {
        setShowOfferShareModal(false);
        setShareFeedback("");
      }}
      recipientName={recipientName}
      shareLabel={shareLabel}
      productIcon={<GraduationCap className="h-5 w-5" />}
      onOpenIndicativeOffer={() => {
        setShowOfferShareModal(false);
        openSharedOffer();
      }}
      onOpenFinalOffer={() => {
        setShowOfferShareModal(false);
        openSharedOffer();
      }}
      onOpenWhatsApp={() => setShareFeedback("Bagikan via WhatsApp belum diaktifkan di prototype ini.")}
      onOpenEmail={() => setShareFeedback("Bagikan via email belum diaktifkan di prototype ini.")}
      onPrintPdf={handleDownloadOffer}
      onCopyLink={handleCopyLink}
      onShowQrInfo={() => setShareFeedback("QR belum digenerate otomatis di prototype ini.")}
      feedback={shareFeedback}
      shareUrl={shareUrl}
    />
  ) : null;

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
      {offerShareDialog}

      <div className="bg-[linear-gradient(135deg,#0A4D82_0%,#0B5A92_55%,#1B78B6_100%)] pb-10 pt-8">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6">
          <div className="mx-auto max-w-[920px] text-center text-white">
            <div className="text-[26px] font-bold leading-tight md:text-[30px]">Kecelakaan Diri Anak Sekolah</div>
            <div className="mt-2 text-[15px] font-semibold text-white/90">Perlindungan pendidikan agar belajar tetap aman dan lancar.</div>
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
                  title="Isi Data"
                  subtitle={step === 2 ? "Dalam proses" : step > 2 ? "Selesai" : "Tertunda"}
                  active={step === 2}
                  done={step > 2}
                  icon={<ClipboardList className="h-4 w-4" />}
                  onClick={() => setStep(2)}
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
                <SectionCard title="Pilih Paket Edu Protect" subtitle="Gunakan informasi awal calon tertanggung dan kebutuhan perlindungan pendidikan untuk menghitung indikasi premi. Data pada tahap ini belum menjadi konfirmasi final dari calon tertanggung dan perlu ditinjau kembali sebelum proses dilanjutkan.">
                  <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
                    {EDU_PACKAGES.map((item) => {
                      const selected = selectedPackage.code === item.code;
                      return (
                        <div
                          key={item.code}
                          className={cls(
                            "rounded-[18px] border bg-white p-3 shadow-sm transition",
                            selected ? "border-[#0A4D82] ring-4 ring-[#0A4D82]/10" : "border-[#D9E2EC]",
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={cls(
                                "grid h-5 w-5 place-items-center rounded-full border",
                                selected ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#C7D5E3] text-[#C7D5E3]",
                              )}
                            >
                              <span className="h-2 w-2 rounded-full bg-current" />
                            </div>
                            <div className="min-w-0 text-[11px] font-bold tracking-tight text-[#041E42]">{item.title}</div>
                          </div>

                          <div className="mt-3 rounded-[14px] bg-[#FFF5E6] p-3">
                            <div className="space-y-2">
                              {item.benefits.map((benefit) => (
                                <div key={benefit.label} className="text-[11px] leading-4 text-[#6C5A36]">
                                  <div className="font-medium">{benefit.label}</div>
                                  <div className="mt-0.5 font-semibold text-[#F5A623]">IDR {formatRupiah(benefit.value)}</div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 text-[11px] font-medium text-[#5F7A99]">Waktu Perlindungan</div>
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#0A4D82] px-3 py-1 text-[11px] font-semibold text-white">{item.duration}</div>

                          <div className="mt-3 border-t border-dashed border-[#D9E2EC] pt-3">
                            <div className="text-[11px] text-[#5F7A99]">Premi / Orang</div>
                            <div className="mt-1 text-[15px] font-bold text-[#0A4D82]">IDR {formatRupiah(item.premium)}</div>
                          </div>

                          <Button onClick={() => selectPackage(item)} className="mt-3 h-9 w-full px-3 text-[11px]">
                            Pilih Paket
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </SectionCard>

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
              </div>
            ) : step === 2 ? (
              <div className="mt-5 space-y-5">
                <SectionCard title="Data Lanjutan" subtitle="Lengkapi dan verifikasi fakta material, data pembeli, data peserta, serta informasi pendukung sebelum penawaran final dikirim. Data yang telah diverifikasi menjadi dasar underwriting, premi final, serta penerbitan polis.">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <FieldLabel label="Nomor Induk Kependudukan (NIK)" required />
                      <TextInput value={buyer.nik} onChange={(value) => setBuyer((current) => ({ ...current, nik: value }))} placeholder="Masukkan NIK" />
                    </div>
                    <div>
                      <FieldLabel label="Alamat Email" required />
                      <TextInput value={buyer.email} onChange={(value) => setBuyer((current) => ({ ...current, email: value }))} placeholder="Masukkan email" type="email" />
                    </div>
                    <div>
                      <FieldLabel label="Nama Lengkap Sesuai NIK" required />
                      <TextInput
                        value={buyer.name}
                        onChange={(value) => setBuyer((current) => ({ ...current, name: value }))}
                        placeholder="Masukkan nama lengkap sesuai dengan NIK"
                      />
                    </div>
                    <div>
                      <FieldLabel label="Alamat Lengkap" required />
                      <TextInput value={buyer.address} onChange={(value) => setBuyer((current) => ({ ...current, address: value }))} placeholder="Masukkan alamat lengkap" />
                    </div>
                    <div>
                      <FieldLabel label="Jangka Waktu Pertanggungan (Mulai)" required />
                      <TextInput value={coverageStartDate} onChange={updateCoverageStart} type="date" />
                    </div>
                    <div>
                      <FieldLabel label="Jangka Waktu Pertanggungan (Akhir)" required />
                      <TextInput value={coverageEndDate} onChange={() => {}} type="date" readOnly />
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
                            <TextInput
                              value={participant.beneficiary}
                              onChange={(value) => updateParticipant(participant.id, { beneficiary: value })}
                              placeholder="Masukkan ahli waris"
                            />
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
                productName="Asuransi Kecelakaan Diri - Edu Protect"
                premiumLabel={`IDR ${formatRupiah(selectedPackage.premium)}`}
                paymentMethod={paymentMethod}
                paymentStatus={paymentStatus}
                onSelectPaymentMethod={(method) => {
                  setPaymentMethod(method);
                  setPaymentStatus("");
                }}
                onBack={() => setStep(2)}
                onConfirmPayment={() => setPaymentStatus("Pembayaran Edu Protect berhasil disimulasikan. Integrasi payment gateway akan disambungkan pada tahap berikutnya.")}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
