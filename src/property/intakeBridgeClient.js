/**
 * Client jalur PROPERTI ke mesin lokal (`vehicle-intake-bridge.mjs`, endpoint `/properti/*`).
 *
 * Alur foto properti: gerbang "ini bangunan?" (Places365, lokal) -> OCR papan nama (lokal)
 * -> pengamatan bangunan (VLM). Tidak ada plat untuk disamarkan, dan tidak ada analisa
 * kerusakan — yang diverifikasi adalah OKUPASI: apakah foto memperlihatkan peruntukan yang
 * sama dengan yang diisi di Langkah 1.
 *
 * ALAMAT & TOKEN mesin sengaja DIPAKAI BERSAMA dengan jalur kendaraan (lihat
 * `../vehicle/intakeBridgeClient.js`). Mesinnya memang satu; menduplikasi logika alamatnya
 * berarti menyiapkan dua tempat untuk salah.
 */
import { BRIDGE_URL, headerMesin } from "../vehicle/intakeBridgeClient.js";

export { BRIDGE_URL, konfigurasiMesin, simpanKonfigurasiMesin, lupakanKonfigurasiMesin, ujiMesin, fileToBase64, pickImageFile, bridgeHealth } from "../vehicle/intakeBridgeClient.js";

/**
 * OCR KTP — dipakai untuk mengisi NIK dari foto.
 *
 * Berjalan LOKAL sepenuhnya di mesin: `/ocr-document` memakai PaddleOCR yang sudah terpasang
 * dan TIDAK pernah meneruskan foto ke penyedia AI mana pun. Itu syarat, bukan kebetulan —
 * KTP memuat NIK, nama, tanggal lahir, dan alamat sekaligus.
 *
 * Mesin juga tidak menyimpan fotonya: `/ocr-document` menulis ke folder sementara lalu
 * menghapusnya. Halaman ini pun sengaja hanya menyimpan NIK-nya, bukan gambarnya.
 */
export { ocrDocument } from "../vehicle/intakeBridgeClient.js";

/**
 * Intake satu foto properti, dengan laporan progres per tahap.
 *
 * Menunggu HANYA sampai pemeriksaan LOKAL selesai bukan pekerjaan fungsi ini — pemanggil yang
 * memutuskan, lewat `onLocalDone`. Polanya sama dengan jalur kendaraan: nasabah bisa langsung
 * memotret slot berikutnya sementara pengamatan VLM jalan di latar belakang.
 *
 * @param {string} imageBase64 dataURL foto
 * @param {string} slot "frontView" | "sideRightView" | "sideLeftView"
 * @param {(stage:string,label:string)=>void} onProgress
 * @param {(local:object)=>void} onLocalDone dipanggil saat pemeriksaan lokal selesai
 * @returns {Promise<{accepted:boolean, reason?:string, slot:string,
 *   pengamatan:object|null, papanNamaLokal:object|null, analisaAwan:{tersedia:boolean,sebab:string|null}}>}
 */
export async function intakeFotoProperti(imageBase64, slot, onProgress, onLocalDone) {
  const res = await fetch(`${BRIDGE_URL}/properti/intake`, {
    method: "POST",
    headers: headerMesin({ "content-type": "application/json" }),
    body: JSON.stringify({ imageBase64, slot }),
  });
  if (!res.ok || !res.body) throw new Error(`Bridge /properti/intake HTTP ${res.status}`);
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

/**
 * Pemeriksaan akhir okupasi properti.
 *
 * MURAH DAN BOLEH DIULANG: seluruh bahannya sudah dikumpulkan saat intake, dan mesin hanya
 * menjalankan aturan deterministik — tidak ada panggilan awan. Karena itu memanggilnya lagi
 * setelah nasabah menjawab usulan koreksi tidak menambah biaya apa pun.
 *
 * @param {Array<{slot:string, pengamatan:object|null, papanNamaLokal:object|null}>} photos
 * @param {string} okupasiFormulir nilai "Penggunaan Properti" dari Langkah 1
 * @param {null|{diterima:boolean, alasanNasabah?:string}} tanggapanUsulan jawaban nasabah atas
 *   usulan koreksi pada pemeriksaan sebelumnya
 * @returns {Promise<{ok:boolean, keputusan:object, analisaAwan:object}>}
 *   keputusan.hasil = "LOLOS" | "USULAN_KOREKSI" | "TERTAHAN"
 */
export async function finalCheckProperti(photos, okupasiFormulir, tanggapanUsulan = null) {
  const res = await fetch(`${BRIDGE_URL}/properti/final-check`, {
    method: "POST",
    headers: headerMesin({ "content-type": "application/json" }),
    body: JSON.stringify({ photos, okupasiFormulir, tanggapanUsulan }),
  });
  if (!res.ok) throw new Error(`Bridge /properti/final-check HTTP ${res.status}`);
  return await res.json();
}
