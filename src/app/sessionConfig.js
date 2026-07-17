export const SESSION_OPTIONS = [
  { key: "internal", label: "Internal" },
  { key: "external", label: "Eksternal" },
  { key: "partner", label: "Rekanan" },
  { key: "guest", label: "Tanpa Login Eks" },
  { key: "guest-internal", label: "Tanpa Login Int" },
];

export function resolveSessionName(sessionRole) {
  if (sessionRole === "internal") return "Internal";
  if (sessionRole === "external") return "Eksternal";
  if (sessionRole === "partner") return "Partner";
  return "Tamu (Tanpa Login)";
}

export function resolveSessionDescription(sessionRole) {
  if (sessionRole === "internal") return "Akses internal untuk review underwriting, antrean kerja, dan assisted journey.";
  if (sessionRole === "external") return "Akses nasabah untuk meninjau penawaran, melengkapi data lanjutan, melihat polis, dan layanan mandiri.";
  if (sessionRole === "partner") return "Akses partner untuk distribusi produk, konfigurasi channel, dan pemantauan transaksi.";
  return "Akses tamu untuk melihat penawaran awal tanpa login dan pencarian polis atau klaim.";
}

export function resolveSessionProfile(sessionRole) {
  if (sessionRole === "external") {
    return {
      authenticated: true,
      name: "Ridho Priutomo",
      customerType: "Nasabah Perorangan",
      identityNumber: "3173010101010001",
      insuredAddress: "Jl. Pahlawan No. 18, Palmerah, Jakarta Barat",
      phone: "081298765432",
      email: "ridho02789@asuransijasindo.co.id",
    };
  }

  if (sessionRole === "internal") {
    return {
      authenticated: true,
      name: "Ridho Priutomo",
      customerType: "Nasabah Perorangan",
      phone: "081277700011",
      email: "ridho02789@asuransijasindo.co.id",
      staffRole: "Approver",
      branch: "Head Office - Graha Jasindo",
    };
  }

  if (sessionRole === "partner") {
    return {
      authenticated: true,
      name: "Irwan",
      customerType: "Badan Usaha",
      phone: "02150990088",
      email: "irwan.partner@email.com",
    };
  }

  return {
    authenticated: false,
    name: "",
    customerType: "",
    phone: "",
    email: "",
  };
}
