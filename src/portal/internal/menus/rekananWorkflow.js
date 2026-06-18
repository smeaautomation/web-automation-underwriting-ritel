export function workflowStatusFromListStatus(status) {
  if (status === "Aktif") return "Active";
  if (status === "Checker") return "Checker";
  if (status === "Approver") return "Approval";
  if (status === "Review") return "Checker";
  return "Draft";
}

export function listStatusFromWorkflowStatus(status) {
  if (status === "Active") return "Aktif";
  if (status === "Checker") return "Checker";
  if (status === "Approval") return "Approver";
  return "Draf";
}

export function defaultRoleForWorkflowStatus(status) {
  if (status === "Checker") return "Checker";
  if (status === "Approval" || status === "Active") return "Approver";
  return "Maker";
}

export function nextWorkflowStatus(role, status) {
  if (role === "Maker" && status === "Draft") return "Checker";
  if (role === "Checker" && status === "Checker") return "Approval";
  if (role === "Approver" && status === "Approval") return "Active";
  return "";
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function buildSubmittedRekananRow({ form, productTitle, productCategory = "Personal", nextStatus, existingRow = null }) {
  const partnerCode = form?.partnerCode || existingRow?.partnerCode || "RKN";
  const product = productTitle || form?.product || existingRow?.product || "Life Guard";
  const policyNo = form?.policyNo || form?.pksNo || existingRow?.policyNo || "-";
  const pksNo = form?.pksNo || form?.policyNo || existingRow?.pksNo || "-";
  const id = existingRow?.id || `rkn-${slugify(partnerCode)}-${slugify(product)}-${Date.now().toString(36)}`;
  const resolvedCategory =
    productCategory === "Kendaraan"
      ? (String(product).includes("Motor") ? "Motor" : "Mobil")
      : productCategory;

  return {
    ...existingRow,
    id,
    partnerName: form?.partnerName || existingRow?.partnerName || "Rekanan Baru",
    partnerCode,
    product,
    category: existingRow?.category || resolvedCategory,
    policyNo,
    pksNo,
    channel: form?.channel || existingRow?.channel || "Partner Portal",
    status: listStatusFromWorkflowStatus(nextStatus),
    workflowStatus: nextStatus,
    period: form?.period || existingRow?.period || "-",
    updatedAt: "Hari ini",
    pic: form?.picEmail || existingRow?.pic || "-",
    formData: {
      ...existingRow?.formData,
      ...form,
      product,
      policyNo,
      pksNo,
    },
  };
}
