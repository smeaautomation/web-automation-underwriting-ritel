import React, { useState } from "react";
import { AlertTriangle, BadgeCheck, ChevronDown, FileText, Shield, Upload, UserCog, Wand2, X } from "lucide-react";

import { PageIntro } from "../../menuShared.jsx";
import { cls } from "../../menuUtils.js";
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

const FORM_STEPS = ["Informasi Umum", "Obyek Pertanggungan", "Wording & Klausula", "Ringkasan"];
const ROLE_OPTIONS = ["Maker", "Checker", "Approver"];
const CLAUSE_OPTIONS = ["Klausula 72 Jam", "Usia Peserta 5-24 Tahun", "Periode Tunggu 7 Hari", "Data Realisasi Dapat Diunggah Massal", "Endorsement Penambahan Peserta", "Wilayah Indonesia Saja", "No Claim Bonus Tidak Berlaku"];
const ACQUISITION_OPTIONS = ["100 - PS Perseorangan", "110 - PS Perusahaan", "200 - Agent", "300 - Broker", "240 - Perbankan", "250 - Pembiayaan", "500 - Koas Masuk", "600 - Konsorsium", "700 - Online Channel"];
const COVERAGE_OPTIONS = ["70501 - KECELAKAAN DIRI", "70510 - KECELAKAAN DIRI + MOLEST", "70511 - KECELAKAAN DIRI ANAK SEKOLAH", "70512 - KECELAKAAN DIRI CREW KAPAL", "70513 - KECELAKAAN DIRI NELAYAN MANDIRI", "70514 - KECELAKAAN DIRI NELAYAN NON BPAN", "70515 - KECELAKAAN DIRI PENGUNJUNG WISATA", "70516 - KECELAKAAN DIRI WISATAWAN DAN TAMU HOTEL"];
const CURRENCY_OPTIONS = ["101 - RP.", "102 - DINAR", "104 - S.RUPE", "105 - M.RING", "108 - NPR", "109 - T.BATH", "111 - HK.$.", "113 - K.WON", "116 - SIN.$"];
const WORDING_OPTIONS = ["PSAKDI", "PSAKDI Bilingual"];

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

function makeInitialForm(product, row = null) {
  const savedForm = row?.formData || {};
  const baseForm = {
    product: product.title,
    insuredCode: row?.partnerCode || "",
    insuredName: row?.partnerName || "",
    npwp: "",
    correspondenceAddress: "",
    correspondenceEmail: row?.pic || "",
    acquisitionCode: "110 - PS Perusahaan",
    masterPolicyNo: row?.policyNo || row?.pksNo || "",
    qqTambahan: "",
    startDate: "",
    endDate: "",
    pksDocumentName: "",
    coverageType: `${product.code}01 - KECELAKAAN DIRI`,
    productCode: product.code,
    ageMin: "",
    ageMax: "",
    npCriteria: "antara",
    currencyCode: "101 - RP.",
    npAMin: "",
    npAMax: "",
    npBPercent: "100",
    npCPercent: "10",
    riskClass: "Kelas III",
    riskExposure: "Tersebar",
    baseRate: "",
    deductible: "",
    wordingType: product.wording || "PSAKDI",
    clauses: ["Klausula 72 Jam"],
    additionalClauseTitle: "",
    additionalClauseDescription: "",
    customClauses: [],
    specialTerms: row ? "Ketentuan khusus mengikuti PKS dan wording yang disetujui underwriting." : "",
    underwritingNote: row ? "Siap digunakan sebagai acuan realisasi pada proses terkait." : "",
    policyFee: row ? "25000" : "",
    stampDuty: "Sesuai STAR",
    discountPercent: "0",
    commissionPercent: "15",
    workflowLogs: [],
  };

  return {
    ...baseForm,
    ...savedForm,
    product: savedForm.product || baseForm.product,
    productCode: savedForm.productCode || baseForm.productCode,
    masterPolicyNo: savedForm.masterPolicyNo || baseForm.masterPolicyNo,
  };
}

function makeSimulationForm(product) {
  return {
    ...makeInitialForm(product),
    insuredCode: "009281",
    insuredName: "PT SIMULASI REKANAN NUSANTARA",
    npwp: "01.234.567.8-901.000",
    correspondenceAddress: "Gedung Cyber 2, Lt. 15, Jl. HR Rasuna Said Blok X-5, Jakarta Selatan",
    correspondenceEmail: "testing.rekanan@jasindo.co.id",
    acquisitionCode: "110 - PS Perusahaan",
    masterPolicyNo: `P-SRN-${product.code}-2026-001`,
    qqTambahan: "QQ Peserta Rekanan",
    startDate: "2026-07-01",
    endDate: "2027-06-30",
    pksDocumentName: "PKS-SRN-2026-001.pdf",
    coverageType: `${product.code}01 - KECELAKAAN DIRI`,
    productCode: product.code,
    ageMin: "5",
    ageMax: "65",
    npCriteria: "antara",
    currencyCode: "101 - RP.",
    npAMin: "10000000",
    npAMax: "50000000",
    npBPercent: "100",
    npCPercent: "10",
    riskClass: "Kelas III",
    riskExposure: "Tersebar",
    baseRate: "0,124",
    deductible: "Nihil",
    wordingType: "PSAKDI",
    clauses: ["Klausula 72 Jam", "Usia Peserta 5-24 Tahun", "Data Realisasi Dapat Diunggah Massal"],
    additionalClauseTitle: "",
    additionalClauseDescription: "",
    customClauses: [{ id: "sim-1", title: "Subjectivity Data Peserta", description: "Data peserta wajib diterima maksimal H+1 sejak tanggal realisasi." }],
    specialTerms: "Simulasi T&C: peserta aktif rekanan, data realisasi dikirim maksimal H+1, dan premi mengikuti jadwal billing PKS.",
    underwritingNote: "Data simulasi untuk testing alur Maker, Checker, dan Approver.",
    policyFee: "25000",
    stampDuty: "Sesuai STAR",
    discountPercent: "0",
    commissionPercent: "15",
    workflowLogs: [],
  };
}

function buildSubmittedForm(form) {
  const period = [form.startDate, form.endDate].filter(Boolean).join(" - ");
  return {
    ...form,
    workflowLogs: buildWorkflowActivityLogs({ form }),
    partnerName: form.insuredName,
    partnerCode: form.insuredCode,
    pksNo: form.masterPolicyNo,
    policyNo: form.masterPolicyNo,
    period,
    picEmail: form.correspondenceEmail,
    wording: form.wordingType,
    benefitSummary: form.coverageType,
  };
}

function FormInput({ label, value, onChange, placeholder = "", readOnly = false, type = "text" }) {
  return (
    <label className="block">
      <span className="text-[12px] font-bold text-[#0C2454]">{label}</span>
      <input type={type} value={value} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-2 h-10 w-full rounded-lg border border-[#D7E0ED] bg-white px-3 text-[12px] font-semibold text-[#0C2454] outline-none shadow-[0_1px_2px_rgba(12,36,84,0.04)] placeholder:text-[#6F7FA3] read-only:bg-[#F8FBFF] read-only:text-[#65759B] focus:border-[#005FD7] focus:ring-2 focus:ring-blue-100" />
    </label>
  );
}

function FormSelect({ label, value, onChange, options, disabled = false }) {
  return (
    <label className="block">
      <span className="text-[12px] font-bold text-[#0C2454]">{label}</span>
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-[#D7E0ED] bg-white px-3 text-[12px] font-semibold text-[#0C2454] outline-none shadow-[0_1px_2px_rgba(12,36,84,0.04)] disabled:bg-[#F8FBFF] disabled:text-[#65759B] focus:border-[#005FD7] focus:ring-2 focus:ring-blue-100">
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function FormTextarea({ label, value, onChange, placeholder = "", readOnly = false }) {
  return (
    <label className="block">
      <span className="text-[12px] font-bold text-[#0C2454]">{label}</span>
      <textarea value={value} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} className="mt-2 w-full rounded-lg border border-[#D7E0ED] bg-white px-3 py-2 text-[12px] font-semibold leading-5 text-[#0C2454] outline-none shadow-[0_1px_2px_rgba(12,36,84,0.04)] placeholder:text-[#6F7FA3] read-only:bg-[#F8FBFF] read-only:text-[#65759B] focus:border-[#005FD7] focus:ring-2 focus:ring-blue-100" />
    </label>
  );
}

function FormFileUpload({ label, value, onChange, disabled = false }) {
  const fileName = value?.trim();

  return (
    <div className="block">
      <span className="text-[12px] font-bold text-[#0C2454]">{label}</span>
      <div className={cls("mt-2 rounded-lg border border-[#D7E0ED] bg-white p-2 shadow-[0_1px_2px_rgba(12,36,84,0.04)]", disabled && "bg-[#F8FBFF]")}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md bg-[#F8FBFF] px-3 text-[12px] font-semibold text-[#0C2454]">
            <FileText className="h-4 w-4 shrink-0 text-[#005FD7]" aria-hidden="true" />
            <span className={cls("min-w-0 truncate", !fileName && "text-[#6F7FA3]")}>{fileName || "Belum ada dokumen dipilih"}</span>
          </div>
          <div className="flex gap-2">
            <label className={cls("inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[12px] font-bold transition", disabled ? "cursor-not-allowed bg-[#E6EDF7] text-[#A7B3C8]" : "bg-[#005FD7] text-white hover:bg-[#0052BA]")}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              {fileName ? "Ganti Dokumen" : "Unggah Dokumen"}
              <input
                type="file"
                className="sr-only"
                disabled={disabled}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onChange(file.name);
                  event.target.value = "";
                }}
              />
            </label>
            {fileName && !disabled ? (
              <button type="button" onClick={() => onChange("")} className="grid h-10 w-10 place-items-center rounded-lg border border-[#D7E0ED] bg-white text-[#65759B] hover:bg-[#F3F8FF]" aria-label="Hapus dokumen">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionPanel({ title, children, className = "" }) {
  return (
    <div className={cls("rounded-xl border border-[#DCE5F2] bg-[#F8FBFF] p-4", className)}>
      {title ? (
        <div className="mb-3 border-b border-[#E6EDF7] pb-3">
          <div className="text-[14px] font-bold text-[#061B49]">{title}</div>
        </div>
      ) : null}
      {children}
    </div>
  );
}

function WorkflowActivityLog({ logs, draft, canEdit, onDraftChange, onAdd, onRemove }) {
  return (
    <SectionPanel title="Log Aktivitas Alur Kerja">
      <div className="grid gap-3">
        {canEdit ? (
          <div className="rounded-lg border border-[#DCE5F2] bg-white p-3">
            <FormTextarea label="Catatan" value={draft.note} onChange={(value) => onDraftChange("note", value)} placeholder="Tulis catatan aktivitas kerja" />
            <div className="mt-3 flex justify-end">
              <button type="button" onClick={onAdd} disabled={!draft.note.trim()} className="h-9 rounded-lg bg-[#005FD7] px-4 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:bg-[#C8D4E2]">
                Tambah Log
              </button>
            </div>
          </div>
        ) : null}

        {logs.length ? logs.map((item) => (
          <div key={item.id || `${item.timestamp}-${item.title}`} className="flex gap-3 rounded-lg border border-[#DCE5F2] bg-white px-3 py-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EAF4FF] text-[11px] font-black text-[#005FD7]">{item.actor}</div>
            <div className="min-w-0 flex-1">
              {item.title ? <div className="text-[13px] font-bold text-[#061B49]">{item.title}</div> : null}
              {item.timestamp ? <div className="mt-1 text-[12px] text-[#65759B]">{item.timestamp}</div> : null}
              {item.note ? <div className="mt-2 text-[12px] italic text-[#65759B]">"{item.note}"</div> : null}
            </div>
            {canEdit ? (
              <button type="button" onClick={() => onRemove(item.id)} className="shrink-0 text-[11px] font-bold text-red-600 hover:text-red-700">
                Hapus
              </button>
            ) : null}
          </div>
        )) : (
          <div className="rounded-lg border border-dashed border-[#C8D4E2] bg-white px-3 py-4 text-[12px] font-semibold text-[#65759B]">
            Belum ada log aktivitas kerja.
          </div>
        )}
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
  const resolvedConfigStatus = renewal ? row?.renewalWorkflowStatus || "Draft" : statusFromRow(row);
  const [roleView, setRoleView] = useState(() => defaultRoleForWorkflowStatus(resolvedConfigStatus));
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [configStatus, setConfigStatus] = useState(resolvedConfigStatus);
  const [stepIndex, setStepIndex] = useState(0);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [form, setForm] = useState(() => makeInitialForm(product, row));
  const [activityDraft, setActivityDraft] = useState({ note: "" });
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
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleClause(clause) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({
      ...current,
      clauses: current.clauses.includes(clause) ? current.clauses.filter((item) => item !== clause) : [...current.clauses, clause],
    }));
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

  function patchActivityDraft(key, value) {
    if (!canEdit) return;
    setActivityDraft((current) => ({ ...current, [key]: value }));
  }

  function addWorkflowActivityLog() {
    if (!canEdit || !activityDraft.note.trim()) return;
    setDraftSaved(false);
    const nextLog = {
      id: `workflow-${Date.now().toString(36)}`,
      actor: roleView,
      title: "",
      timestamp: formatWorkflowTimestamp(),
      note: activityDraft.note.trim(),
    };
    setForm((current) => ({ ...current, workflowLogs: [...(current.workflowLogs || []), nextLog] }));
    setActivityDraft({ note: "" });
  }

  function removeWorkflowActivityLog(id) {
    if (!canEdit) return;
    setDraftSaved(false);
    setForm((current) => ({ ...current, workflowLogs: (current.workflowLogs || []).filter((item, index) => (item.id || `log-${index}`) !== id) }));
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
                <FormInput label="Kode Tertanggung" value={form.insuredCode} onChange={(value) => patchForm("insuredCode", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="Contoh: 009281" />
              </div>
              <FormInput label="Nama Tertanggung" value={form.insuredName} onChange={(value) => patchForm("insuredName", value.toUpperCase())} readOnly={!canEdit} placeholder="PT MOMOTRIP AXIA INDONESIA" />
              <FormInput label="NPWP" value={form.npwp} onChange={(value) => patchForm("npwp", value)} readOnly={!canEdit} placeholder="01.234.567.8-901.000" />
              <div className="md:col-span-2">
                <FormTextarea label="Alamat Korespondensi" value={form.correspondenceAddress} onChange={(value) => patchForm("correspondenceAddress", value)} readOnly={!canEdit} placeholder="Alamat korespondensi tertanggung" />
              </div>
              <FormInput label="Email Korespondensi" value={form.correspondenceEmail} onChange={(value) => patchForm("correspondenceEmail", value)} readOnly={!canEdit} placeholder="admin@rekanan.co.id" />
            </div>
          </SectionPanel>
          <SectionPanel title="Polis Induk">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect label="Kode Akuisisi" value={form.acquisitionCode} onChange={(value) => patchForm("acquisitionCode", value)} disabled={!canEdit} options={ACQUISITION_OPTIONS} />
              <FormInput label="Nomor Polis Induk / Nomor PKS" value={form.masterPolicyNo} onChange={(value) => patchForm("masterPolicyNo", value.toUpperCase())} readOnly={!canEdit} placeholder="P-MOMO-2026-001" />
              <div className="md:col-span-2">
                <FormTextarea label="Daftar QQ Tambahan" value={form.qqTambahan} onChange={(value) => patchForm("qqTambahan", value)} readOnly={!canEdit} placeholder="Masukkan QQ jika ada..." />
              </div>
              <FormInput label="Tanggal Mulai Pertanggungan" type="date" value={form.startDate} onChange={(value) => patchForm("startDate", value)} readOnly={!canEdit} />
              <FormInput label="Tanggal Akhir Pertanggungan" type="date" value={form.endDate} onChange={(value) => patchForm("endDate", value)} readOnly={!canEdit} />
              <div className="md:col-span-2">
                <FormFileUpload label="Unggah Dokumen PKS & Lampiran" value={form.pksDocumentName} onChange={(value) => patchForm("pksDocumentName", value)} disabled={!canEdit} />
              </div>
            </div>
          </SectionPanel>
        </div>
      );
    }
    if (stepIndex === 1) {
      return (
        <div className="grid gap-4">
          <SectionPanel title="Detail Pertanggungan">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect label="Jenis Pertanggungan" value={form.coverageType} onChange={(value) => patchForm("coverageType", value)} disabled={!canEdit} options={COVERAGE_OPTIONS} />
              <FormInput label="Kode Produk" value={form.productCode} onChange={(value) => patchForm("productCode", value)} readOnly={!canEdit} />
              <FormInput label="Batasan Usia Peserta - Minimal" value={form.ageMin} onChange={(value) => patchForm("ageMin", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="5" />
              <FormInput label="Batasan Usia Peserta - Maksimal" value={form.ageMax} onChange={(value) => patchForm("ageMax", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="65" />
            </div>
          </SectionPanel>
          <SectionPanel title="Nilai Pertanggungan">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect label="Kriteria Validasi Santunan" value={form.npCriteria} onChange={(value) => patchForm("npCriteria", value)} disabled={!canEdit} options={["setara", "antara", "lebih_besar", "kurang_dari"]} />
              <FormSelect label="Mata Uang" value={form.currencyCode} onChange={(value) => patchForm("currencyCode", value)} disabled={!canEdit} options={CURRENCY_OPTIONS} />
              <FormInput label="Nilai Pertanggungan Meninggal Dunia (A) - Minimal" value={form.npAMin} onChange={(value) => patchForm("npAMin", value.replace(/\D/g, ""))} readOnly={!canEdit} />
              <FormInput label="Nilai Pertanggungan Meninggal Dunia (A) - Maksimal" value={form.npAMax} onChange={(value) => patchForm("npAMax", value.replace(/\D/g, ""))} readOnly={!canEdit || form.npCriteria !== "antara"} />
              <FormInput label="Nilai Pertanggungan Cacat Tetap (B) (% dari Meninggal Dunia)" value={form.npBPercent} onChange={(value) => patchForm("npBPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} />
              <FormInput label="Nilai Pertanggungan Pengobatan (C) (% dari Meninggal Dunia)" value={form.npCPercent} onChange={(value) => patchForm("npCPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} />
            </div>
          </SectionPanel>
          <SectionPanel title="Parameter Risiko">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect label="Kelas Risiko" value={form.riskClass} onChange={(value) => patchForm("riskClass", value)} disabled={!canEdit} options={["Kelas I", "Kelas II", "Kelas III", "Kelas IV", "Single Rate"]} />
              <FormSelect label="Risk Exposure" value={form.riskExposure} onChange={(value) => patchForm("riskExposure", value)} disabled={!canEdit} options={["Tersebar", "Terlokalisir"]} />
              <FormInput label={"Rate Premi (\u2030)"} value={form.baseRate} onChange={(value) => patchForm("baseRate", value.replace(/[^0-9,]/g, ""))} readOnly={!canEdit} />
              <FormTextarea label="Risiko Sendiri (Deductible)" value={form.deductible} onChange={(value) => patchForm("deductible", value)} readOnly={!canEdit} />
            </div>
          </SectionPanel>
        </div>
      );
    }
    if (stepIndex === 2) {
      return (
        <div className="grid gap-4">
          <SectionPanel title="Wording">
            <FormSelect label="Wording" value={form.wordingType} onChange={(value) => patchForm("wordingType", value)} disabled={!canEdit} options={WORDING_OPTIONS} />
          </SectionPanel>
          <SectionPanel title="Klausula">
            <div className="grid gap-2 md:grid-cols-2">
              {CLAUSE_OPTIONS.map((clause) => (
                <label key={clause} className={cls("flex items-start gap-3 rounded-lg border border-[#E7EDF4] px-3 py-2", canEdit ? "cursor-pointer hover:bg-[#F8FAFC]" : "bg-[#F8FAFC] text-[#5F7A99]")}>
                  <input type="checkbox" disabled={!canEdit} checked={form.clauses.includes(clause)} onChange={() => toggleClause(clause)} className="mt-1 h-4 w-4 accent-[#004B78]" />
                  <span className="text-[12px] font-bold leading-5">{clause}</span>
                </label>
              ))}
            </div>
          </SectionPanel>
          <SectionPanel title="Klausula Tambahan">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <FormInput label="Judul Klausula Tambahan" value={form.additionalClauseTitle} onChange={(value) => patchForm("additionalClauseTitle", value)} readOnly={!canEdit} />
              <FormInput label="Deskripsi Klausula Tambahan" value={form.additionalClauseDescription} onChange={(value) => patchForm("additionalClauseDescription", value)} readOnly={!canEdit} />
              <button type="button" onClick={addCustomClause} disabled={!canEdit} className="h-10 rounded-lg bg-[#005FD7] px-4 text-[12px] font-bold text-white disabled:cursor-not-allowed disabled:bg-[#C8D4E2]">Tambah</button>
            </div>
          </SectionPanel>
          {form.customClauses.length ? (
            <div className="grid gap-2">
              {form.customClauses.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#DCE5F2] bg-white p-3">
                  <div><div className="text-[12px] font-black text-[#0C2454]">{item.title}</div><div className="mt-1 text-[12px] font-semibold text-[#65759B]">{item.description || "-"}</div></div>
                  <button type="button" onClick={() => removeCustomClause(item.id)} disabled={!canEdit} className="text-[11px] font-bold text-red-600 disabled:text-[#A7B3C8]">Hapus</button>
                </div>
              ))}
            </div>
          ) : null}
          <SectionPanel title="Ketentuan Khusus">
            <div className="grid gap-3">
              <FormTextarea label="T&C Khusus Rekanan" value={form.specialTerms} onChange={(value) => patchForm("specialTerms", value)} readOnly={!canEdit} />
              <FormTextarea label="Catatan Underwriting" value={form.underwritingNote} onChange={(value) => patchForm("underwritingNote", value)} readOnly={!canEdit} />
            </div>
          </SectionPanel>
        </div>
      );
    }
    return (
      <div className="grid gap-4">
        <SectionPanel title="Biaya dan Komisi">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <FormInput label="Biaya Polis" value={form.policyFee} onChange={(value) => patchForm("policyFee", value.replace(/\D/g, ""))} readOnly={!canEdit} placeholder="25000" />
            <FormInput label="Biaya Materai (Sesuai Star)" value={form.stampDuty} onChange={(value) => patchForm("stampDuty", value)} readOnly />
            <FormInput label="Diskon (%)" value={form.discountPercent} onChange={(value) => patchForm("discountPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} />
            <FormInput label="Brokerage / Komisi (%)" value={form.commissionPercent} onChange={(value) => patchForm("commissionPercent", value.replace(/\D/g, ""))} readOnly={!canEdit} />
          </div>
        </SectionPanel>
        <WorkflowActivityLog
          logs={workflowActivityLogs}
          draft={activityDraft}
          canEdit={canEdit}
          onDraftChange={patchActivityDraft}
          onAdd={addWorkflowActivityLog}
          onRemove={removeWorkflowActivityLog}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 bg-[#F7FAFE] px-1 pb-4 text-[#0C2454] md:-mx-[22px] md:-my-5 md:px-8 md:py-6">
      <PageIntro
        title={`${detailOnly ? "Detail" : renewal ? "Perpanjang" : "Konfigurasi"} Rekanan - ${product.title}`}
        description="Atur data tertanggung, polis induk, obyek pertanggungan, wording, dan T&C khusus sebelum diproses Maker, Checker, dan Approver."
        action={
          <div className="flex shrink-0 items-center gap-2 pt-1 lg:pt-0">
            <button type="button" onClick={fillSimulationForm} disabled={!canEdit} title="Simulasi isi semua field" aria-label="Simulasi isi semua field" className="grid h-9 w-9 place-items-center rounded-lg border border-[#D7E0ED] bg-white text-[#005FD7] hover:bg-[#F3F8FF] disabled:cursor-not-allowed disabled:text-[#A7B3C8]">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="relative">
              <button type="button" onClick={() => !detailOnly && setRoleMenuOpen((value) => !value)} disabled={detailOnly} title={`View as ${roleView}`} aria-label={`View as ${roleView}`} aria-expanded={roleMenuOpen} className="grid h-9 w-9 place-items-center rounded-lg border border-[#D7E0ED] bg-white text-[#005FD7] hover:bg-[#F3F8FF] disabled:cursor-not-allowed disabled:text-[#A7B3C8]">
                <UserCog className="h-4 w-4" aria-hidden="true" />
              </button>
              {roleMenuOpen ? (
                <div className="absolute right-0 top-11 z-30 w-36 overflow-hidden rounded-lg border border-[#DCE5F2] bg-white py-1 shadow-xl">
                  {ROLE_OPTIONS.map((role) => (
                    <button key={role} type="button" onClick={() => { setRoleView(role); setRoleMenuOpen(false); setDraftSaved(false); }} className={cls("flex h-9 w-full items-center px-3 text-left text-[12px] font-bold hover:bg-[#F3F8FF]", roleView === role ? "bg-[#EEF5FF] text-[#005FD7]" : "text-[#0C2454]")}>
                      {role}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        }
      />
      <section className="rounded-lg border border-[#DCE5F2] bg-white px-3 py-2 shadow-[0_8px_20px_rgba(12,36,84,0.04)]">
        <div className="flex gap-1 overflow-x-auto">
          {FORM_STEPS.map((step, index) => {
            const tone = getTabTone({ index, activeIndex: stepIndex, completion: stepCompletion, validationAttempted });
            const hasError = tone === "error" || tone === "activeError";
            const isActive = tone === "active" || tone === "activeComplete" || tone === "activeError";
            const isComplete = tone === "complete" || tone === "activeComplete";
            return (
              <button key={step} type="button" onClick={() => goToStep(index)} className={cls("relative flex min-w-[160px] flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[12px] font-bold transition", isActive ? "bg-[#F3F8FF] text-[#005FD7]" : hasError ? "bg-amber-50 text-amber-800 hover:bg-amber-100" : "text-[#65759B] hover:bg-[#F8FBFF] hover:text-[#0C2454]")}>
                <span className={cls("h-2 w-2 shrink-0 rounded-full", hasError ? "bg-amber-500" : isActive ? "bg-[#005FD7]" : isComplete ? "bg-emerald-600" : "bg-[#C8D4E2]")} />
                <span className="min-w-0 truncate">{step}</span>
                {hasError ? <AlertTriangle className="ml-auto h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" /> : null}
                {isComplete && !hasError ? <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> : null}
                {isActive ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#005FD7]" /> : null}
              </button>
            );
          })}
        </div>
      </section>
      <section className="rounded-lg border border-[#DCE5F2] bg-white p-5 shadow-[0_10px_28px_rgba(12,36,84,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EDF7] pb-3">
          <div>
            <div className="inline-flex items-center gap-2 text-[15px] font-bold text-[#061B49]">
              <Shield className="h-4 w-4 text-[#005FD7]" />
              {FORM_STEPS[stepIndex]}
            </div>
            <div className="mt-1 text-[12px] text-[#65759B]">Step {stepIndex + 1} dari {FORM_STEPS.length}</div>
          </div>
          {draftSaved ? <div className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">Draf tersimpan</div> : null}
        </div>
        {validationAttempted && noticeItems.length > 0 ? <RequiredItemsNotice items={noticeItems} /> : null}
        {renderStepContent()}
        <div className="mt-5 flex flex-col gap-2 border-t border-[#E6EDF7] pt-4 sm:flex-row sm:justify-between">
          <button type="button" onClick={stepIndex === 0 ? onBack : () => setStepIndex((current) => current - 1)} className="h-9 rounded-lg border border-[#0B69D8] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF]">
            {stepIndex === 0 ? "Kembali" : "Sebelumnya"}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={saveDraft} disabled={!canEdit} className="h-9 rounded-lg border border-[#D7E0ED] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF] disabled:cursor-not-allowed disabled:text-[#A7B3C8]">
              Simpan Draf
            </button>
            {stepIndex < FORM_STEPS.length - 1 ? (
              <button type="button" onClick={moveNextStep} className={cls("h-9 rounded-lg px-4 text-[12px] font-bold text-white shadow-[0_8px_18px_rgba(0,95,215,0.24)]", currentStepErrors.length > 0 ? "bg-slate-400 hover:bg-slate-500" : "bg-[#005FD7] hover:bg-[#0052BA]")}>
                Lanjut
              </button>
            ) : finalActionLabel ? (
              <button type="button" onClick={submitConfig} className={cls("h-9 rounded-lg px-4 text-[12px] font-bold text-white shadow-[0_8px_18px_rgba(0,95,215,0.24)]", canSubmit ? "bg-[#005FD7] hover:bg-[#0052BA]" : "bg-slate-400 hover:bg-slate-500")}>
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
