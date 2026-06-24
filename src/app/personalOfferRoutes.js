export const PERSONAL_OFFER_ROUTES = {
  "life-guard-external": {
    path: "/guest/personal/life-guard/tinjau-penawaran",
    family: "Kecelakaan Diri",
    title: "Life Guard",
    productName: "Asuransi Kecelakaan Diri - Life Guard",
    summary: "Perlindungan kecelakaan diri untuk peserta yang tercantum dalam penawaran.",
  },
  "trip-guard-external": {
    path: "/guest/personal/trip-guard/tinjau-penawaran",
    family: "Kecelakaan Diri",
    title: "Trip Guard",
    productName: "Asuransi Kecelakaan Diri - Trip Guard",
    summary: "Perlindungan kecelakaan diri untuk perjalanan atau aktivitas sesuai paket yang dipilih.",
  },
  "edu-protect-external": {
    path: "/guest/personal/edu-protect/tinjau-penawaran",
    family: "Kecelakaan Diri",
    title: "Edu Protect",
    productName: "Asuransi Kecelakaan Diri - Edu Protect",
    summary: "Perlindungan kecelakaan diri untuk kebutuhan pendidikan peserta sesuai penawaran.",
  },
  "travel-safe-external": {
    path: "/guest/perjalanan/travel-safe/tinjau-penawaran",
    family: "Perjalanan",
    title: "Travel Safe",
    productName: "Asuransi Perjalanan - Travel Safe",
    summary: "Perlindungan perjalanan untuk peserta dan periode perjalanan sesuai penawaran.",
  },
};

export function buildPersonalOfferUrl(journeyKey, params = {}) {
  const route = PERSONAL_OFFER_ROUTES[journeyKey];
  const origin = typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const url = new URL(route?.path || "/", origin);
  url.searchParams.set("journey", journeyKey);
  url.searchParams.set("role", "guest");
  url.searchParams.set("view", params.view || "offer-indicative");
  if (params.recipientName) url.searchParams.set("customer", params.recipientName);
  return url.toString();
}
