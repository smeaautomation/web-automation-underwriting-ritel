const NP_A_MODE_SETARA = "Setara dengan nilai tertentu";
const NP_A_MODE_MINIMUM = "Memiliki nilai minimum";
const NP_A_MODE_MAKSIMUM = "Memiliki nilai maksimum";
const NP_A_MODE_RENTANG = "Memiliki rentang minimum dan maksimum";

function resolveNpAMode(form) {
  if (form.npAMode) return form.npAMode;
  if (form.npCriteria === "lebih_besar") return NP_A_MODE_MINIMUM;
  if (form.npCriteria === "kurang_dari") return NP_A_MODE_MAKSIMUM;
  if (form.npCriteria === "antara" || (form.hasNpAMin && form.hasNpAMax)) return NP_A_MODE_RENTANG;
  return NP_A_MODE_SETARA;
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function isValidPhone(value) {
  const text = String(value || "").trim();
  return /^(\+62|62|0)\d{8,13}$/.test(text);
}

function parseDateValue(value) {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const matchSlash = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchSlash) return `${matchSlash[3]}-${matchSlash[2]}-${matchSlash[1]}`;
  const matchDash = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return matchDash ? `${matchDash[3]}-${matchDash[2]}-${matchDash[1]}` : "";
}

function numberValue(value) {
  return Number(String(value || "").replace(/\D/g, ""));
}

const TRAVEL_SAFE_COVERAGE_RULES = {
  Domestik: {
    accident: {
      min: "5000000",
      max: "300000000",
      rate: "0,07",
    },
    extensions: {
      "perlindungan bagasi pribadi": { min: "1000000", max: "50000000", rate: "0,265" },
      "kehilangan uang dan dokumen perjalanan": { min: "1000000", max: "50000000", rate: "0,265" },
      "kehilangan barang elektronik dan barang fashion": { min: "1000000", max: "50000000", rate: "1,875" },
      "penundaan perjalanan": { min: "100000", max: "2000000", rate: "0,825" },
      "biaya hotel karena penundaan": { min: "100000", max: "3000000", rate: "0,825" },
      "biaya perjalanan pengganti": { min: "100000", max: "3000000", rate: "0,825" },
      "penundaan bagasi": { min: "100000", max: "2000000", rate: "0,825" },
      "pembatalan perjalanan": { min: "100000", max: "3000000", rate: "0,375" },
      "pengurangan perjalanan atau kepulangan lebih awal": { min: "100000", max: "3000000", rate: "0,375" },
      "kehilangan transportasi lanjutan": { min: "100000", max: "3000000", rate: "0,375" },
      "ketidaksesuaian fasilitas hotel": { min: "100000", max: "3000000", rate: "0,375" },
      "kehilangan reservasi hotel": { min: "100000", max: "3000000", rate: "0,375" },
      "kebakaran rumah tinggal": { min: "1000000", max: "100000000", rate: "0,125" },
      "kehilangan isi rumah karena pencurian": { min: "1000000", max: "100000000", rate: "0,94" },
      "meninggal dunia dan cacat tetap akibat kecelakaan kegiatan ekstrim": { min: "1000000", max: "50000000", rate: "0,285" },
      "tanggungjawab pribadi *": { min: "100000", max: "30000000", rate: "0,19" },
      "perpanjangan polis secara otomatis": { min: "", max: "", rate: "" },
      "biaya risiko sendiri atas kendaraan sewaan": { min: "100000", max: "5000000", rate: "0,79" },
      "visa rejected": { min: "750000", max: "5250000", rate: "3,75" },
    },
  },
  International: {
    accident: {
      min: "10000",
      max: "200000",
      rate: "0,07",
    },
    extensions: {
      "perlindungan bagasi pribadi": { min: "500", max: "5000", rate: "0,265" },
      "kehilangan uang dan dokumen perjalanan": { min: "500", max: "5000", rate: "0,265" },
      "kehilangan barang elektronik dan barang fashion": { min: "500", max: "5000", rate: "1,875" },
      "penundaan perjalanan": { min: "7", max: "140", rate: "0,825" },
      "biaya hotel karena penundaan": { min: "50", max: "500", rate: "0,825" },
      "biaya perjalanan pengganti": { min: "50", max: "1000", rate: "0,825" },
      "penundaan bagasi": { min: "7", max: "140", rate: "0,825" },
      "pembatalan perjalanan": { min: "50", max: "5000", rate: "0,375" },
      "pengurangan perjalanan atau kepulangan lebih awal": { min: "50", max: "3000", rate: "0,375" },
      "kehilangan transportasi lanjutan": { min: "50", max: "5000", rate: "0,375" },
      "ketidaksesuaian fasilitas hotel": { min: "50", max: "300", rate: "0,375" },
      "kehilangan reservasi hotel": { min: "50", max: "300", rate: "0,375" },
      "kebakaran rumah tinggal": { min: "500", max: "7000", rate: "0,125" },
      "kehilangan isi rumah karena pencurian": { min: "500", max: "7000", rate: "0,94" },
      "meninggal dunia dan cacat tetap akibat kecelakaan kegiatan ekstrim": { min: "70", max: "4000", rate: "0,285" },
      "tanggungjawab pribadi *": { min: "10000", max: "200000", rate: "0,19" },
      "perpanjangan polis secara otomatis": { min: "", max: "", rate: "" },
      "biaya risiko sendiri atas kendaraan sewaan": { min: "50", max: "600", rate: "0,79" },
      "visa rejected": { min: "50", max: "350", rate: "3,75" },
    },
  },
};

function normalizeTravelCoverageType(value) {
  const coverage = String(value || "").trim().toLowerCase();
  if (coverage.includes("domestik")) return "Domestik";
  if (coverage.includes("internasional") || coverage.includes("international")) return "International";
  return "";
}

function getTravelCoverageRules(coverageType) {
  return TRAVEL_SAFE_COVERAGE_RULES[normalizeTravelCoverageType(coverageType)] || null;
}

function normalizeTravelExtensionItem(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/^[a-z]\.\s*/, "")
    .replace(/^(\d+)\.\s*/, "")
    .replace(/[^a-z0-9* ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getTravelExtensionRule(coverageType, value) {
  const rules = getTravelCoverageRules(coverageType);
  if (!rules) return null;
  const normalizedKey = normalizeTravelExtensionItem(value);
  return rules.extensions?.[normalizedKey] || null;
}

function rateValue(value) {
  const normalized = String(value || "").replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

function collectTravelExtensionValidationMessages(form) {
  const travelRules = getTravelCoverageRules(form.coverageType);
  if (!travelRules) return [];

  return Object.entries(form.travelExtensions || {}).flatMap(([itemName, itemValue = {}]) => {
    if (!itemValue?.enabled) return [];
    const extensionRule = getTravelExtensionRule(form.coverageType, itemName);
    if (!extensionRule) return [];

    const messages = [];
    const limit = numberValue(itemValue.limit);
    const minLimit = numberValue(extensionRule.min);
    const maxLimit = numberValue(extensionRule.max);

    if (extensionRule.min || extensionRule.max) {
      if (!itemValue.limit) {
        messages.push(`Limit untuk ${itemName} wajib diisi.`);
      } else {
        if (extensionRule.min && limit < minLimit) {
          messages.push(`Limit ${itemName} tidak boleh di bawah ${extensionRule.min}.`);
        }
        if (extensionRule.max && limit > maxLimit) {
          messages.push(`Limit ${itemName} tidak boleh di atas ${extensionRule.max}.`);
        }
      }
    }

    if (extensionRule.rate) {
      if (!itemValue.rate) {
        messages.push(`Tarif untuk ${itemName} wajib diisi.`);
      } else if (rateValue(itemValue.rate) <= 0) {
        messages.push(`Tarif ${itemName} harus lebih besar dari 0.`);
      }
    }

    return messages;
  });
}

function isValidDateValue(value) {
  if (!value) return false;
  const normalized = parseDateValue(value);
  if (!normalized) return false;
  const [year, month, day] = normalized.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

const LIFE_GUARD_PREMIUM_MODE_SEPARATE = "Premi tambahan terpisah";
const LIFE_GUARD_PREMIUM_MODE_INCLUDED = "Termasuk dalam premi utama";

function normalizeLifeGuardPremiumMode(value) {
  const selected = String(value || "").trim();
  if (["Premi tersendiri", "Premi terpisah", "Premi manfaat terpisah", LIFE_GUARD_PREMIUM_MODE_SEPARATE].includes(selected)) return LIFE_GUARD_PREMIUM_MODE_SEPARATE;
  if (["Sudah include premi utama", "Mengikuti premi utama", "Premi sudah termasuk premi utama", "Premi sudah termasuk dalam premi utama", LIFE_GUARD_PREMIUM_MODE_INCLUDED].includes(selected)) return LIFE_GUARD_PREMIUM_MODE_INCLUDED;
  return "";
}

export function buildStepValidationMessages(form) {
  const npAMode = resolveNpAMode(form);
  const hasDeathBenefit = true;
  const hasAdditionalClauseContent = Boolean((form.customClauses || []).length || form.additionalClauseTitle || form.additionalClauseDescription);
  const hasSpecialTermsContent = Boolean(form.specialTerms || form.underwritingNote);
  const hasUploadedDocuments = Boolean((form.pksDocuments || []).length || (form.pksDocumentNames || []).length || form.pksDocumentName);
  const isTravelSafe = form.product === "Travel Safe";
  const isPackageProduct = ["Trip Guard", "Edu Protect"].includes(form.product);
  const startDateValue = parseDateValue(form.startDate);
  const endDateValue = parseDateValue(form.endDate);
  const travelRules = getTravelCoverageRules(form.coverageType);
  const travelAccidentMin = numberValue(form.travelAccidentMin);
  const travelAccidentMax = numberValue(form.travelAccidentMax);
  const travelExtensionMessages = collectTravelExtensionValidationMessages(form);
  const travelNpCriteria = form.travelNpCriteria || "";
  const isTravelSetara = travelNpCriteria === "Setara dengan";
  const isTravelMinimum = travelNpCriteria === "Minimum";
  const isTravelMaximum = travelNpCriteria === "Maksimum";
  const isTravelRange = travelNpCriteria === "Minimum dan Maksimum";
  const isLifeGuardProduct = String(form.product || "").trim().toLowerCase() === "life guard".toLowerCase();
  const lifeGuardAdditionalBenefits = isLifeGuardProduct
    ? Object.entries(form.additionalBenefits || {})
        .filter(([, item]) => item?.enabled)
        .map(([label, item]) => ({ label, ...item }))
    : [];
  const travelRulesAccidentMin = travelRules ? numberValue(travelRules.accident?.min) : 0;
  const travelRulesAccidentMax = travelRules ? numberValue(travelRules.accident?.max) : 0;

  return [
    [
      !form.insuredCode && "Kode tertanggung wajib diisi.",
      !form.correspondencePhone && "Nomor handphone wajib diisi.",
      form.correspondencePhone && !isValidPhone(form.correspondencePhone) && "Format nomor handphone tidak valid.",
      !form.correspondenceEmail && "Alamat email wajib diisi.",
      form.correspondenceEmail && !isValidEmail(form.correspondenceEmail) && "Format alamat email tidak valid.",
      !form.acquisitionCode && "Sumber bisnis wajib dipilih.",
      form.hasPolicyReference && !(form.hasMasterPolicyNo || form.hasPksNo) && "Pilih minimal Polis Induk atau PKS.",
      form.hasMasterPolicyNo && !form.masterPolicyNo && "Nomor polis induk wajib diisi.",
      form.hasPksNo && !form.pksNo && "Nomor PKS wajib diisi.",
      form.hasQqTambahan && !form.qqTambahan && "Daftar QQ tambahan wajib diisi.",
      !form.startDate && "Tanggal mulai pertanggungan wajib diisi.",
      !form.endDate && "Tanggal akhir pertanggungan wajib diisi.",
      form.startDate && !isValidDateValue(form.startDate) && "Format tanggal mulai pertanggungan harus dd-mm-yyyy.",
      form.endDate && !isValidDateValue(form.endDate) && "Format tanggal akhir pertanggungan harus dd-mm-yyyy.",
      startDateValue && endDateValue && startDateValue > endDateValue && "Tanggal mulai pertanggungan tidak boleh melebihi tanggal akhir.",
    ].filter(Boolean),
    isTravelSafe ? [
      !form.coverageType && "Jenis pertanggungan travel wajib dipilih.",
      !form.currencyCode && "Mata uang wajib terisi otomatis dari jenis pertanggungan.",
      !isTravelMaximum && !form.travelAccidentMin && `Nilai pertanggungan kecelakaan diri ${isTravelMinimum || isTravelSetara ? "minimum" : "minimum dan maksimum"} wajib diisi.`,
      (isTravelMaximum || isTravelRange) && !form.travelAccidentMax && "Nilai pertanggungan kecelakaan diri maksimum wajib diisi.",
      !form.travelAccidentRate && "Tarif nilai pertanggungan kecelakaan diri wajib diisi.",
      form.travelAccidentRate && rateValue(form.travelAccidentRate) <= 0 && "Tarif nilai pertanggungan kecelakaan diri harus lebih dari 0.",
      travelRules && !isTravelMaximum && form.travelAccidentMin && travelAccidentMin < travelRulesAccidentMin && `Minimum pertanggungan kecelakaan diri harus minimum ${travelRules.accident.min}.`,
      travelRules && (isTravelMaximum || isTravelRange) && form.travelAccidentMax && travelAccidentMax > travelRulesAccidentMax && `Maksimum pertanggungan kecelakaan diri tidak boleh melebihi ${travelRules.accident.max}.`,
      (travelAccidentMin || travelAccidentMax) &&
        isTravelRange &&
        form.travelAccidentMin &&
        form.travelAccidentMax &&
        travelAccidentMin > travelAccidentMax &&
        "Nilai minimum pertanggungan kecelakaan diri tidak boleh melebihi maksimum.",
      form.hasTravelMedicalSetting && !form.travelMedicalPercent && "Persentase nilai pertanggungan perlindungan medis wajib diisi.",
      form.hasTravelMedicalSetting && !form.travelMedicalRate && "Tarif nilai pertanggungan perlindungan medis wajib diisi.",
      form.hasTravelMedicalSetting && rateValue(form.travelMedicalPercent) <= 0 && "Persentase nilai pertanggungan perlindungan medis harus lebih dari 0.",
      form.hasTravelMedicalSetting && form.travelMedicalPercent && rateValue(form.travelMedicalPercent) > 100 && "Persentase nilai pertanggungan perlindungan medis tidak boleh lebih dari 100.",
      form.hasTravelMedicalSetting && form.travelMedicalRate && rateValue(form.travelMedicalRate) <= 0 && "Tarif nilai pertanggungan perlindungan medis harus lebih dari 0.",
      !form.riskClass && "Kelas risiko wajib dipilih.",
      !form.riskExposure && "Sebaran risiko wajib dipilih.",
      !form.riskAppetite && "Risk appetite wajib dipilih.",
      !form.riskScoring && "Scoring wajib diisi.",
      !form.riskClassification && "Risk classification wajib dipilih.",
      form.hasDeductible && !form.deductible && "Risiko sendiri wajib diisi.",
      ...travelExtensionMessages,
    ].filter(Boolean) : isPackageProduct ? [
      !form.coverageType && "Jenis pertanggungan wajib dipilih.",
      !form.riskClass && "Kelas risiko wajib dipilih.",
      !form.riskExposure && "Sebaran risiko wajib dipilih.",
      !form.riskAppetite && "Risk appetite wajib dipilih.",
      !form.riskScoring && "Scoring wajib diisi.",
      !form.riskClassification && "Risk classification wajib dipilih.",
      form.hasDeductible && !form.deductible && "Risiko sendiri wajib diisi.",
    ].filter(Boolean) : [
      !form.coverageType && "Jenis asuransi wajib dipilih.",
      form.hasAgeLimit && !form.ageMin && "Usia minimum kepesertaan wajib diisi.",
      form.hasAgeLimit && !form.ageMax && "Usia maksimum kepesertaan wajib diisi.",
      form.hasAgeLimit && Number(form.ageMin || 0) > Number(form.ageMax || 0) && "Minimal usia tidak boleh melebihi maksimal.",
      form.hasAgeLimit && !form.ageLoadingMode && "Ketentuan usia di luar batas wajib dipilih.",
      form.hasAgeLimit && form.ageLoadingMode === "Dikenakan loading" && !form.ageLoadingPercent && "Loading usia (%) wajib diisi jika dikenakan loading.",
      form.hasAgeLimit && form.ageLoadingMode === "Dikenakan loading" && form.ageLoadingPercent && rateValue(form.ageLoadingPercent) <= 0 && "Loading usia (%) harus lebih dari 0.",
      form.hasAgeLimit && form.ageLoadingMode === "Dikenakan loading" && rateValue(form.ageLoadingPercent) > 100 && "Loading usia (%) tidak boleh lebih dari 100.",
      !form.currencyCode && "Mata uang wajib dipilih.",
      hasDeathBenefit && npAMode === NP_A_MODE_SETARA && !form.npAMin && "Nilai pertanggungan meninggal dunia (A) wajib diisi.",
      hasDeathBenefit && npAMode === NP_A_MODE_MINIMUM && !form.npAMin && "Nilai minimum pertanggungan meninggal dunia (A) wajib diisi.",
      hasDeathBenefit && npAMode === NP_A_MODE_MAKSIMUM && !form.npAMax && "Nilai maksimum pertanggungan meninggal dunia (A) wajib diisi.",
      hasDeathBenefit && npAMode === NP_A_MODE_RENTANG && !form.npAMin && "Nilai minimum pertanggungan meninggal dunia (A) wajib diisi.",
      hasDeathBenefit && npAMode === NP_A_MODE_RENTANG && !form.npAMax && "Nilai maksimum pertanggungan meninggal dunia (A) wajib diisi.",
      hasDeathBenefit && npAMode === NP_A_MODE_RENTANG && numberValue(form.npAMin) > numberValue(form.npAMax) && "Nilai minimum pertanggungan meninggal dunia (A) tidak boleh melebihi nilai maksimum.",
      form.hasNpBPercent && !form.npBPercent && "Persentase cacat tetap (B) terhadap A wajib diisi.",
      form.hasNpCPercent && !form.npCPercent && "Persentase biaya pengobatan (C) terhadap A wajib diisi.",
      ...lifeGuardAdditionalBenefits.flatMap((benefit) => {
        const prefix = `Manfaat tambahan ${benefit.label}`;
        const premiumMode = normalizeLifeGuardPremiumMode(benefit.premiumMode);
        const premiumSeparate = premiumMode === LIFE_GUARD_PREMIUM_MODE_SEPARATE;
        const items = [];
        if (!premiumMode) items.push(`${prefix}: Skema premi wajib dipilih.`);
        if (premiumSeparate && !benefit.rate) items.push(`${prefix}: Rate wajib diisi.`);
        if (premiumSeparate && benefit.rate && rateValue(benefit.rate) <= 0) items.push(`${prefix}: Rate harus lebih dari 0.`);
        if (premiumMode && !premiumSeparate && String(benefit.rate || "").trim() !== "0" && rateValue(benefit.rate) !== 0) items.push(`${prefix}: Rate harus 0 jika premi sudah termasuk dalam premi utama.`);
        if (premiumSeparate && !benefit.premium) items.push(`${prefix}: Premi wajib diisi.`);
        if (premiumSeparate && benefit.premium && numberValue(benefit.premium) <= 0) items.push(`${prefix}: Premi harus lebih dari 0.`);
        return items;
      }),
      isLifeGuardProduct && lifeGuardAdditionalBenefits.length === 0 && "Manfaat tambahan wajib dipilih.",
      !form.riskClass && "Kelas risiko wajib dipilih.",
      !form.riskExposure && "Sebaran risiko wajib dipilih.",
      !form.riskAppetite && "Risk appetite wajib dipilih.",
      !form.riskScoring && "Scoring wajib diisi.",
      !form.riskClassification && "Risk classification wajib dipilih.",
      !form.premiumBasis && "Dasar perhitungan premi wajib dipilih.",
      form.premiumBasis === "Premi nominal tetap" && !form.fixedPremium && "Premi nominal tetap wajib diisi.",
      form.premiumBasis === "Tarif premi dari nilai pertanggungan" && !form.baseRate && "Tarif premi wajib diisi.",
      form.premiumBasis === "Tarif premi dengan minimum premi" && !form.baseRate && "Tarif premi wajib diisi.",
      form.premiumBasis === "Tarif premi dengan minimum premi" && !form.fixedPremium && "Minimum premi wajib diisi.",
      form.hasDeductible && !form.deductible && "Risiko sendiri wajib diisi.",
    ].filter(Boolean),
    isTravelSafe ? [
      !form.wordingType && "Wording wajib dipilih.",
      form.hasAdditionalClauses && !hasAdditionalClauseContent && "Minimal satu klausul atau endorsemen wajib diisi.",
      form.hasAdditionalClauses && form.additionalClauseDescription && !form.additionalClauseTitle && "Judul klausul atau endorsemen wajib diisi.",
      form.hasSpecialTerms && !hasSpecialTermsContent && "Warranty, ketentuan khusus, atau catatan underwriting wajib diisi.",
    ].filter(Boolean) : [
      !form.wordingType && "Wording wajib dipilih.",
      !(form.clauses || []).length && "Minimal satu klausula wajib dipilih.",
      form.hasAdditionalClauses && !hasAdditionalClauseContent && "Minimal satu klausul atau endorsemen wajib diisi.",
      form.hasAdditionalClauses && form.additionalClauseDescription && !form.additionalClauseTitle && "Judul klausul atau endorsemen wajib diisi.",
      form.hasSpecialTerms && !hasSpecialTermsContent && "Warranty, ketentuan khusus, atau catatan underwriting wajib diisi.",
    ].filter(Boolean),
    [
      form.hasPolicyFeeSetting && !form.policyFee && "Biaya polis wajib diisi.",
      form.hasDiscountSetting && !form.discountPercent && "Diskon wajib diisi jika diskon dicentang.",
      form.hasCommissionSetting && !form.commissionPercent && "Komisi wajib diisi jika komisi dicentang.",
    ].filter(Boolean),
    [
      !hasUploadedDocuments && "Dokumen wajib diunggah.",
    ].filter(Boolean),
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

export function buildWorkflowActivityLogs({ form }) {
  return (form.workflowLogs || [])
    .map((item, index) => ({
      id: item.id || `log-${index}`,
      actor: String(item.actor || "").trim(),
      title: String(item.title || "").trim(),
      timestamp: String(item.timestamp || "").trim(),
      note: String(item.note || "").trim(),
      workflowStatus: String(item.workflowStatus || "").trim(),
    }))
    .filter((item) => item.actor || item.title || item.timestamp || item.note)
    .filter((item) => item.actor && (item.title || item.note));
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

