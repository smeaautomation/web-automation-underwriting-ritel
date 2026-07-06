export const PRODUCT_IMAGES = {
  "Life Guard": "/production-assets/life-guard.dbed72c2.webp",
  "Trip Guard": "/production-assets/trip-guard.21c88137.webp",
  "Edu Protect": "/production-assets/edu-protect.36fb7eb9.webp",
  "Travel Safe": "/production-assets/travel-safe.fcb1349a.webp",
  "Asuransi Kebakaran": "/production-assets/kebakaran.be307c51.webp",
  "Property All Risk": "/production-assets/property-all-risk.eae3ed74.webp",
  "Asuransi Sepeda Motor - Total Loss": "/production-assets/motor-tlo.f2939ad0.webp",
  "Asuransi Mobil - Total Loss": "/production-assets/mobil-tlo.d2369095.webp",
  "Asuransi Mobil - Komprehensif": "/production-assets/mobil-komprehensif.83700204.webp",
};

export const PRODUCTS = [
  { title: "Trip Guard", category: "Kecelakaan Diri", desc: "Perlindungan perjalanan dan mobilitas pribadi.", image: PRODUCT_IMAGES["Trip Guard"] },
  { title: "Edu Protect", category: "Kecelakaan Diri", desc: "Perlindungan aktivitas pendidikan dan pembelajaran.", image: PRODUCT_IMAGES["Edu Protect"] },
  { title: "Travel Safe", category: "Kecelakaan Diri", desc: "Perlindungan perjalanan domestik dan internasional.", image: PRODUCT_IMAGES["Travel Safe"] },
  { title: "Life Guard", category: "Kecelakaan Diri", desc: "Perlindungan aktivitas harian terhadap risiko kecelakaan diri.", image: PRODUCT_IMAGES["Life Guard"] },
  { title: "Asuransi Kebakaran", category: "Harta Benda", desc: "Melindungi bangunan dan isi properti dari risiko kebakaran yang dijamin polis.", image: PRODUCT_IMAGES["Asuransi Kebakaran"] },
  { title: "Property All Risk", category: "Harta Benda", desc: "Melindungi bangunan dan isi properti dari berbagai risiko kerusakan atau kehilangan yang dijamin polis.", image: PRODUCT_IMAGES["Property All Risk"] },
  { title: "Asuransi Sepeda Motor Total Loss Only", category: "Kendaraan", desc: "Melindungi motor jika mengalami kerusakan berat atau hilang karena pencurian.", image: PRODUCT_IMAGES["Asuransi Sepeda Motor - Total Loss"] },
  { title: "Asuransi Mobil Total Loss Only", category: "Kendaraan", desc: "Melindungi mobil jika mengalami kerusakan berat atau hilang karena pencurian.", image: PRODUCT_IMAGES["Asuransi Mobil - Total Loss"] },
  { title: "Asuransi Mobil - Komprehensif", category: "Kendaraan", desc: "Melindungi mobil dari kerusakan ringan hingga berat, termasuk kehilangan karena pencurian dan risiko kebakaran.", image: PRODUCT_IMAGES["Asuransi Mobil - Komprehensif"] },
];

export const TASKS = [
  { name: "Rina Maharani", email: "rina.maharani@email.com", product: "Asuransi Mobil - Total Loss", pipeline: "Menunggu Data", detail: "Butuh Assist Internal", owner: "Maker", sla: "Hari ini", action: "Lanjutkan Pengisian", avatar: "RM" },
  { name: "Rizky Pratama", email: "rizky.pratama@email.com", product: "Asuransi Mobil - Komprehensif", pipeline: "Menunggu Data", detail: "Menunggu Data Nasabah", owner: "Nasabah", sla: "1 hari lagi", action: "Kirim Reminder", avatar: "RP" },
  { name: "PT Sinar Jaya", email: "admin@sinarjaya.co.id", product: "Property All Risk", pipeline: "Menunggu Data", detail: "Validasi Data Internal", owner: "Checker", sla: "2 hari lagi", action: "Review Data", avatar: "SJ" },
  { name: "Dewi Lestari", email: "dewi.lestari@email.com", product: "Travel Safe", pipeline: "Menunggu Bayar", detail: "Menunggu Pembayaran Nasabah", owner: "Nasabah", sla: "Hari ini", action: "Konfirmasi Bayar", avatar: "DL" },
  { name: "Andi Wijaya", email: "andi.wijaya@email.com", product: "Life Guard", pipeline: "Penawaran Dikirim", detail: "Menunggu Persetujuan Penawaran", owner: "Nasabah", sla: "1 hari lagi", action: "Follow Up", avatar: "AW" },
];

export const PROMOS = [
  { code: "JAS26TRV8", products: "Travel Safe", category: "Personal", discount: "20%", quota: 100, period: "20-05-2026 - 27-05-2026", status: "Aktif" },
  { code: "JAS26LIF5", products: "Life Guard", category: "Personal", discount: "25%", quota: 80, period: "20-05-2026 - 03-06-2026", status: "Aktif" },
  { code: "JAS26EDU7", products: "Edu Protect", category: "Personal", discount: "30%", quota: 60, period: "20-05-2026 - 20-06-2026", status: "Aktif" },
  { code: "JAS26TRP4", products: "Trip Guard", category: "Personal", discount: "25%", quota: 50, period: "20-05-2026 - 20-06-2026", status: "Aktif" },
  { code: "JAS26CAR9", products: "Asuransi Mobil - Total Loss", category: "Mobil", discount: "25%", quota: 100, period: "20-05-2026 - 20-06-2026", status: "Aktif" },
  { code: "JAS26PRP2", products: "Property All Risk", category: "Properti", discount: "15%", quota: 40, period: "20-05-2026 - 03-06-2026", status: "Aktif" },
  { code: "JAS26FIR6", products: "Asuransi Kebakaran", category: "Properti", discount: "15%", quota: 10, period: "23-04-2026 - 24-04-2026", status: "Berakhir" },
];

export const PRODUCT_POLICY_CODES = {
  "Life Guard": "705",
  "Edu Protect": "705",
  "Trip Guard": "728",
  "Travel Safe": "794",
  "Asuransi Kebakaran": "201",
  "Asuransi Gempa Bumi": "203",
  "Asuransi Property All Risk": "297",
  "Asuransi Mobil TLO": "601",
  "Asuransi Sepeda Motor TLO": "605",
};

export const TRANSACTIONS = [
  { customer: "Andi Wijaya", product: "Life Guard", object: "Perlindungan diri individu", premium: "Rp 350.000", status: "Menunggu Bayar", stage: "Link pembayaran terkirim", issuedAt: "-", sequence: "00041" },
  { customer: "Nadia Putri", product: "Edu Protect", object: "Proteksi pelajar", premium: "Rp 180.000", status: "Draft Polis", stage: "Menunggu validasi data", issuedAt: "-", sequence: "00042" },
  { customer: "Rafi Mahendra", product: "Trip Guard", object: "Perjalanan domestik", premium: "Rp 125.000", status: "Terbit", stage: "E-polis tersedia", issuedAt: "28-05-2026", sequence: "00043" },
  { customer: "Siti Rahmawati", product: "Travel Safe", object: "Perjalanan internasional", premium: "Rp 245.000", status: "Terbit", stage: "E-polis tersedia", issuedAt: "28-05-2026", sequence: "00044" },
  { customer: "Fajar Nugroho", product: "Asuransi Kebakaran", object: "Rumah tinggal Bandung", premium: "Rp 2.850.000", status: "Review Checker", stage: "Cek okupasi dan nilai bangunan", issuedAt: "-", sequence: "00045" },
  { customer: "PT Maju Bersama", product: "Asuransi Property All Risk", object: "Gudang dan stok barang", premium: "Rp 12.000.000", status: "Terbit", stage: "E-polis tersedia", issuedAt: "27-05-2026", sequence: "00046" },
  { customer: "Budi Santoso", product: "Asuransi Mobil TLO", object: "Toyota Avanza 2024", premium: "Rp 5.250.000", status: "Terbit", stage: "E-polis tersedia", issuedAt: "27-05-2026", sequence: "00047" },
  { customer: "Ayu Lestari", product: "Asuransi Sepeda Motor TLO", object: "Honda Vario 2025", premium: "Rp 620.000", status: "Menunggu Bayar", stage: "Link pembayaran terkirim", issuedAt: "-", sequence: "00048" },
];

export const STAFF_CLAIMS = [
  { title: "Baru Diajukan", sub: "Status klaim", value: "12", status: "Aktif" },
  { title: "Dalam Proses", sub: "Status klaim", value: "9", status: "Aktif" },
  { title: "Menunggu Dokumen", sub: "Status klaim", value: "5", status: "Aktif" },
  { title: "Disetujui", sub: "Status klaim", value: "7", status: "Aktif" },
  { title: "Ditolak", sub: "Status klaim", value: "1", status: "Tidak Aktif" },
];

const TOKEN = "tk8f3x9q2m";

export function productRoute(product) {
  const routeMap = {
    "Trip Guard": "kecelakaan-diri/728",
    "Life Guard": "kecelakaan-diri/705",
    "Edu Protect": "kecelakaan-diri/edu-protect",
    "Travel Safe": "kecelakaan-diri/travel-safe",
    "Asuransi Kebakaran": "harta-benda/asuransi-kebakaran",
    "Property All Risk": "harta-benda/property-all-risk",
    "Asuransi Sepeda Motor - Total Loss": "kendaraan/sepeda-motor-total-loss",
    "Asuransi Mobil - Total Loss": "kendaraan/mobil-total-loss",
    "Asuransi Mobil - Komprehensif": "kendaraan/mobil-komprehensif",
  };
  return routeMap[product.title] || product.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function productJourney(product) {
  const journeyMap = {
    "Trip Guard": "trip-guard-internal",
    "Life Guard": "life-guard-internal",
    "Edu Protect": "edu-protect-internal",
    "Travel Safe": "travel-safe-internal",
    "Asuransi Kebakaran": "property-internal",
    "Property All Risk": "property-all-risk-internal",
    "Asuransi Sepeda Motor - Total Loss": "motor-internal",
    "Asuransi Sepeda Motor Total Loss Only": "motor-internal",
    "Asuransi Mobil - Total Loss": "car-tlo-internal",
    "Asuransi Mobil Total Loss Only": "car-tlo-internal",
    "Asuransi Mobil - Komprehensif": "car-comp-internal",
    "Asuransi Mobil Komprehensif": "car-comp-internal",
  };
  return journeyMap[product.title] || productRoute(product);
}

export function productBaseUrl(product) {
  const basePath = typeof window !== "undefined" ? `${window.location.origin}/dashboard` : "/dashboard";
  return `${basePath}?journey=${encodeURIComponent(productJourney(product))}`;
}

export function productTrackedUrl(product) {
  return `${productBaseUrl(product)}&token=${encodeURIComponent(TOKEN)}`;
}
