const PARTNER_STUDIO_CONFIGS = {
  "life-guard": {
    configId: "cfg-momo-705",
    family: "group-pa",
    initialRole: "Maker",
  },
  "trip-guard": {
    configId: "cfg-spn-health",
    family: "health-group",
    initialRole: "Checker",
  },
  "edu-protect": {
    configId: "cfg-edu-protect",
    family: "edu-group",
    initialRole: "Maker",
  },
  "travel-safe": {
    configId: "cfg-momo-travel",
    family: "travel-group",
    initialRole: "Maker",
  },
};

export function getPartnerStudioConfig(productSlug) {
  return PARTNER_STUDIO_CONFIGS[productSlug] || PARTNER_STUDIO_CONFIGS["life-guard"];
}

export function shouldUsePartnerStudio(productSlug) {
  return Boolean(PARTNER_STUDIO_CONFIGS[productSlug]);
}
