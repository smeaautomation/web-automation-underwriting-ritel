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

const MAX_COVERAGE_DAYS = 30;

const LIFE_GUARD_BENEFITS = [
  {
    title: "Santunan Meninggal Dunia karena Kecelakaan",
    amount: "IDR 100.000.000",
    description: "Uang santunan untuk keluarga jika Anda meninggal dunia akibat kecelakaan.",
  },
  {
    title: "Santunan Dampak Cedera Tetap/Sebagian",
    amount: "IDR 100.000.000",
    description: "Uang santunan jika Anda mengalami cacat tetap akibat kecelakaan.",
  },
  {
    title: "Biaya Pengobatan Akibat Kecelakaan",
    amount: "IDR 10.000.000",
    description: "Penggantian biaya perawatan atau pengobatan cedera akibat kecelakaan.",
  },
];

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

export default function LifeGuardInternalPrototype({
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
  const [sumInsured, setSumInsured] = useState("100000000");
  const [startDate, setStartDate] = useState("2026-06-24");
  const [endDate, setEndDate] = useState("2026-07-24");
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
  const [statusMessage, setStatusMessage] = useState("");
  const [showOfferShareModal, setShowOfferShareModal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [participantFileKey, setParticipantFileKey] = useState(0);
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  useEffect(() => {
    setEndDate(addCoverageEndDate(startDate));
  }, [startDate]);

  useEffect(() => {
    if (step === 2) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const premium = useMemo(() => Math.round((Number(digits(sumInsured) || 0) * 15329) / 100000000), [sumInsured]);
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
    const fileName = step === 1 ? "Penawaran_Life_Guard_Awal.txt" : "Penawaran_Life_Guard_Final.txt";
    const content = [
      "Penawaran Life Guard",
      `Tahap: ${step === 1 ? "Awal" : "Final"}`,
      `Penerima: ${recipientName}`,
      `Harga Pertanggungan: IDR ${formatRupiah(sumInsured)}`,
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
    link.download = "template_peserta_lifeguard.csv";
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

  const recipientName = buyer.name || "Calon tertanggung";
  const shareLabel = step === 1 ? "Asuransi Kecelakaan Diri - Life Guard" : "Asuransi Kecelakaan Diri - Life Guard";
  const shareUrl = buildPersonalOfferUrl("life-guard-external", {
    view: step === 2 ? "offer-final" : "offer-indicative",
    recipientName,
  });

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
            <div className="text-[26px] font-bold leading-tight md:text-[30px]">Life Guard</div>
            <div className="mt-2 text-[15px] font-semibold text-white/90">Perlindungan untuk tetap aktif dan produktif setiap hari</div>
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
                  <SectionCard title="Simulasi Premi" subtitle="Gunakan informasi awal calon tertanggung dan kebutuhan perlindungan untuk menghitung indikasi premi. Data pada tahap ini belum menjadi konfirmasi final dari calon tertanggung dan perlu ditinjau kembali sebelum proses dilanjutkan.">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <FieldLabel label="Harga Pertanggungan" required icon={<span className="text-[#F5A623]">•</span>} />
                        <TextInput value={formatRupiah(sumInsured)} onChange={(value) => setSumInsured(digits(value))} placeholder="100.000.000" prefix="IDR" />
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
                      <SectionCard title="Hasil Simulasi Premi" subtitle="Ringkasan nilai pertanggungan dan premi yang dihitung">
                        <div className="mt-4 rounded-[12px] border border-[#D5E3F3] bg-[#0A4D82] p-4 text-white">
                          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#E8F2FA]">Premi Keseluruhan</div>
                          <div className="mt-2 text-[26px] font-black leading-none">IDR {formatRupiah(premium)}</div>
                        </div>
                      </SectionCard>

                      <SectionCard title="Manfaat Perlindungan" subtitle="Dapatkan perlindungan menyeluruh untuk Anda dan keluarga.">
                        <div className="space-y-3">
                          {LIFE_GUARD_BENEFITS.map((benefit, index) => (
                            <details key={benefit.title} className="group rounded-[12px] border border-[#E4EAF0] bg-[#F6F7F8]" open={index === 0}>
                              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4">
                                <div className="flex min-w-0 items-start gap-3">
                                  <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#D6DFEA] bg-white text-[#8A97A8]">
                                    <Shield className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[15px] font-semibold leading-5 text-[#041E42]">{benefit.title}</div>
                                    <div className="mt-1 text-[14px] font-bold text-[#F5A623]">{benefit.amount}</div>
                                  </div>
                                </div>
                                <div className="shrink-0 text-[#7B8A9A] transition group-open:rotate-180">⌄</div>
                              </summary>
                              <div className="px-4 pb-4 text-[13px] leading-6 text-[#5F6F80]">{benefit.description}</div>
                            </details>
                          ))}
                        </div>
                      </SectionCard>

                      {statusMessage ? (
                        <div className="rounded-[12px] bg-[#EEF5FA] px-4 py-3 text-[13px] text-[#0A4D82]">{statusMessage}</div>
                      ) : null}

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
                  <SectionCard title="Data Lanjutan" subtitle="Lengkapi dan verifikasi fakta material, data pembeli, data peserta, serta informasi pendukung sebelum penawaran final dikirim. Data yang telah diverifikasi menjadi dasar underwriting, premi final, serta penerbitan polis.">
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
                productName="Asuransi Kecelakaan Diri - Life Guard"
                premiumLabel={`IDR ${formatRupiah(premium)}`}
                paymentMethod={paymentMethod}
                paymentStatus={paymentStatus}
                onSelectPaymentMethod={(method) => {
                  setPaymentMethod(method);
                  setPaymentStatus("");
                }}
                onBack={() => setStep(2)}
                onConfirmPayment={() => setPaymentStatus("Pembayaran Life Guard berhasil disimulasikan. Integrasi payment gateway akan disambungkan pada tahap berikutnya.")}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

