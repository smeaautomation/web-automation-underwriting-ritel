import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, X, Check, AlertTriangle } from "lucide-react";

/**
 * AMBIL FOTO LANGSUNG dari kamera perangkat ini (laptop/HP), lalu serahkan ke engine LOKAL.
 *
 * Mengapa jalur ini penting, bukan sekadar kenyamanan:
 * seluruh kontrol anti-campur ("apakah 4 foto ini benar dari satu sesi pemotretan") bersandar
 * pada `waktuAmbil` yang dicatat APLIKASI, bukan pada EXIF berkas. EXIF terbukti hilang pada
 * 64 dari 70 foto data nyata karena pernah lewat aplikasi pesan. Jadi tombol inilah yang
 * menghidupkan kontrol tersebut; jalur unggah tidak bisa menggantikannya.
 *
 * Catatan teknis yang mudah menjebak:
 * - getUserMedia hanya jalan di "secure context". http://127.0.0.1 dan http://localhost DIHITUNG
 *   aman, tapi http://192.168.x.x TIDAK. Kalau halaman dibuka lewat IP jaringan, kamera akan
 *   ditolak browser — pesan itu ditampilkan apa adanya di bawah supaya tidak membingungkan.
 * - Track kamera WAJIB dihentikan saat modal ditutup, kalau tidak lampu kamera tetap menyala.
 */
export default function KameraTangkap({ slot, onBatal, onAmbil }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [siap, setSiap] = useState(false);
  const [galatKamera, setGalatKamera] = useState(null);
  const [perangkat, setPerangkat] = useState([]);
  const [dipilih, setDipilih] = useState("");
  const [pratinjau, setPratinjau] = useState(null); // dataURL hasil jepret, sebelum dipakai
  const [ukuran, setUkuran] = useState(null);

  // Kedua hambatan ini adalah SIFAT LINGKUNGAN, bukan hasil operasi async — jadi dihitung saat
  // render, tidak disimpan sebagai state. Selain lebih tepat, ini juga membuat badan efek di
  // bawah tidak lagi memanggil setState secara sinkron (penyebab render berantai).
  const tidakDidukung = typeof window === "undefined" ? null
    : !window.isSecureContext
      ? "Browser memblokir kamera karena halaman ini tidak dibuka lewat alamat aman. Buka halaman ini di http://127.0.0.1:5173 atau http://localhost:5173 (bukan alamat IP jaringan)."
      : !navigator.mediaDevices?.getUserMedia
        ? "Browser ini tidak mendukung pengambilan foto langsung. Pakai tombol 'Unggah'."
        : null;
  const galat = tidakDidukung || galatKamera;

  const hentikan = useCallback(() => {
    const s = streamRef.current;
    if (s) s.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const nyalakan = useCallback(async (deviceId) => {
    if (tidakDidukung) return;
    hentikan();
    try {
      // Minta resolusi tinggi: plat nomor hanya terbaca OCR bila cukup piksel.
      // Terukur pada data nyata — foto 576-1600px membuat plat gagal terbaca, 4000px berhasil.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        // Tunggu sampai DIMENSI frame benar-benar tersedia. Tanpa ini tombol "Jepret" bisa
        // aktif satu-dua ratus milidetik lebih awal, dan klik pertama tidak menghasilkan apa
        // pun tanpa pesan — persis jenis kegagalan yang paling buruk saat demo.
        if (!videoRef.current.videoWidth) {
          await new Promise((selesai) => {
            const v = videoRef.current;
            if (!v) return selesai();
            const beres = () => { v.removeEventListener("loadedmetadata", beres); selesai(); };
            v.addEventListener("loadedmetadata", beres);
            setTimeout(beres, 3000); // jangan menggantung bila peristiwa itu tidak datang
          });
        }
      }
      setSiap(true);
      // Daftar kamera baru bisa dibaca (dengan label) SETELAH izin diberikan.
      const semua = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      const kamera = semua.filter((d) => d.kind === "videoinput");
      setPerangkat(kamera);
      const aktif = stream.getVideoTracks()[0]?.getSettings?.().deviceId;
      if (aktif) setDipilih(aktif);
    } catch (e) {
      const nama = String(e?.name || "");
      if (nama === "NotAllowedError" || nama === "SecurityError") {
        setGalatKamera("Izin kamera ditolak. Klik ikon kamera di kanan bilah alamat browser, pilih 'Izinkan', lalu coba lagi.");
      } else if (nama === "NotFoundError" || nama === "DevicesNotFoundError") {
        setGalatKamera("Tidak ada kamera yang terdeteksi di perangkat ini. Pakai tombol 'Unggah'.");
      } else if (nama === "NotReadableError" || nama === "TrackStartError") {
        setGalatKamera("Kamera sedang dipakai aplikasi lain (mis. Zoom/Teams). Tutup aplikasi itu lalu coba lagi.");
      } else {
        setGalatKamera(`Kamera gagal dinyalakan: ${e?.message || nama || e}`);
      }
    }
  }, [hentikan, tidakDidukung]);

  // Nyalakan kamera saat modal terbuka, dan WAJIB hentikan track-nya saat ditutup — kalau tidak,
  // lampu kamera tetap menyala setelah modal hilang.
  //
  // Sengaja lewat microtask: `nyalakan` memang hanya menyetel state setelah await, tapi
  // pemanggilan langsung di badan efek tetap dianggap "setState sinkron" oleh aturan lint
  // react-hooks/set-state-in-effect. Menunda satu microtask membuatnya benar secara aturan
  // maupun secara maksud — tidak ada render berantai saat modal pertama dibuka.
  useEffect(() => {
    let batal = false;
    (async () => {
      await Promise.resolve();
      if (!batal) nyalakan();
    })();
    return () => { batal = true; hentikan(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Coba lagi / ganti kamera — dipanggil dari penanganan klik, jadi setState di sini aman. */
  const ulangi = (deviceId) => {
    setGalatKamera(null);
    setSiap(false);
    nyalakan(deviceId);
  };

  const jepret = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    // Ambil pada resolusi ASLI kamera, bukan ukuran tampilan di layar.
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", 0.92);
    setPratinjau(dataUrl);
    setUkuran({ lebar: c.width, tinggi: c.height, kb: Math.round((dataUrl.length * 0.75) / 1024) });
  };

  const pakai = () => {
    if (!pratinjau) return;
    hentikan();
    // waktuAmbil dicatat SEKARANG oleh aplikasi — inilah dasar kontrol satu-sesi.
    onAmbil({ imageBase64: pratinjau, waktuAmbil: new Date().toISOString(), ukuran });
  };

  const tutup = () => { hentikan(); onBatal(); };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-slate-900">Ambil foto langsung</div>
            <div className="truncate text-[11px] text-slate-500">{slot}</div>
          </div>
          <button type="button" onClick={tutup} className="rounded-[8px] p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-slate-900">
          {galat ? (
            <div className="m-4 flex items-start gap-2 rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2.5 text-[12px] text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Kamera tidak bisa dipakai</div>
                <div className="mt-0.5 leading-5">{galat}</div>
              </div>
            </div>
          ) : (
            <>
              {pratinjau ? <img src={pratinjau} alt="Hasil jepretan" className="mx-auto max-h-[60vh] w-auto" /> : null}
              {/*
                Video SENGAJA tetap terpasang (hanya disembunyikan) saat pratinjau tampil.
                Kalau elemennya dilepas dari DOM, `srcObject` ikut hilang — dan setelah menekan
                "Ulangi jepret" video muncul kembali dalam keadaan HITAM meski kamera masih
                menyala. Menyembunyikan jauh lebih aman daripada memasang ulang aliran kamera.
              */}
              <video
                ref={videoRef}
                playsInline
                muted
                className={pratinjau ? "hidden" : "mx-auto max-h-[60vh] w-auto"}
              />
            </>
          )}
        </div>

        <div className="space-y-2 border-t border-slate-200 px-4 py-3">
          {ukuran ? (
            <div className="text-[11px] text-slate-500">
              Hasil jepretan: {ukuran.lebar}×{ukuran.tinggi} piksel, ±{ukuran.kb} KB.
              {ukuran.lebar < 1280 ? (
                <span className="ml-1 font-semibold text-amber-700">
                  Resolusi ini rendah — plat nomor kemungkinan tidak terbaca OCR.
                </span>
              ) : null}
            </div>
          ) : null}

          {perangkat.length > 1 && !pratinjau ? (
            <label className="block text-[11px] text-slate-600">
              Kamera:{" "}
              <select
                value={dipilih}
                onChange={(e) => { setDipilih(e.target.value); ulangi(e.target.value); }}
                className="ml-1 rounded-[6px] border border-slate-300 px-1.5 py-1 text-[11px]"
              >
                {perangkat.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Kamera ${i + 1}`}</option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {galat ? (
              <>
                <button type="button" onClick={() => ulangi(dipilih || undefined)} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-slate-300 px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50">
                  <RefreshCw className="h-3.5 w-3.5" /> Coba lagi
                </button>
                <button type="button" onClick={tutup} className="inline-flex h-8 items-center rounded-[8px] border border-slate-300 px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50">Tutup</button>
              </>
            ) : pratinjau ? (
              <>
                <button type="button" onClick={() => { setPratinjau(null); setUkuran(null); }} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-slate-300 px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50">
                  <RefreshCw className="h-3.5 w-3.5" /> Ulangi jepret
                </button>
                <button type="button" onClick={pakai} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#0A4D82] px-3 text-[12px] font-semibold text-white hover:bg-[#08406e]">
                  <Check className="h-3.5 w-3.5" /> Pakai foto ini
                </button>
              </>
            ) : (
              <button type="button" onClick={jepret} disabled={!siap} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#0A4D82] px-4 text-[12px] font-semibold text-white hover:bg-[#08406e] disabled:opacity-50">
                <Camera className="h-4 w-4" /> {siap ? "Jepret" : "Menyalakan kamera…"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
