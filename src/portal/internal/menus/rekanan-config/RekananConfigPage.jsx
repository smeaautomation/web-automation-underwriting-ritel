import React, { useMemo, useState } from "react";
import { BadgeCheck, Shield, UserCog, Wand2 } from "lucide-react";

import PartnerConfigStudio from "../../../../PartnerConfigStudio.jsx";
import { PageIntro, StaffBadge } from "../../menuShared.jsx";
import { cls } from "../../menuUtils.js";
import { getPartnerStudioConfig, shouldUsePartnerStudio } from "../rekananPartnerStudio.js";
import { defaultRoleForWorkflowStatus, nextWorkflowStatus } from "../rekananWorkflow.js";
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

const FORM_STEPS = ["Informasi Rekanan", "Polis Induk", "T&C Khusus", "Ringkasan"];
const ROLE_OPTIONS = ["Maker", "Checker", "Approver"];
const CLAUSE_OPTIONS = ["Klausula 72 Jam", "Klausula Pembayaran Premi", "Klausula Usia", "Data Realisasi Dapat Diunggah Massal"];
const CHANNEL_OPTIONS = ["Partner Portal", "Internal Assisted", "CSV Upload", "Excel Upload", "REST API"];

function statusFromRow(row) {
  if (!row) return "Draft";
  if (row.workflowStatus) return row.workflowStatus;
  if (row.status === "Checker") return "Checker";
  if (row.status === "Approver") return "Approval";
  if (row.status === "Review") return "Checker";
  if (row.status === "Aktif") return "Active";
  return "Draft";
}

function formFromPartnerStudioConfig(config, productSlug) {
  const product = PRODUCT_PAGES[productSlug] || lifeGuard;
  const blueprint = config?.data?.blueprint || {};
  const master = config?.data?.master || {};

  return {
    partnerName: config?.partnerName || blueprint.insuredName || "",
    partnerCode: blueprint.insuredCode || master.partnerCode || "",
    pksNo: master.masterPolicyNo || "",
    period: [blueprint.startDate, blueprint.endDate].filter(Boolean).join(" - "),
    channel: "Partner Portal",
    picEmail: blueprint.email || "",
    product: product.title,
    policyNo: master.masterPolicyNo || "",
    productCode: master.productCode || product.code,
    plan: master.planName || master.plan || "",
    rate: master.rate || master.ratePercent || "",
    benefitSummary: master.productName || config?.productName || product.title,
    wording: master.wordingType || "",
    clauses: master.clausePackage || [],
    specialTerms: master.partnerTerms || master.deductible || "",
    underwritingNote: config?.data?.review?.makerNote || config?.data?.review?.checkerNote || config?.data?.review?.approvalNote || "",
  };
}

function makeInitialForm(product, row = null) {
  const savedForm = row?.formData || {};
  const baseForm = {
    partnerName: row?.partnerName || "",
    partnerCode: row?.partnerCode || "",
    pksNo: row?.pksNo || "",
    period: row?.period || "",
    channel: row?.channel || "Partner Portal",
    picEmail: row?.pic || "",
    product: product.title,
    policyNo: row?.policyNo || "",
    productCode: product.code,
    plan: row ? (product.title === "Travel Safe" ? "Domestic" : "Basic") : product.plan,
    rate: product.rate,
    policyFee: row ? "25000" : "",
    adminFee: row ? "10000" : "",
    stampDuty: row ? "10000" : "",
    benefitSummary: row ? product.note : product.note,
    wording: product.wording,
    clauses: ["Klausula Pembayaran Premi"],
    specialTerms: row ? "Ketentuan khusus mengikuti PKS dan wording yang disetujui underwriting." : "",
    underwritingNote: row ? "Siap digunakan sebagai acuan realisasi pada proses terkait." : "",
  };

  return {
    ...baseForm,
    ...savedForm,
    product: savedForm.product || baseForm.product,
    productCode: savedForm.productCode || baseForm.productCode,
  };
}

function makeSimulationForm(product) {
  return {
    ...makeInitialForm(product),
    partnerName: "PT Simulasi Rekanan Nusantara",
    partnerCode: "SRN",
    pksNo: "PKS-SRN-2026-001",
    period: "01-07-2026 - 30-06-2027",
    channel: "Partner Portal",
    picEmail: "testing.rekanan@jasindo.co.id",
    policyNo: `POL-SRN-${product.code}-2026`,
    productCode: product.code,
    plan: product.plan,
    rate: product.rate,
    policyFee: "25000",
    adminFee: "10000",
    stampDuty: "10000",
    benefitSummary: product.note,
    wording: product.wording,
    clauses: ["Klausula Pembayaran Premi", "Klausula Usia", "Data Realisasi Dapat Diunggah Massal"],
    specialTerms: "Simulasi T&C: peserta aktif rekanan, data realisasi dikirim maksimal H+1, dan premi mengikuti jadwal billing PKS.",
    underwritingNote: "Data simulasi untuk testing alur Maker, Checker, dan Approver.",
  };
}

function FormInput({ label, value, onChange, placeholder = "", readOnly = false }) {
  return (
    <label className="block">
      <span className="text-[12px] font-bold text-[#0C2454]">{label}</span>
      <input value={value} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-2 h-10 w-full rounded-lg border border-[#D7E0ED] bg-white px-3 text-[12px] font-semibold text-[#0C2454] outline-none shadow-[0_1px_2px_rgba(12,36,84,0.04)] placeholder:text-[#6F7FA3] read-only:bg-[#F8FBFF] read-only:text-[#65759B] focus:border-[#005FD7] focus:ring-2 focus:ring-blue-100" />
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

function DetailItem({ label, value }) {
  return (
    <div className="rounded-lg border border-[#DCE5F2] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(12,36,84,0.04)]">
      <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#65759B]">{label}</div>
      <div className="mt-1 text-[13px] font-bold text-[#0C2454]">{value || "-"}</div>
    </div>
  );
}

function RekananPartnerStudioPage({ productSlug, row, renewal = false, detailOnly = false, onStatusChange, onBack }) {
  const resolvedConfigStatus = renewal ? row?.renewalWorkflowStatus || "Draft" : statusFromRow(row);
  const studioConfig = getPartnerStudioConfig(productSlug);
  const initialRole = defaultRoleForWorkflowStatus(resolvedConfigStatus);

  return (
    <div className="bg-[#F3F5F7] md:-mx-[22px] md:-my-5">
      <PartnerConfigStudio
        initialRole={initialRole === "Approver" ? "Approval" : initialRole}
        initialSelectedId={studioConfig.configId}
        initialSelectedFamily={studioConfig.family}
        initialPortalView="studio"
        initialStepIndex={0}
        initialStatusOverride={resolvedConfigStatus}
        readOnly={detailOnly}
        persistState={false}
        syncUrl={false}
        onWorkflowStatusChange={(nextStatus, submittedConfig) => {
          onStatusChange?.(nextStatus, formFromPartnerStudioConfig(submittedConfig, productSlug));
        }}
        onExit={onBack}
        onOpenWorkspace={onBack}
        onOpenQueue={onBack}
        onOpenPartnerConfig={onBack}
        sessionName="Taqwim"
        sessionRoleLabel="Internal"
      />
    </div>
  );
}

function LightweightRekananConfigPage({ productSlug, row, renewal = false, detailOnly = false, onStatusChange, onBack }) {
  const product = PRODUCT_PAGES[productSlug] || lifeGuard;
  const resolvedConfigStatus = renewal ? row?.renewalWorkflowStatus || "Draft" : statusFromRow(row);
  const [roleView, setRoleView] = useState(() => defaultRoleForWorkflowStatus(resolvedConfigStatus));
  const [configStatus, setConfigStatus] = useState(resolvedConfigStatus);
  const [stepIndex, setStepIndex] = useState(0);
  const [simulationActive, setSimulationActive] = useState(false);
  const [form, setForm] = useState(() => makeInitialForm(product, row));
  const canEdit = !detailOnly && ((roleView === "Maker" && configStatus === "Draft") || (roleView === "Checker" && configStatus === "Checker"));
  const finalActionLabel = roleView === "Maker" ? "Kirim ke Checker" : roleView === "Checker" ? "Kirim ke Approver" : "Setujui Rekanan";
  const statusNote = useMemo(() => {
    if (detailOnly) return "Mode detail hanya untuk melihat konfigurasi.";
    if (configStatus === "Draft") return roleView === "Maker" ? "Draft masih dapat diedit oleh Maker." : "Menunggu Maker mengirim konfigurasi ke Checker.";
    if (configStatus === "Checker") return roleView === "Checker" ? "Checker dapat mengedit sebelum dikirim ke Approver." : "Maker sudah submit. Konfigurasi hanya dapat dilihat dan tidak bisa diedit lagi.";
    if (configStatus === "Approval") return roleView === "Approver" ? "Approver dapat meninjau final dan menyetujui Rekanan." : "Konfigurasi menunggu approval dan tidak dapat diedit.";
    if (configStatus === "Active") return "Konfigurasi sudah aktif.";
    return "Status konfigurasi belum dikenali.";
  }, [configStatus, detailOnly, roleView]);

  const stepValidationMessages = [
    [!form.partnerName && "Nama rekanan wajib diisi.", !form.partnerCode && "Kode rekanan wajib diisi.", !form.pksNo && "Nomor PKS wajib diisi.", !form.period && "Periode kerja sama wajib diisi.", !form.picEmail && "PIC / email wajib diisi."].filter(Boolean),
    [!form.policyNo && "Nomor polis induk / PKS wajib diisi.", !form.productCode && "Kode produk wajib diisi.", !form.plan && "Plan wajib diisi.", !form.rate && "Rate wajib diisi.", !form.benefitSummary && "Ringkasan manfaat wajib diisi."].filter(Boolean),
    [!form.wording && "Wording wajib dipilih.", !form.clauses.length && "Minimal satu klausula standar wajib dipilih.", !form.specialTerms && "T&C khusus rekanan wajib diisi."].filter(Boolean),
    [],
  ];
  const currentStepErrors = stepValidationMessages[stepIndex] || [];
  const canSubmit = !detailOnly && !currentStepErrors.length && Boolean(nextWorkflowStatus(roleView, configStatus));

  function patchForm(key, value) {
    if (!canEdit) return;
    setSimulationActive(false);
    setForm((current) => ({ ...current, [key]: value }));
  }

  function fillSimulationForm() {
    if (!canEdit) return;
    setSimulationActive(true);
    setForm(makeSimulationForm(product));
  }

  function goToStep(targetIndex) {
    if (targetIndex <= stepIndex || !currentStepErrors.length) setStepIndex(Math.min(targetIndex, stepIndex + 1));
  }

  function submitConfig() {
    if (stepIndex < FORM_STEPS.length - 1 || currentStepErrors.length) return;
    if (detailOnly) return;
    const nextStatus = nextWorkflowStatus(roleView, configStatus);
    if (!nextStatus) return;
    setConfigStatus(nextStatus);
    setRoleView(defaultRoleForWorkflowStatus(nextStatus));
    onStatusChange?.(nextStatus, form);
  }

  function renderStepContent() {
    if (stepIndex === 0) {
      return <div className="grid gap-3 md:grid-cols-2"><FormInput label="Nama Rekanan" value={form.partnerName} onChange={(value) => patchForm("partnerName", value)} readOnly={!canEdit} placeholder="Contoh: PT Momotrip Axia Indonesia" /><FormInput label="Kode Rekanan" value={form.partnerCode} onChange={(value) => patchForm("partnerCode", value)} readOnly={!canEdit} placeholder="Contoh: MOMO" /><FormInput label="Nomor PKS" value={form.pksNo} onChange={(value) => patchForm("pksNo", value)} readOnly={!canEdit} placeholder="Contoh: PKS-MOMO-2026-001" /><FormInput label="Periode Kerja Sama" value={form.period} onChange={(value) => patchForm("period", value)} readOnly={!canEdit} placeholder="01-01-2026 - 31-12-2026" /><FormSelect label="Channel" value={form.channel} onChange={(value) => patchForm("channel", value)} disabled={!canEdit} options={CHANNEL_OPTIONS} /><FormInput label="PIC / Email" value={form.picEmail} onChange={(value) => patchForm("picEmail", value)} readOnly={!canEdit} placeholder="Nama PIC atau email" /></div>;
    }
    if (stepIndex === 1) {
      return <div className="grid gap-3 md:grid-cols-2"><FormInput label="Produk" value={form.product} onChange={(value) => patchForm("product", value)} readOnly /><FormInput label="Nomor Polis Induk / PKS" value={form.policyNo} onChange={(value) => patchForm("policyNo", value)} readOnly={!canEdit} placeholder="Masukkan nomor polis induk atau PKS" /><FormInput label="Kode Produk" value={form.productCode} onChange={(value) => patchForm("productCode", value)} readOnly={!canEdit} /><FormInput label="Plan" value={form.plan} onChange={(value) => patchForm("plan", value)} readOnly={!canEdit} /><FormInput label="Rate" value={form.rate} onChange={(value) => patchForm("rate", value)} readOnly={!canEdit} /><FormInput label="Biaya Polis" value={form.policyFee} onChange={(value) => patchForm("policyFee", value)} readOnly={!canEdit} placeholder="25000" /><FormInput label="Biaya Admin" value={form.adminFee} onChange={(value) => patchForm("adminFee", value)} readOnly={!canEdit} placeholder="10000" /><FormInput label="Biaya Meterai" value={form.stampDuty} onChange={(value) => patchForm("stampDuty", value)} readOnly={!canEdit} placeholder="10000" /><div className="md:col-span-2"><FormTextarea label="Ringkasan Manfaat" value={form.benefitSummary} onChange={(value) => patchForm("benefitSummary", value)} readOnly={!canEdit} /></div></div>;
    }
    if (stepIndex === 2) {
      return <div className="grid gap-4"><FormSelect label="Wording" value={form.wording} onChange={(value) => patchForm("wording", value)} disabled={!canEdit} options={["Wording Standar", "PSAKDI", "PSAKDI Bilingual", "Wording Standar Travel Jasindo"]} /><div className="rounded-xl border border-[#D9E1EA] bg-white p-3"><div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#9AAAC0]">Klausula Standar</div><div className="mt-3 grid gap-2 md:grid-cols-2">{CLAUSE_OPTIONS.map((clause) => <label key={clause} className={cls("flex items-start gap-3 rounded-lg border border-[#E7EDF4] px-3 py-2", canEdit ? "cursor-pointer hover:bg-[#F8FAFC]" : "bg-[#F8FAFC] text-[#5F7A99]")}><input type="checkbox" disabled={!canEdit} checked={form.clauses.includes(clause)} onChange={() => { const nextClauses = form.clauses.includes(clause) ? form.clauses.filter((item) => item !== clause) : [...form.clauses, clause]; patchForm("clauses", nextClauses); }} className="mt-1 h-4 w-4 accent-[#004B78]" /><span className="text-[12px] font-bold leading-5">{clause}</span></label>)}</div></div><FormTextarea label="T&C Khusus Rekanan" value={form.specialTerms} onChange={(value) => patchForm("specialTerms", value)} readOnly={!canEdit} /><FormTextarea label="Catatan Underwriting" value={form.underwritingNote} onChange={(value) => patchForm("underwritingNote", value)} readOnly={!canEdit} /></div>;
    }
    return <div className="grid gap-3 md:grid-cols-2"><DetailItem label="Nama Rekanan" value={form.partnerName} /><DetailItem label="Produk" value={form.product} /><DetailItem label="Polis Induk / PKS" value={form.policyNo || form.pksNo} /><DetailItem label="Channel" value={form.channel} /><DetailItem label="Periode" value={form.period} /><DetailItem label="Wording" value={form.wording} /><div className="md:col-span-2"><DetailItem label="Klausula" value={form.clauses.join(", ")} /></div><div className="md:col-span-2"><DetailItem label="T&C Khusus" value={form.specialTerms || "Belum diisi"} /></div></div>;
  }

  return (
    <div className="space-y-5 bg-[#F7FAFE] px-1 pb-4 text-[#0C2454] md:-mx-[22px] md:-my-5 md:px-8 md:py-6">
      <PageIntro title={`${detailOnly ? "Detail" : renewal ? "Perpanjang" : "Konfigurasi"} Rekanan - ${product.title}`} description="Role dan status mengikuti alur Maker, Checker, Approver." action={<div className="flex items-center gap-2"><button type="button" onClick={fillSimulationForm} disabled={!canEdit} title="Simulasi isi semua field" aria-label="Simulasi isi semua field" className="grid h-9 w-9 place-items-center rounded-lg border border-[#D7E0ED] bg-white text-[#005FD7] hover:bg-[#F3F8FF] disabled:cursor-not-allowed disabled:text-[#A7B3C8]"><Wand2 className="h-4 w-4" aria-hidden="true" /></button><label className="flex h-9 items-center gap-2 rounded-lg border border-[#D7E0ED] bg-white px-2 text-[#005FD7]"><UserCog className="h-4 w-4" aria-hidden="true" /><select aria-label="View as role" value={roleView} disabled={detailOnly} onChange={(event) => setRoleView(event.target.value)} className="h-full bg-transparent text-[12px] font-black outline-none disabled:text-[#A7B3C8]">{ROLE_OPTIONS.map((role) => <option key={role}>{role}</option>)}</select></label><button type="button" onClick={onBack} className="h-9 rounded-lg border border-[#0B69D8] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF]">Kembali</button></div>} />
      <div className="grid gap-3 rounded-lg border border-[#DCE5F2] bg-white p-3 shadow-[0_10px_28px_rgba(12,36,84,0.06)] md:grid-cols-3">
        <DetailItem label="Produk" value={`${product.title} / ${product.code}`} />
        <DetailItem label="View As" value={roleView} />
        <div className="rounded-lg border border-[#DCE5F2] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(12,36,84,0.04)]"><div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#65759B]">Status</div><div className="mt-1 flex flex-wrap items-center gap-2"><StaffBadge>{configStatus}</StaffBadge>{simulationActive ? <StaffBadge>Mode Simulasi</StaffBadge> : null}<span className="text-[11px] font-semibold text-[#65759B]">{statusNote}</span></div></div>
      </div>
      <section className="rounded-lg border border-[#DCE5F2] bg-white px-3 py-2 shadow-[0_8px_20px_rgba(12,36,84,0.04)]"><div className="flex gap-1 overflow-x-auto">{FORM_STEPS.map((step, index) => { const isLocked = index > stepIndex && currentStepErrors.length > 0; return <button key={step} type="button" onClick={() => { if (!isLocked) goToStep(index); }} aria-disabled={isLocked} className={cls("relative flex min-w-[160px] flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[12px] font-bold transition", stepIndex === index ? "bg-[#F3F8FF] text-[#005FD7]" : "text-[#65759B] hover:bg-[#F8FBFF] hover:text-[#0C2454]", isLocked && "cursor-not-allowed opacity-45 hover:bg-transparent hover:text-[#65759B]")}><span className={cls("h-2 w-2 shrink-0 rounded-full", index < stepIndex ? "bg-emerald-600" : stepIndex === index ? "bg-[#005FD7]" : "bg-[#C8D4E2]")} /><span className="min-w-0 truncate">{step}</span>{index < stepIndex ? <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> : null}{stepIndex === index ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#005FD7]" /> : null}</button>; })}</div></section>
      <section className="rounded-lg border border-[#DCE5F2] bg-white p-5 shadow-[0_10px_28px_rgba(12,36,84,0.06)]"><div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EDF7] pb-3"><div><div className="inline-flex items-center gap-2 text-[15px] font-bold text-[#061B49]"><Shield className="h-4 w-4 text-[#005FD7]" />{FORM_STEPS[stepIndex]}</div><div className="mt-1 text-[12px] text-[#65759B]">Step {stepIndex + 1} dari {FORM_STEPS.length}</div></div><StaffBadge>{canEdit ? "Editable" : "Read Only"}</StaffBadge></div>{currentStepErrors.length && canEdit ? <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800"><div className="font-black">{currentStepErrors.length} field wajib belum lengkap.</div><ul className="mt-1 list-disc space-y-0.5 pl-4 font-bold">{currentStepErrors.map((message) => <li key={message}>{message}</li>)}</ul></div> : null}{renderStepContent()}<div className="mt-5 flex flex-col gap-2 border-t border-[#E6EDF7] pt-4 sm:flex-row sm:justify-between"><button type="button" onClick={stepIndex === 0 ? onBack : () => setStepIndex((current) => current - 1)} className="h-9 rounded-lg border border-[#0B69D8] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF]">{stepIndex === 0 ? "Kembali" : "Sebelumnya"}</button><div className="flex flex-col gap-2 sm:flex-row"><button type="button" onClick={onBack} disabled={!canEdit} className="h-9 rounded-lg border border-[#D7E0ED] bg-white px-4 text-[12px] font-bold text-[#0B69D8] hover:bg-[#F3F8FF] disabled:cursor-not-allowed disabled:text-[#A7B3C8]">Simpan Draf</button>{stepIndex < FORM_STEPS.length - 1 ? <button type="button" onClick={() => setStepIndex((current) => current + 1)} disabled={currentStepErrors.length > 0} className="h-9 rounded-lg bg-[#005FD7] px-4 text-[12px] font-bold text-white shadow-[0_8px_18px_rgba(0,95,215,0.24)] hover:bg-[#0052BA] disabled:cursor-not-allowed disabled:bg-[#C8D4E2] disabled:shadow-none">Lanjut</button> : <button type="button" onClick={submitConfig} disabled={!canSubmit} className="h-9 rounded-lg bg-[#005FD7] px-4 text-[12px] font-bold text-white shadow-[0_8px_18px_rgba(0,95,215,0.24)] hover:bg-[#0052BA] disabled:cursor-not-allowed disabled:bg-[#C8D4E2] disabled:shadow-none">{finalActionLabel}</button>}</div></div></section>
    </div>
  );
}

export default function RekananConfigPage({ productSlug, row, renewal = false, detailOnly = false, onStatusChange, onBack }) {
  if (shouldUsePartnerStudio(productSlug)) {
    return <RekananPartnerStudioPage productSlug={productSlug} row={row} renewal={renewal} detailOnly={detailOnly} onStatusChange={onStatusChange} onBack={onBack} />;
  }

  return <LightweightRekananConfigPage productSlug={productSlug} row={row} renewal={renewal} detailOnly={detailOnly} onStatusChange={onStatusChange} onBack={onBack} />;
}
