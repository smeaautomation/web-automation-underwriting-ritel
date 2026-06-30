export const INTERNAL_ROLE_OPTIONS = [
  { key: "maker", label: "Maker" },
  { key: "checker", label: "Checker" },
  { key: "approver", label: "Approver" },
];

export function normalizeInternalRole(staffRole) {
  const normalized = String(staffRole || "").trim().toLowerCase();
  if (normalized === "checker") return "checker";
  if (normalized === "approver") return "approver";
  return "maker";
}

export function internalRoleLabel(roleKey) {
  return INTERNAL_ROLE_OPTIONS.find((item) => item.key === roleKey)?.label || "Maker";
}

export function simulateInternalMenu(menuKey, roleView = "maker") {
  if (typeof window === "undefined") return;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("simulasi", menuKey || "internal-menu");
  nextUrl.searchParams.set("role_view", roleView);
  window.history.pushState({}, "", nextUrl);
}
