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

export function buildWorkflowActivityLogs({ form, productTitle, productCode }) {
  const productName = form.product || productTitle || "Life Guard";

  return [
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
  ];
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
