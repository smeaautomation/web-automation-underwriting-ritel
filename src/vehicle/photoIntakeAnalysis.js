/**
 * Fungsi murni untuk menilai SISI kendaraan dari hasil analisa foto & memperingatkan
 * ketidakcocokan slot. Dipakai bersama oleh alur satu-kendaraan (MotorLatestExact.tsx)
 * dan alur banyak-kendaraan (MultiVehicleFlow.jsx) supaya logiknya satu sumber, tidak
 * bercabang dan berisiko berbeda hasil antara motor/mobil/single/multi.
 */

// Sisi kendaraan yang DIHARAPKAN untuk sebuah slot foto.
export function expectedSideForSlot(name) {
  if (/depan/i.test(name)) return "front";
  if (/belakang/i.test(name)) return "back";
  if (/kanan/i.test(name)) return "right";
  if (/kiri/i.test(name)) return "left";
  return null;
}

// Normalisasi hasil deteksi engine ke sisi dasar.
export function normalizeDetectedSide(angleDetail) {
  const d = String(angleDetail || "").toLowerCase();
  if (/back|rear|belakang/.test(d)) return "back";
  if (/front|depan/.test(d)) return "front";
  if (/left|kiri/.test(d)) return "left";
  if (/right|kanan/.test(d)) return "right";
  return "other";
}

export const SIDE_LABEL = { front: "depan", back: "belakang", left: "kiri", right: "kanan", other: "tidak jelas" };

/**
 * Kumpulkan temuan BERAT dari seluruh foto — penting untuk TLO ("bukan bangkai").
 */
export function temuanBerat(photoIntake) {
  const hasil = [];
  for (const k of Object.keys(photoIntake || {})) {
    const it = photoIntake[k];
    if (it?.status !== "done") continue;
    for (const d of it.damages || []) {
      // Penilaian keparahan datang dari mesin — lihat temuanIniBerat.
      if (temuanIniBerat(d)) hasil.push({ slot: k, type: d.type, panel: d.panel });
    }
  }
  return hasil;
}

/**
 * Label satu temuan untuk ditampilkan, LENGKAP DENGAN JUMLAH SUARANYA.
 * Contoh: "cuil/somplak — rocker panel kiri (4 dari 5 pemeriksaan)".
 *
 * Kalimatnya DISUSUN OLEH MESIN dan dikirim sebagai field `label` — web tinggal memakainya.
 * Sengaja begitu: mesinlah yang tahu berapa kali foto diperiksa dan bagaimana keparahannya
 * dinilai. Kalau tiap pemakai menyusun kalimatnya sendiri, aturan itu tersalin ke banyak
 * tempat dan cepat atau lambat akan berbeda. Sistem TI yang kelak memakai mesin ini juga
 * cukup mengambil `label` apa adanya, tanpa perlu meniru logikanya.
 *
 * Penyusunan lokal di bawah hanya CADANGAN untuk hasil lama yang tersimpan sebelum mesin
 * mengirim `label` (mis. sesi yang sedang berjalan saat mesin diperbarui).
 */
export function labelTemuan(d) {
  if (d?.label) return d.label;
  const dasar = `${d?.type || "temuan"} — ${d?.panel || "bagian tidak disebut"}`;
  if (!d?.votes || !d?.total_runs) return dasar;
  return `${dasar} (${d.votes} dari ${d.total_runs} pemeriksaan)`;
}

/**
 * Apakah satu temuan tergolong KERUSAKAN BERAT.
 *
 * Penilaiannya datang dari MESIN (field `berat`) — lihat `temuanBerat` di
 * vlm-damage-test/scripts/lib/merge.js, di sanalah aturannya didefinisikan. Aturan lokal di
 * bawah hanya CADANGAN untuk hasil lama yang belum membawa field itu; jangan dipakai sebagai
 * tempat mengubah aturan, karena mesin memakai penilaian yang sama untuk menyaring temuan
 * dan keduanya harus sepakat.
 */
export function temuanIniBerat(d) {
  if (typeof d?.berat === "boolean") return d.berat;
  return (
    String(d?.severity || "").toLowerCase() === "berat" ||
    /pecah|hancur|lepas|hilang|deformasi|bengkok/i.test(String(d?.type || ""))
  );
}

/**
 * Turunkan SISI kendaraan dari ARAH HIDUNG di gambar — murni geometri, bukan tebakan.
 * Hanya berlaku pada foto PROFIL MURNI (lihat sisiDariUjung untuk foto serong).
 */
export function sisiDariHidung(arah, profilPenuh) {
  if (!profilPenuh) return null;
  const a = String(arah || "").toLowerCase();
  if (a.includes("kiri")) return "kiri";
  if (a.includes("kanan")) return "kanan";
  return null;
}

/**
 * Instrumen KEDUA penentu sisi — berlaku pada foto SERONG juga, bukan hanya profil murni.
 */
export function sisiDariUjung(identity) {
  if (identity?.dua_ujung_terlihat !== true) return null;
  const u = String(identity?.ujung_kiri_gambar || "").toLowerCase();
  if (u.includes("depan")) return "kiri";
  if (u.includes("belakang")) return "kanan";
  return null;
}

/** Sisi yang terlihat pada satu foto, dari instrumen mana pun yang bisa menilainya. */
export function sisiTerlihat(identity) {
  return sisiDariUjung(identity) || sisiDariHidung(identity?.arah_hidung, identity?.profil_penuh);
}

/**
 * Foto samping yang sisinya BERTENTANGAN dengan slot tempatnya diletakkan.
 */
export function peringatanSisiSlot(slot, identity) {
  const exp = expectedSideForSlot(slot);
  if (exp !== "left" && exp !== "right") return null;
  const sisi = sisiTerlihat(identity);
  if (!sisi) return null; // tidak dapat dinilai → jangan menuduh
  const diminta = exp === "left" ? "kiri" : "kanan";
  if (sisi === diminta) return null;
  return `Foto ini menampilkan sisi ${sisi.toUpperCase()}, tapi slot ini meminta sisi ${diminta.toUpperCase()}. Mohon ganti dengan foto sisi ${diminta} kendaraan.`;
}

/** Foto untuk slot SAMPING wajib profil penuh; foto serong tidak menampilkan satu sisi utuh. */
export function peringatanProfil(slot, identity) {
  const exp = expectedSideForSlot(slot);
  if (exp !== "left" && exp !== "right") return null; // hanya slot samping
  if (identity?.profil_penuh !== false) return null;
  return "Foto ini bukan tampak samping penuh (posisinya serong). Slot ini butuh satu sisi utuh dari ujung depan sampai belakang — mohon foto ulang menyamping.";
}

/**
 * Dua foto samping yang menampilkan SISI YANG SAMA → ada sisi belum terfoto.
 */
export function peringatanSisiKembar(photoIntake) {
  const perSisi = {};
  for (const k of Object.keys(photoIntake || {})) {
    const it = photoIntake[k];
    if (it?.status !== "done") continue;
    const exp = expectedSideForSlot(k);
    if (exp !== "left" && exp !== "right") continue;
    const sisi = sisiTerlihat(it.identity);
    if (!sisi) continue;
    (perSisi[sisi] = perSisi[sisi] || []).push(k);
  }
  for (const [sisi, slots] of Object.entries(perSisi)) {
    if (slots.length > 1) {
      return `${slots.join(" & ")} menampilkan sisi kendaraan yang SAMA (sisi ${sisi}). Berarti ada sisi yang belum terfoto — mohon foto sisi sebaliknya.`;
    }
  }
  return null;
}

/**
 * Label sudut dari model LOKAL — sengaja hanya sampai tingkat KASAR (depan/belakang/samping).
 * Kiri/kanan tidak ditampilkan dari sumber ini — sisi persisnya datang dari Pemeriksaan Akhir.
 */
export function labelSudutLokal(angleDetail) {
  const d = normalizeDetectedSide(angleDetail);
  if (d === "front") return "depan";
  if (d === "back") return "belakang";
  if (d === "left" || d === "right") return "samping";
  return "tidak jelas";
}

/**
 * Peringatan salah slot — HANYA untuk kekeliruan yang jelas (mis. slot "depan" diisi foto
 * samping). Kekeliruan KIRI vs KANAN sengaja TIDAK diperingatkan di sini (lihat peringatanSisiSlot).
 */
export function sideMismatchWarning(name, angleDetail) {
  const expected = expectedSideForSlot(name);
  const detected = normalizeDetectedSide(angleDetail);
  if (!expected || detected === "other") return null;
  if (expected === detected) return null;

  const kelompok = (s) => (s === "left" || s === "right" ? "samping" : s);
  if (kelompok(expected) === kelompok(detected)) return null;

  return `Foto ini terdeteksi ${SIDE_LABEL[detected]}, tapi slot ini untuk ${SIDE_LABEL[expected]}. Periksa kembali.`;
}
