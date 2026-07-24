import { ClipboardCheck, CreditCard, FileCheck2, FilePlus2, FileSearch, Gauge, ListTodo, Settings, User } from "lucide-react";

export const STAFF_NAV_ITEMS = [
  { key: "dashboard", slug: "dashboard", label: "Dasbor", icon: Gauge },
  { key: "tasklist", slug: "tasklist", label: "Tugas", icon: ListTodo },
  { key: "buat-penawaran", slug: "buat-penawaran", label: "Penawaran", icon: FilePlus2 },
  { key: "add-partner", slug: "add-partner", label: "Rekanan", icon: User },
  { key: "promotion", slug: "promotion", label: "Promosi", icon: CreditCard },
  { key: "epolicy", slug: "epolicy", label: "Otorisasi Polis", icon: ClipboardCheck },
  { key: "transaksi-polis", slug: "transaksi-polis", label: "Polis", icon: FileCheck2 },
  { key: "riwayat-klaim", slug: "riwayat-klaim", label: "Klaim", icon: FileSearch },
  { key: "add-user", slug: "add-user", label: "Add User", icon: User },
  { key: "master-data", slug: "master-data", label: "Master Data", icon: Settings },
  { key: "settings", slug: "setelan", label: "Setelan", icon: Settings },
];

const PORTAL_MENU_KEYS = STAFF_NAV_ITEMS.map((item) => item.key);
const PORTAL_MENU_SLUGS = STAFF_NAV_ITEMS.reduce((map, item) => ({ ...map, [item.key]: item.slug }), {});
const STAFF_WORKSPACE_BASE_PATH = "/dashboard";

export function normalizeStaffRole(value) {
  const role = String(value || "Maker").trim().toLowerCase();
  if (role === "checker") return "Checker";
  if (role === "approver") return "Approver";
  return "Maker";
}

export function roleOptionsForStaffRole(assignedRole) {
  const role = normalizeStaffRole(assignedRole);
  if (role === "Checker" || role === "Approver") return [role, "Maker"];
  return ["Maker"];
}

export function canAccessStaffMenu(staffRole, menuKey) {
  const role = normalizeStaffRole(staffRole);
  if (menuKey === "buat-penawaran") return role === "Maker";
  if (menuKey === "epolicy") return role === "Checker" || role === "Approver";
  if (menuKey === "master-data" || menuKey === "settings" || menuKey === "add-user") return role !== "Maker";
  return true;
}

export function getAvailableStaffNavItems(staffRole) {
  return STAFF_NAV_ITEMS.filter((item) => canAccessStaffMenu(staffRole, item.key));
}

function isRekananConfigPath(url) {
  const pathParts = url.pathname.split("/").filter(Boolean);
  return pathParts[0] === "dashboard" && pathParts[1] === "rekanan";
}

export function normalizePortalMenu(value, fallback = "dashboard") {
  if (PORTAL_MENU_KEYS.includes(value)) return value;
  return Object.entries(PORTAL_MENU_SLUGS).find(([, slug]) => slug === value)?.[0] || fallback;
}

function portalMenuSlug(menu) {
  return PORTAL_MENU_SLUGS[normalizePortalMenu(menu)];
}

export function readPortalMenuFromUrl(urlInput, defaultTab) {
  const url = urlInput instanceof URL ? urlInput : new URL(urlInput, "http://localhost/");
  if (isRekananConfigPath(url)) return "add-partner";
  const pathSlug = url.pathname.split("/").filter(Boolean).pop();
  const menuParam = url.searchParams.get("menu");
  const journey = url.searchParams.get("journey");
  const pathMenu = journey === "internal-workspace" ? "" : pathSlug;
  return normalizePortalMenu(menuParam || pathMenu || defaultTab);
}

export function portalMenuUrlFromUrl(urlInput, menu) {
  const nextUrl = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  const normalizedMenu = normalizePortalMenu(menu);
  const preserveRekananPath = normalizedMenu === "add-partner" && isRekananConfigPath(nextUrl);
  if (!preserveRekananPath) {
    nextUrl.pathname = STAFF_WORKSPACE_BASE_PATH;
  }
  if (normalizedMenu === "dashboard" || preserveRekananPath) nextUrl.searchParams.delete("menu");
  else nextUrl.searchParams.set("menu", normalizedMenu);
  return nextUrl;
}

export function readPortalMenu(defaultTab) {
  if (typeof window === "undefined") return normalizePortalMenu(defaultTab);
  return readPortalMenuFromUrl(window.location.href, defaultTab);
}

export function writePortalMenu(menu) {
  if (typeof window === "undefined") return;
  const nextUrl = portalMenuUrlFromUrl(window.location.href, portalMenuSlug(menu));
  window.history.pushState({}, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
}

export function replacePortalMenu(menu) {
  if (typeof window === "undefined") return;
  const nextUrl = portalMenuUrlFromUrl(window.location.href, portalMenuSlug(menu));
  window.history.replaceState({}, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
}
