import { AlertTriangle, Building2, CheckCircle2, FileSearch, Headphones, Mail, Phone, ShieldCheck, UploadCloud } from "lucide-react";
import { useMemo, useState } from "react";
import { WorkPanel } from "../portal/components/portalComponents.jsx";
import { PRODUCTION_ASSETS } from "./productionAssets.js";

const VERIFIED_DOCUMENTS = {
  "demo-travel-poc-2047941002600013": {
    status: "Valid",
    productName: "Jasindo Travel Insurance",
    policyNumber: "204.794.100.26.00013/555/000",
    periodStart: "05 Juni 2026",
    periodEnd: "05 Juni 2027",
    issuer: "PT Asuransi Jasa Indonesia",
    signedAt: "05 Juni 2026, 14.51 WIB",
    signerName: "Franciscus Nanang Triana",
    signerTitle: "Group Head Underwriting Ritel",
    fingerprint: "76a3dc3e4b6021b880a102b231eb3d38361af747af3540a449ab57e4ba97059f",
  },
  "TGpbdRK92xsctYigcE0mMJzDz31DW1iqz2bIxTJCK-c": {
    status: "Valid",
    productName: "Jasindo Travel Insurance",
    policyNumber: "204.794.100.26.00013/555/000",
    periodStart: "05 Juni 2026",
    periodEnd: "05 Juni 2027",
    issuer: "PT Asuransi Jasa Indonesia",
    signedAt: "05 Juni 2026, 14.51 WIB",
    signerName: "Franciscus Nanang Triana",
    signerTitle: "Group Head Underwriting Ritel",
    fingerprint: "76a3dc3e4b6021b880a102b231eb3d38361af747af3540a449ab57e4ba97059f",
  },
};

function cls(...classes) {
  return classes.filter(Boolean).join(" ");
}

function maskPolicyNumber(policyNumber) {
  const text = String(policyNumber || "");
  const match = text.match(/^(.{8})(.*)(.{8})$/);
  if (!match) return text;
  return `${match[1]}***${match[3]}`;
}

function shortFingerprint(value) {
  const source = String(value || "");
  if (source.length <= 16) return source || "-";
  return `${source.slice(0, 8)}...${source.slice(-8)}`;
}

async function sha256File(file) {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function CompactProofField({ label, value }) {
  return (
    <div className="flex min-h-10 flex-col gap-1 rounded-md border border-[#D9E1EA] bg-white px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#7B91A9]">{label}</div>
      <div className="text-[12px] font-medium leading-4 text-[#041E42] sm:text-right">{value || "-"}</div>
    </div>
  );
}

function SummaryField({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#7B91A9]">{label}</div>
      <div className="mt-1 break-words text-[14px] font-medium leading-5 text-[#041E42]">{value || "-"}</div>
    </div>
  );
}

function CheckedAtField({ value }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-md border border-[#D9E1EA] bg-white px-2.5 py-1.5">
      <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#7B91A9]">Waktu pengecekan</span>
      <span className="text-[12px] font-medium text-[#041E42]">{value || "-"}</span>
    </div>
  );
}

function CompactSection({ title, icon = ShieldCheck, children }) {
  const SectionIcon = icon;
  return (
    <section className="rounded-lg border border-[#D9E1EA] bg-white p-3">
      <div className="mb-2 flex items-center gap-2 text-[12px] font-medium text-[#041E42]">
        <SectionIcon className="h-4 w-4 text-[#004B78]" />
        {title}
      </div>
      {children}
    </section>
  );
}

function VerificationHeader({ onBack }) {
  return (
    <header className="fixed left-0 right-0 top-0 z-30 h-16 bg-[#004B78] shadow-sm">
      <div className="flex h-full items-center justify-between px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" className="h-auto w-[82px] shrink-0" />
          <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" className="h-auto w-[76px] shrink-0" />
        </div>

        <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 text-[13px] font-medium text-white transition hover:bg-white/15">
          <Headphones className="h-4 w-4" aria-hidden="true" />
          <span>Bantuan</span>
        </button>
      </div>
    </header>
  );
}

function VerificationSummary({ documentRecord }) {
  const checkedAt = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  return (
    <section className="rounded-lg border border-[#BFE5CC] bg-[#F0FBF4] p-4 md:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#BFE5CC] bg-white px-3 text-[13px] font-medium text-[#126B3A]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Dokumen tercatat
          </div>
          <h1 className="mt-3 text-[22px] font-medium leading-7 text-[#041E42] md:text-[26px]">Verifikasi polis/sertifikat Jasindo</h1>
          <p className="mt-2 max-w-3xl text-[13px] leading-6 text-[#304B68]">
            Dokumen ini tercatat pada sistem Jasindo. Cocokkan data di bawah dengan polis/sertifikat Anda, atau unggah file PDF untuk memastikan file belum berubah.
          </p>
        </div>
        <CheckedAtField value={checkedAt} />
      </div>

      <div className="mt-4 grid gap-3 rounded-lg border border-[#D9E1EA] bg-white p-3 md:grid-cols-4">
        <SummaryField label="Nomor polis" value={maskPolicyNumber(documentRecord.policyNumber)} />
        <SummaryField label="Produk" value={documentRecord.productName} />
        <SummaryField label="Periode" value={`${documentRecord.periodStart} - ${documentRecord.periodEnd}`} />
        <SummaryField label="Penerbit" value={documentRecord.issuer} />
      </div>
    </section>
  );
}

function ReadingGuidePanel() {
  const items = [
    "Cocokkan nomor polis yang ditampilkan dengan nomor pada dokumen Anda.",
    "Pastikan produk dan periode pertanggungan sesuai.",
    "Gunakan cek file PDF bila ingin memastikan file yang diterima belum berubah.",
  ];

  return (
    <CompactSection title="Cara membaca hasil verifikasi" icon={ShieldCheck}>
      <div className="grid gap-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <div key={item} className="rounded-md border border-[#D9E1EA] bg-white px-2.5 py-2">
            <div className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#EEF5FA] text-[11px] font-medium text-[#004B78]">{index + 1}</span>
              <div className="text-[11px] leading-4 text-[#304B68]">{item}</div>
            </div>
          </div>
        ))}
      </div>
    </CompactSection>
  );
}

function OfficialContactPanel() {
  const contacts = [
    { label: "Contact Center - 24 Jam", value: "1500-073", href: "tel:1500073", icon: Phone },
    { label: "Layanan Pelanggan - Email resmi", value: "contactcenter@asuransi.jasindo.co.id", href: "mailto:contactcenter@asuransi.jasindo.co.id", icon: Mail },
    { label: "Office Call - Graha Jasindo", value: "(021) 3924737", href: "tel:+62213924737", icon: Building2 },
  ];

  return (
    <section className="rounded-lg border border-[#D9E1EA] bg-[#F6F8FA] px-3 py-2">
      <div className="grid gap-2 lg:grid-cols-3">
        {contacts.map((contact) => {
          const ContactIcon = contact.icon;
          return (
            <a key={contact.value} href={contact.href} className="flex min-h-12 items-center gap-2.5 rounded-md border border-[#D9E1EA] bg-white px-3 py-2 text-[#041E42] transition hover:border-[#004B78] hover:bg-[#F2F8FD]">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
                <ContactIcon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium leading-4">{contact.value}</span>
                <span className="block truncate text-[11px] leading-4 text-[#5F7A99]">{contact.label}</span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function FileVerificationBox({ documentRecord }) {
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [computedHash, setComputedHash] = useState("");

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    setFileName(file?.name || "");
    setMessage("");
    setComputedHash("");
    if (!file) {
      setStatus("idle");
      return;
    }
    if (file.type && file.type !== "application/pdf") {
      setStatus("mismatch");
      setMessage("File yang dipilih bukan PDF. Gunakan dokumen polis/sertifikat PDF yang diterima.");
      return;
    }
    setStatus("checking");
    try {
      const hash = await sha256File(file);
      setComputedHash(hash);
      if (hash === documentRecord.fingerprint) {
        setStatus("match");
        setMessage("Fingerprint cocok. File yang diunggah sama dengan dokumen yang tercatat pada sistem verifikasi Jasindo.");
      } else {
        setStatus("mismatch");
        setMessage("Fingerprint tidak cocok. File yang diunggah berbeda dari dokumen yang tercatat pada sistem verifikasi Jasindo.");
      }
    } catch {
      setStatus("mismatch");
      setMessage("File belum dapat diperiksa. Silakan coba kembali atau hubungi kanal layanan resmi Jasindo.");
    }
  };

  return (
    <section className="rounded-lg border border-[#D9E1EA] bg-white p-3 shadow-sm">
      <div className="flex items-start gap-2.5">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EEF5FA] text-[#004B78]">
          <UploadCloud className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[14px] font-medium leading-5 text-[#041E42]">Cek keaslian file PDF</h2>
          <p className="mt-1 text-[12px] leading-5 text-[#5F7A99]">
            Unggah file polis/sertifikat PDF yang Anda terima untuk memastikan file tersebut sama dengan dokumen resmi yang tercatat pada sistem Jasindo.
          </p>
        </div>
      </div>

      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#B8CADC] bg-[#F8FAFC] px-3 py-4 text-center transition hover:border-[#004B78] hover:bg-[#F2F8FD]">
        <FileSearch className="h-5 w-5 text-[#004B78]" />
        <span className="text-[12px] font-medium text-[#041E42]">{fileName || "Pilih file PDF untuk dicek"}</span>
        <input type="file" accept="application/pdf,.pdf" onChange={handleFile} className="sr-only" />
      </label>

      {status !== "idle" ? (
        <div
          className={cls(
            "mt-2 rounded-lg border px-3 py-2 text-[12px] leading-5",
            status === "match" && "border-[#BFE5CC] bg-[#F0FBF4] text-[#126B3A]",
            status === "mismatch" && "border-[#F2C2C2] bg-[#FFF5F5] text-[#9F2D2D]",
            status === "checking" && "border-[#C9D8E8] bg-[#F8FBFE] text-[#304B68]",
          )}
        >
          <div className="flex items-start gap-2">
            {status === "match" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <div>
              <div className="font-medium">{status === "checking" ? "Memeriksa file..." : message}</div>
              {computedHash ? <div className="mt-1 text-[12px]">Fingerprint file: {shortFingerprint(computedHash)}</div> : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default function PublicPolicyVerificationPage({ token, onBack }) {
  const documentRecord = VERIFIED_DOCUMENTS[token] || null;
  const signerFields = useMemo(() => {
    if (!documentRecord) return [];
    return [
      { label: "Tanggal penandatanganan", value: documentRecord.signedAt },
      { label: "Nama penandatangan", value: documentRecord.signerName },
      { label: "Jabatan penandatangan", value: documentRecord.signerTitle },
    ];
  }, [documentRecord]);

  return (
    <div className="min-h-screen bg-white font-[Segoe_UI,-apple-system,BlinkMacSystemFont,system-ui,sans-serif] text-[#041E42]">
      <VerificationHeader onBack={onBack} />

      <main className="min-h-screen bg-white pt-16">
        <div className="mx-auto max-w-[1280px] px-3 py-3 md:px-6 md:py-5">
          {documentRecord ? (
            <div className="space-y-2">
              <VerificationSummary documentRecord={documentRecord} />

              <div className="grid gap-2 xl:grid-cols-2">
                <FileVerificationBox documentRecord={documentRecord} />

                <section className="rounded-lg border border-[#D9E1EA] bg-[#F6F8FA] p-2">
                  <CompactSection title="Informasi penandatangan" icon={FileSearch}>
                    <div className="grid gap-2">
                      {signerFields.map((field) => (
                        <CompactProofField key={field.label} label={field.label} value={field.value} />
                      ))}
                    </div>
                  </CompactSection>
                </section>
              </div>

              <ReadingGuidePanel />

              <OfficialContactPanel />
            </div>
          ) : (
            <WorkPanel>
              <div className="rounded-xl border border-[#D9E1EA] bg-white p-5 text-center">
                <AlertTriangle className="mx-auto h-9 w-9 text-[#9F2D2D]" />
                <h2 className="mt-3 text-[18px] font-medium text-[#041E42]">Dokumen tidak dapat diverifikasi</h2>
                <p className="mx-auto mt-2 max-w-xl text-[13px] leading-6 text-[#5F7A99]">
                  Token QR tidak dikenali oleh sistem verifikasi. Periksa kembali sumber QR Code atau hubungi kanal layanan resmi Jasindo.
                </p>
              </div>
            </WorkPanel>
          )}
        </div>
      </main>
    </div>
  );
}
