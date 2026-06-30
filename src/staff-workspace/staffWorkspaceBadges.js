import { claimStatusGroup, taskStatusGroup, taskVisibleForRole, transactionStatusGroup } from "../portal/internal/internalListSemantics.js";

const TASK_BADGE_ROWS = [
  { owner: "Maker", impact: "Blok Pembayaran", status: "Butuh Review" },
  { owner: "Checker", impact: "Underwriter Approval", status: "Underwriter Approval" },
  { owner: "Maker", impact: "Blok Pembayaran", status: "Butuh Review" },
  { owner: "Maker", impact: "Blok Pembayaran", status: "Butuh Review" },
  { owner: "Checker", impact: "Underwriter Approval", status: "Underwriter Approval" },
  { owner: "Maker", impact: "Bisa Dilanjutkan", status: "Bisa Dilanjutkan" },
  { owner: "Maker", impact: "Selesai", status: "Berakhir" },
  { owner: "Maker", impact: "Butuh Review", status: "Butuh Review" },
  { owner: "Approver", impact: "Underwriter Approval", status: "Underwriter Approval" },
  { owner: "Approver", impact: "Underwriter Approval", status: "Underwriter Approval" },
];

const POLICY_BADGE_ROWS = [
  { policyStatus: "Aktif" },
  { policyStatus: "Aktif" },
  { policyStatus: "Belum Terbit" },
  { policyStatus: "Aktif" },
  { policyStatus: "Aktif" },
  { policyStatus: "Aktif" },
  { policyStatus: "Non Aktif" },
  { policyStatus: "Aktif" },
  { policyStatus: "Belum Terbit" },
  { policyStatus: "Aktif" },
  { policyStatus: "Aktif" },
  { policyStatus: "Batal" },
];

const CLAIM_BADGE_ROWS = [
  { branch: "RO Jakarta", status: "Settle", stage: "Dibayar", sla: "Selesai" },
  { branch: "RO Bandung", status: "Outstanding", stage: "Survey Risiko", sla: "2 hari" },
  { branch: "RO Bekasi", status: "Outstanding", stage: "Verifikasi Dokumen", sla: "Hari ini" },
  { branch: "RO Jakarta", status: "Outstanding", stage: "Analisa Kerugian", sla: "1 hari" },
  { branch: "RO Jakarta", status: "Outstanding", stage: "Verifikasi Dokumen", sla: "Hari ini" },
  { branch: "Digital Channel", status: "Settle", stage: "Dibayar", sla: "Selesai" },
  { branch: "RO Yogyakarta", status: "Outstanding", stage: "Review Benefit", sla: "3 hari" },
  { branch: "RO Jakarta", status: "Settle", stage: "Dibayar", sla: "Selesai" },
  { branch: "RO Padang", status: "Outstanding", stage: "Survey Risiko", sla: "2 hari" },
  { branch: "Head Office - Graha Jasindo", status: "Settle", stage: "Dibayar", sla: "Selesai" },
  { branch: "RO Surabaya", status: "Outstanding", stage: "Menunggu Approval", sla: "Hari ini" },
];

export function tasklistActionCount(staffRole = "Maker") {
  const roleKey = String(staffRole || "maker").toLowerCase();
  return TASK_BADGE_ROWS
    .filter((row) => taskVisibleForRole(row, roleKey))
    .filter((row) => taskStatusGroup(row) === "action").length;
}

export function policyActionCount() {
  return POLICY_BADGE_ROWS.filter((row) => transactionStatusGroup(row) === "action").length;
}

export function claimActionCount(staffRole = "Maker", branch = "RO Jakarta") {
  const canSeeAllBranches = ["checker", "approver"].includes(String(staffRole).trim().toLowerCase());
  const scopedRows = canSeeAllBranches ? CLAIM_BADGE_ROWS : CLAIM_BADGE_ROWS.filter((row) => row.branch === branch);
  return scopedRows.filter((row) => claimStatusGroup(row) === "action").length;
}

export function buildStaffActionBadges({ tasklist = 0, policies = 0, claims = 0 } = {}) {
  return {
    tasklist,
    "transaksi-polis": policies,
    "riwayat-klaim": claims,
  };
}

export function withActionBadges(navItems, badges) {
  return navItems.map((item) => {
    const badge = badges[item.key] || 0;
    if (!badge) {
      const { badge: _removedBadge, ...rest } = item;
      return rest;
    }
    return { ...item, badge };
  });
}
