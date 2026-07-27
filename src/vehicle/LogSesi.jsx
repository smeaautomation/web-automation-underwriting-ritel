import React, { useCallback, useEffect, useState } from "react";
import { X, RefreshCw, FileText, ChevronRight, Download } from "lucide-react";
import { BRIDGE_URL, daftarSesi, ambilSesi } from "./intakeBridgeClient.js";

/**
 * PENAMPIL CATATAN SESI — apa yang engine lihat, angka mentahnya, dan mengapa ia memutuskan.
 *
 * Sengaja menampilkan hal yang TIDAK terlihat di halaman utama, karena justru di situ kesalahan
 * bersembunyi: keyakinan penjaga dokumen, sinyal mentahnya, deteksi YOLO beserta confidence,
 * berapa area plat yang benar-benar disamarkan, dan sumber tiap foto (kamera vs unggahan).
 * Sepanjang proyek ini hampir semua kekeliruan ditemukan dengan MELIHAT ANGKA, bukan menebak.
 */
export default function LogSesi({ onTutup }) {
  const [daftar, setDaftar] = useState(null);
  const [galat, setGalat] = useState(null);
  const [pilih, setPilih] = useState(null);
  // Detail disimpan BERSAMA id sesinya. Tanpa itu, mengklik sesi B saat pemuatan A belum
  // selesai bisa menampilkan data A di bawah judul B — salah tanpa pesan galat apa pun.
  const [detail, setDetail] = useState(null); // { sesiId, data }
  const [folder, setFolder] = useState("");
  const [muatKe, setMuatKe] = useState(0);

  // Seluruh setState terjadi SETELAH await, bukan di badan efek — mencegah render berantai.
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r = await daftarSesi();
        if (batal) return;
        setDaftar(r.sesi || []);
        setFolder(r.folder || "");
        setGalat(null);
      } catch (e) {
        if (batal) return;
        setDaftar([]);
        setGalat(`Tidak bisa membaca catatan: ${e?.message || e}. Pastikan mesin analisa menyala.`);
      }
    })();
    return () => { batal = true; };
  }, [muatKe]);

  const muat = useCallback(() => setMuatKe((n) => n + 1), []);

  useEffect(() => {
    if (!pilih) return;
    let batal = false;
    ambilSesi(pilih)
      .then((r) => { if (!batal) setDetail({ sesiId: pilih, data: r.sesi || null }); })
      .catch(() => { if (!batal) setDetail({ sesiId: pilih, data: null }); });
    return () => { batal = true; };
  }, [pilih]);

  // Hanya dipakai bila benar-benar milik sesi yang sedang dipilih.
  const aktif = detail && detail.sesiId === pilih ? detail.data : null;

  const jam = (d) => (d ? new Date(d).toLocaleString("id-ID", { hour12: false }) : "-");
  const ya = (v) => (v === true ? "ya" : v === false ? "tidak" : "-");

  return (
    <div className="fixed inset-0 z-[100] flex items-stretch justify-end bg-black/50" role="dialog" aria-modal="true">
      <div className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <div>
            <div className="text-[13px] font-semibold text-slate-900">Catatan sesi pemeriksaan foto</div>
            <div className="text-[11px] text-slate-500">
              Semua tersimpan LOKAL di mesin ini{folder ? <> · <code className="text-[10px]">{folder}</code></> : null}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={muat} className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-slate-300 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
              <RefreshCw className="h-3 w-3" /> Muat ulang
            </button>
            <button type="button" onClick={onTutup} className="rounded-[8px] p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Tutup">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Daftar sesi */}
          <div className="w-[300px] shrink-0 overflow-auto border-r border-slate-200 bg-slate-50">
            {galat ? <div className="p-3 text-[11px] text-amber-800">{galat}</div> : null}
            {daftar === null ? <div className="p-3 text-[11px] text-slate-500">Memuat…</div> : null}
            {daftar?.length === 0 ? <div className="p-3 text-[11px] text-slate-500">Belum ada sesi tercatat. Masukkan foto di halaman ini untuk membuat catatan pertama.</div> : null}
            {(daftar || []).map((s) => (
              <button
                key={s.sesiId}
                type="button"
                onClick={() => setPilih(s.sesiId)}
                className={`flex w-full items-start gap-2 border-b border-slate-200 px-3 py-2 text-left hover:bg-white ${pilih === s.sesiId ? "bg-white" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-block rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold ${s.hasil === "LOLOS" ? "bg-emerald-100 text-emerald-800" : s.hasil === "TERTAHAN" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-600"}`}>
                      {s.hasil || "belum selesai"}
                    </span>
                    <span className="text-[10px] text-slate-500">{s.sumber}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-slate-800">
                    {[s.pengajuan?.merkModel, s.pengajuan?.nomorPolisi].filter(Boolean).join(" · ") || "(tanpa data pengajuan)"}
                  </div>
                  <div className="text-[10px] text-slate-500">{jam(s.mulai)}</div>
                  <div className="text-[10px] text-slate-500">
                    {s.jumlahFoto} foto{s.jumlahDitolak ? ` · ${s.jumlahDitolak} ditolak` : ""}
                  </div>
                </div>
                <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>

          {/* Detail */}
          <div className="min-w-0 flex-1 overflow-auto p-4">
            {!pilih ? (
              <div className="text-[12px] text-slate-500">Pilih satu sesi di kiri untuk melihat rinciannya.</div>
            ) : !aktif ? (
              <div className="text-[12px] text-slate-500">Memuat rincian…</div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`${BRIDGE_URL}/sesi/${encodeURIComponent(aktif.sesiId)}/teks`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-slate-300 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="h-3 w-3" /> Buka versi teks
                  </a>
                  <a
                    href={`${BRIDGE_URL}/sesi/${encodeURIComponent(aktif.sesiId)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-slate-300 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3 w-3" /> Data lengkap (JSON)
                  </a>
                  <code className="text-[10px] text-slate-500">{aktif.sesiId}</code>
                </div>

                {/* Keputusan akhir di ATAS — ini yang paling dicari */}
                <div className="rounded-[10px] border border-slate-200 p-3">
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Pemeriksaan akhir</div>
                  {!aktif.pemeriksaanAkhir ? (
                    <div className="text-[12px] text-slate-500">Belum dijalankan (foto belum lengkap).</div>
                  ) : (
                    <div className="space-y-1 text-[12px]">
                      <div className="font-semibold">
                        {aktif.pemeriksaanAkhir.keputusan?.hasil}
                        {aktif.pemeriksaanAkhir.keputusan?.tingkat ? ` (${aktif.pemeriksaanAkhir.keputusan.tingkat})` : ""}
                      </div>
                      {(aktif.pemeriksaanAkhir.keputusan?.alasan || []).map((a, i) => (
                        <div key={i} className="text-slate-700">· {a}</div>
                      ))}
                      <div className="text-slate-600">
                        Plat vs formulir:{" "}
                        <b>
                          {aktif.pemeriksaanAkhir.platCocok === true ? "cocok"
                            : aktif.pemeriksaanAkhir.platCocok === false ? "TIDAK cocok"
                            : "tidak bisa dinilai (plat tak terbaca / formulir kosong)"}
                        </b>
                      </div>
                      <div className="text-slate-600">
                        Catatan sesi: <b>{aktif.pemeriksaanAkhir.sesi?.status || "-"}</b>
                        {aktif.pemeriksaanAkhir.sesi?.jeda_menit != null ? ` · jeda ${aktif.pemeriksaanAkhir.sesi.jeda_menit} menit` : ""}
                      </div>
                      {(aktif.pemeriksaanAkhir.sesi?.catatan || []).map((c, i) => (
                        <div key={i} className="text-slate-500">· (catatan) {c}</div>
                      ))}
                      <div className="text-slate-600">Biaya API: USD {aktif.pemeriksaanAkhir.biayaUsd ?? 0}</div>
                    </div>
                  )}
                </div>

                {/* Per foto */}
                {(aktif.foto || []).map((f) => (
                  <div key={f.nomor} className={`rounded-[10px] border p-3 ${f.diterima ? "border-slate-200" : "border-red-300 bg-red-50"}`}>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-semibold text-slate-900">#{f.nomor} {f.slot}</span>
                      <span className={`rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold ${f.sumber === "kamera" ? "bg-sky-100 text-sky-800" : "bg-slate-200 text-slate-700"}`}>
                        {f.sumber === "kamera" ? "KAMERA LANGSUNG" : f.sumber === "unggah" ? "UNGGAHAN" : "sumber tidak diketahui"}
                      </span>
                      {!f.diterima ? <span className="rounded-[4px] bg-red-200 px-1.5 py-0.5 text-[10px] font-bold text-red-900">DITOLAK</span> : null}
                    </div>
                    {!f.diterima ? <div className="mb-1.5 text-[11px] font-semibold text-red-700">{f.sebabDitolak}</div> : null}

                    <div className="grid gap-x-4 gap-y-0.5 text-[11px] text-slate-700 sm:grid-cols-2">
                      <div>Diambil: {f.waktuAmbil ? jam(f.waktuAmbil) : <span className="text-slate-400">tidak tercatat (unggahan)</span>}</div>
                      <div>Diterima engine: {jam(f.waktuTerima)}</div>
                      <div>Berkas: {f.berkas?.lebar ? `${f.berkas.lebar}×${f.berkas.tinggi} px · ${Math.round((f.berkas.bytes || 0) / 1024)} KB` : "-"}</div>
                      <div>Waktu proses: {f.waktuProses ? `lokal ${(f.waktuProses.lokalMs / 1000).toFixed(1)}s · total ${(f.waktuProses.totalMs / 1000).toFixed(1)}s` : "-"}</div>
                      <div>
                        Penjaga: {f.tahap.penjaga.lolos ? "lolos" : `menduga ${f.tahap.penjaga.dugaanJenis} (yakin ${f.tahap.penjaga.keyakinan})`}
                        {f.tahap.penjaga.diabaikan ? <b className="ml-1 text-amber-700">[dugaan diabaikan — YOLO menemukan kendaraan]</b> : null}
                      </div>
                      <div>
                        Gerbang kendaraan: {ya(f.tahap.gerbangKendaraan.adaKendaraan)}
                        {f.tahap.gerbangKendaraan.deteksi.length
                          ? ` · ${f.tahap.gerbangKendaraan.deteksi.map((d) => `${d.kelas} ${Number(d.keyakinan).toFixed(2)}`).join(", ")}`
                          : ""}
                      </div>
                      <div>Sudut (model lokal): {f.tahap.sudut.kelasModel || "-"}</div>
                      <div>
                        Plat: {f.tahap.plat.kandidatTerbaik ? `${f.tahap.plat.kandidatTerbaik} (yakin ${f.tahap.plat.keyakinan})` : "tidak terbaca"}
                        {" · disamarkan: "}<b className={f.tahap.plat.disamarkan ? "text-emerald-700" : "text-slate-500"}>{ya(f.tahap.plat.disamarkan)}</b>
                      </div>
                      <div>EXIF: {f.tahap.exif?.ada ? `${f.tahap.exif.merk || "kamera"}${f.tahap.exif.waktu ? ` · ${f.tahap.exif.waktu}` : ""}` : "tidak ada"}</div>
                      {f.tahap.identitasVlm ? (
                        <>
                          <div>Dugaan kendaraan: {[f.tahap.identitasVlm.warna, f.tahap.identitasVlm.jenisBodi, f.tahap.identitasVlm.dugaanModel].filter(Boolean).join(" · ") || "-"}</div>
                          <div>Arah hidung: {f.tahap.identitasVlm.arahHidung || "-"} · profil penuh: {ya(f.tahap.identitasVlm.profilPenuh)}</div>
                        </>
                      ) : null}
                    </div>

                    {f.tahap.penjaga.sinyal && Object.keys(f.tahap.penjaga.sinyal).length ? (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-[10px] font-semibold text-slate-500">Sinyal mentah penjaga</summary>
                        <pre className="mt-1 overflow-x-auto rounded-[6px] bg-slate-100 p-2 text-[10px] leading-4">{JSON.stringify(f.tahap.penjaga.sinyal, null, 2)}</pre>
                      </details>
                    ) : null}

                    {f.tahap.kerusakan.length ? (
                      <div className="mt-1.5 text-[11px]">
                        <div className="font-semibold text-slate-700">{f.tahap.kerusakan.length} area perlu dicek petugas:</div>
                        <ul className="ml-3 list-disc text-slate-600">
                          {f.tahap.kerusakan.map((d, i) => (
                            <li key={i}>{d.jenis || "-"} @ {d.panel || "-"} [{d.tingkat || "-"}] yakin {d.keyakinan ?? "-"}</li>
                          ))}
                        </ul>
                      </div>
                    ) : f.diterima ? <div className="mt-1.5 text-[11px] text-slate-500">Tidak ada temuan.</div> : null}

                    {/*
                      ASLI dan TER-MASK ditampilkan BERDAMPINGAN. Inilah satu-satunya cara
                      memverifikasi klaim "plat sudah disamarkan" — tanpa aslinya, tidak ada
                      pembanding dan kita hanya bisa percaya. Kalau kolom TER-MASK kosong,
                      sebabnya ditulis apa adanya (tidak ada plat vs masking GAGAL).
                    */}
                    {(f.berkasAsli || f.berkasMask || f.fotoTersimpan) ? (
                      <div className="mt-2 flex flex-wrap gap-3">
                        {f.berkasAsli ? (
                          <div>
                            <img
                              src={`${BRIDGE_URL}/sesi/${encodeURIComponent(aktif.sesiId)}/foto/${encodeURIComponent(f.berkasAsli)}`}
                              alt={`Foto asli ${f.nomor}`}
                              className="max-h-40 rounded-[8px] border border-slate-300"
                            />
                            <div className="mt-0.5 text-[10px] font-semibold text-slate-600">ASLI — plat belum disamarkan</div>
                          </div>
                        ) : null}
                        {f.berkasMask ? (
                          <div>
                            <img
                              src={`${BRIDGE_URL}/sesi/${encodeURIComponent(aktif.sesiId)}/foto/${encodeURIComponent(f.berkasMask)}`}
                              alt={`Foto ter-mask ${f.nomor}`}
                              className="max-h-40 rounded-[8px] border-2 border-emerald-400"
                            />
                            <div className="mt-0.5 text-[10px] font-semibold text-emerald-700">TER-MASK — versi ini yang dikirim ke analisa</div>
                          </div>
                        ) : (
                          <div className="max-w-[240px] self-center rounded-[8px] border border-dashed border-slate-300 p-2 text-[10px] text-slate-500">
                            <div className="font-semibold">Tidak ada versi ter-mask</div>
                            <div className="mt-0.5">{f.sebabTanpaMask || "—"}</div>
                          </div>
                        )}
                        {/* Sesi lama (sebelum asli & mask dipisah) hanya punya satu berkas. */}
                        {!f.berkasAsli && !f.berkasMask && f.fotoTersimpan ? (
                          <div>
                            <img
                              src={`${BRIDGE_URL}/sesi/${encodeURIComponent(aktif.sesiId)}/foto/${encodeURIComponent(f.fotoTersimpan)}`}
                              alt={`Foto ${f.nomor}`}
                              className="max-h-40 rounded-[8px] border border-slate-200"
                            />
                            <div className="mt-0.5 text-[10px] text-slate-500">Sesi lama — hanya satu berkas tersimpan.</div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
