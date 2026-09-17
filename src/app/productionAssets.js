export const PRODUCTION_ASSETS = {
  danantara: "/production-assets/danantara.57629308.png",
  jasindoWhite: "/production-assets/jasindo-white-all.814f5299.png",
  jasindoPositive: "/production-assets/Jasindo_Positive-2.adb9525c.png",
  homeHero: "/production-assets/home-hero-family.png",
  loginHero: "/production-assets/login-hero-custom-jul15-1725.png",
  iso: "/production-assets/iso-jasindo.0f9f4aa7.png",
  mari: "/production-assets/logo-mari-berasuransi.803b8b56.png",
  lifeGuard: "/production-assets/life-guard.dbed72c2.webp",
  tripGuard: "/production-assets/trip-guard.21c88137.webp",
  eduProtect: "/production-assets/edu-protect.36fb7eb9.webp",
  travelSafe: "/production-assets/travel-safe.fcb1349a.webp",
  propertySafe: "/production-assets/kebakaran.be307c51.webp",
  propertyAllRisk: "/production-assets/property-all-risk.eae3ed74.webp",
  motorTlo: "/production-assets/motor-tlo.f2939ad0.webp",
  carTlo: "/production-assets/mobil-tlo.d2369095.webp",
  carComprehensive: "/production-assets/mobil-komprehensif.83700204.webp",
  cargoTransport: "/production-assets/cargo-pengangkutan.webp",
};

const PERSONAL_PRODUCT_IMAGE_BY_TITLE = {
  "Life Guard": PRODUCTION_ASSETS.lifeGuard,
  "Trip Guard": PRODUCTION_ASSETS.tripGuard,
  "Edu Protect": PRODUCTION_ASSETS.eduProtect,
  "Travel Safe": PRODUCTION_ASSETS.travelSafe,
};

export function productionImageFor(item) {
  if (PERSONAL_PRODUCT_IMAGE_BY_TITLE[item.title]) return PERSONAL_PRODUCT_IMAGE_BY_TITLE[item.title];
  if (item.key === "property" || item.key === "property-external" || item.key === "property-internal") return PRODUCTION_ASSETS.propertySafe;
  if (item.key === "property-all-risk" || item.key === "property-all-risk-external" || item.key === "property-all-risk-internal") return PRODUCTION_ASSETS.propertyAllRisk;
  if (item.key === "motor-tlo" || item.key === "motor-external" || item.key === "motor-internal") return PRODUCTION_ASSETS.motorTlo;
  if (item.key === "mobil-tlo" || item.key === "car-tlo-external" || item.key === "car-tlo-internal") return PRODUCTION_ASSETS.carTlo;
  if (item.key === "mobil-comp" || item.key === "car-comp-internal") return PRODUCTION_ASSETS.carComprehensive;
  if (item.key === "cargo-single-internal") return PRODUCTION_ASSETS.cargoTransport;
  return item.image;
}
