import React, { useMemo, useState } from "react";
import { ArrowLeft, Bike, Building2, CalendarDays, Car, CheckCircle2, Download, ExternalLink, Eye, FileText, History, House, IdCard, Mail, MapPin, Plane, ShieldCheck, Tag, User, Wallet, X } from "lucide-react";

import { InternalPageActions } from "../InternalPageActions.jsx";
import { InternalListPageIntro, InternalTableShell, ListFilterPanel, ListHistoryModal, ListPaginationFooter, ListViewToggle, RowActionMenu, SortableColumnHeader } from "../internalListComponents.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { INTERNAL_LIST_TABLE_STYLES, buildNextSortConfig, defaultListViewMode, formatInternalDate, formatInternalDateText, productCategory, sortRowsByColumn } from "../internalListSemantics.js";
import { PRODUCT_POLICY_CODES } from "../menuData.js";
import { cls } from "../menuUtils.js";

const TODAY = new Date("2026-05-28T00:00:00");
const POLICY_STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "ended", label: "Berakhir" },
];

export const POLICY_ROWS = [
  { participant: "Budi Santoso", product: "Life Guard", objectName: "Perlindungan kecelakaan diri individu", branch: "Head Office", premium: "Rp 1.250.000", paymentStatus: "Lunas", issuedAt: "01/05/2026", coverageEnd: "30/04/2027", invoice: "INV-2026-000123", sequence: "00008" },
  { participant: "Siti Nurhaliza", product: "Edu Protect", objectName: "Perlindungan siswa SDN 01 Menteng", branch: "Bandung", premium: "Rp 950.000", paymentStatus: "Lunas", issuedAt: "01/05/2026", coverageEnd: "30/04/2027", invoice: "INV-2026-000122", sequence: "00007" },
  { participant: "Ilham Pratama", product: "Trip Guard", objectName: "Perjalanan domestik keluarga", branch: "Surabaya", premium: "Rp 675.000", paymentStatus: "Menunggu Pembayaran", issuedAt: "-", coverageEnd: "-", invoice: "INV-2026-000121", sequence: "00006" },
  { participant: "Rina Amelia", product: "Travel Safe", objectName: "Perjalanan internasional Jepang", detailKey: "Travel Safe Internasional", branch: "Yogyakarta", premium: "Rp 1.145.000", paymentStatus: "Lunas", issuedAt: "30/04/2026", coverageEnd: "29/04/2027", invoice: "INV-2026-000120", sequence: "00005" },
  { participant: "Dimas Saputra", product: "Travel Safe", objectName: "Perjalanan domestik Jakarta - Bali", detailKey: "Travel Safe Domestik", branch: "Jakarta 2", premium: "Rp 285.000", paymentStatus: "Lunas", issuedAt: "28/05/2026", coverageEnd: "04/06/2026", invoice: "INV-2026-000214", sequence: "00014" },
  { participant: "PT Maju Bersama", product: "Asuransi Kebakaran", objectName: "Jl. Industri No. 45, Bekasi", branch: "Medan", premium: "Rp 3.250.000", paymentStatus: "Lunas", issuedAt: "28/04/2026", coverageEnd: "27/04/2027", invoice: "INV-2026-000119", sequence: "00004" },
  { participant: "CV Sejahtera Abadi", product: "Asuransi Property All Risk", objectName: "Gudang operasional Semarang", branch: "Semarang", premium: "Rp 4.750.000", paymentStatus: "Lunas", issuedAt: "27/04/2025", coverageEnd: "26/04/2026", invoice: "INV-2026-000117", sequence: "00002" },
  { participant: "PT Nusantara Sentosa", product: "Asuransi Gempa Bumi", objectName: "Gedung kantor Padang", branch: "Padang", premium: "Rp 575.000", paymentStatus: "Lunas", issuedAt: "25/05/2026", coverageEnd: "31/05/2027", invoice: "INV-2026-000203", sequence: "00013" },
  { participant: "Andi Wijaya", product: "Asuransi Mobil TLO", objectName: "Toyota Avanza 2024", branch: "Denpasar", premium: "Rp 2.450.000", paymentStatus: "Menunggu Pembayaran", issuedAt: "-", coverageEnd: "-", invoice: "INV-2026-000116", sequence: "00001" },
  { participant: "Fajar Nugroho", product: "Asuransi Sepeda Motor TLO", objectName: "Yamaha NMAX 2024", branch: "Palembang", premium: "Rp 385.000", paymentStatus: "Lunas", issuedAt: "02/05/2026", coverageEnd: "01/05/2027", invoice: "INV-2026-000125", sequence: "00010" },
  { participant: "Mega Putri", product: "Life Guard", objectName: "Perlindungan kecelakaan diri individu", branch: "Digital Channel", premium: "Rp 1.550.000", paymentStatus: "Lunas", issuedAt: "02/05/2026", coverageEnd: "01/05/2027", invoice: "INV-2026-000126", sequence: "00011" },
  { participant: "Dewi Lestari", product: "Travel Safe", objectName: "Perjalanan internasional keluarga", detailKey: "Travel Safe Internasional", branch: "Makassar", premium: "Rp 820.000", paymentStatus: "Pembayaran Kedaluwarsa", issuedAt: "-", coverageEnd: "-", invoice: "INV-2026-000118", sequence: "00003" },
].map((row) => {
  const code = PRODUCT_POLICY_CODES[row.product] || "000";
  return {
    ...row,
    productCode: code,
    policyNumber: `204.${code}.100.26.${row.sequence}/555/000`,
    policyStatus: getPolicyStatus(row),
    periodLabel: getPolicyPeriodLabel(row),
    issuedAtLabel: formatInternalDate(row.issuedAt),
    coverageEndLabel: formatInternalDate(row.coverageEnd),
  };
}).filter((row) => row.policyStatus === "Aktif" || row.policyStatus === "Non Aktif");

const JASINDO_BRANCHES = [
  "Head Office",
  "Digital Channel",
  "Ambon",
  "Balikpapan",
  "Bandar Lampung",
  "Bandung",
  "Banjarmasin",
  "Batam",
  "Bogor",
  "Denpasar",
  "Jambi",
  "Jakarta 2",
  "Jayapura",
  "Kendari",
  "Kupang",
  "Makassar",
  "Manado",
  "Mataram",
  "Medan",
  "Padang",
  "Palembang",
  "Palu",
  "Pekanbaru",
  "Pontianak",
  "Samarinda",
  "Sampit",
  "Semarang",
  "Serang",
  "Solo",
  "Sorong",
  "Surabaya",
  "Yogyakarta",
];

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50];
const POLICY_TABLE_COLUMNS = [
  { label: "Tertanggung", key: "participant" },
  { label: "Nomor Polis", key: "policyNumber" },
  { label: "Produk", key: "product" },
  { label: "Periode Polis", key: "period" },
  { label: "Tanggal Terbit", key: "issuedAt" },
  { label: "Premi", key: "premium" },
  { label: "Aksi", key: "actions", sortable: false },
];

const POLICY_SORT_ACCESSORS = {
  participant: (row) => row.participant,
  policyNumber: (row) => row.policyNumber,
  product: (row) => row.product,
  period: (row) => parsePolicyDate(row.issuedAt),
  branch: (row) => row.branch,
  premium: (row) => Number(String(row.premium).replace(/[^\d]/g, "")) || 0,
  policyStatus: (row) => row.policyStatus,
  issuedAt: (row) => parsePolicyDate(row.issuedAt),
};

function parsePolicyDate(value) {
  const [day, month, year] = String(value).split("/");
  if (!day || !month || !year) return 0;
  return Date.parse(`${year}-${month}-${day}`) || 0;
}

function defaultPolicyViewMode() {
  if (typeof window === "undefined") return "table";
  return defaultListViewMode(window.innerWidth || document.documentElement?.clientWidth || 0, window.matchMedia?.("(max-width: 767px)")?.matches);
}

function parseDisplayDate(value) {
  if (!value || value === "-") return null;
  const [day, month, year] = value.split("/");
  return new Date(`${year}-${month}-${day}T00:00:00`);
}

function getPolicyStatus(row) {
  if (row.paymentStatus === "Menunggu Pembayaran") return "Belum Terbit";
  if (row.paymentStatus === "Pembayaran Kedaluwarsa") return "Batal";
  const coverageEnd = parseDisplayDate(row.coverageEnd);
  return coverageEnd && coverageEnd >= TODAY ? "Aktif" : "Non Aktif";
}

function getPolicyPeriodLabel(row) {
  if (row.paymentStatus === "Pembayaran Kedaluwarsa") return "Tidak berlaku";
  if (!row.issuedAt || row.issuedAt === "-" || !row.coverageEnd || row.coverageEnd === "-") return "Belum terbit";
  return `${formatInternalDate(row.issuedAt)} - ${formatInternalDate(row.coverageEnd)}`;
}

function displayDetailValue(value) {
  return formatInternalDateText(value);
}

const DETAIL_DATA = {
  "Life Guard": {
    ownerTitle: "Data Pembelian",
    ownerName: "Heru Winarno",
    email: "heru.winarno@asuransijasindo.co.id",
    phone: "0812-3456-7890",
    paidAt: "22 Mei 2026, 22:04",
    premium: "Rp 245.000",
    benefitsTitle: "Manfaat Pertanggungan",
    benefits: [["Meninggal Dunia", "Rp 50.000.000"], ["Cacat Tetap Total", "Rp 50.000.000"], ["Biaya Pengobatan", "Rp 5.000.000"]],
    participantColumns: ["No", "Nama Peserta", "No Identitas", "Tanggal Lahir", "Periode Pertanggungan", "Premi"],
    participants: [["1", "Heru Winarno", "3174XXXXXXXX0001", "12-08-1990", "01-06-2026 s/d 31-05-2027", "Rp 245.000"]],
  },
  "Edu Protect": {
    ownerTitle: "Data Pembelian",
    ownerName: "SDN 01 Menteng",
    email: "admin.sdn01@sekolah.id",
    phone: "0812-7788-9900",
    paidAt: "23 Mei 2026, 09:15",
    premium: "Rp 120.000",
    benefitsTitle: "Manfaat Pertanggungan - Paket Bright",
    benefits: [["Biaya Pengobatan", "Rp 1.000.000"], ["Cacat Tetap", "Rp 3.000.000"], ["Meninggal Dunia", "Rp 7.500.000"], ["Santunan Pemakaman", "Rp 1.000.000"], ["Biaya Ambulance", "Rp 1.000.000"], ["Santunan Rawat Inap (Maksimum 5 Hari)", "Rp 350.000"]],
    participantColumns: ["No", "Nama Peserta", "No Identitas", "Tanggal Lahir", "Periode Pertanggungan", "Premi"],
    participants: [["1", "Nabila Putri", "2401XXXXXXXX0178", "12-03-2015", "01-07-2026 s/d 30-06-2027", "Rp 15.000"], ["2", "Rizky Maulana", "2401XXXXXXXX0179", "21-09-2014", "01-07-2026 s/d 30-06-2027", "Rp 15.000"]],
  },
  "Trip Guard": {
    ownerTitle: "Data Pembelian",
    ownerName: "Budi Santoso",
    email: "budi.santoso@email.com",
    phone: "0813-7788-6611",
    paidAt: "24 Mei 2026, 13:40",
    premium: "Rp 156.000",
    benefitsTitle: "Manfaat Pertanggungan - Paket Regular Basic (A1)",
    benefits: [["Biaya Pengobatan", "Rp 5.000.000"], ["Cacat Tetap", "Rp 50.000.000"], ["Meninggal Dunia", "Rp 50.000.000"]],
    participantColumns: ["No", "Nama Peserta", "No Identitas", "Tanggal Lahir", "Periode Pertanggungan", "Premi"],
    participants: [["1", "Budi Santoso", "3174XXXXXXXX0002", "08-11-1991", "01-06-2026 s/d 31-05-2027", "Rp 156.000"]],
  },
  "Travel Safe Internasional": {
    ownerTitle: "Data Pembelian",
    ownerName: "Rina Amelia",
    email: "rina.amelia@email.com",
    phone: "0812-1122-3344",
    paidAt: "24 Mei 2026, 15:25",
    premium: "Rp 386.000",
    objectTitle: "Rincian Perjalanan",
    object: [
      { label: "Wilayah Pertanggungan", value: "Internasional (Non-Schengen)", icon: Plane },
      { label: "Tanggal Berangkat", value: "12-07-2026" },
      { label: "Tanggal Kembali", value: "20-07-2026" },
      { label: "Paket Perlindungan", value: "Max" },
    ],
    benefitsTitle: "Manfaat Pertanggungan",
    groupedBenefits: true,
    benefitColumns: ["Kategori Manfaat", "Jenis Manfaat", "Nilai Pertanggungan"],
    benefits: [
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Pengobatan Rawat Inap Darurat karena Sakit atau Kecelakaan", "USD 100.000,00"],
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Pengobatan Rawat Jalan & Gigi Darurat karena Kecelakaan", "USD 100.000,00"],
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Operasi karena Sakit dan Kecelakaan", "USD 100.000,00"],
      ["Kecelakaan Diri / Travel Accident", "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan", "USD 100.000,00"],
      ["Bantuan Medis di Seluruh Dunia", "Evakuasi & Repatriasi Medis Darurat", "Sesuai biaya"],
      ["Bantuan Medis di Seluruh Dunia", "Repatriasi Jenazah", "Sesuai biaya"],
      ["Bantuan Medis di Seluruh Dunia", "Layanan Transportasi bagi Anggota Keluarga", "1 tiket kelas ekonomi"],
      ["Bantuan Medis di Seluruh Dunia", "24 Jam Hotline Bantuan Darurat", "Tersedia"],
      ["Bantuan Medis di Seluruh Dunia", "Pemulangan Anak dan Pendampingan Pengasuh", "1 tiket kelas ekonomi"],
      ["Bantuan Medis di Seluruh Dunia", "Pemantauan Medis", "Tersedia"],
      ["Ketidaknyamanan Perjalanan", "Perlindungan Bagasi Pribadi", "USD 750,00"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Uang dan Dokumen Perjalanan", "USD 750,00"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Barang Elektronik dan Barang Fashion", "USD 750,00"],
      ["Ketidaknyamanan Perjalanan", "Penundaan Perjalanan", "USD 20,00"],
      ["Ketidaknyamanan Perjalanan", "Biaya Hotel karena Penundaan", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Biaya Perjalanan Pengganti", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Penundaan Bagasi", "USD 10,00"],
      ["Ketidaknyamanan Perjalanan", "Pembatalan Perjalanan (Tiket/Hotel)", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Pengurangan Perjalanan / Kepulangan Lebih Awal", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Transportasi Lanjutan", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Ketidaksesuaian Fasilitas Hotel", "USD 50,00"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Reservasi Hotel", "USD 50,00"],
      ["Perlindungan Rumah", "Kebakaran Rumah Tinggal", "USD 1.000,00"],
      ["Perlindungan Rumah", "Kehilangan Isi Rumah karena Pencurian", "USD 1.000,00"],
      ["Perlindungan Kegiatan Hiburan", "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", "USD 70,00"],
      ["Manfaat Lain-lain", "Tanggung Jawab Pribadi", "USD 10.000,00"],
      ["Manfaat Lain-lain", "Biaya Risiko Sendiri atas Kendaraan Sewaan", "USD 100,00"],
      ["Manfaat Lain-lain", "Penolakan Visa", "USD 50,00"],
    ],
    participantColumns: ["No", "Nama Peserta", "No Paspor", "Tanggal Lahir", "Asal", "Tujuan", "Periode Perjalanan", "Paket Perlindungan", "Premi"],
    participants: [["1", "Rina Amelia", "A1234567", "05-02-1988", "Jakarta", "Jepang", "12-07-2026 s/d 20-07-2026", "Max", "Rp 386.000"]],
  },
  "Travel Safe Domestik": {
    ownerTitle: "Data Pembelian",
    ownerName: "Dimas Saputra",
    email: "dimas.saputra@email.com",
    phone: "0812-7788-4455",
    paidAt: "28 Mei 2026, 10:45",
    premium: "Rp 285.000",
    objectTitle: "Rincian Perjalanan",
    object: [
      { label: "Wilayah Pertanggungan", value: "Domestik", icon: Plane },
      { label: "Tanggal Berangkat", value: "29-05-2026" },
      { label: "Tanggal Kembali", value: "04-06-2026" },
      { label: "Paket Perlindungan", value: "Pro" },
    ],
    benefitsTitle: "Manfaat Pertanggungan",
    groupedBenefits: true,
    benefits: [
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Pengobatan Rawat Inap Darurat karena Sakit atau Kecelakaan", "Rp 100.000.000"],
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Pengobatan Rawat Jalan & Gigi Darurat karena Kecelakaan", "Rp 100.000.000"],
      ["Perlindungan Medis Darurat / Sickness & Injury", "Biaya Operasi karena Sakit dan Kecelakaan", "Rp 100.000.000"],
      ["Kecelakaan Diri / Travel Accident", "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan", "Rp 100.000.000"],
      ["Bantuan Medis di Seluruh Indonesia", "Evakuasi & Repatriasi Medis Darurat", "Sesuai biaya"],
      ["Bantuan Medis di Seluruh Indonesia", "Repatriasi Jenazah", "Sesuai biaya"],
      ["Bantuan Medis di Seluruh Indonesia", "Layanan Transportasi bagi Anggota Keluarga", "1 tiket kelas ekonomi"],
      ["Bantuan Medis di Seluruh Indonesia", "24 Jam Hotline Bantuan Darurat", "Tersedia"],
      ["Bantuan Medis di Seluruh Indonesia", "Pemulangan Anak dan Pendampingan Pengasuh", "1 tiket kelas ekonomi"],
      ["Bantuan Medis di Seluruh Indonesia", "Pemantauan Medis", "Tersedia"],
      ["Ketidaknyamanan Perjalanan", "Perlindungan Bagasi Pribadi", "Rp 7.500.000"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Uang dan Dokumen Perjalanan", "Rp 7.500.000"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Barang Elektronik dan Barang Fashion", "Rp 7.500.000"],
      ["Ketidaknyamanan Perjalanan", "Penundaan Perjalanan", "Rp 200.000"],
      ["Ketidaknyamanan Perjalanan", "Biaya Hotel karena Penundaan", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Biaya Perjalanan Pengganti", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Penundaan Bagasi", "Rp 100.000"],
      ["Ketidaknyamanan Perjalanan", "Pembatalan Perjalanan (Tiket/Hotel)", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Pengurangan Perjalanan / Kepulangan Lebih Awal", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Transportasi Lanjutan", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Ketidaksesuaian Fasilitas Hotel", "Rp 500.000"],
      ["Ketidaknyamanan Perjalanan", "Kehilangan Reservasi Hotel", "Rp 500.000"],
      ["Perlindungan Rumah", "Kebakaran Rumah Tinggal", "Rp 10.000.000"],
      ["Perlindungan Rumah", "Kehilangan Isi Rumah karena Pencurian", "Rp 10.000.000"],
      ["Perlindungan Kegiatan Hiburan", "Meninggal Dunia dan Cacat Tetap Akibat Kecelakaan Kegiatan Ekstrim", "Rp 700.000"],
      ["Manfaat Lain-lain", "Tanggung Jawab Pribadi", "Rp 100.000.000"],
      ["Manfaat Lain-lain", "Biaya Risiko Sendiri atas Kendaraan Sewaan", "Rp 1.000.000"],
    ],
    participantColumns: ["No", "Nama Peserta", "No Identitas", "Tanggal Lahir", "Asal", "Tujuan", "Periode Perjalanan", "Paket Perlindungan", "Premi"],
    participants: [["1", "Dimas Saputra", "3174081508920009", "15-08-1992", "Jakarta", "Bali", "29-05-2026 s/d 04-06-2026", "Pro", "Rp 285.000"]],
  },
  "Asuransi Kebakaran": {
    ownerTitle: "Data Tertanggung",
    ownerName: "PT Maju Jaya Abadi",
    email: "finance@majujaya.co.id",
    phone: "021-88990011",
    paidAt: "25 Mei 2026, 10:12",
    premium: "Rp 1.850.000",
    objectTitle: "Objek Pertanggungan",
    object: [
      { label: "Lokasi Risiko", value: "Jl. Industri No. 45, Bekasi", icon: MapPin },
      { label: "Okupasi", value: "Ruko", icon: Building2 },
      { label: "Konstruksi", value: "Kelas 1" },
      { label: "Luas Bangunan", value: "250 m²" },
      { label: "Periode Polis", value: "01-06-2026 s/d 31-05-2027", icon: CalendarDays },
    ],
    splitTables: [
      { title: "Nilai Pertanggungan", columns: ["Komponen", "Nilai Pertanggungan"], rows: [["Bangunan", "Rp 2.000.000.000"], ["Isi Bangunan", "Rp 500.000.000"], ["Persediaan", "Rp 300.000.000"], ["Total", "Rp 2.800.000.000"]] },
      { title: "Jaminan & Klausula", columns: ["No", "Jaminan/Klausula", "Keterangan"], rows: [["1", "PSAKI", "Polis Standar Asuransi Kebakaran Indonesia"], ["2", "LMA 5393", "Infectious Disease Endorsement"], ["3", "Klausul Pembayaran Premi", "Wajib"], ["4", "TSFWD 4.3A", "Diperluas banjir, badai, dan kerusakan air."]] },
    ],
  },
  "Asuransi Property All Risk": {
    ownerTitle: "Data Tertanggung",
    ownerName: "PT Sinar Pertiwi",
    email: "insurance@sinarpertiwi.co.id",
    phone: "021-66778899",
    paidAt: "25 Mei 2026, 14:10",
    premium: "Rp 4.250.000",
    objectTitle: "Objek Pertanggungan",
    object: [
      { label: "Lokasi Risiko", value: "Jl. Gatot Subroto No. 99, Bandung", icon: MapPin },
      { label: "Okupasi", value: "Gudang", icon: Building2 },
      { label: "Konstruksi", value: "Kelas 2" },
      { label: "Luas Bangunan", value: "1.200 m²" },
      { label: "Periode Polis", value: "01-06-2026 s/d 31-05-2027", icon: CalendarDays },
    ],
    splitTables: [
      { title: "Nilai Pertanggungan", columns: ["Uraian", "Nilai Pertanggungan"], rows: [["Bangunan", "Rp 5.000.000.000"], ["Mesin & Peralatan", "Rp 1.200.000.000"], ["Persediaan", "Rp 800.000.000"], ["Total", "Rp 7.000.000.000"]] },
      { title: "Jaminan & Perluasan", columns: ["No", "Jaminan/Perluasan", "Keterangan"], rows: [["1", "Property All Risk", "Jaminan all risks sesuai wording"], ["2", "RSMDCC 4.1B/2007", "Kerusuhan, pemogokan, perbuatan jahat, huru-hara"], ["3", "TSFWD 4.3A", "Banjir, badai, topan, kerusakan air"], ["4", "Gempa Bumi", "Diperluas"], ["5", "Deductible", "Sesuai syarat polis"]] },
    ],
  },
  "Asuransi Gempa Bumi": {
    ownerTitle: "Data Tertanggung",
    ownerName: "PT Nusantara Sentosa",
    email: "admin@nusantarasentosa.co.id",
    phone: "021-77881234",
    paidAt: "25 Mei 2026, 11:28",
    premium: "Rp 575.000",
    objectTitle: "Objek Pertanggungan",
    object: [
      { label: "Lokasi Risiko", value: "Jl. Ahmad Yani No. 88, Padang" },
      { label: "Okupasi", value: "Perkantoran" },
      { label: "Konstruksi", value: "Kelas 1" },
      { label: "Zona Gempa", value: "Zona 5" },
      { label: "Periode Polis", value: "01-06-2026 s/d 31-05-2027" },
    ],
    benefitsTitle: "Ringkasan Risiko Gempa",
    benefits: [["Nilai Pertanggungan", "Rp 1.500.000.000"], ["Deductible", "2,5% dari nilai kerugian"], ["Jenis Polis", "PSAGBI"], ["Perluasan", "Gempa bumi, letusan gunung api, tsunami"]],
    participantColumns: ["No", "Jenis Harta Benda", "Nilai Pertanggungan", "Keterangan"],
    participants: [["1", "Bangunan", "Rp 1.000.000.000", "Gedung kantor 2 lantai"], ["2", "Isi Bangunan", "Rp 500.000.000", "Peralatan kantor dan inventaris"]],
  },
  "Asuransi Mobil TLO": {
    ownerTitle: "Data Pemegang Polis",
    ownerName: "Dewi Lestari",
    email: "dewi.lestari@email.com",
    phone: "0812-9988-7766",
    paidAt: "26 Mei 2026, 09:50",
    premium: "Rp 2.950.000",
    objectTitle: "Data Kendaraan",
    object: [
      { label: "No Polisi", value: "B 1234 KDI" },
      { label: "Merk / Model", value: "Toyota Avanza 1.5 G", icon: Car },
      { label: "Tahun Kendaraan", value: "2023" },
      { label: "Nomor Rangka", value: "MHFKM1234PKO00601" },
      { label: "Nomor Mesin", value: "1NRF123456" },
      { label: "Wilayah", value: "DKI Jakarta" },
      { label: "Penggunaan", value: "Pribadi" },
    ],
    benefitsTitle: "Ringkasan Pertanggungan",
    benefits: [["Nilai Pertanggungan", "Rp 185.000.000"], ["Jenis Pertanggungan", "Total Loss Only"], ["Periode Polis", "01-06-2026 s/d 31-05-2027"], ["Kategori Tarif", "Wilayah 2"], ["Deductible", "5% dari TSI"]],
    participantColumns: ["No", "Perluasan", "Nilai", "Keterangan"],
    participants: [["1", "TPL", "Rp 10.000.000", "Tanggung jawab pihak ketiga"], ["2", "Banjir", "Ya", "Perluasan aktif"], ["3", "Gempa Bumi", "Ya", "Perluasan aktif"], ["4", "Kecelakaan Diri Pengemudi", "Rp 10.000.000", "Aktif"], ["5", "Kecelakaan Diri Penumpang", "Rp 20.000.000", "Aktif"]],
  },
  "Asuransi Sepeda Motor TLO": {
    ownerTitle: "Data Pemegang Polis",
    ownerName: "Ahmad Fadli",
    email: "ahmad.fadli@email.com",
    phone: "0813-2233-4455",
    paidAt: "26 Mei 2026, 10:18",
    premium: "Rp 425.000",
    objectTitle: "Data Kendaraan",
    object: [
      { label: "No Polisi", value: "B 4321 ZXR" },
      { label: "Merk / Model", value: "Honda Vario 160", icon: Bike },
      { label: "Tahun Kendaraan", value: "2024" },
      { label: "Nomor Rangka", value: "MH1K60AXPK00605" },
      { label: "Nomor Mesin", value: "K60A-1234567" },
      { label: "Wilayah", value: "DKI Jakarta" },
      { label: "Penggunaan", value: "Pribadi" },
    ],
    benefitsTitle: "Ringkasan Pertanggungan",
    benefits: [["Nilai Pertanggungan", "Rp 28.000.000"], ["Jenis Pertanggungan", "Total Loss Only"], ["Periode Polis", "01-06-2026 s/d 31-05-2027"], ["Kategori Tarif", "Wilayah 2"], ["Deductible", "10% dari TSI"]],
    participantColumns: ["No", "Perluasan", "Nilai", "Keterangan"],
    participants: [["1", "Banjir", "Ya", "Perluasan aktif"], ["2", "Gempa Bumi", "Ya", "Perluasan aktif"], ["3", "Huru-Hara / Kerusuhan", "Ya", "Perluasan aktif"], ["4", "Kecelakaan Diri Pengendara", "Rp 5.000.000", "Aktif"]],
  },
};

const BUYER_DETAILS = {
  "Life Guard": { nik: "3174051208900001", name: "Heru Winarno", email: "heru.winarno@asuransijasindo.co.id", address: "Jl. Anggrek Raya No. 18, Jakarta Selatan" },
  "Edu Protect": { nik: "3173012407800002", name: "Andi Pratama", email: "admin.sdn01@sekolah.id", address: "Jl. HOS Cokroaminoto No. 12, Jakarta Pusat" },
  "Trip Guard": { nik: "3174080811910002", name: "Budi Santoso", email: "budi.santoso@email.com", address: "Jl. Melati V No. 21, Jakarta Timur" },
  "Travel Safe Internasional": { nik: "3471050502880003", name: "Rina Amelia", email: "rina.amelia@email.com", address: "Jl. Kaliurang KM 5 No. 10, Yogyakarta" },
  "Travel Safe Domestik": { nik: "3174081508920009", name: "Dimas Saputra", email: "dimas.saputra@email.com", address: "Jl. Tebet Timur Dalam No. 15, Jakarta Selatan" },
  "Asuransi Kebakaran": { nik: "3173091406760004", name: "Maju Jaya Abadi", email: "finance@majujaya.co.id", address: "Jl. Industri No. 45, Bekasi" },
  "Asuransi Property All Risk": { nik: "3273022205800005", name: "Sinar Pertiwi", email: "insurance@sinarpertiwi.co.id", address: "Jl. Gatot Subroto No. 99, Bandung" },
  "Asuransi Gempa Bumi": { nik: "1371011107730006", name: "Nusantara Sentosa", email: "admin@nusantarasentosa.co.id", address: "Jl. Ahmad Yani No. 88, Padang" },
  "Asuransi Mobil TLO": { nik: "3174021904920007", name: "Dewi Lestari", email: "dewi.lestari@email.com", address: "Jl. Tebet Barat Dalam No. 8, Jakarta Selatan" },
  "Asuransi Sepeda Motor TLO": { nik: "3175051507950008", name: "Ahmad Fadli", email: "ahmad.fadli@email.com", address: "Jl. Kebon Jeruk Raya No. 42, Jakarta Barat" },
};

function DetailCard({ title, children, className }) {
  return <section className={cls("rounded-lg border border-[#DCE5F2] bg-white p-5 shadow-[0_8px_22px_rgba(12,36,84,0.05)]", className)}>{title ? <h2 className="mb-4 text-[16px] font-normal text-[#061B49]">{title}</h2> : null}{children}</section>;
}

export function policyStatusGroup(row) {
  return row?.policyStatus === "Aktif" ? "active" : "ended";
}

function buildPolicyStatusFilters(rows) {
  return POLICY_STATUS_FILTERS.map((item) => {
    const count = item.key === "all" ? rows.length : rows.filter((row) => policyStatusGroup(row) === item.key).length;
    return { ...item, label: `${item.label} (${count})`, count };
  });
}

function DetailInfo({ icon, label, value, badge }) {
  const Visual = icon;
  return (
    <div className="flex min-w-0 items-center gap-4">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#EEF5FF] text-[#005FD7]">
        <Visual className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <div className="text-[13px] text-[#65759B]">{label}</div>
        <div className="mt-1 truncate text-[14px] font-normal text-[#061B49]">{badge ? <span className="font-normal text-[#0C2454]">{value}</span> : displayDetailValue(value)}</div>
      </div>
    </div>
  );
}

function ObjectInfo({ item }) {
  const Visual = item.icon || FileText;
  return (
    <div className="flex min-w-0 items-center gap-3 border-[#DCE5F2] md:border-r md:pr-5 last:border-r-0">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#EEF5FF] text-[#005FD7]">
        <Visual className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[12px] text-[#65759B]">{item.label}</div>
        <div className="mt-1 truncate text-[13px] text-[#061B49]">{displayDetailValue(item.value)}</div>
      </div>
    </div>
  );
}

function BuyerField({ icon, label, value }) {
  const Visual = icon;
  return (
    <div className="flex min-w-0 items-center gap-4">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#EEF5FF] text-[#005FD7]">
        <Visual className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <div className="text-[13px] text-[#65759B]">{label}</div>
        <div className="mt-1 truncate text-[14px] font-normal text-[#061B49]">{displayDetailValue(value)}</div>
      </div>
    </div>
  );
}

function BuyerDetailCard({ buyer }) {
  return (
    <DetailCard title="Data Pembeli">
      <div className="grid gap-6 lg:grid-cols-2">
        <BuyerField icon={IdCard} label="Nomor Induk Kependudukan (NIK)" value={buyer.nik} />
        <BuyerField icon={Mail} label="Alamat Email" value={buyer.email} />
        <BuyerField icon={User} label="Nama Lengkap Sesuai NIK" value={buyer.name} />
        <BuyerField icon={House} label="Alamat Lengkap" value={buyer.address} />
      </div>
    </DetailCard>
  );
}

function SimpleTable({ title, columns, rows }) {
  return (
    <DetailCard title={title}>
      <div className="overflow-auto">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead className="border-b border-[#DCE5F2] text-[#65759B]">
            <tr>{columns.map((column) => <th key={column} className="px-3 py-2 font-medium">{column}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-[#E6EDF7]">
            {rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={`${index}-${cellIndex}`} className="px-3 py-2 text-[#0C2454]">{displayDetailValue(cell)}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </DetailCard>
  );
}

function GroupedBenefitsTable({ title, rows }) {
  const groups = rows.reduce((result, [category, benefit, coverage]) => {
    const currentGroup = result[result.length - 1];
    if (currentGroup?.category === category) {
      currentGroup.rows.push([benefit, coverage]);
    } else {
      result.push({ category, rows: [[benefit, coverage]] });
    }
    return result;
  }, []);

  return (
    <DetailCard title={title}>
      <div className="overflow-auto">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead className="border-b border-[#DCE5F2] text-[#65759B]">
            <tr>
              <th className="px-3 py-2 font-medium">Jenis Manfaat</th>
              <th className="w-[220px] px-3 py-2 font-medium">Nilai Pertanggungan</th>
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.category} className="divide-y divide-[#E6EDF7]">
              <tr className="bg-[#EEF5FF]">
                <th colSpan={2} className="px-3 py-3 text-[13px] font-medium text-[#0057C8]">{group.category}</th>
              </tr>
              {group.rows.map(([benefit, coverage]) => (
                <tr key={`${group.category}-${benefit}`}>
                  <td className="px-3 py-2 text-[#0C2454]">{displayDetailValue(benefit)}</td>
                  <td className="px-3 py-2 text-[#0C2454]">{displayDetailValue(coverage)}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </DetailCard>
  );
}

function CompactDetail({ label, value, className }) {
  return (
    <div className={cls("min-w-0 rounded-lg border border-[#E3EAF2] bg-white px-3 py-2", className)}>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8FA3BA]">{label}</div>
      <div className="mt-1 truncate text-[12px] leading-5 text-[#0C2454]">{displayDetailValue(value)}</div>
    </div>
  );
}

function InlineDetail({ label, value, className }) {
  return (
    <div className={cls("min-w-0", className)}>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8FA3BA]">{label}</div>
      <div className="mt-1 text-[12px] leading-5 text-[#0C2454]">{displayDetailValue(value)}</div>
    </div>
  );
}

function DetailView({ row, onBack }) {
  const detailKey = row.detailKey || row.product;
  const detail = DETAIL_DATA[detailKey] || DETAIL_DATA["Life Guard"];
  const buyer = BUYER_DETAILS[detailKey] || BUYER_DETAILS[row.product] || { nik: "3174000000000000", name: detail.ownerName, email: detail.email, address: row.branch };
  const generatedBy = row.generatedBy || "Ridho Priutomo";
  const promoCode = row.promoCode || "-";
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
      <div className="hidden">
        <span>Transaksi</span><span className="text-[#A7B3C8]">›</span><span>Polis {row.product}</span><span className="text-[#A7B3C8]">›</span><span className="text-[#0057C8]">Detail</span>
      </div>
      <div className="flex flex-col gap-3 border-b border-[#E3EAF2] pb-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
            <FileText className="h-4 w-4 text-[#1B4F86]" />
            Lihat Detail
          </div>
          <p className="mt-1 text-[12px] leading-5 text-[#65759B]">{row.participant} - {row.product}</p>
        </div>
        <button type="button" onClick={onBack} aria-label="Tutup detail polis" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
        <InlineDetail label="User" value={generatedBy} className="min-w-[180px]" />
        <InlineDetail label="RO" value={row.branch} className="min-w-[160px]" />
      </div>
      <section className="rounded-xl border border-[#D9E1EA] bg-white px-3 py-3 md:px-4">
        <div className="mb-2 text-[12px] font-semibold text-[#041E42]">Data Tertanggung</div>
        <div className="divide-y divide-[#E3EAF2]">
          <div className="grid gap-x-6 gap-y-3 py-2 sm:grid-cols-2">
            <InlineDetail label="Nama" value={buyer.name || detail.ownerName} />
            <InlineDetail label="Email" value={buyer.email || detail.email} />
            <InlineDetail label="No HP" value={detail.phone} />
            <InlineDetail label="Alamat" value={buyer.address} />
          </div>
          <div className="grid gap-2 py-3 sm:grid-cols-3">
            <CompactDetail label="Invoice" value={row.invoice} />
            <CompactDetail label="Tanggal Bayar" value={detail.paidAt} />
            <CompactDetail label="Kode Promo" value={promoCode} />
          </div>
        </div>
      </section>
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onBack} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

function buildPolicyHistory(row) {
  const published = row.policyStatus === "Aktif" || row.policyStatus === "Non Aktif";
  return [
    {
      title: "Transaksi Dibuat",
      time: row.invoice,
      detail: `Transaksi ${row.product} dibuat untuk ${row.participant}.`,
    },
    {
      title: row.paymentStatus === "Lunas" ? "Pembayaran Tercatat" : "Menunggu Pembayaran",
      time: row.paymentStatus === "Lunas" ? row.issuedAtLabel : "Belum dibayar",
      detail: `Status pembayaran saat ini: ${row.paymentStatus}.`,
    },
    {
      title: published ? "Polis Terbit" : "Polis Belum Terbit",
      time: row.issuedAtLabel,
      detail: published ? `Polis ${row.policyNumber} sudah tercatat dengan status ${row.policyStatus}.` : `Polis akan terbit setelah persyaratan transaksi selesai.`,
    },
  ];
}

function buildPolicyActions(row, onOpenDetail, onOpenHistory, onOpenPdfAction) {
  return [
    { label: "Lihat Polis", icon: ExternalLink, onClick: () => onOpenPdfAction(row, "view") },
    { label: "Lihat Detail", icon: Eye, tone: "neutral", onClick: () => onOpenDetail(row) },
    { label: "Lihat Riwayat", icon: History, tone: "info", onClick: () => onOpenHistory(row) },
    { label: "Unduh Polis", icon: Download, tone: "document", onClick: () => onOpenPdfAction(row, "download") },
  ];
}

function PolicyPdfActionModal({ action, onClose }) {
  if (!action) return null;
  const isDownload = action.type === "download";
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                {isDownload ? <Download className="h-4 w-4 text-[#0F766E]" /> : <ExternalLink className="h-4 w-4 text-[#1B4F86]" />}
                {isDownload ? "Unduh Polis" : "Lihat Polis"}
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{action.row.policyNumber}</div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup informasi aksi polis" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors duration-200 hover:bg-[#F8FAFC]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="px-4 py-4">
          <p className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-3 text-[12px] leading-5 text-[#304B68]">
            {isDownload
              ? "Fungsi ini digunakan untuk mengunduh polis dalam bentuk file PDF."
              : "Fungsi ini digunakan untuk melihat file PDF polis sebelum diunduh atau dicetak."}
          </p>
          <div className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
            <CompactDetail label="Tertanggung" value={action.row.participant} />
            <CompactDetail label="Produk" value={action.row.product} />
          </div>
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

function PolicyHistoryModal({ row, onClose }) {
  if (!row) return null;
  const historyItems = buildPolicyHistory(row);
  return (
    <ListHistoryModal
      open={Boolean(row)}
      title="Riwayat Polis"
      subtitle={row.policyNumber}
      items={historyItems}
      summary={`${row.participant} - ${row.product}`}
      badges={[
        { label: row.product, tone: "border-[#CFE3F5] bg-[#F7FBFF] text-[#1B4F86]" },
      ]}
      ariaLabel="Tutup riwayat polis"
      onClose={onClose}
    />
  );
}

function PolicyCards({ rows, onOpen, onOpenHistory, onOpenPdfAction, openActionInvoice, setOpenActionInvoice }) {
  if (!rows.length) {
    return <div className="px-5 py-10 text-center text-[13px] font-semibold text-[#65759B]">Tidak ada polis yang sesuai filter.</div>;
  }

  return (
    <div className="space-y-2 p-3">
      {rows.map((row) => (
        <article key={row.invoice} className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)] transition-colors hover:border-[#BFD0E4]">
          <div className="px-4 py-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#8FA3BA]">Polis</div>
              </div>
              <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{row.participant}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.product}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 text-[#304B68]">{row.objectName}</div>
              <div className="mt-1 text-[12px] font-normal leading-5 text-[#304B68]">{row.policyNumber}</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-4">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Status</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.policyStatus}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Periode Polis</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.periodLabel}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tanggal Terbit</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.issuedAtLabel}</div>
              </div>
              <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
                <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Premi</div>
                <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{row.premium}</div>
              </div>
            </div>

            <div className="relative w-full lg:w-auto lg:justify-self-end">
              <RowActionMenu
                open={openActionInvoice === row.invoice}
                onOpenChange={(nextOpen) => setOpenActionInvoice(nextOpen ? row.invoice : null)}
                className="w-full lg:w-auto"
                triggerClassName="h-11 w-full border-[#004B78] bg-[#004B78] !font-normal text-white hover:bg-[#003F65] lg:w-auto"
                menuClassName="left-0 right-0 w-auto rounded-xl p-2 lg:left-auto lg:right-0 lg:w-[230px]"
                actions={buildPolicyActions(row, onOpen, onOpenHistory, onOpenPdfAction)}
              />
            </div>
          </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function TransactionsMenu({ staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState(defaultPolicyViewMode);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [historyPolicy, setHistoryPolicy] = useState(null);
  const [pdfAction, setPdfAction] = useState(null);
  const [openActionInvoice, setOpenActionInvoice] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "issuedAt", direction: "desc" });
  const canSeeBranchFilter = roleView === "checker" || roleView === "approver";

  const statusFilters = useMemo(() => buildPolicyStatusFilters(POLICY_ROWS), []);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return POLICY_ROWS.filter((row) => {
      const statusMatch = statusFilter === "all" || policyStatusGroup(row) === statusFilter;
      const categoryMatch = categoryFilter === "Semua" || productCategory(row) === categoryFilter;
      const branchMatch = !canSeeBranchFilter || branchFilter === "Semua Cabang" || row.branch === branchFilter;
      const searchMatch = !keyword || [row.policyNumber, row.invoice, row.participant, row.product, row.objectName, row.branch, row.paymentStatus, row.policyStatus]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return statusMatch && categoryMatch && branchMatch && searchMatch;
    });
  }, [branchFilter, canSeeBranchFilter, categoryFilter, search, statusFilter]);

  const sortedRows = useMemo(() => sortRowsByColumn(filteredRows, sortConfig, POLICY_SORT_ACCESSORS), [filteredRows, sortConfig]);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
  const visibleRows = sortedRows.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const handleSort = (key) => {
    setSortConfig((current) => buildNextSortConfig(current, key));
    setPage(1);
  };
  const handleOpenPdfAction = (row, type) => {
    setPdfAction({ row, type });
  };

  return (
    <div className="space-y-3">
      <InternalListPageIntro
        title="Polis"
        description="Daftar polis terbit yang terkait dengan akun anda, termasuk detail polis, dokumen, dan riwayatnya."
        action={<InternalPageActions roleView={roleView} simulationKey="transaksi-polis" onRoleChange={(role) => { setRoleView(role); setPage(1); }} />}
      />

      <ListFilterPanel
        statusFilters={statusFilters}
        activeStatus={statusFilter}
        onStatusChange={(value) => { setStatusFilter(value); setPage(1); }}
        activeCategory={categoryFilter}
        onCategoryChange={(value) => { setCategoryFilter(value); setPage(1); }}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Cari transaksi polis"
        searchPlaceholder="Cari nomor polis, invoice, nama, produk, objek"
        utility={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {canSeeBranchFilter ? (
              <select
                value={branchFilter}
                onChange={(event) => { setBranchFilter(event.target.value); setPage(1); }}
                className="h-12 rounded-2xl border border-[#D9E1EA] bg-white px-3 text-[12px] font-normal text-[#0C2454] outline-none"
                aria-label="Filter cabang"
              >
                <option value="Semua Cabang">Semua Cabang</option>
                {JASINDO_BRANCHES.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
              </select>
            ) : null}
            <ListViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
        }
      />
      <InternalTableShell>
        {viewMode === "table" ? (
        <div className="overflow-auto">
          <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1170px] table-fixed font-normal")}>
            <colgroup>
              <col className="w-[160px]" />
              <col className="w-[220px]" />
              <col className="w-[250px]" />
              <col className="w-[190px]" />
              <col className="w-[130px]" />
              <col className="w-[120px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
              <tr>
                {POLICY_TABLE_COLUMNS.map((column) => (
                  <th key={column.key} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>
                    {column.sortable === false ? <span className="inline-flex px-1.5 py-1 font-normal">{column.label}</span> : <SortableColumnHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={handleSort} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
              {visibleRows.map((row) => (
                <tr key={row.invoice} className={INTERNAL_LIST_TABLE_STYLES.row}>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "text-[#041E42]")}>{row.participant}</td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "text-[#041E42]")}>{row.policyNumber}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <div className={INTERNAL_LIST_TABLE_STYLES.secondaryText}>{row.product}</div>
                    <div className="mt-1 max-w-[240px] truncate text-[11px] text-[#5F7A99]">{row.objectName}</div>
                  </td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.periodLabel}</td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.issuedAtLabel}</td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "text-[#041E42]")}>{row.premium}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <RowActionMenu
                      open={openActionInvoice === row.invoice}
                      onOpenChange={(nextOpen) => setOpenActionInvoice(nextOpen ? row.invoice : null)}
                      actions={buildPolicyActions(row, setSelectedPolicy, setHistoryPolicy, handleOpenPdfAction)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visibleRows.length ? null : <div className="px-5 py-10 text-center text-[13px] font-semibold text-[#65759B]">Tidak ada polis yang sesuai filter.</div>}
        </div>
        ) : (
          <PolicyCards rows={visibleRows} onOpen={setSelectedPolicy} onOpenHistory={setHistoryPolicy} onOpenPdfAction={handleOpenPdfAction} openActionInvoice={openActionInvoice} setOpenActionInvoice={setOpenActionInvoice} />
        )}

        <ListPaginationFooter
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          totalItems={sortedRows.length}
          totalPages={totalPages}
          onPageChange={setPage}
          onRowsPerPageChange={(value) => { setRowsPerPage(value); setPage(1); }}
        />
      </InternalTableShell>
      {selectedPolicy ? <DetailView row={selectedPolicy} onBack={() => setSelectedPolicy(null)} /> : null}
      <PolicyPdfActionModal action={pdfAction} onClose={() => setPdfAction(null)} />
      <PolicyHistoryModal row={historyPolicy} onClose={() => setHistoryPolicy(null)} />
    </div>
  );
}
