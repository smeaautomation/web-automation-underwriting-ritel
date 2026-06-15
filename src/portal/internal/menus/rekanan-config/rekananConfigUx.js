export function buildStepValidationMessages(form) {
  return [
    [
      !form.insuredCode && "Kode tertanggung wajib diisi.",
      !form.correspondenceEmail && "Email korespondensi wajib diisi.",
      !form.acquisitionCode && "Kode akuisisi wajib dipilih.",
      !form.masterPolicyNo && "Nomor polis induk / nomor PKS wajib diisi.",
      !form.startDate && "Tanggal mulai pertanggungan wajib diisi.",
      !form.endDate && "Tanggal akhir pertanggungan wajib diisi.",
      !form.pksDocumentName && "Dokumen PKS & lampiran wajib diunggah.",
    ].filter(Boolean),
    [
      !form.coverageType && "Jenis pertanggungan wajib dipilih.",
      !form.ageMin && "Usia minimum peserta wajib diisi.",
      !form.ageMax && "Usia maksimum peserta wajib diisi.",
      Number(form.ageMin || 0) > Number(form.ageMax || 0) && "Minimal usia tidak boleh melebihi maksimal.",
      !form.npCriteria && "Kriteria validasi santunan wajib dipilih.",
      !form.currencyCode && "Mata uang wajib dipilih.",
      !form.npAMin && "Nilai pertanggungan meninggal dunia wajib diisi.",
      !form.riskClass && "Kelas risiko wajib dipilih.",
      !form.riskExposure && "Risk exposure wajib dipilih.",
    ].filter(Boolean),
    [
      !form.wordingType && "Wording wajib dipilih.",
      !(form.clauses || []).length && "Minimal satu klausula wajib dipilih.",
    ].filter(Boolean),
    [!form.policyFee && "Biaya polis wajib diisi."].filter(Boolean),
  ];
}

export function getStepCompletion(stepValidationMessages) {
  return stepValidationMessages.map((messages) => ({
    complete: messages.length === 0,
    missingCount: messages.length,
  }));
}

export function getTabTone({ index, activeIndex, completion, validationAttempted }) {
  if (index === activeIndex && completion[index]?.complete) return "activeComplete";
  if (index === activeIndex && validationAttempted && !completion[index]?.complete) return "activeError";
  if (index === activeIndex) return "active";
  if (validationAttempted && !completion[index]?.complete) return "error";
  if (completion[index]?.complete) return "complete";
  return "idle";
}

export function canAdvanceRekananWorkflow({ actionLabel, stepValidationMessages }) {
  return Boolean(actionLabel) && stepValidationMessages.every((messages) => messages.length === 0);
}

function formatRupiah(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "-";
  return `RP. ${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function formatStatusLabel(value) {
  if (value === "Draf") return "DRAFT";
  return String(value || "-").toUpperCase();
}

function formatRoleLabel(value) {
  if (value === "Checker") return "Admin UDW (Checker)";
  if (value === "Approver") return "HO (Approver)";
  return "ROM (Maker)";
}

function buildReferenceCode({ productCode, masterPolicyNo, startDate }) {
  const code = String(productCode || "").trim() || "705";
  const parts = String(masterPolicyNo || "").split("-").filter(Boolean);
  const partnerToken = parts.find((part) => part !== "P" && part !== code && !/^\d{4}$/.test(part) && !/^\d{3}$/.test(part)) || "RKN";
  const year = String(startDate || "").slice(0, 4) || parts.find((part) => /^\d{4}$/.test(part)) || "2026";
  const sequence = [...parts].reverse().find((part) => /^\d{3}$/.test(part)) || "001";
  return `C-${code}-${partnerToken}-${year}-${sequence}`;
}

export function buildProcessReview({ form, productTitle, productCode, roleView, statusLabel, canSubmit }) {
  const checklistItems = [
    {
      key: "mappingReviewed",
      title: "Mapping Reviewed",
      detail: "Field mapping, transform, dan mandatory target sudah dicek.",
      checked: Boolean(form.coverageType && form.productCode && form.npCriteria && form.currencyCode),
    },
    {
      key: "documentBound",
      title: "Document Bound",
      detail: "PKS, wording, dan package klausula sudah terikat ke konfigurasi.",
      checked: Boolean(form.masterPolicyNo && form.pksDocumentName && form.wordingType && (form.clauses || []).length),
    },
    {
      key: "partnerUat",
      title: "Partner UAT",
      detail: "Payload partner dan template file sudah diuji sebelum approval.",
      checked: Boolean(form.partnerUatReady),
    },
    {
      key: "syncReady",
      title: "Sync Ready",
      detail: "Konfigurasi siap dihubungkan ke core / STAR sesuai strategi sinkronisasi.",
      checked: Boolean(form.syncReady),
    },
  ];
  const checkedCount = checklistItems.filter((item) => item.checked).length;
  const processReady = canSubmit && checklistItems.every((item) => item.checked);
  const productName = form.product || productTitle || "Life Guard";

  return {
    readiness: Math.min(100, 60 + checkedCount * 16),
    statusLabel: formatStatusLabel(statusLabel),
    roleLabel: formatRoleLabel(roleView),
    referenceCode: buildReferenceCode({ productCode: form.productCode || productCode, masterPolicyNo: form.masterPolicyNo, startDate: form.startDate }),
    periodLabel: [form.startDate, form.endDate].filter(Boolean).join(" s/d ") || "-",
    checklistItems,
    activeNoteLabel: roleView === "Checker" ? "Analisa Checker (Admin UDW)" : roleView === "Approver" ? "Analisa Approver (HO)" : "Analisa Maker (ROM)",
    activeNoteValue: form.underwritingNote || `Isian ${productName} sudah disesuaikan dengan referensi partner untuk review checker.`,
    summary: {
      beneficiary: form.insuredName || "-",
      masterPolicyNo: form.masterPolicyNo || "-",
      productType: form.coverageType || "-",
      riskClass: form.riskClass || "-",
      policyFee: formatRupiah(form.policyFee),
      stampDuty: form.stampDuty || "Sesuai STAR",
      commission: `${form.commissionPercent || "0"}%`,
      premiumEstimate: form.premiumEstimate || "RP. 150.000 - 375.000",
    },
    missingItems: processReady ? [] : ["Konfigurasi belum ditandai siap diproses."],
    activityLogs: [
      {
        actor: "RM",
        title: "Draft konfigurasi dibuat.",
        timestamp: "11 Apr 2026, 09.20",
        note: "Aktivitas workflow tercatat pada simulator.",
      },
      {
        actor: "RM",
        title: `Isian ${productName} diselaraskan dengan referensi partner ${form.productCode || productCode || "705"} general.`,
        timestamp: "11 Apr 2026, 09.36",
        note: "Aktivitas workflow tercatat pada simulator.",
      },
    ],
  };
}

export function getRekananEditMode({ roleView, configStatus, detailOnly }) {
  const canEdit = !detailOnly && ((roleView === "Maker" && configStatus === "Draft") || (roleView === "Checker" && configStatus === "Checker"));
  const actionLabel = detailOnly
    ? ""
    : roleView === "Maker" && configStatus === "Draft"
      ? "Kirim ke Checker"
      : roleView === "Checker" && configStatus === "Checker"
        ? "Kirim ke Approver"
        : roleView === "Approver" && configStatus === "Approval"
          ? "Setujui Rekanan"
          : "";

  return {
    canEdit,
    actionLabel,
    modeLabel: canEdit ? "Editable" : "Read only",
  };
}
