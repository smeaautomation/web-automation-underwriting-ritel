/**
 * KONSOLIDASI TINGKAT KENDARAAN — menggabungkan hasil semua foto satu mobil.
 *
 * Menjawab tiga masalah sekaligus:
 *
 * #1 KONSISTENSI ANTAR-FOTO (berbasis fisika):
 *    Pantulan cahaya BERPINDAH saat sudut kamera berubah; kerusakan nyata TIDAK.
 *    Jadi temuan yang muncul di >=2 foto berbeda yang sama-sama menampilkan panel itu
 *    = jauh lebih mungkin nyata. Temuan yang hanya muncul di 1 foto = kemungkinan pantulan.
 *
 * #2 SIMETRI KIRI-KANAN:
 *    Mobil simetris. Bila jenis temuan yang sama muncul seimbang di kiri DAN kanan,
 *    itu mencurigakan sebagai artefak sistematis (pantulan/pola cat), bukan kerusakan.
 *
 * #7 KELUARAN SESUAI KEBUTUHAN UNDERWRITING:
 *    Bukan daftar presisi tiap goresan (tidak andal), tapi keputusan kasar yang andal:
 *    bersih / ada catatan / perlu survei fisik.
 */

/** Normalkan hasil deteksi sudut engine ke sisi kendaraan yang TERLIHAT di foto itu. */
export function visibleSides(angleDetail) {
  const d = String(angleDetail || "").toLowerCase();
  const sides = new Set();
  if (/front|depan/.test(d)) sides.add("depan");
  if (/back|rear|belakang/.test(d)) sides.add("belakang");
  if (/left|kiri/.test(d)) sides.add("kiri");
  if (/right|kanan/.test(d)) sides.add("kanan");
  // Foto serong (mis. front_left) menampilkan dua sisi sekaligus — sudah tertangkap di atas.
  return sides;
}

/** Kunci kanonik temuan: jenis + panel utama + sisi. */
export function findingKey(d) {
  // `type` di bawah adalah KUNCI PENGELOMPOKAN, sengaja dipotong agar "cuil/somplak" dan
  // "cuil somplak" dianggap satu jenis. Kunci ini TIDAK BOLEH ditampilkan ke pemakai:
  // hasil potongannya "cuilso" — dan itu benar-benar sempat muncul di layar sebagai nama
  // kerusakan. Nama untuk ditampilkan dibawa terpisah sebagai `label`.
  const type = String(d.type || "").toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
  const panel = String(d.panel || "").toLowerCase();
  const base = ["rocker", "quarter", "fender", "bumper", "pintu", "bagasi", "kap", "atap"]
    .find((p) => panel.includes(p)) || "lain";
  const side = ["kiri", "kanan"].find((s) => panel.includes(s)) || "";
  return { key: `${type}|${base}|${side}`, type, base, side, label: String(d.type || "").trim() };
}

/**
 * @param {Array<{slot:string, angleDetail:string, damages:Array}>} photos
 * @returns {object} ringkasan tingkat kendaraan
 */
export function consolidateVehicle(photos) {
  const done = photos.filter((p) => Array.isArray(p.damages));
  if (done.length === 0) {
    return { verdict: "belum_ada_foto", confirmed: [], uncertain: [], notes: [], photo_count: 0 };
  }

  // Berapa foto yang menampilkan tiap sisi (untuk tahu apakah temuan PUNYA kesempatan
  // dikonfirmasi foto lain).
  const sidePhotoCount = { kiri: 0, kanan: 0, depan: 0, belakang: 0 };
  for (const p of done) for (const s of visibleSides(p.angleDetail)) sidePhotoCount[s]++;

  // Kumpulkan temuan per kunci, catat di foto mana saja muncul.
  const tally = new Map();
  for (const p of done) {
    const seen = new Set();
    for (const d of p.damages) {
      const { key, type, base, side, label } = findingKey(d);
      if (seen.has(key)) continue; // satu suara per foto
      seen.add(key);
      if (!tally.has(key)) tally.set(key, { type, base, side, label, photos: [], samples: [] });
      tally.get(key).photos.push(p.slot);
      tally.get(key).samples.push(d);
    }
  }

  const confirmed = [];
  const uncertain = [];
  for (const t of tally.values()) {
    // Berapa foto yang SEHARUSNYA bisa melihat panel ini
    const opportunities = t.side ? sidePhotoCount[t.side] || 0 : done.length;
    const best = t.samples.reduce((a, b) => ((b.confidence ?? 0) > (a.confidence ?? 0) ? b : a));
    const item = {
      // `type` ikut ditampilkan, jadi diisi LABEL utuh — bukan kunci yang sudah dipotong.
      type: t.label || t.type, kunci: t.type, base: t.base, panel: best.panel, side: t.side,
      seen_in: t.photos.length, opportunities,
      confidence: best.confidence, description: best.description, photos: t.photos,
    };
    // Terkonfirmasi bila muncul di >=2 foto yang sama-sama menampilkan sisi itu.
    // Bila hanya ADA 1 foto sisi itu, temuan tidak bisa dikonfirmasi -> uncertain.
    if (t.photos.length >= 2) confirmed.push(item);
    else uncertain.push(item);
  }

  // #2 SIMETRI: jenis+panel sama muncul di kiri DAN kanan = artefak sistematis.
  //
  // Temuan simetris sekarang DITURUNKAN dari "terkonfirmasi" menjadi indikasi lemah, bukan
  // cuma diberi catatan. Sebelumnya sistem menyebut satu temuan "TERKONFIRMASI di 2 foto"
  // lalu pada baris berikutnya menulis "pola simetris seperti ini lebih sering pantulan" —
  // dua pernyataan yang saling membantah. Kalau alasannya kita percaya, derajatnya harus
  // ikut diturunkan; kalau tidak, jangan ditulis.
  const notes = [];
  const byBase = new Map();
  for (const c of [...confirmed, ...uncertain]) {
    if (!c.side) continue;
    const k = `${c.kunci || c.type}|${c.base || ""}`;
    if (!byBase.has(k)) byBase.set(k, new Set());
    byBase.get(k).add(c.side);
  }
  const simetris = new Set([...byBase].filter(([, sides]) => sides.size > 1).map(([k]) => k));
  if (simetris.size) {
    const nama = [...new Set([...confirmed, ...uncertain]
      .filter((c) => simetris.has(`${c.kunci || c.type}|${c.base || ""}`))
      .map((c) => c.type))];
    notes.push(`${nama.join(", ")} muncul seimbang di sisi kiri DAN kanan. Mobil simetris, jadi pola begitu lebih sering berasal dari pantulan cahaya atau efek cat — tidak dihitung sebagai catatan.`);
    for (let i = confirmed.length - 1; i >= 0; i--) {
      if (simetris.has(`${confirmed[i].kunci || confirmed[i].type}|${confirmed[i].base || ""}`)) {
        confirmed[i].diturunkan = "pola simetris kiri-kanan";
        uncertain.push(confirmed[i]);
        confirmed.splice(i, 1);
      }
    }
    // Yang sejak awal sudah lemah pun ditandai, supaya keputusan di bawah dan catatan di atas
    // berbicara hal yang sama. Kalau hanya sebagian ditandai, sisanya masih ikut menghitung.
    for (const u of uncertain) {
      if (!u.diturunkan && simetris.has(`${u.kunci || u.type}|${u.base || ""}`)) u.diturunkan = "pola simetris kiri-kanan";
    }
  }

  // #7 Keputusan kasar untuk underwriting.
  //
  // Temuan yang sudah DITURUNKAN karena pola simetris TIDAK ikut dihitung di sini. Kalau ikut,
  // sistem membantah dirinya sendiri lagi: catatan di atas menyatakan temuan itu lebih mungkin
  // pantulan dan "tidak dihitung", tapi jumlahnya justru mendorong kesimpulan naik menjadi
  // "perlu survei fisik" — hasil yang lebih memberatkan nasabah daripada sebelum temuan itu
  // diturunkan. Cacat ini muncul justru dari perbaikan simetri sebelumnya, dan ketahuan saat
  // dua foto simetris menghasilkan 4 indikasi lemah.
  const lemahDihitung = uncertain.filter((u) => !u.diturunkan);
  let verdict;
  if (confirmed.length > 0) verdict = "ada_catatan";
  else if (lemahDihitung.length >= 3) verdict = "perlu_survei_fisik";
  else if (lemahDihitung.length > 0) verdict = "kemungkinan_bersih";
  else verdict = "bersih";

  return {
    verdict,
    verdict_label: {
      bersih: "Bersih — tidak ada kerusakan terdeteksi",
      kemungkinan_bersih: "Kemungkinan bersih — ada indikasi lemah, tidak terkonfirmasi foto lain",
      ada_catatan: "Ada catatan kerusakan — terkonfirmasi di beberapa foto",
      perlu_survei_fisik: "Perlu survei fisik — banyak indikasi tapi tidak konsisten antar foto",
    }[verdict],
    photo_count: done.length,
    side_coverage: sidePhotoCount,
    confirmed: confirmed.sort((a, b) => b.seen_in - a.seen_in),
    uncertain,
    notes,
  };
}
