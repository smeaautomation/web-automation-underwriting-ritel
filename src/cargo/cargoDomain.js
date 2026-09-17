export const CARGO_LIMIT = 10_000_000_000;
export const STAMP_DUTY = 10_000;
export const DEDUCTIBLE_TEXT = "1% dari nilai klaim, setiap kejadian";

export const CARGO_TYPES = [
  "COAL",
  "VEHICLE",
  "CONSTRUCTION MATERIAL",
  "HEAVY EQUIPMENT",
  "PALM OIL",
  "PRODUCT OIL",
  "BATU SPLIT / PASIR SILIKA / PASIR / TIN",
  "CONSUMER GOODS",
  "METAL",
  "LIQUID CARGO DIRTY OIL / ASPHALT",
  "LIQUID CARGO CHEMICAL",
  "AGRICULTURE PRODUCT",
  "ELECTRICAL EQUIPMENT",
  "MACHINERY",
  "TEXTILE RAW MATERIAL",
  "TEXTILE GARMENT",
];

export const RISK_TYPES = [
  { value: "102", label: "Darat (COB 102)" },
  { value: "105", label: "Antarpulau (COB 105)" },
  { value: "106", label: "Ekspor / Impor (COB 106)" },
];

export const CUSTOMER_SUGGESTIONS = [
  { cif: "CIF-00198271", name: "PT Nusantara Logistik Utama", type: "Badan Usaha", phone: "021 5098 2210", email: "insurance@nusantaralogistik.co.id", npwp: "01.982.710.2-041.000" },
  { cif: "CIF-00431052", name: "PT Sentra Pangan Indonesia", type: "Badan Usaha", phone: "021 5567 1902", email: "finance@sentrapangan.co.id", npwp: "04.310.520.7-036.000" },
  { cif: "CIF-00087419", name: "CV Karya Mesin Mandiri", type: "Badan Usaha", phone: "022 8731 4092", email: "admin@karyamesin.co.id", npwp: "00.874.190.3-423.000" },
  { cif: "CIF-00014408", name: "Andi Pratama", type: "Perorangan", phone: "0812 8819 1440", email: "andi.pratama@example.com", npwp: "" },
];

const COMPACT_SEA_TYPES = new Set([
  "CONSUMER GOODS",
  "AGRICULTURE PRODUCT",
  "ELECTRICAL EQUIPMENT",
  "MACHINERY",
  "TEXTILE RAW MATERIAL",
  "TEXTILE GARMENT",
]);

const LAND_SPECIAL_TYPES = new Set(["CONSTRUCTION MATERIAL", "CONSUMER GOODS"]);

export function riskOptionsFor(cargoType) {
  return cargoType === "COAL" ? RISK_TYPES.filter((item) => item.value !== "102") : RISK_TYPES;
}

export function conveyanceOptionsFor(riskType, cargoType) {
  if (riskType === "102") {
    if (["PALM OIL", "PRODUCT OIL", "LIQUID CARGO DIRTY OIL / ASPHALT", "LIQUID CARGO CHEMICAL"].includes(cargoType)) {
      return ["Truck Tangki"];
    }
    return ["Truck", "Truck Box"];
  }

  if (cargoType === "COAL") return ["Bulk Carrier", "Tug & Barge - Classed", "Tug & Barge - Non Classed"];
  if (["PALM OIL", "PRODUCT OIL", "LIQUID CARGO DIRTY OIL / ASPHALT", "LIQUID CARGO CHEMICAL"].includes(cargoType)) {
    return ["Tanker", "SPOB", "LCT"];
  }
  if (cargoType === "VEHICLE") return ["RORO Ferry", "Vehicle Carrier", "General Cargo", "Tug & Barge - Classed"];
  return ["Container Ship", "General Cargo", "Tug & Barge - Classed", "LCT"];
}

export function packingOptionsFor(riskType, cargoType) {
  if (cargoType === "COAL") return ["Bulk"];
  if (["PALM OIL", "PRODUCT OIL", "LIQUID CARGO DIRTY OIL / ASPHALT", "LIQUID CARGO CHEMICAL"].includes(cargoType)) return ["Bulk"];
  if (riskType === "102") return ["Containerized", "Non Containerized"];
  return ["Containerized", "Non Containerized", "Bulk"];
}

export function conditionOptionsFor(riskType, cargoType) {
  if (cargoType === "COAL") return ["Institute Coal Clause 1/10/82"];
  if (riskType === "102") {
    return ["Land and Air Transit Cover B / ICC A 1/1/09", "Land and Air Transit Cover A / ICC C 1/1/09"];
  }
  return ["ICC A 1/1/09", "ICC B 1/1/09", "ICC C 1/1/09"];
}

export function maximumConveyanceAge(conveyance) {
  if (conveyance.includes("Non Classed")) return 15;
  if (conveyance === "LCT") return 20;
  if (conveyance.includes("Tug & Barge")) return 30;
  if (["Truck", "Truck Box", "Truck Tangki"].includes(conveyance)) return 35;
  return 35;
}

export function calculateRate({ cargoType, riskType, packing, condition, conveyance }) {
  if (cargoType === "COAL") {
    if (conveyance === "Bulk Carrier") return 0.00075;
    if (conveyance.includes("Non Classed")) return 0.0015;
    return 0.001;
  }

  if (riskType === "102") {
    const broadCover = condition.includes("Cover B");
    if (cargoType === "VEHICLE") return packing === "Containerized" ? (broadCover ? 0.0009 : 0.00075) : (broadCover ? 0.001 : 0.00085);
    if (LAND_SPECIAL_TYPES.has(cargoType)) return packing === "Containerized" ? (broadCover ? 0.001 : 0.00075) : (broadCover ? 0.0015 : 0.001);
    return broadCover ? 0.0015 : 0.001;
  }

  if (conveyance.includes("Non Classed")) return 0.0015;
  const cover = condition.includes("ICC A") ? "A" : condition.includes("ICC B") ? "B" : "C";
  if (COMPACT_SEA_TYPES.has(cargoType) && packing === "Containerized") {
    return { A: 0.001, B: 0.00085, C: 0.00075 }[cover];
  }
  return { A: 0.0015, B: 0.00125, C: 0.001 }[cover];
}

export function calculateQuote(input) {
  const tsi = Number(input.tsi || 0);
  const rate = calculateRate(input);
  const basePremium = Math.max(input.cargoType === "VEHICLE" ? 100_000 : 0, Math.round(tsi * rate));
  return { rate, basePremium, stampDuty: STAMP_DUTY, totalPremium: basePremium + STAMP_DUTY };
}

export function validateQuoteInput(input) {
  const errors = {};
  if (!input.customer?.name) errors.customer = "Pilih tertanggung atau masukkan tertanggung baru.";
  if (input.customer?.name && !input.customer?.type) errors.customerType = "Pilih tipe nasabah.";
  if (input.customer?.name && !input.customer?.phone?.trim()) errors.customerPhone = "Isi nomor handphone tertanggung.";
  if (input.customer?.name && !/^\S+@\S+\.\S+$/.test(input.customer?.email || "")) errors.customerEmail = "Isi alamat email yang valid.";
  if (!input.cargoType) errors.cargoType = "Pilih jenis barang.";
  if (!input.riskType) errors.riskType = "Pilih jenis perjalanan.";
  if (!input.origin?.trim()) errors.origin = "Isi kota atau pelabuhan asal.";
  if (!input.destination?.trim()) errors.destination = "Isi kota atau pelabuhan tujuan.";
  if (!input.tsi || Number(input.tsi) <= 0) errors.tsi = "Isi nilai barang yang dipertanggungkan.";
  else if (Number(input.tsi) > CARGO_LIMIT) errors.tsi = "Nilai pertanggungan maksimal Rp10 miliar.";
  if (!input.conveyance) errors.conveyance = "Pilih alat angkut.";
  if (!input.packing) errors.packing = "Pilih jenis pengemasan.";
  if (!input.condition) errors.condition = "Pilih kondisi pertanggungan.";
  if (!input.conveyanceAge || Number(input.conveyanceAge) < 0) errors.conveyanceAge = "Isi usia alat angkut.";
  else if (Number(input.conveyanceAge) > maximumConveyanceAge(input.conveyance)) {
    errors.conveyanceAge = `Usia maksimum untuk alat angkut ini ${maximumConveyanceAge(input.conveyance)} tahun.`;
  }
  return errors;
}

export function validateIssuance(input) {
  const errors = {};
  if (!input.departureDate) errors.departureDate = "Pilih tanggal mulai pengiriman.";
  if (!input.cargoDescription?.trim()) errors.cargoDescription = "Isi uraian barang.";
  if (!input.transportIdentity?.trim()) errors.transportIdentity = "Isi nama kapal atau nomor kendaraan.";
  if (!input.documentNumber?.trim()) errors.documentNumber = "Isi nomor invoice, PO, atau packing list.";
  if (input.claimHistory !== "nihil") errors.claimHistory = "Penerbitan langsung hanya untuk riwayat klaim nihil.";
  if (!input.documentName) errors.documentName = "Unggah minimal satu dokumen pendukung.";
  return errors;
}

export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0));
}

export function formatRate(rate) {
  return `${(Number(rate || 0) * 100).toLocaleString("id-ID", { maximumFractionDigits: 3 })}%`;
}

export function generatePolicyNumber(now = new Date()) {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = String(now.getTime()).slice(-5);
  return `JAS-CGO-${date}-${suffix}`;
}
