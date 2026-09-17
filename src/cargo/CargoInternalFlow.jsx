import {
  AlertTriangle,
  Building2,
  Calculator,
  Check,
  CircleAlert,
  CreditCard,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import ProductionHeader from "../app/ProductionHeader.jsx";
import { EsppaStepperBox, StepNode } from "../components/EsppaStepNode.jsx";
import { PremiumBreakdown, PremiumPriceHero, ProposalRow } from "../components/PremiumSummaryBlocks.jsx";
import { ConsentModal } from "../vehicleFlowUi";
import {
  CARGO_LIMIT,
  CARGO_TYPES,
  CUSTOMER_SUGGESTIONS,
  DEDUCTIBLE_TEXT,
  calculateQuote,
  conditionOptionsFor,
  conveyanceOptionsFor,
  formatRate,
  formatRupiah,
  packingOptionsFor,
  riskOptionsFor,
  validateIssuance,
  validateQuoteInput,
} from "./cargoDomain.js";

const inputClass = "mt-1.5 h-[44px] w-full rounded-[10px] border border-[#D5DDE6] bg-white px-3.5 text-[14px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClass = "text-[13px] font-semibold text-slate-900";
const PAYMENT_OPTIONS = ["Virtual Account", "Kartu Kredit", "Transfer Bank"];

function formatNumberInput(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseNumberInput(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function Field({ label, required = false, error, hint, icon = null, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="flex items-center gap-2">
        {icon ? <span className="shrink-0 text-[#F5A623]">{icon}</span> : null}
        <span className={labelClass}>{label}{required ? <span className="ml-1 text-[#E66A1E]">*</span> : null}</span>
      </span>
      {children}
      {error ? <span className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600"><CircleAlert size={13} aria-hidden="true" />{error}</span> : null}
      {!error && hint ? <span className="mt-1.5 block text-xs leading-5 text-slate-500">{hint}</span> : null}
    </label>
  );
}

function SectionCard({ title, description, children, aside, variant = "section" }) {
  const titleOnly = variant === "title";
  return (
    <section className={titleOnly ? "border-0 bg-transparent px-0 pb-7 pt-1" : "border-t border-dotted border-[#C9D5E3] bg-transparent px-0 pb-0 pt-6"}>
      <div className={`flex items-start gap-4 ${aside ? "justify-between" : titleOnly ? "justify-center" : "justify-start"}`}>
        <div className={titleOnly ? "w-full text-center" : "min-w-0"}>
          <div>
            <h2 className={titleOnly ? "text-[24px] font-bold leading-tight tracking-normal text-[#071323] md:text-[28px]" : "text-[18px] font-bold text-slate-900"}>{title}</h2>
            {description ? <p className={titleOnly ? "mx-auto mt-3 max-w-[880px] text-[14px] font-normal leading-[1.65] text-[#47627D] md:mt-3.5 md:text-[16px]" : "mt-2 text-[14px] leading-5 text-[#8B8F98]"}>{description}</p> : null}
          </div>
        </div>
        {aside}
      </div>
      {children ? <div className={titleOnly ? "mt-8" : "mt-4"}>{children}</div> : null}
    </section>
  );
}

function OfferSummarySection({ title, children }) {
  return (
    <section className="rounded-xl border border-[#D8E1EA] bg-white px-4 py-4">
      <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function OfferSummaryKeyValue({ label, value }) {
  return (
    <div className="grid gap-1 border-b border-slate-100 py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,220px)_16px_minmax(0,1fr)]">
      <div className="text-[13px] text-slate-500">{label}</div>
      <div className="hidden text-[13px] text-slate-400 sm:block">:</div>
      <div className="break-words text-[13px] font-semibold text-slate-900">{value || "-"}</div>
    </div>
  );
}

function PendingItems({ items }) {
  if (!items.length) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900">
      <div className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" />Yang masih perlu dilengkapi</div>
      <div className="mt-2 space-y-1.5 pl-6 text-[13px] leading-5">{items.map((item) => <div key={item}>{item}</div>)}</div>
    </div>
  );
}

function Stepper({ current, canOpenDetails, onStepChange }) {
  return (
    <EsppaStepperBox className="mb-5">
      <StepNode step="LANGKAH 1" title="Simulasi Premi" subtitle={current === 1 ? "Dalam proses" : "Selesai"} active={current === 1} done={current > 1} variant="esppa" icon={<Calculator className="h-[15px] w-[15px]" />} onClick={() => onStepChange(1)} />
      <StepNode step="LANGKAH 2" title="Data" subtitle={current === 2 ? "Dalam proses" : current > 2 ? "Selesai" : "Tertunda"} active={current === 2} done={current > 2} variant="esppa" icon={<FileText className="h-[15px] w-[15px]" />} onClick={canOpenDetails ? () => onStepChange(2) : null} />
      <StepNode step="LANGKAH 3" title="Pembayaran" subtitle={current === 3 ? "Dalam proses" : "Tertunda"} active={current === 3} done={false} variant="esppa" icon={<CreditCard className="h-[15px] w-[15px]" />} />
    </EsppaStepperBox>
  );
}

function QuoteSummary({ quote, data }) {
  return (
    <>
      <SectionCard icon={Sparkles} title="Rincian Jaminan" description="Kondisi pertanggungan dan risiko sendiri mengikuti kombinasi data pengiriman.">
        <div className="rounded-xl border border-[#C9D5E3] bg-[#F8FBFE]">
          <div className="flex items-start gap-3 px-3.5 py-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#0A4D82] bg-[#0A4D82]/10 text-[#0A4D82]"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center sm:gap-4">
                <div className="text-[15px] font-semibold text-[#0A4D82]">{data.condition}</div>
                <div className="shrink-0 text-[13px] font-semibold text-slate-700">Rate {formatRate(quote.rate)}</div>
              </div>
              <div className="mt-1 text-[12px] text-slate-500">Jaminan utama Asuransi Pengangkutan</div>
            </div>
          </div>
          <div className="border-t border-[#D6E0EA] px-3.5 py-3 text-[12px] leading-6 text-slate-600">
            <span className="font-semibold text-slate-700">Risiko sendiri: </span>{DEDUCTIBLE_TEXT}
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Ringkasan Premi">
        <PremiumPriceHero label="Total Premi" value={formatRupiah(quote.totalPremium)} />
        <PremiumBreakdown>
          <ProposalRow label="Premi" value={formatRupiah(quote.basePremium)} strong />
          <ProposalRow label="Biaya Meterai" value={formatRupiah(quote.stampDuty)} strong />
        </PremiumBreakdown>
      </SectionCard>
    </>
  );
}

const initialData = {
  customer: null,
  cargoType: "",
  riskType: "",
  origin: "",
  destination: "",
  tsi: "",
  conveyance: "",
  conveyanceAge: "",
  packing: "",
  condition: "",
  departureDate: "",
  cargoDescription: "",
  transportIdentity: "",
  documentNumber: "",
  claimHistory: "nihil",
  documentName: "",
};

export default function CargoInternalFlow({
  sessionName = "Petugas Internal",
  onExit,
  onOpenWorkspace,
  onOpenQueue,
  onSelectRole,
  onOperatingSignal,
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState(initialData);
  const [customerQuery, setCustomerQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [quoteErrors, setQuoteErrors] = useState({});
  const [issuanceErrors, setIssuanceErrors] = useState({});
  const [quote, setQuote] = useState(null);
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [stepTwoSubmitAttempted, setStepTwoSubmitAttempted] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoStatus, setPromoStatus] = useState("");
  const [consentApproved, setConsentApproved] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const customerSuggestions = useMemo(() => {
    const query = customerQuery.trim().toLowerCase();
    if (!query) return CUSTOMER_SUGGESTIONS;
    return CUSTOMER_SUGGESTIONS.filter((item) => `${item.name} ${item.cif}`.toLowerCase().includes(query));
  }, [customerQuery]);
  const riskOptions = useMemo(() => riskOptionsFor(data.cargoType), [data.cargoType]);
  const conveyanceOptions = useMemo(() => conveyanceOptionsFor(data.riskType, data.cargoType), [data.riskType, data.cargoType]);
  const packingOptions = useMemo(() => packingOptionsFor(data.riskType, data.cargoType), [data.riskType, data.cargoType]);
  const conditionOptions = useMemo(() => conditionOptionsFor(data.riskType, data.cargoType), [data.riskType, data.cargoType]);

  const update = (key, value) => {
    setData((current) => ({ ...current, [key]: value }));
    setQuote(null);
    setQuoteErrors((current) => ({ ...current, [key]: undefined }));
  };

  const selectCustomer = (customer) => {
    setData((current) => ({ ...current, customer }));
    setCustomerQuery(customer.cif === "Tertanggung baru" ? customer.name : `${customer.name} - ${customer.cif}`);
    setShowSuggestions(false);
    setQuoteErrors((current) => ({ ...current, customer: undefined }));
  };

  const useNewCustomer = () => {
    const name = customerQuery.trim();
    if (!name) return;
    selectCustomer({ cif: "Tertanggung baru", name, type: "Perorangan", phone: "", email: "", npwp: "" });
  };

  const updateCustomer = (key, value) => {
    setData((current) => ({ ...current, customer: { ...current.customer, [key]: value } }));
    setQuote(null);
    setQuoteErrors((current) => ({ ...current, [key === "type" ? "customerType" : key === "phone" ? "customerPhone" : "customerEmail"]: undefined }));
  };

  const changeCargoType = (cargoType) => {
    const nextRisk = riskOptionsFor(cargoType)[0]?.value || "";
    const nextConveyance = conveyanceOptionsFor(nextRisk, cargoType)[0] || "";
    const nextPacking = packingOptionsFor(nextRisk, cargoType)[0] || "";
    const nextCondition = conditionOptionsFor(nextRisk, cargoType)[0] || "";
    setData((current) => ({ ...current, cargoType, riskType: nextRisk, conveyance: nextConveyance, packing: nextPacking, condition: nextCondition }));
    setQuote(null);
  };

  const changeRisk = (riskType) => {
    setData((current) => ({
      ...current,
      riskType,
      conveyance: conveyanceOptionsFor(riskType, current.cargoType)[0] || "",
      packing: packingOptionsFor(riskType, current.cargoType)[0] || "",
      condition: conditionOptionsFor(riskType, current.cargoType)[0] || "",
    }));
    setQuote(null);
  };

  const handleQuote = (event) => {
    event.preventDefault();
    const errors = validateQuoteInput(data);
    setQuoteErrors(errors);
    if (Object.keys(errors).length) return;
    const result = calculateQuote(data);
    setQuote(result);
    onOperatingSignal?.({
      status: "Isi Data",
      reason: "Premi Asuransi Pengangkutan telah dihitung.",
      notes: `${data.customer.name} · ${data.origin}–${data.destination} · ${formatRupiah(result.totalPremium)}`,
      flags: ["Tertanggung terpilih", "TSI dalam batas kewenangan", "Premi terhitung"],
    });
    window.setTimeout(() => document.getElementById("cargo-quote-summary")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const proceedToDetails = () => {
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const proceedToPayment = (event) => {
    event.preventDefault();
    const errors = validateIssuance(data);
    setIssuanceErrors(errors);
    setStepTwoSubmitAttempted(true);
    if (Object.keys(errors).length || !dataConfirmed) return;
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const proceedWithPayment = () => {
    if (!paymentMethod || !consentApproved) return;
    onOperatingSignal?.({
      status: "Pembayaran",
      reason: "Data siap diteruskan ke kanal pembayaran.",
      notes: `${data.customer.name} · ${data.origin}–${data.destination} · ${formatRupiah(quote.totalPremium)}`,
      flags: ["Metode pembayaran terpilih", "Persetujuan SPAU diberikan"],
    });
  };

  const fillDemoForCurrentStep = () => {
    if (step === 3) {
      setPaymentMethod(PAYMENT_OPTIONS[0]);
      setConsentApproved(true);
      setPromoCode("");
      setPromoStatus("");
      return;
    }

    if (step === 2) {
      const departureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      setData((current) => ({
        ...current,
        departureDate,
        cargoDescription: "Mesin produksi beserta aksesori, 2 unit dalam peti tertutup.",
        transportIdentity: "B 9123 KXA",
        documentNumber: "INV-CGO-2026-00182",
        claimHistory: "nihil",
        documentName: "packing-list-demo.pdf",
      }));
      setIssuanceErrors({});
      setDataConfirmed(true);
      setStepTwoSubmitAttempted(false);
      return;
    }

    const customer = CUSTOMER_SUGGESTIONS[0];
    const demoData = {
      ...initialData,
      customer,
      cargoType: "MACHINERY",
      riskType: "102",
      origin: "Jakarta",
      destination: "Surabaya",
      tsi: "1000000000",
      conveyance: "Truck",
      conveyanceAge: "8",
      packing: "Containerized",
      condition: "Land and Air Transit Cover B / ICC A 1/1/09",
    };
    setCustomerQuery(`${customer.name} - ${customer.cif}`);
    setShowSuggestions(false);
    setData(demoData);
    setQuote(null);
    setQuoteErrors({});
  };

  const stepIntro = {
    1: {
      title: "Simulasi Premi",
      description: "Data simulasi ini disusun sebagai bagian awal dari SPAU (Surat Permohonan Asuransi Umum) elektronik yang Anda isi dan lengkapi, serta menjadi dasar simulasi premi dan langkah berikutnya.",
    },
    2: {
      title: "Data",
      description: "Lengkapi dan konfirmasi data yang diperlukan dalam SPAU elektronik. Data yang telah terisi sebelumnya, data yang Anda ubah, serta data yang Anda tambahkan akan digunakan sebagai dasar underwriting, perhitungan premi, penerbitan polis, dan layanan klaim sesuai ketentuan polis.",
    },
    3: {
      title: "Ringkasan Sebelum Pembayaran",
      description: "Tinjau kembali ringkasan SPAU elektronik, pilihan jaminan, premi, dan data pendukung sebelum menyetujui persyaratan dan melanjutkan pembayaran.",
    },
  }[step];

  const stepTwoPendingItems = [
    !data.departureDate ? "Pilih tanggal mulai pengiriman." : "",
    !data.transportIdentity?.trim() ? "Isi nama kapal atau nomor kendaraan." : "",
    !data.cargoDescription?.trim() ? "Isi uraian barang." : "",
    !data.documentNumber?.trim() ? "Isi nomor invoice, PO, atau packing list." : "",
    data.claimHistory !== "nihil" ? "Penerbitan langsung hanya tersedia untuk riwayat klaim nihil." : "",
    !data.documentName ? "Unggah minimal satu dokumen pendukung." : "",
    !dataConfirmed ? "Periksa dan konfirmasi seluruh data dalam SPAU elektronik." : "",
  ].filter(Boolean);
  const paymentPendingItems = [
    !paymentMethod ? "Pilih salah satu metode pembayaran terlebih dahulu." : "",
    !consentApproved ? "Buka dan setujui Syarat dan Ketentuan Persetujuan atas SPAU elektronik ini." : "",
  ].filter(Boolean);
  const canPay = paymentPendingItems.length === 0;

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-900">
      <ProductionHeader
        sessionRole="internal"
        sessionName={sessionName}
        onOpenProducts={onExit}
        onSelectRole={onSelectRole || (() => {})}
        onGuestLogin={() => {}}
        onOpenJourney={(target) => target === "internal-workspace" ? onOpenWorkspace?.() : target === "review-internal" ? onOpenQueue?.() : null}
        onSimulate={fillDemoForCurrentStep}
      />

      <div className="cargo-form-page pb-12">
        <main>
          <div className="cargo-form-hero bg-[#4F83A4] pb-7">
            <div className="mx-auto max-w-[1280px] px-4 pt-6 md:px-6">
              <div className="mt-12 text-center text-white">
                <h1 className="text-[32px] font-bold tracking-tight md:text-[40px]">Asuransi Pengangkutan</h1>
                <p className="mx-auto mt-2 max-w-3xl text-[14px] text-white/90 md:text-[17px]">Melindungi barang selama proses pengiriman sesuai kondisi pertanggungan yang dijamin polis.</p>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-[1200px] px-4 pb-10 md:px-6">
            <div className="rounded-[8px] bg-white p-6 shadow-[0_16px_36px_rgba(15,23,42,0.18)] md:p-7">
            <Stepper
              current={step}
              canOpenDetails={Boolean(quote)}
              onStepChange={(nextStep) => {
                setStep(nextStep);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
            <SectionCard
              variant="title"
              title={stepIntro.title}
              description={stepIntro.description}
            />

        {step === 1 ? (
          <form className="space-y-0" onSubmit={handleQuote} noValidate>
            <SectionCard icon={UserRound} title="Informasi Calon Pemegang Polis" description="Cari nama atau CIF terlebih dahulu. Data kontak akan terisi dari master nasabah.">
              <div className="relative">
                <Field label="Nama Calon Pemegang Polis" required error={quoteErrors.customer} icon={<UserRound className="h-4 w-4" aria-hidden="true" />}>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={19} aria-hidden="true" />
                    <input
                      className={`${inputClass} pl-11`}
                      value={customerQuery}
                      onChange={(event) => { setCustomerQuery(event.target.value); setShowSuggestions(true); setData((current) => ({ ...current, customer: null })); }}
                      onFocus={() => setShowSuggestions(true)}
                      placeholder="Masukkan nama calon pemegang polis atau kode CIF"
                      autoComplete="off"
                    />
                  </div>
                </Field>
                {showSuggestions ? (
                  <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                    {customerSuggestions.map((customer) => (
                      <button key={customer.cif} type="button" onClick={() => selectCustomer(customer)} className="flex min-h-14 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none">
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{customer.name}</span><span className="block text-xs text-slate-500">{customer.type}</span></span>
                        <span className="shrink-0 rounded-full bg-[#F8FBFE] px-3 py-1 text-xs font-semibold text-[#0A4D82]">{customer.cif}</span>
                      </button>
                    ))}
                    {customerQuery.trim() ? (
                      <button type="button" onClick={useNewCustomer} className="mt-1 flex min-h-12 w-full items-center gap-2 rounded-lg border border-dashed border-blue-300 px-3 py-2 text-left text-sm font-semibold text-[#006bb2] transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200">
                        <UserRound size={17} aria-hidden="true" /> Gunakan “{customerQuery.trim()}” sebagai tertanggung baru
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              {data.customer ? (
                <div className="mt-1 text-xs text-green-600">{data.customer.cif === "Tertanggung baru" ? "Nama belum cocok dengan CIF simulasi. Sistem akan memperlakukan sebagai nasabah baru." : "Data CIF terpilih. Anda akan melanjutkan sebagai nasabah existing."}</div>
              ) : customerQuery ? (
                <div className="mt-1 text-xs text-slate-500">Pilih hasil pencarian atau gunakan nama tersebut sebagai tertanggung baru.</div>
              ) : null}
              {data.customer ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <Field label="Tipe Nasabah" required error={quoteErrors.customerType} icon={<Building2 className="h-4 w-4" aria-hidden="true" />}>
                    <select className={inputClass} value={data.customer.type || ""} onChange={(event) => updateCustomer("type", event.target.value)}>
                      <option value="">Pilih tipe nasabah</option>
                      <option value="Perorangan">Perorangan</option>
                      <option value="Badan Usaha">Badan Usaha</option>
                    </select>
                  </Field>
                  <Field label="Nomor Handphone" required error={quoteErrors.customerPhone} icon={<Phone className="h-4 w-4" aria-hidden="true" />}>
                    <input className={inputClass} value={data.customer.phone || ""} onChange={(event) => updateCustomer("phone", event.target.value)} placeholder="Contoh: 081234567890" inputMode="tel" />
                  </Field>
                  <Field label="Alamat Email" required error={quoteErrors.customerEmail} icon={<Mail className="h-4 w-4" aria-hidden="true" />} className="md:col-span-2">
                    <input className={inputClass} type="email" value={data.customer.email || ""} onChange={(event) => updateCustomer("email", event.target.value)} placeholder="Masukkan alamat email" />
                  </Field>
                </div>
              ) : null}
            </SectionCard>

            <SectionCard icon={PackageCheck} title="Informasi Pengiriman" description="Hanya informasi yang memengaruhi tarif dan kelayakan penerbitan otomatis.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Jenis barang" required error={quoteErrors.cargoType}>
                  <select className={inputClass} value={data.cargoType} onChange={(event) => changeCargoType(event.target.value)}>
                    <option value="">Pilih jenis barang</option>
                    {CARGO_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Jenis perjalanan" required error={quoteErrors.riskType}>
                  <select className={inputClass} value={data.riskType} onChange={(event) => changeRisk(event.target.value)} disabled={!data.cargoType}>
                    <option value="">Pilih perjalanan</option>
                    {riskOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </Field>
                <Field label="Asal pengiriman" required error={quoteErrors.origin}>
                  <div className="relative"><MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} aria-hidden="true" /><input className={`${inputClass} pl-11`} value={data.origin} onChange={(event) => update("origin", event.target.value)} placeholder="Kota atau pelabuhan asal" /></div>
                </Field>
                <Field label="Tujuan pengiriman" required error={quoteErrors.destination}>
                  <div className="relative"><MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} aria-hidden="true" /><input className={`${inputClass} pl-11`} value={data.destination} onChange={(event) => update("destination", event.target.value)} placeholder="Kota atau pelabuhan tujuan" /></div>
                </Field>
                <Field label="Nilai barang / TSI" required error={quoteErrors.tsi} hint="Maksimal Rp10.000.000.000 per pengiriman.">
                  <div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">Rp</span><input className={`${inputClass} pl-11`} type="text" inputMode="numeric" value={formatNumberInput(data.tsi)} onChange={(event) => update("tsi", parseNumberInput(event.target.value))} placeholder="Contoh: 500.000.000" /></div>
                </Field>
                <Field label="Alat angkut" required error={quoteErrors.conveyance}>
                  <select className={inputClass} value={data.conveyance} onChange={(event) => update("conveyance", event.target.value)} disabled={!data.riskType}>
                    <option value="">Pilih alat angkut</option>{conveyanceOptions.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Usia alat angkut" required error={quoteErrors.conveyanceAge} hint="Diisi dalam tahun.">
                  <input className={inputClass} type="number" min="0" value={data.conveyanceAge} onChange={(event) => update("conveyanceAge", event.target.value)} placeholder="Contoh: 8" />
                </Field>
                <Field label="Pengemasan" required error={quoteErrors.packing}>
                  <select className={inputClass} value={data.packing} onChange={(event) => update("packing", event.target.value)} disabled={!data.riskType}>
                    <option value="">Pilih pengemasan</option>{packingOptions.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Kondisi pertanggungan" required error={quoteErrors.condition} className="md:col-span-2">
                  <select className={inputClass} value={data.condition} onChange={(event) => update("condition", event.target.value)} disabled={!data.riskType}>
                    <option value="">Pilih kondisi pertanggungan</option>{conditionOptions.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="flex items-center gap-2 text-xs leading-5 text-slate-500"><ShieldCheck size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />Rate dan T&C dipilih otomatis dari kombinasi data pengiriman.</p>
              </div>
            </SectionCard>

            <div className="flex justify-stretch gap-3 sm:justify-end sm:gap-3">
              <button type="submit" className="inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#F5A623] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition hover:brightness-105 focus:outline-none focus:ring-4 focus:ring-[#F5A623]/20">
                Cek Premi
              </button>
            </div>

            {quote ? (
              <div id="cargo-quote-summary" className="space-y-4">
                <QuoteSummary quote={quote} data={data} />
                <div className="flex justify-stretch gap-3 sm:justify-end">
                  <button type="button" onClick={proceedToDetails} className="inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#0A4D82] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition hover:brightness-105 focus:outline-none focus:ring-4 focus:ring-[#0A4D82]/15">
                    Isi Data
                  </button>
                </div>
              </div>
            ) : null}
          </form>
        ) : null}

        {step === 2 ? (
          <form className="space-y-0" onSubmit={proceedToPayment} noValidate>
            <SectionCard title="Informasi Calon Pemegang Polis">
              <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                <div><div className="text-xs text-slate-500">Nama Calon Pemegang Polis</div><div className="mt-1 text-sm font-semibold text-slate-900">{data.customer?.name || "-"}</div></div>
                <div><div className="text-xs text-slate-500">CIF</div><div className="mt-1 text-sm font-semibold text-slate-900">{data.customer?.cif || "-"}</div></div>
                <div><div className="text-xs text-slate-500">Nomor Handphone</div><div className="mt-1 text-sm font-semibold text-slate-900">{data.customer?.phone || "-"}</div></div>
                <div><div className="text-xs text-slate-500">Alamat Email</div><div className="mt-1 break-words text-sm font-semibold text-slate-900">{data.customer?.email || "-"}</div></div>
              </div>
            </SectionCard>

            <SectionCard icon={FileCheck2} title="Informasi Pengiriman Lanjutan" description="Lengkapi data pengiriman dan dokumen pendukung yang digunakan untuk penerbitan polis.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Tanggal mulai pengiriman" required error={issuanceErrors.departureDate}>
                  <input className={inputClass} type="date" value={data.departureDate} onChange={(event) => { setData((current) => ({ ...current, departureDate: event.target.value })); setIssuanceErrors((current) => ({ ...current, departureDate: undefined })); }} />
                </Field>
                <Field label="Nama kapal / nomor kendaraan" required error={issuanceErrors.transportIdentity}>
                  <input className={inputClass} value={data.transportIdentity} onChange={(event) => { setData((current) => ({ ...current, transportIdentity: event.target.value })); setIssuanceErrors((current) => ({ ...current, transportIdentity: undefined })); }} placeholder="Contoh: KM Bahari 08 / B 9123 KXA" />
                </Field>
                <Field label="Uraian barang" required error={issuanceErrors.cargoDescription} className="md:col-span-2">
                  <textarea className={`${inputClass} min-h-24 resize-y`} value={data.cargoDescription} onChange={(event) => { setData((current) => ({ ...current, cargoDescription: event.target.value })); setIssuanceErrors((current) => ({ ...current, cargoDescription: undefined })); }} placeholder="Nama barang, jumlah, dan informasi penting lainnya" />
                </Field>
                <Field label="Nomor invoice / PO / packing list" required error={issuanceErrors.documentNumber}>
                  <input className={inputClass} value={data.documentNumber} onChange={(event) => { setData((current) => ({ ...current, documentNumber: event.target.value })); setIssuanceErrors((current) => ({ ...current, documentNumber: undefined })); }} placeholder="Contoh: INV-2026-00182" />
                </Field>
                <Field label="Riwayat klaim" required error={issuanceErrors.claimHistory}>
                  <select className={inputClass} value={data.claimHistory} onChange={(event) => { setData((current) => ({ ...current, claimHistory: event.target.value })); setIssuanceErrors((current) => ({ ...current, claimHistory: undefined })); }}>
                    <option value="nihil">Nihil</option><option value="ada">Ada riwayat klaim</option>
                  </select>
                </Field>
                <Field label="Dokumen pendukung" required error={issuanceErrors.documentName} hint="Packing list, invoice, PO, atau foto barang. Maksimal 10 MB." className="md:col-span-2">
                  <label className="mt-2 flex min-h-24 cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center transition hover:border-blue-400 hover:bg-blue-50 focus-within:ring-4 focus-within:ring-blue-100">
                    <Upload size={22} className="shrink-0 text-[#0072bc]" aria-hidden="true" />
                    <span className="text-sm"><strong className="block text-slate-800">{data.documentName || "Pilih dokumen"}</strong><span className="text-slate-500">PDF, JPG, atau PNG</span></span>
                    <input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => { setData((current) => ({ ...current, documentName: event.target.files?.[0]?.name || "" })); setIssuanceErrors((current) => ({ ...current, documentName: undefined })); }} />
                  </label>
                </Field>
              </div>
            </SectionCard>

            <div className="border-t border-dotted border-[#C9D5E3] py-6">
              <button
                type="button"
                onClick={() => setDataConfirmed((current) => !current)}
                className={`flex w-full items-start gap-3 rounded-[16px] border px-4 py-4 text-left transition ${dataConfirmed ? "border-[#0A4D82] bg-[#F8FBFE]" : "border-[#D8E1EA] bg-white hover:border-[#A9C7E3]"}`}
              >
                <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${dataConfirmed ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent"}`}><Check className="h-3.5 w-3.5" /></span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-6 text-slate-900">Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini.</span>
                  <span className="mt-1 block text-[13px] leading-6 text-slate-600">Saya menyatakan data pengangkutan dan dokumen pendukung yang dilengkapi sudah benar dan sesuai keadaan sebenarnya.</span>
                </span>
              </button>
              {stepTwoSubmitAttempted && stepTwoPendingItems.length ? <div className="mt-4"><PendingItems items={stepTwoPendingItems} /></div> : null}
            </div>

            <div className="grid gap-3 border-t border-dotted border-[#C9D5E3] pt-6 md:grid-cols-2">
              <button type="button" onClick={() => { setStep(1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex h-[48px] w-full items-center justify-center rounded-[12px] border border-[#D5DEEA] bg-white px-5 text-center text-sm font-semibold text-[#0A4D82] shadow-sm transition hover:bg-[#F8FBFE] focus:outline-none focus:ring-4 focus:ring-[#0A4D82]/10">Kembali ke Simulasi Premi</button>
              <button type="submit" className={`flex h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-center text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-4 focus:ring-[#F5A623]/20 ${stepTwoPendingItems.length ? "bg-slate-400" : "bg-[#F5A623] hover:brightness-105"}`}>Lanjut ke Pembayaran</button>
            </div>
          </form>
        ) : null}

        {step === 3 ? (
          <div className="space-y-0">
            <SectionCard title="Ringkasan SPAU Elektronik">
              <div className="rounded-[24px] border border-[#D8E1EA] bg-[linear-gradient(180deg,#FBFDFF_0%,#F5F9FD_100%)] p-4">
                <div className="space-y-3">
                  <OfferSummarySection title="Ringkasan Informasi Calon Pemegang Polis">
                    <OfferSummaryKeyValue label="Nama Calon Pemegang Polis" value={data.customer?.name} />
                    <OfferSummaryKeyValue label="CIF" value={data.customer?.cif} />
                    <OfferSummaryKeyValue label="Alamat Email" value={data.customer?.email} />
                    <OfferSummaryKeyValue label="Nomor Handphone" value={data.customer?.phone} />
                  </OfferSummarySection>
                  <OfferSummarySection title="Ringkasan Informasi Pengangkutan">
                    <OfferSummaryKeyValue label="Jenis Barang" value={data.cargoType} />
                    <OfferSummaryKeyValue label="Rute Pengiriman" value={`${data.origin} → ${data.destination}`} />
                    <OfferSummaryKeyValue label="Alat Angkut" value={data.conveyance} />
                    <OfferSummaryKeyValue label="Nilai Pertanggungan" value={formatRupiah(data.tsi)} />
                    <OfferSummaryKeyValue label="Tanggal Mulai Pengiriman" value={data.departureDate} />
                  </OfferSummarySection>
                  <OfferSummarySection title="Ringkasan Syarat dan Ketentuan">
                    <div className="rounded-xl border border-[#D8E1EA] bg-[#F8FBFE] px-4 py-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div><div className="text-sm font-semibold text-slate-900">{data.condition}</div><div className="mt-1 text-[12px] leading-5 text-slate-600">Risiko sendiri: {DEDUCTIBLE_TEXT}</div></div>
                        <div className="text-sm font-bold text-[#0A4D82]">Rate {formatRate(quote?.rate)}</div>
                      </div>
                    </div>
                    <div className="mt-3 text-[12px] leading-5 text-slate-500">Ketentuan lengkap mengikuti wording polis Asuransi Pengangkutan dan dokumen final yang diterbitkan setelah pembayaran berhasil.</div>
                  </OfferSummarySection>
                  <OfferSummarySection title="Ringkasan Pembayaran">
                    <PremiumPriceHero label="Total Pembayaran" value={formatRupiah(quote?.totalPremium)} />
                    <PremiumBreakdown>
                      <ProposalRow label="Premi" value={formatRupiah(quote?.basePremium)} />
                      <ProposalRow label="Biaya Meterai" value={formatRupiah(quote?.stampDuty)} />
                    </PremiumBreakdown>
                  </OfferSummarySection>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Detail Pengangkutan">
              <div className="grid gap-3 md:grid-cols-2">
                <OfferSummaryKeyValue label="Nama Kapal / Nomor Kendaraan" value={data.transportIdentity} />
                <OfferSummaryKeyValue label="Nomor Invoice / PO / Packing List" value={data.documentNumber} />
                <OfferSummaryKeyValue label="Pengemasan" value={data.packing} />
                <OfferSummaryKeyValue label="Riwayat Klaim" value={data.claimHistory === "nihil" ? "Tidak Ada" : "Ada"} />
                <div className="md:col-span-2"><OfferSummaryKeyValue label="Uraian Barang" value={data.cargoDescription} /></div>
              </div>
            </SectionCard>

            <SectionCard title="Kode Promo" description="Masukkan kode promo yang tersedia untuk penawaran ini.">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input type="text" value={promoCode} onChange={(event) => { setPromoCode(event.target.value); setPromoStatus(""); }} placeholder="Masukkan kode promo yang tersedia" className="h-11 min-w-0 flex-1 rounded-[6px] border border-[#D5DDE6] px-3 text-[13px] outline-none placeholder:text-slate-400 focus:border-[#0A4D82] focus:ring-4 focus:ring-[#0A4D82]/10" />
                <button type="button" onClick={() => setPromoStatus(promoCode.trim() ? "Kode promo belum tersedia untuk simulasi ini." : "Masukkan kode promo terlebih dahulu.")} className="h-11 rounded-[6px] bg-[#F5A623] px-4 text-[13px] font-bold text-white">Cek Promo</button>
              </div>
              {promoStatus ? <div className="mt-3 text-[12px] text-slate-500">{promoStatus}</div> : null}
            </SectionCard>

            <SectionCard title="Pilih Metode Pembayaran" description="Pilih metode pembayaran yang ingin digunakan untuk melanjutkan penerbitan polis.">
              <div className="grid gap-3 md:grid-cols-3">
                {PAYMENT_OPTIONS.map((item) => (
                  <button key={item} type="button" onClick={() => setPaymentMethod(item)} className={`rounded-xl border px-4 py-4 text-left text-sm font-bold ${paymentMethod === item ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>{item}</button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Lanjutkan Pembayaran" description="Selesaikan persetujuan atas SPAU elektronik ini, lalu lanjutkan pembayaran dan penerbitan polis.">
              <div className="rounded-2xl border border-[#D8E1EA] bg-white px-4 py-4">
                <div className="flex items-start gap-3">
                  <button type="button" onClick={() => (consentApproved ? setConsentApproved(false) : setShowConsentModal(true))} className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${consentApproved ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent hover:border-[#0A4D82]"}`} aria-label="Setujui SPAU elektronik"><Check className="h-3.5 w-3.5" /></button>
                  <div className="min-w-0 text-sm leading-6 text-slate-700">Saya telah membaca dan menyetujui <button type="button" onClick={() => setShowConsentModal(true)} className="font-medium text-[#0A4D82] underline underline-offset-2 hover:text-[#0D5B98]">Syarat dan Ketentuan Persetujuan</button> atas SPAU elektronik ini.</div>
                </div>
              </div>
              {paymentPendingItems.length ? <div className="mt-4"><PendingItems items={paymentPendingItems} /></div> : null}
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <button type="button" onClick={() => { setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex h-[48px] w-full items-center justify-center rounded-[12px] border border-[#D5DEEA] bg-white px-5 text-sm font-semibold text-[#0A4D82] shadow-sm hover:bg-[#F8FBFE]">Kembali ke Data</button>
                <button type="button" disabled={!canPay} onClick={proceedWithPayment} className={`flex h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold uppercase text-white shadow-sm transition ${canPay ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400"}`}>Pembayaran</button>
              </div>
            </SectionCard>
            <ConsentModal open={showConsentModal} agreed={consentApproved} onClose={() => setShowConsentModal(false)} onAgree={() => { setConsentApproved(true); setShowConsentModal(false); }} />
          </div>
        ) : null}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
