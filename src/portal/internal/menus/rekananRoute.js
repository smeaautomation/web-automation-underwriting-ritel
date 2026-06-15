const LEGACY_REKANAN_QUERY_KEYS = ["ap_config", "ap_config_id", "ap_renew_id", "ap_view"];
const REKANAN_BASE_PATH = "/dashboard/rekanan";

function cleanLegacyRekananParams(url) {
  LEGACY_REKANAN_QUERY_KEYS.forEach((key) => url.searchParams.delete(key));
  return url;
}

function decodePathPart(value) {
  try {
    return decodeURIComponent(value || "");
  } catch {
    return value || "";
  }
}

function encodePathPart(value) {
  return encodeURIComponent(String(value || "").trim());
}

export function readRekananConfigRouteFromUrl(urlInput) {
  const url = urlInput instanceof URL ? urlInput : new URL(urlInput, "http://localhost/");
  const pathParts = url.pathname.split("/").filter(Boolean).map(decodePathPart);
  const isRekananPath = pathParts[0] === "dashboard" && pathParts[1] === "rekanan";

  if (isRekananPath && pathParts[2]) {
    const slug = pathParts[2] || "";
    const rowId = pathParts[3] || "";
    const mode = pathParts[4] || "";
    return {
      slug,
      id: mode === "perpanjang" ? "" : rowId,
      renewId: mode === "perpanjang" ? rowId : "",
      view: mode === "detail" ? "detail" : "",
    };
  }

  return {
    slug: url.searchParams.get("ap_config") || "",
    id: url.searchParams.get("ap_config_id") || "",
    renewId: url.searchParams.get("ap_renew_id") || "",
    view: url.searchParams.get("ap_view") || "",
  };
}

export function canonicalRekananConfigUrlFromUrl(urlInput) {
  const url = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  const params = readRekananConfigRouteFromUrl(url);
  if (!params.slug) return null;
  const isRenewal = Boolean(params.renewId);
  return rekananConfigUrlFromUrl(url, {
    slug: params.slug,
    rowId: isRenewal ? params.renewId : params.id,
    renew: isRenewal,
    view: params.view,
  });
}

export function rekananConfigUrlFromUrl(urlInput, { slug, rowId = "", renew = false, view = "" }) {
  const url = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  cleanLegacyRekananParams(url);

  const pathParts = [REKANAN_BASE_PATH, encodePathPart(slug)];
  if (rowId) pathParts.push(encodePathPart(rowId));
  if (rowId && renew) pathParts.push("perpanjang");
  else if (rowId && view === "detail") pathParts.push("detail");

  url.pathname = pathParts.join("/");
  url.searchParams.set("journey", "internal-workspace");
  url.searchParams.delete("menu");
  return url;
}

export function rekananListUrlFromUrl(urlInput) {
  const url = urlInput instanceof URL ? new URL(urlInput.toString()) : new URL(urlInput, "http://localhost/");
  cleanLegacyRekananParams(url);
  url.pathname = "/dashboard";
  url.searchParams.set("journey", "internal-workspace");
  url.searchParams.set("menu", "add-partner");
  return url;
}
