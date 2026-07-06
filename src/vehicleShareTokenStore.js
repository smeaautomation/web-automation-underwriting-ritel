const VEHICLE_SHARE_TOKEN_PREFIX = "vso_";
const VEHICLE_SHARE_STORAGE_PREFIX = "vehicle-share-token:";
const memoryVehicleShareStore = new Map();

function stableStringify(value) {
  if (value === undefined) return "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function encodeLegacySharePayload(payload) {
  if (!payload) return "";
  try {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  } catch {
    return "";
  }
}

function decodeLegacySharePayload(value) {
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

function storageKeyForToken(token) {
  return `${VEHICLE_SHARE_STORAGE_PREFIX}${token}`;
}

export function createVehicleShareToken(payload) {
  if (!payload) return "";
  const serialized = stableStringify(payload);
  const token = `${VEHICLE_SHARE_TOKEN_PREFIX}${hashString(serialized)}_${serialized.length.toString(36)}`;
  memoryVehicleShareStore.set(token, payload);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(storageKeyForToken(token), serialized);
    } catch {
      // Local storage may be unavailable in privacy modes; memory keeps same-session preview working.
    }
  }
  return token;
}

export function readVehicleSharePayload(token) {
  if (!token) return null;
  if (!String(token).startsWith(VEHICLE_SHARE_TOKEN_PREFIX)) {
    return decodeLegacySharePayload(token);
  }
  if (memoryVehicleShareStore.has(token)) return memoryVehicleShareStore.get(token);
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(storageKeyForToken(token));
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function createLegacyVehicleShareToken(payload) {
  return encodeLegacySharePayload(payload);
}
