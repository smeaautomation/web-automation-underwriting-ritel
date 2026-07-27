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
  const type = String(d.type || "").toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
  const panel = String(d.panel || "").toLowerCase();
  const base = ["rocker", "quarter", "fender", "bumper", "pintu", "bagasi", "kap", "atap"]
    .find((p) => panel.includes(p)) || "lain";
  const side = ["kiri", "kanan"].find((s) => panel.includes(s)) || "";
  return { key: `${type}|${base}|${side}`, type, base, side };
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
      const { key, type, base, side } = findingKey(d);
      if (seen.has(key)) continue; // satu suara per foto
      seen.add(key);
      if (!tally.has(key)) tally.set(key, { type, base, side, photos: [], samples: [] });
      tally.get(key).photos.push(p.slot);
      tally.get(key).samples.push(d);
    }
  }

  const confirmed = [];
  const uncertain = [];
  for (const [key, t] of tally) {
    // Berapa foto yang SEHARUSNYA bisa melihat panel ini
    const opportunities = t.side ? sidePhotoCount[t.side] || 0 : done.length;
    const best = t.samples.reduce((a, b) => ((b.confidence ?? 0) > (a.confidence ?? 0) ? b : a));
    const item = {
      type: t.type, panel: best.panel, side: t.side,
      seen_in: t.photos.length, opportunities,
      confidence: best.confidence, description: best.description, photos: t.photos,
    };
    // Terkonfirmasi bila muncul di >=2 foto yang sama-sama menampilkan sisi itu.
    // Bila hanya ADA 1 foto sisi itu, temuan tidak bisa dikonfirmasi -> uncertain.
    if (t.photos.length >= 2) confirmed.push(item);
    else uncertain.push(item);
  }

  // #2 Simetri: jenis+panel sama muncul di kiri DAN kanan = mencurigakan (artefak sistematis)
  const notes = [];
  const byBase = new Map();
  for (const c of [...confirmed, ...uncertain]) {
    if (!c.side) continue;
    const k = `${c.type}|${c.base || ""}`;
    if (!byBase.has(k)) byBase.set(k, new Set());
    byBase.get(k).add(c.side);
  }
  for (const [k, sides] of byBase) {
    if (sides.size > 1) {
      notes.push(`Temuan "${k.split("|")[0]}" muncul di kiri DAN kanan — pola simetris seperti ini lebih sering pantulan/efek cat daripada kerusakan nyata.`);
    }
  }

  // #7 Keputusan kasar untuk underwriting
  let verdict;
  if (confirmed.length > 0) verdict = "ada_catatan";
  else if (uncertain.length >= 3) verdict = "perlu_survei_fisik";
  else if (uncertain.length > 0) verdict = "kemungkinan_bersih";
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
