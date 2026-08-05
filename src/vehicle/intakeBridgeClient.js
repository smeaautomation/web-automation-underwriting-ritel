/**
 * Client ke engine LOKAL (vehicle-intake-bridge.mjs).
 *
 * Alur foto kendaraan: guard -> YOLO gate -> angle -> plat OCR + MASK -> analisa kerusakan (Qwen).
 * Plat di-blur LOKAL sebelum foto diteruskan ke analisa. Dokumen (STNK/KTP) diproses LOKAL saja.
 *
 * Base URL bisa di-override via VITE_INTAKE_BRIDGE_URL.
 */
/**
 * Alamat mesin lokal. Diturunkan dari alamat halaman ini, BUKAN dipatok "127.0.0.1".
 *
 * Sebabnya: saat halaman dibuka dari HP (mis. http://192.168.1.5:5173), "127.0.0.1" menunjuk ke
 * HP ITU SENDIRI — bukan ke laptop tempat mesin berjalan — sehingga seluruh pemeriksaan gagal
 * dengan pesan "engine tidak aktif" yang menyesatkan. Dengan diturunkan dari `location`,
 * membuka halaman dari perangkat apa pun otomatis menunjuk ke mesin yang benar.
 *
 * Untuk localhost dipakai 127.0.0.1 secara eksplisit: di Windows "localhost" bisa lebih dulu
 * diselesaikan ke IPv6 (::1), sedangkan mesin ini mendengar di IPv4 — terbukti menyebabkan
 * koneksi gagal padahal mesinnya hidup.
 */
/**
 * Alamat & token mesin bisa diberikan LEWAT LINK, lalu diingat di perangkat itu.
 *
 *   https://halaman.vercel.app/?...&mesin=https://xxxx.loca.lt&kunci=<token>
 *
 * Kenapa ini ada: nilai `VITE_*` ditanam saat BUILD, jadi setiap kali alamat tunnel berganti
 * (dan localtunnel berganti setiap kali dinyalakan ulang) harus mengubah env di Vercel LALU
 * Redeploy. Lebih buruk lagi, saat env token kosong minifier MENGHAPUS seluruh cabang pengirim
 * token dari bundle — build itu tidak akan pernah bisa lolos ke mesin bertoken, berapa kali pun
 * dicoba. Dengan dibaca dari link, ganti alamat cukup kirim link baru: tanpa env, tanpa deploy.
 *
 * KEAMANAN — disadari dan dibatasi:
 * - Hanya menerima https:// (atau http:// untuk localhost/LAN). Link jahat yang mengarahkan
 *   foto ke server asing tetap mungkin, jadi alamat yang sedang dipakai DITAMPILKAN di layar
 *   supaya kelihatan bila tidak sesuai. Jangan sebarkan link ini ke pihak yang tidak dikenal.
 * - Token memang jadi ikut terlihat di link. Itu tidak menurunkan keamanan dibanding cara lama:
 *   pada cara lama pun token tertanam di bundle dan bisa dibaca lewat devtools.
 */
const KUNCI_SIMPAN = "inspeksi.mesin";

function bacaKonfigurasiDariLink() {
  if (typeof location === "undefined" || typeof localStorage === "undefined") return {};
  let simpan = {};
  try { simpan = JSON.parse(localStorage.getItem(KUNCI_SIMPAN) || "{}"); } catch { simpan = {}; }
  try {
    const q = new URLSearchParams(location.search);
    const mesin = (q.get("mesin") || "").trim();
    const kunci = (q.get("kunci") || "").trim();
    if (mesin) {
      const u = new URL(mesin);
      const lokal = /^(localhost|127\.0\.0\.1|\[?::1\]?)$/i.test(u.hostname) ||
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname);
      // http:// hanya boleh untuk mesin di komputer sendiri / jaringan lokal.
      if (u.protocol === "https:" || (u.protocol === "http:" && lokal)) {
        simpan = { url: u.origin, token: kunci || simpan.token || "" };
        localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(simpan));
      }
    }
  } catch { /* link tidak sah — abaikan, pakai yang tersimpan */ }
  return simpan;
}

const DARI_LINK = bacaKonfigurasiDariLink();

function alamatBridge() {
  if (DARI_LINK.url) return DARI_LINK.url;
  if (import.meta.env?.VITE_INTAKE_BRIDGE_URL) return import.meta.env.VITE_INTAKE_BRIDGE_URL;
  const port = import.meta.env?.VITE_INTAKE_BRIDGE_PORT || "18911";
  if (typeof location === "undefined" || !location.hostname) return `http://127.0.0.1:${port}`;
  if (/^(localhost|127\.0\.0\.1|\[?::1\]?)$/i.test(location.hostname)) return `http://127.0.0.1:${port}`;
  // Halaman diakses lewat jaringan (HP) → mesin ada di host yang sama dengan halaman ini.
  return `${location.protocol}//${location.hostname}:${port}`;
}

export const BRIDGE_URL = alamatBridge();

/**
 * Header yang WAJIB ikut di setiap panggilan ke mesin.
 *
 * - x-intake-token: token akses. BATASNYA HARUS DIPAHAMI — nilai VITE_* ikut terbundel ke
 *   dalam JavaScript halaman ini, jadi siapa pun yang membuka devtools bisa membacanya.
 *   Gunanya menghentikan pemindai acak & bot, BUKAN menghentikan orang yang sengaja mengorek.
 *   Karena itu arsip foto nasabah TIDAK dilindungi token ini (mesin memakai rahasia terpisah
 *   yang tidak pernah dikirim ke browser).
 * - bypass-tunnel-reminder: saat mesin dibuka lewat localtunnel, permintaan tanpa header ini
 *   bisa dijawab HALAMAN PERINGATAN HTML, bukan JSON — dan seluruh pemeriksaan gagal dengan
 *   galat parse yang membingungkan. Terbukti pada uji: User-Agent browser mendapat halaman itu.
 */
// Dari link lebih dulu, baru nilai yang ditanam saat build. Dibaca sebagai variabel biasa
// (bukan langsung import.meta.env di dalam `if`) supaya minifier TIDAK menghapus cabang
// pengirim token saat env build kosong — itu yang membuat build pertama tidak akan pernah
// bisa mengirim token sama sekali.
const TOKEN = DARI_LINK.token || import.meta.env?.VITE_INTAKE_BRIDGE_TOKEN || "";
/**
 * Diekspor supaya jalur PROPERTI memakai alamat & token yang PERSIS SAMA.
 *
 * Sengaja dipakai bersama, bukan disalin: seluruh kerumitan di berkas ini (alamat diturunkan
 * dari `location`, alamat & token dari link, jebakan minifier yang menghapus cabang token saat
 * env build kosong) adalah hal-hal yang sudah pernah gagal di lapangan. Menyalinnya ke berkas
 * properti berarti menyiapkan tempat untuk mengulangi kegagalan yang sama.
 */
export function headerMesin(extra = {}) {
  const h = { ...extra, "bypass-tunnel-reminder": "1" };
  if (TOKEN) h["x-intake-token"] = TOKEN;
  return h;
}

/**
 * Apakah halaman ini SIAP menghubungi mesin?
 *
 * Diperlukan karena kegagalan konfigurasi tampak persis seperti "mesin mati", padahal
 * sebabnya sangat berbeda dan penanganannya juga berbeda. Terbukti pada deploy pertama ke
 * Vercel: VITE_INTAKE_BRIDGE_URL belum diisi, sehingga halaman mencari mesin di
 * `https://<domain-vercel>:18911` — alamat yang tidak pernah ada.
 *
 * Yang lebih menjebak: karena `VITE_INTAKE_BRIDGE_TOKEN` kosong saat build, minifier
 * MENGHAPUS seluruh cabang pengirim token dari bundle (string "x-intake-token" pun hilang).
 * Jadi build itu tidak akan pernah bisa lolos ke mesin yang bertoken, berapa kali pun dicoba —
 * satu-satunya jalan adalah mengisi env di Vercel lalu REDEPLOY.
 */
export const konfigurasiMesin = {
  urlDiatur: Boolean(DARI_LINK.url || import.meta.env?.VITE_INTAKE_BRIDGE_URL),
  dariLink: Boolean(DARI_LINK.url),
  tokenDiatur: Boolean(TOKEN),
  url: BRIDGE_URL,
  /** true bila halaman ini dibuka dari alamat yang BUKAN komputer mesin (mis. domain Vercel). */
  halamanJauh:
    typeof location !== "undefined" &&
    !/^(localhost|127\.0\.0\.1|\[?::1\]?)$/i.test(location.hostname || "") &&
    !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname || ""),
};

/**
 * Simpan alamat & token yang diisi pemakai di halaman.
 *
 * Menggantikan cara membagikan link panjang berisi ?mesin=...&kunci=... — cara itu terbukti
 * rapuh karena karakter `&` memutus link saat disalin lewat aplikasi pesan maupun cmd.
 * Pemakai cukup membuka alamat halaman yang pendek lalu menempel dua nilai sekali.
 */
export function simpanKonfigurasiMesin(url, token) {
  try {
    const u = new URL(url);
    localStorage.setItem(KUNCI_SIMPAN, JSON.stringify({ url: u.origin, token: token || "" }));
    return true;
  } catch {
    return false;
  }
}

/** Hapus sambungan tersimpan (kembali ke bawaan). */
export function lupakanKonfigurasiMesin() {
  try { localStorage.removeItem(KUNCI_SIMPAN); } catch { /* diabaikan */ }
}

/**
 * Coba sambungan SEBELUM disimpan, supaya salah ketik ketahuan langsung — bukan nanti saat
 * foto pertama gagal dengan pesan yang membingungkan.
 */
export async function ujiMesin(url, token) {
  let dasar;
  try { dasar = new URL(url).origin; } catch { return { ok: false, pesan: "Alamatnya tidak sah. Contoh: https://xxxx.loca.lt" }; }
  try {
    const h = { "bypass-tunnel-reminder": "1" };
    if (token) h["x-intake-token"] = token;
    const res = await fetch(`${dasar}/health`, { headers: h });
    if (res.status === 401) return { ok: false, pesan: "Alamatnya benar, tapi TOKEN-nya salah." };
    if (!res.ok) return { ok: false, pesan: `Mesin menjawab dengan galat (HTTP ${res.status}).` };
    return { ok: true };
  } catch {
    // fetch gagal = jaringan/CORS. Dibedakan supaya tidak dikira token salah.
    return { ok: false, pesan: "Tidak bisa dihubungi. Pastikan mesin menyala, dan perangkat ini bisa menjangkau alamat itu (mis. Wi-Fi yang sama)." };
  }
}

/** File -> dataURL base64. */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Buka pemilih file (upload dari galeri/berkas). */
export function pickImageFile() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => resolve(input.files && input.files[0] ? input.files[0] : null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

async function postJson(path, body, { timeoutMs = 120000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BRIDGE_URL}${path}`, {
      method: "POST",
      headers: headerMesin({ "content-type": "application/json" }),
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Bridge ${path} HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Cek engine lokal hidup. */
export async function bridgeHealth() {
  try {
    const res = await fetch(`${BRIDGE_URL}/health`, { method: "GET", headers: headerMesin() });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Intake + analisa satu foto kendaraan untuk sebuah slot.
 * @returns {Promise<{accepted:boolean, reason?:string, angle:string, plate:string|null,
 *   wasMasked:boolean, forwardImageBase64:string, damages?:Array, damageSummary?:object}>}
 */
export function intakeVehiclePhoto(imageBase64, slot) {
  // Analisa pertama bisa lama (engine memuat model + analisa Qwen) → beri 5 menit.
  return postJson("/intake", { imageBase64, slot, analyzeDamage: true }, { timeoutMs: 300000 });
}

/**
 * Sama seperti intakeVehiclePhoto, tapi melaporkan progres tiap tahap.
 * @param {(stage:string,label:string)=>void} onProgress
 * @returns hasil akhir intake (objek yang sama dengan intakeVehiclePhoto)
 */
/**
 * Pemeriksaan Akhir — dipanggil sekali saat semua foto lengkap.
 * Mengirim seluruh foto + data pengajuan (sudah disaring, tanpa data pribadi).
 * @returns {{keputusan:{hasil:string,tingkat:string,alasan:string[],dapat_ajukan_review:boolean}, exif:object, layar:object, vlm:object}}
 */
export function finalCheck(photos, pengajuan, sesiId = null) {
  return postJson("/final-check", { photos, pengajuan, sesiId }, { timeoutMs: 300000 });
}

/**
 * Mulai satu SESI pemeriksaan. Semua foto sesudahnya diikat ke sesiId ini, sehingga:
 *  - kontrol anti-campur bisa memastikan keempat foto dari satu sesi pemotretan
 *  - seluruh angka mentah tiap tahap tercatat dan bisa ditinjau di penampil log
 * Gagal memulai sesi TIDAK boleh menghentikan alur foto — hanya catatannya yang hilang.
 */
export async function mulaiSesi(pengajuan = {}, produk = "TLO") {
  try {
    const r = await postJson("/sesi/mulai", { pengajuan, produk }, { timeoutMs: 15000 });
    return r?.sesiId || null;
  } catch {
    return null;
  }
}

/** Daftar sesi tercatat (terbaru dulu). */
export async function daftarSesi() {
  const res = await fetch(`${BRIDGE_URL}/sesi`, { headers: headerMesin() });
  // Arsip sengaja hanya bisa dibaca dari komputer tempat mesin berjalan — isinya foto nasabah
  // dari pemeriksaan sebelumnya. Pesannya dibuat gamblang supaya tidak terbaca sebagai kerusakan.
  if (res.status === 403) {
    throw new Error(
      "Arsip catatan sesi hanya bisa dibuka dari komputer tempat mesin analisa berjalan, " +
        "bukan dari HP. Memotret dari HP tetap bisa — hanya arsipnya yang dibatasi, karena berisi " +
        "foto kendaraan nasabah dari pemeriksaan sebelumnya.",
    );
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

/** Catatan lengkap satu sesi. */
export async function ambilSesi(sesiId) {
  const res = await fetch(`${BRIDGE_URL}/sesi/${encodeURIComponent(sesiId)}`, { headers: headerMesin() });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

/**
 * @param {(stage,label)=>void} onProgress
 * @param {(local)=>void} onLocalDone  dipanggil saat pemeriksaan LOKAL selesai —
 *        petugas bisa langsung lanjut memotret; analisa VLM menyusul di latar belakang.
 */
/**
 * @param {object} [jejak] Jejak sesi: { sesiId, sumber: "kamera"|"unggah", waktuAmbil, namaBerkas }
 *   `sumber` & `waktuAmbil` adalah dasar kontrol anti-campur satu sesi — hanya jalur KAMERA
 *   yang punya waktu jepret tepercaya, karena EXIF hilang pada mayoritas berkas nyata.
 */
export async function intakeVehiclePhotoStreaming(imageBase64, slot, onProgress, onLocalDone, jejak = {}) {
  const res = await fetch(`${BRIDGE_URL}/intake`, {
    method: "POST",
    headers: headerMesin({ "content-type": "application/json" }),
    body: JSON.stringify({
      imageBase64,
      slot,
      analyzeDamage: true,
      sesiId: jejak.sesiId || null,
      sumber: jejak.sumber || null,
      waktuAmbil: jejak.waktuAmbil || null,
      namaBerkas: jejak.namaBerkas || null,
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Bridge /intake HTTP ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let final = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.done) final = msg.result;
      else if (msg.error) throw new Error(msg.error);
      else if (msg.stage === "local_done") onLocalDone?.(msg.local);
      else if (msg.stage) onProgress?.(msg.stage, msg.label);
    }
  }
  return final;
}

/** OCR dokumen STNK/KTP secara LOKAL. */
export async function ocrDocument(imageBase64, docType) {
  const res = await postJson("/ocr-document", { imageBase64, docType });
  return { ...res, fields: docType === "stnk" ? parseStnkFields(res.lines || []) : parseKtpFields(res.lines || []) };
}

const compact = (s) => String(s || "").toUpperCase().replace(/\s+/g, " ").trim();

export function parseStnkFields(lines) {
  const texts = lines.map((l) => compact(l.text)).filter(Boolean);
  const joined = texts.join(" ");
  const plate = joined.match(/\b([A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,3})\b/);
  const chassis = joined.match(/\b([A-HJ-NPR-Z0-9]{17})\b/);
  const engine = texts.find((t) => /^[A-Z0-9]{8,}$/.test(t) && /\d/.test(t) && t !== (chassis?.[1] || ""));
  return {
    plateNumber: plate ? plate[1].replace(/\s+/g, " ") : "",
    chassisNumber: chassis ? chassis[1] : "",
    engineNumber: engine || "",
    ownerNameOnStnk: "",
  };
}

/**
 * Label pada KTP, ditulis sebagai HURUFNYA SAJA (tanpa spasi, titik, garis miring).
 *
 * Tanda baca dibuang karena OCR memperlakukannya semaunya. Terbukti pada 12 KTP asli, satu
 * label yang sama keluar sebagai: "Tempat/Tgl Lahir", "Tempat/T gl Lahir", "Tempat/TglLahir",
 * "TempatTglLahir" — dan "Jenis Kelamin" pernah keluar sebagai "Jenis-kelamin". Setelah tanda
 * baca dibuang, semuanya menjadi satu bentuk yang sama.
 *
 * Beberapa ejaan per label karena kantor menulisnya berbeda-beda ("Kel/Desa" vs "Kelurahan").
 */
const KTP_LABEL = [
  { key: "nik", kata: ["NIK"] },
  { key: "fullName", kata: ["NAMA"] },
  { key: "birthPlaceDate", kata: ["TEMPATTGLLAHIR", "TEMPATTANGGALLAHIR", "TTL"] },
  { key: "gender", kata: ["JENISKELAMIN"] },
  { key: "bloodType", kata: ["GOLDARAH", "GOLONGANDARAH"] },
  { key: "street", kata: ["ALAMAT"] },
  { key: "rtRw", kata: ["RTRW"] },
  { key: "village", kata: ["KELDESA", "KELURAHANDESA", "KELURAHAN", "DESA"] },
  { key: "district", kata: ["KECAMATAN"] },
  { key: "religion", kata: ["AGAMA"] },
  { key: "maritalStatus", kata: ["STATUSPERKAWINAN"] },
  { key: "occupation", kata: ["PEKERJAAN"] },
  { key: "nationality", kata: ["KEWARGANEGARAAN", "WARGANEGARA"] },
  { key: "validUntil", kata: ["BERLAKUHINGGA"] },
];

/**
 * Cocokkan AWAL sebuah baris dengan sebuah label, lalu kembalikan sisa barisnya.
 *
 * Ini inti penanganan keluaran OCR KTP, dan bentuknya lahir dari dua kegagalan nyata yang
 * saling bertentangan:
 *
 *   1. Label kadang TERPOTONG dan nilainya menempel tanpa pemisah:
 *      "Tempat/Tgl LahiBEKASl, 12-03-1990". Jadi pencocokan tidak boleh menuntut label utuh.
 *   2. Tapi pola "awalan" yang polos membuat label yang UTUH menyisakan ekornya sendiri sebagai
 *      "nilai": "Tempat/Tgl Lahir" menyisakan "R", dan "Status Perkawinan: KAWIN" menyisakan
 *      "AN: KAWIN". Terukur pada 12 KTP asli: tanggal lahir terbaca 0 dari 12 gara-gara ini.
 *
 * Jalan tengahnya: huruf label dilahap satu per satu selama masih cocok berurutan.
 *   - Habis semua (label utuh)  -> nilainya WAJIB dipisahkan spasi/titik dua. Kalau tepat
 *     setelahnya langsung huruf lagi, berarti barisnya bukan label ini melainkan kata lain yang
 *     kebetulan berawalan sama — "NIKO SUSANTO" tidak boleh dibaca sebagai label "NIK".
 *   - Berhenti di tengah (label terpotong) -> sisanya memang nilai yang menempel.
 * Cocok sebagian yang terlalu pendek ditolak, supaya "KECAMATAN" tidak tertangkap oleh "KEL".
 */
function cocokkanLabel(norm, kata) {
  const huruf = [];
  for (let i = 0; i < norm.length; i += 1) {
    const c = norm[i];
    if (c >= "A" && c <= "Z") huruf.push({ c, i });
  }
  let n = 0;
  while (n < kata.length && n < huruf.length && huruf[n].c === kata[n]) n += 1;

  const minimal = kata.length <= 5 ? kata.length : Math.max(5, Math.ceil(kata.length * 0.55));
  if (n < minimal) return null;

  const sesudah = norm.slice(huruf[n - 1].i + 1);
  if (n === kata.length) {
    // Label utuh: huruf yang langsung menempel berarti ini kata lain, bukan label kita.
    if (/^[A-Z]/.test(sesudah)) return null;
    return sesudah;
  }
  return sesudah; // label terpotong, nilainya menempel
}

/**
 * Field KTP yang nilainya TERTUTUP — hanya boleh salah satu dari daftar ini.
 *
 * Dipakai bukan untuk merapikan tampilan, melainkan untuk MENOLAK isi yang keliru. Terukur
 * pada 90 KTP asli: kolom jenis kelamin sempat terisi "PERMATADEPOKBERLIAN", "ARAMUT", dan
 * "BR PEREAN, 26-05-1987" — potongan alamat dan tempat lahir yang tersambar dari baris
 * sebelah. Selama field ini punya daftar nilai yang sah, kesalahan seperti itu tidak perlu
 * dibiarkan lolos: yang tidak menyerupai satu pun anggota daftar lebih baik dikosongkan.
 */
const KTP_NILAI_SAH = {
  gender: ["LAKI-LAKI", "PEREMPUAN"],
  religion: ["ISLAM", "KRISTEN", "KATOLIK", "HINDU", "BUDHA", "KONGHUCU", "KEPERCAYAAN"],
  maritalStatus: ["BELUM KAWIN", "KAWIN", "CERAI HIDUP", "CERAI MATI"],
};

/** Jarak sunting (Levenshtein) — dipakai untuk menoleransi satu-dua huruf salah baca. */
function jarakSunting(a, b) {
  const baris = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = baris[0];
    baris[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const simpan = baris[j];
      baris[j] = Math.min(baris[j] + 1, baris[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = simpan;
    }
  }
  return baris[b.length];
}

/**
 * Samakan sebuah nilai dengan daftar nilai yang sah, atau kosongkan bila tidak menyerupai
 * satu pun.
 *
 * Tiga cara diterima, berurutan dari yang paling pasti:
 *   1. sama persis setelah tanda baca dibuang — "LAKILAKI", "LAKI LAKI", dan "LAKI-LAKI"
 *      adalah tulisan yang sama, dan ketiganya memang muncul pada KTP nyata;
 *   2. berawalan sama — menampung nilai yang tersambung dengan kolom sebelahnya, seperti
 *      "LAKI-LAKI GOL. DARAH: AB";
 *   3. beda satu-dua huruf — "LAKLLAKI" (huruf I terbaca L) tetap dikenali.
 * Yang meleset lebih jauh dari itu SENGAJA dikosongkan: pada field yang cuma punya dua
 * kemungkinan, menebak berarti salah separuh waktu.
 */
function samakanKeDaftar(nilai, daftar) {
  const huruf = String(nilai || "").toUpperCase().replace(/[^A-Z]/g, "");
  if (!huruf) return "";
  for (const sah of daftar) {
    const sahHuruf = sah.replace(/[^A-Z]/g, "");
    if (huruf === sahHuruf || huruf.startsWith(sahHuruf)) return sah;
  }
  for (const sah of daftar) {
    const sahHuruf = sah.replace(/[^A-Z]/g, "");
    if (jarakSunting(huruf, sahHuruf) <= Math.max(1, Math.floor(sahHuruf.length * 0.25))) return sah;
  }
  return "";
}

/** Kotak baris OCR -> batas kiri/kanan/tengah tegak. Null bila baris tidak membawa kotak. */
function geometriBaris(box) {
  if (!Array.isArray(box) || !box.length) return null;
  const xs = box.map((p) => Number(p?.[0])).filter(Number.isFinite);
  const ys = box.map((p) => Number(p?.[1])).filter(Number.isFinite);
  if (!xs.length || !ys.length) return null;
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0, y1, cy: (y0 + y1) / 2, tinggi: Math.max(1, y1 - y0) };
}

/** Buang titik dua / titik pemisah di awal nilai. ":004/007" dan ": ISLAM" sama-sama lazim. */
const bersihkanNilai = (teks) => String(teks || "").replace(/^[\s:;.=-]+/, "").trim();

/**
 * BACA SELURUH FIELD KTP dari baris OCR.
 *
 * Dua cara pengambilan nilai, dipakai berurutan karena OCR tidak konsisten:
 *   1. SEBARIS  — sisa teks setelah labelnya ("Jenis Kelamin : LAKI-LAKI", atau yang menempel
 *                 tanpa titik dua seperti "Status PerkawinkAWIN").
 *   2. SEBELAH KANAN — bila labelnya berdiri sendiri, nilainya dicari pada baris lain yang
 *                 SEBARIS SECARA TEGAK dan berada di kanannya. Ini yang paling sering terjadi:
 *                 "Nama" dan ": SONY LAKSONO" keluar sebagai dua baris terpisah.
 *
 * Kandidat nilai yang ternyata label lain SELALU ditolak. Tanpa penjagaan itu, label yang
 * nilainya kosong akan "meminjam" label di bawahnya dan mengisi formulir dengan kata seperti
 * "Kecamatan" — kesalahan yang jauh lebih sulit disadari nasabah daripada kolom kosong.
 */
function bacaFieldKtp(lines = []) {
  const baris = lines
    .map((l) => ({ teks: String(l?.text || "").trim(), norm: compact(l?.text), geo: geometriBaris(l?.box) }))
    .filter((b) => b.norm);

  /** Label pertama yang cocok, beserta sisa baris sesudahnya. */
  const labelDari = (norm) => {
    for (const label of KTP_LABEL) {
      for (const kata of label.kata) {
        const sesudah = cocokkanLabel(norm, kata);
        if (sesudah !== null) return { label, sesudah };
      }
    }
    return null;
  };
  const hasil = {};

  for (const b of baris) {
    const cocok = labelDari(b.norm);
    if (!cocok || hasil[cocok.label.key]) continue;
    const label = cocok.label;

    const sisa = bersihkanNilai(cocok.sesudah);
    if (sisa) {
      hasil[label.key] = sisa;
      continue;
    }
    if (!b.geo) continue;

    // Sebaris secara tegak: pusat kandidat masih di dalam tinggi baris label. Ambang 0,6
    // memberi kelonggaran untuk selisih beberapa piksel — pada keluaran nyata "Nama" ada di
    // y=161 sementara nilainya di y=165.
    const kandidat = baris
      .filter((k) => k !== b && k.geo && k.geo.x0 >= b.geo.x1 - b.geo.tinggi * 0.5)
      .filter((k) => Math.abs(k.geo.cy - b.geo.cy) <= b.geo.tinggi * 0.6)
      .filter((k) => !labelDari(k.norm))
      .sort((p, q) => p.geo.x0 - q.geo.x0);

    const nilai = bersihkanNilai(kandidat[0]?.norm);
    if (nilai) hasil[label.key] = nilai;
  }

  return hasil;
}

/**
 * Field KTP untuk mengisi formulir.
 *
 * `identityNumber` sengaja punya cadangan berupa pencarian 16 angka di seluruh teks: itu pola
 * yang tidak bisa keliru pada sehelai KTP, dan tetap bekerja walau label "NIK" gagal terbaca.
 * Field lain TIDAK punya cadangan semacam itu — tidak ada pola yang bisa membedakan nama orang
 * dari nama kecamatan tanpa labelnya, dan menebak berarti mengisi formulir dengan tebakan.
 */
export function parseKtpFields(lines) {
  const f = bacaFieldKtp(lines);
  const joined = lines.map((l) => compact(l.text)).filter(Boolean).join(" ");
  const nikCadangan = joined.match(/\b(\d{16})\b/);
  const identityNumber = (f.nik || "").replace(/\D/g, "").slice(0, 16) || (nikCadangan ? nikCadangan[1] : "");

  // Tempat & tanggal lahir ditulis "KOTA, DD-MM-YYYY" pada satu baris; dipisah di koma
  // TERAKHIR supaya nama kota yang memuat koma tidak terpotong di tempat yang salah.
  const ttl = f.birthPlaceDate || "";
  const pisah = ttl.lastIndexOf(",");
  const birthPlace = pisah > 0 ? ttl.slice(0, pisah).trim() : (ttl && !/\d/.test(ttl) ? ttl : "");
  const birthDate = pisah > 0 ? ttl.slice(pisah + 1).trim() : (/\d{2}[-/]\d{2}[-/]\d{4}/.exec(ttl)?.[0] || "");

  // Alamat lengkap disusun dari empat field terpisah pada KTP. Yang kosong dilewati, jadi
  // pembacaan sebagian tetap menghasilkan alamat yang masuk akal, bukan deretan koma kosong.
  const address = [
    f.street,
    f.rtRw ? `RT/RW ${f.rtRw}` : "",
    f.village ? `Kel. ${f.village}` : "",
    f.district ? `Kec. ${f.district}` : "",
  ].filter(Boolean).join(", ");

  return {
    identityNumber,
    fullName: f.fullName || "",
    birthPlace,
    birthDate,
    gender: samakanKeDaftar(f.gender, KTP_NILAI_SAH.gender),
    bloodType: f.bloodType || "",
    address,
    street: f.street || "",
    rtRw: f.rtRw || "",
    village: f.village || "",
    district: f.district || "",
    religion: samakanKeDaftar(f.religion, KTP_NILAI_SAH.religion),
    maritalStatus: samakanKeDaftar(f.maritalStatus, KTP_NILAI_SAH.maritalStatus),
    occupation: f.occupation || "",
    nationality: f.nationality || "",
  };
}
