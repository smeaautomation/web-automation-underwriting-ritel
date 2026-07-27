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
function headerMesin(extra = {}) {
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

export function parseKtpFields(lines) {
  const joined = lines.map((l) => compact(l.text)).filter(Boolean).join(" ");
  const nik = joined.match(/\b(\d{16})\b/);
  return { identityNumber: nik ? nik[1] : "", fullName: "", address: "" };
}
