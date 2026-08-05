/**
 * Uji penguraian field KTP dari baris OCR.
 *
 * BAHAN UJINYA BUKAN KARANGAN: `BARIS_OCR_NYATA` adalah keluaran apa adanya PaddleOCR
 * (PP-OCRv5, jalur yang sama dengan pembacaan plat nomor) pada sehelai KTP contoh, lengkap
 * dengan salah bacanya. Itu penting, karena justru kesalahan-kesalahan itulah yang harus
 * ditangani penguraiannya:
 *
 *   - label & nilai keluar sebagai DUA baris terpisah:  'Nama'  +  ': SONY LAKSONO'
 *   - label terpotong lalu nilainya menempel tanpa titik dua:
 *       'Tempat/Tgl LahiBEKASl, 12-03-1990'   dan   'Status PerkawinkAWIN'
 *   - label & nilai menyatu rapi:  'Jenis Kelamin : LAKI-LAKI'
 *   - titik dua tanpa spasi:  ':004/007'
 *
 * Uji yang memakai baris rapi buatan sendiri akan lulus tanpa membuktikan apa pun.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseKtpFields } from "../intakeBridgeClient.js";

/** Kotak persegi dari batas kiri/kanan/atas/bawah, bentuk yang sama dengan keluaran Paddle. */
const kotak = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const BARIS_OCR_NYATA = [
  { text: "PROVINSI JAWA BARAT", confidence: 1.0, box: kotak(249, 557, 22, 50) },
  { text: "KOTA BEKASI", confidence: 1.0, box: kotak(297, 466, 53, 80) },
  { text: "NIK", confidence: 1.0, box: kotak(35, 86, 108, 133) },
  { text: ": 3275011203900007", confidence: 0.99, box: kotak(179, 469, 111, 141) },
  { text: "Nama", confidence: 1.0, box: kotak(33, 97, 161, 182) },
  { text: ": SONY LAKSONO", confidence: 0.98, box: kotak(179, 354, 165, 186) },
  { text: "Tempat/Tgl LahiBEKASl, 12-03-1990", confidence: 0.98, box: kotak(38, 383, 199, 220) },
  { text: "Jenis Kelamin : LAKI-LAKI", confidence: 0.98, box: kotak(38, 293, 235, 256) },
  { text: "Alamat", confidence: 1.0, box: kotak(37, 111, 271, 292) },
  { text: ": JL. GURAME RAYA NO. 1", confidence: 0.97, box: kotak(178, 436, 272, 293) },
  { text: "RT/RW", confidence: 1.0, box: kotak(36, 109, 307, 328) },
  { text: ":004/007", confidence: 1.0, box: kotak(176, 267, 307, 328) },
  { text: "Kel/Desa", confidence: 1.0, box: kotak(37, 127, 344, 365) },
  { text: ": JAKASAMPURNA", confidence: 1.0, box: kotak(177, 361, 344, 365) },
  { text: "Kecamatan", confidence: 1.0, box: kotak(37, 148, 380, 401) },
  { text: ": BEKASI BARAT", confidence: 0.97, box: kotak(176, 343, 378, 399) },
  { text: "Agama", confidence: 1.0, box: kotak(35, 110, 416, 437) },
  { text: ": ISLAM", confidence: 0.95, box: kotak(175, 256, 416, 437) },
  { text: "Status PerkawinkAWIN", confidence: 0.98, box: kotak(38, 262, 452, 473) },
  { text: "Pekerjaan", confidence: 1.0, box: kotak(36, 137, 486, 507) },
  { text: ": KARYAWAN SWASTA", confidence: 1.0, box: kotak(177, 401, 487, 508) },
];

test("membaca field KTP dari keluaran OCR yang sebenarnya", () => {
  const f = parseKtpFields(BARIS_OCR_NYATA);

  assert.equal(f.identityNumber, "3275011203900007");
  assert.equal(f.fullName, "SONY LAKSONO");
  assert.equal(f.gender, "LAKI-LAKI");
  assert.equal(f.religion, "ISLAM");
  assert.equal(f.occupation, "KARYAWAN SWASTA");
  assert.equal(f.street, "JL. GURAME RAYA NO. 1");
  assert.equal(f.rtRw, "004/007");
  assert.equal(f.village, "JAKASAMPURNA");
  assert.equal(f.district, "BEKASI BARAT");
  assert.equal(f.address, "JL. GURAME RAYA NO. 1, RT/RW 004/007, Kel. JAKASAMPURNA, Kec. BEKASI BARAT");

  // Label terpotong + nilai menempel tanpa titik dua.
  assert.equal(f.birthPlace, "BEKASL");
  assert.equal(f.birthDate, "12-03-1990");
  assert.equal(f.maritalStatus, "KAWIN");
});

test("label yang nilainya kosong tidak meminjam label di bawahnya", () => {
  // "Alamat" tanpa nilai sama sekali. Yang berbahaya adalah bila ia mengambil "Kecamatan"
  // atau nilai milik baris lain, karena formulir jadi terisi kata yang keliru — dan isian
  // yang keliru jauh lebih sulit disadari nasabah daripada isian yang kosong.
  const f = parseKtpFields([
    { text: "Alamat", box: kotak(37, 111, 271, 292) },
    { text: "Kecamatan", box: kotak(37, 148, 380, 401) },
    { text: ": BEKASI BARAT", box: kotak(176, 343, 378, 399) },
  ]);
  assert.equal(f.street, "");
  assert.equal(f.district, "BEKASI BARAT");
  assert.equal(f.address, "Kec. BEKASI BARAT");
});

test("nilai di baris lain tidak diambil bila tidak sebaris secara tegak", () => {
  // Nilai berada jauh di bawah labelnya -> bukan pasangannya, harus diabaikan.
  const f = parseKtpFields([
    { text: "Nama", box: kotak(33, 97, 161, 182) },
    { text: ": SONY LAKSONO", box: kotak(179, 354, 400, 421) },
  ]);
  assert.equal(f.fullName, "");
});

test("NIK tetap terbaca walau label NIK-nya gagal terbaca", () => {
  // 16 angka beruntun adalah pola yang tidak bisa keliru pada sehelai KTP, jadi ia diberi
  // cadangan. Field lain sengaja TIDAK diberi cadangan semacam ini.
  const f = parseKtpFields([
    { text: "N1X", box: kotak(35, 86, 108, 133) },
    { text: "3275011203900007", box: kotak(179, 469, 111, 141) },
  ]);
  assert.equal(f.identityNumber, "3275011203900007");
});

test("baris tanpa kotak koordinat tetap terbaca bila label & nilai menyatu", () => {
  // Sebagian keluaran OCR bisa datang tanpa `box`. Penguraian sebaris harus tetap jalan.
  const f = parseKtpFields([
    { text: "NIK : 3275011203900007" },
    { text: "Nama : SONY LAKSONO" },
    { text: "Alamat : JL. GURAME RAYA NO. 1" },
  ]);
  assert.equal(f.identityNumber, "3275011203900007");
  assert.equal(f.fullName, "SONY LAKSONO");
  assert.equal(f.street, "JL. GURAME RAYA NO. 1");
});

/* ---------------------------------------------------------------------------------------
 * Kasus di bawah ini datang dari pengukuran pada 90 FOTO KTP ASLI (folder Sample KTP kantor).
 * Semuanya pernah benar-benar salah, jadi jangan dihapus tanpa mengukur ulang.
 * --------------------------------------------------------------------------------------- */

test("label yang UTUH tidak menyisakan ekornya sendiri sebagai nilai", () => {
  // Cacat yang membuat tanggal lahir terbaca 0 dari 12 pada ukuran pertama: pola label berupa
  // awalan "TEMPAT/TGL LAHI" menyisakan huruf "R" dari kata "LAHIR", dan huruf itu diambil
  // sebagai nilainya — sehingga nilai yang sebenarnya, di baris sebelah kanan, tidak pernah
  // dicari. Bentuk baris di bawah ini persis seperti pada KTP asli.
  const f = parseKtpFields([
    { text: "Tempat/Tgl Lahir", box: kotak(30, 155, 592, 612) },
    { text: "KAB.SEMARANG, 01-02-1990", box: kotak(170, 391, 593, 613) },
  ]);
  assert.equal(f.birthPlace, "KAB.SEMARANG");
  assert.equal(f.birthDate, "01-02-1990");
});

test("label utuh yang diikuti titik dua tidak menelan huruf nilainya", () => {
  // "Status Perkawinan: KAWIN" sempat terbaca sebagai "AN: KAWIN" karena pola awalannya
  // berhenti di "PERKAWIN" dan dua huruf sisanya ikut terbawa ke nilai.
  const f = parseKtpFields([{ text: "Status Perkawinan: KAWIN" }]);
  assert.equal(f.maritalStatus, "KAWIN");
});

test("ejaan jenis kelamin yang berbeda-beda disamakan", () => {
  // Keempatnya muncul pada KTP asli: dengan tanda hubung, tanpa pemisah, dengan spasi, dan
  // dengan huruf I terbaca sebagai L.
  for (const tulisan of ["LAKI-LAKI", "LAKILAKI", "LAKI LAKI", "LAKLLAKI"]) {
    const f = parseKtpFields([{ text: `Jenis Kelamin : ${tulisan}` }]);
    assert.equal(f.gender, "LAKI-LAKI", `gagal pada "${tulisan}"`);
  }
  // Tersambung dengan kolom golongan darah di sebelahnya — juga terjadi pada KTP asli.
  const f = parseKtpFields([{ text: "Jenis Kelamin : LAKI-LAKI GOL. DARAH: AB" }]);
  assert.equal(f.gender, "LAKI-LAKI");
});

test("jenis kelamin yang jelas bukan nilainya DIKOSONGKAN, bukan diteruskan", () => {
  // Potongan alamat & tempat lahir pernah tersambar ke kolom ini dari baris sebelah. Pada
  // field yang hanya punya dua kemungkinan, isian keliru lebih buruk daripada isian kosong.
  for (const sampah of ["PERMATADEPOKBERLIAN", "ARAMUT", "BR PEREAN, 26-05-1987", "TEMP"]) {
    const f = parseKtpFields([{ text: `Jenis Kelamin : ${sampah}` }]);
    assert.equal(f.gender, "", `seharusnya kosong untuk "${sampah}"`);
  }
});

test("kata yang kebetulan berawalan sama dengan label tidak dianggap label", () => {
  // "NIKO SUSANTO" berawalan "NIK". Tanpa penjagaan, baris nama akan dibaca sebagai baris NIK
  // dan formulir terisi "O SUSANTO" sebagai nomor identitas.
  const f = parseKtpFields([
    { text: "Nama", box: kotak(26, 79, 571, 591) },
    { text: "NIKO SUSANTO", box: kotak(169, 343, 572, 592) },
  ]);
  assert.equal(f.fullName, "NIKO SUSANTO");
  assert.equal(f.identityNumber, "");
});

test("daftar kosong tidak melempar galat dan tidak mengarang isi", () => {
  const f = parseKtpFields([]);
  assert.equal(f.identityNumber, "");
  assert.equal(f.fullName, "");
  assert.equal(f.address, "");
});
