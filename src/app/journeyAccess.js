import { SESSION_OPTIONS } from "./sessionConfig.js";

export const SESSION_ROLE_STORAGE_KEY = "underwriting-demo-session-role";

const PUBLIC_URL_SESSION_ROLES = new Set(["external", "partner", "guest"]);
const INTERNAL_ONLY_JOURNEYS = new Set([
  "review-internal",
  "internal-workspace",
  "property-internal",
  "property-all-risk-internal",
  "life-guard-internal",
  "trip-guard-internal",
  "edu-protect-internal",
  "travel-safe-internal",
  "motor-internal",
  "car-tlo-internal",
  "car-comp-internal",
]);
const PUBLIC_GUEST_JOURNEYS = new Set([
  "property-external",
  "property-all-risk-external",
  "motor-external",
  "car-tlo-external",
  "life-guard-external",
  "trip-guard-external",
  "edu-protect-external",
  "travel-safe-external",
  "self-care-portal",
  "self-care-lookup",
]);
const DISABLED_PUBLIC_JOURNEYS = new Set(["mobil-comp"]);
const REMOVED_JOURNEYS = new Set(["partner-config"]);
const SHARED_JOURNEY_QUERY_PARAMS = ["view", "viewer", "share", "referral", "sender", "customer", "offer", "step", "mode"];
const PATH_ROUTE_MAP = new Map([
  ["/dashboard", { journey: "internal-workspace", role: "internal" }],
  ["/internal/dashboard", { journey: "internal-workspace", role: "internal" }],
  ["/internal/review", { journey: "review-internal", role: "internal" }],
  ["/internal/properti/kebakaran", { journey: "property-internal", role: "internal" }],
  ["/internal/properti/all-risk", { journey: "property-all-risk-internal", role: "internal" }],
  ["/internal/kendaraan/motor", { journey: "motor-internal", role: "internal" }],
  ["/internal/kendaraan/mobil-tlo", { journey: "car-tlo-internal", role: "internal" }],
  ["/internal/kendaraan/mobil-comprehensive", { journey: "car-comp-internal", role: "internal" }],
  ["/internal/personal/life-guard", { journey: "life-guard-internal", role: "internal" }],
  ["/internal/personal/trip-guard", { journey: "trip-guard-internal", role: "internal" }],
  ["/internal/personal/edu-protect", { journey: "edu-protect-internal", role: "internal" }],
  ["/internal/perjalanan/travel-safe", { journey: "travel-safe-internal", role: "internal" }],
  ["/guest/personal/life-guard/tinjau-penawaran", { journey: "life-guard-external", role: "guest", view: "offer-indicative" }],
  ["/guest/personal/trip-guard/tinjau-penawaran", { journey: "trip-guard-external", role: "guest", view: "offer-indicative" }],
  ["/guest/personal/edu-protect/tinjau-penawaran", { journey: "edu-protect-external", role: "guest", view: "offer-indicative" }],
  ["/guest/perjalanan/travel-safe/tinjau-penawaran", { journey: "travel-safe-external", role: "guest", view: "offer-indicative" }],
  ["/guest/kendaraan/motor", { journey: "motor-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/motor/simulasi", { journey: "motor-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/motor/tinjau-penawaran", { journey: "motor-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/motor/data-lanjutan", { journey: "motor-external", role: "guest", step: 2 }],
  ["/guest/kendaraan/motor/pembayaran", { journey: "motor-external", role: "guest", step: 3 }],
  ["/guest/kendaraan/mobil-tlo", { journey: "car-tlo-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/mobil-tlo/simulasi", { journey: "car-tlo-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/mobil-tlo/tinjau-penawaran", { journey: "car-tlo-external", role: "guest", step: 1 }],
  ["/guest/kendaraan/mobil-tlo/data-lanjutan", { journey: "car-tlo-external", role: "guest", step: 2 }],
  ["/guest/kendaraan/mobil-tlo/pembayaran", { journey: "car-tlo-external", role: "guest", step: 3 }],
  ["/guest/properti/kebakaran", { journey: "property-external", role: "guest" }],
  ["/guest/properti/kebakaran/simulasi", { journey: "property-external", role: "guest" }],
  ["/guest/properti/kebakaran/tinjau-penawaran", { journey: "property-external", role: "guest", view: "offer-indicative", viewer: "customer" }],
  ["/guest/properti/kebakaran/data-lanjutan", { journey: "property-external", role: "guest", view: "external-underwriting", viewer: "customer" }],
  ["/guest/properti/kebakaran/pembayaran", { journey: "property-external", role: "guest", view: "payment", viewer: "customer" }],
  ["/guest/properti/all-risk", { journey: "property-all-risk-external", role: "guest" }],
  ["/guest/properti/all-risk/simulasi", { journey: "property-all-risk-external", role: "guest" }],
  ["/guest/properti/all-risk/tinjau-penawaran", { journey: "property-all-risk-external", role: "guest", view: "offer-indicative", viewer: "customer" }],
  ["/guest/properti/all-risk/data-lanjutan", { journey: "property-all-risk-external", role: "guest", view: "external-underwriting", viewer: "customer" }],
  ["/guest/properti/all-risk/pembayaran", { journey: "property-all-risk-external", role: "guest", view: "payment", viewer: "customer" }],
  ["/customer/polis", { journey: "self-care-portal", role: "external" }],
]);

function normalizePathname(value) {
  const normalized = String(value || "/").replace(/\/+$/g, "").toLowerCase();
  return normalized || "/";
}

export function resolvePathRouteFromUrl(urlInput) {
  const url = urlInput instanceof URL ? urlInput : new URL(urlInput || "http://localhost/");
  return PATH_ROUTE_MAP.get(normalizePathname(url.pathname)) || null;
}

function applyPathRouteToUrl(url, pathRoute) {
  if (!pathRoute) return url;
  const nextUrl = new URL(url.toString());
  if (pathRoute.journey && !nextUrl.searchParams.get("journey")) nextUrl.searchParams.set("journey", pathRoute.journey);
  if (pathRoute.role && !nextUrl.searchParams.get("role")) nextUrl.searchParams.set("role", pathRoute.role);
  if (pathRoute.step !== undefined && !nextUrl.searchParams.get("step")) nextUrl.searchParams.set("step", String(pathRoute.step));
  if (pathRoute.mode && !nextUrl.searchParams.get("mode")) nextUrl.searchParams.set("mode", pathRoute.mode);
  if (pathRoute.view && !nextUrl.searchParams.get("view")) nextUrl.searchParams.set("view", pathRoute.view);
  if (pathRoute.viewer && !nextUrl.searchParams.get("viewer")) nextUrl.searchParams.set("viewer", pathRoute.viewer);
  return nextUrl;
}

function isValidSessionRole(value) {
  return SESSION_OPTIONS.some((item) => item.key === value);
}

function readStoredSessionRole() {
  if (typeof window === "undefined") return null;
  const storedRole = window.sessionStorage.getItem(SESSION_ROLE_STORAGE_KEY);
  return isValidSessionRole(storedRole) ? storedRole : null;
}

export function resolveUrlSessionRole(value) {
  return PUBLIC_URL_SESSION_ROLES.has(value) ? value : null;
}

function decodeUrlShareToken(value) {
  if (!value) return null;
  try {
    const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/");
    const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
    const binary = atob(normalized + padding);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function inferJourneyFromShareData(shareData) {
  if (shareData?.flowType === "carComp") return "mobil-comp";
  if (shareData?.flowType === "carTlo") return "car-tlo-external";
  if (shareData?.flowType === "motor") return "motor-external";
  return "";
}

export function hasMatchingShareContext(journey) {
  if (typeof window === "undefined" || !journey) return false;
  const params = new URLSearchParams(window.location.search);
  const shareJourney = inferJourneyFromShareData(decodeUrlShareToken(params.get("share") || ""));
  return Boolean(shareJourney && shareJourney === journey);
}

function inferSessionRoleFromJourney(journey) {
  if (!journey) return "guest";
  if (INTERNAL_ONLY_JOURNEYS.has(journey)) return "internal";
  if (PUBLIC_GUEST_JOURNEYS.has(journey)) return "guest";
  return "guest";
}

export function sanitizeJourneyForRole(journey, sessionRole, options = {}) {
  if (!journey) return "";
  if (REMOVED_JOURNEYS.has(journey)) return "";
  if (DISABLED_PUBLIC_JOURNEYS.has(journey) && !options.allowSharedOfferJourney) return "";
  if (INTERNAL_ONLY_JOURNEYS.has(journey) && sessionRole !== "internal") return "";
  if (journey === "self-care-portal" && sessionRole === "guest") return "self-care-lookup";
  return journey;
}

export function resolveInitialNavigationState() {
  if (typeof window === "undefined") {
    return { activeJourney: "", sessionRole: "guest" };
  }

  const currentUrl = new URL(window.location.href);
  const pathRoute = resolvePathRouteFromUrl(currentUrl);
  const normalizedUrl = applyPathRouteToUrl(currentUrl, pathRoute);
  if (normalizedUrl.toString() !== currentUrl.toString()) {
    window.history.replaceState({}, "", `${normalizedUrl.pathname}${normalizedUrl.search}${normalizedUrl.hash}`);
  }
  const params = new URLSearchParams(normalizedUrl.search);
  const shareJourney = inferJourneyFromShareData(decodeUrlShareToken(params.get("share") || ""));
  const propertyOfferViews = new Set(["offer-indicative", "offer-final", "external-underwriting", "payment"]);
  const propertyOfferJourney =
    propertyOfferViews.has(params.get("view") || "") && normalizedUrl.pathname.includes("/guest/property")
      ? "property-external"
      : "";
  const requestedJourney = params.get("journey") || shareJourney || propertyOfferJourney || pathRoute?.journey || "";
  const allowSharedOfferJourney = Boolean(shareJourney && requestedJourney === shareJourney);
  const requestedJourneyRole = requestedJourney ? inferSessionRoleFromJourney(requestedJourney) : null;
  const sessionRole =
    pathRoute?.role
    || resolveUrlSessionRole(params.get("role"))
    || requestedJourneyRole
    || readStoredSessionRole()
    || "guest";

  return {
    activeJourney: sanitizeJourneyForRole(requestedJourney, sessionRole, { allowSharedOfferJourney }),
    sessionRole,
  };
}

export function isExternalUrl(value) {
  return typeof value === "string" && /^https?:\/\//.test(value);
}

export function clearSharedJourneyParamsFromUrl(urlInput) {
  const url = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  SHARED_JOURNEY_QUERY_PARAMS.forEach((key) => {
    url.searchParams.delete(key);
  });
  return url;
}

export function normalizeJourneyEntryUrlFromUrl(urlInput, targetJourney) {
  const url = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  if (targetJourney === "internal-workspace") {
    url.pathname = "/dashboard";
    url.searchParams.delete("menu");
  }
  return url;
}

export function normalizeJourneyEntryUrl(targetJourney) {
  if (typeof window === "undefined") return;
  const url = normalizeJourneyEntryUrlFromUrl(window.location.href, targetJourney);
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

export function clearSharedJourneyParams() {
  if (typeof window === "undefined") return;
  const url = clearSharedJourneyParamsFromUrl(window.location.href);
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

export function resolveRoleLabel(sessionRole) {
  if (sessionRole === "internal") return "Internal";
  if (sessionRole === "external") return "Eksternal";
  if (sessionRole === "partner") return "Partner";
  return "Tanpa Login";
}
