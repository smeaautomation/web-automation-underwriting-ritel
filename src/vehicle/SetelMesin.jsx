import React, { useState } from "react";
import { Plug, Check, X } from "lucide-react";
import { BRIDGE_URL, konfigurasiMesin, simpanKonfigurasiMesin, ujiMesin } from "./intakeBridgeClient.js";

/**
 * Kotak isian ALAMAT + TOKEN mesin, langsung di halaman.
 *
 * Menggantikan cara lama yang membagikan link panjang berisi ?mesin=...&kunci=... —
 * cara itu terbukti rapuh: karakter `&` memutus link saat disalin lewat aplikasi pesan,
 * lewat cmd, dan lewat penulisan berkas batch. Penguji cukup membuka alamat halaman yang
 * pendek, lalu menempel dua nilai di sini satu kali.
 *
 * Nilainya disimpan di perangkat penguji, jadi kunjungan berikutnya tidak perlu diisi lagi.
 */
export default function SetelMesin({ onTutup }) {
  const [alamat, setAlamat] = useState(konfigurasiMesin.dariLink || konfigurasiMesin.urlDiatur ? BRIDGE_URL : "");
  const [token, setToken] = useState("");
  const [uji, setUji] = useState(null); // null | "cek" | {ok, pesan}

  const coba = async () => {
    setUji("cek");
    const hasil = await ujiMesin(alamat.trim(), token.trim());
    setUji(hasil);
  };

  const simpan = () => {
    simpanKonfigurasiMesin(alamat.trim(), token.trim());
    // Alamat mesin dibaca sekali saat modul dimuat, jadi halaman WAJIB dimuat ulang
    // supaya seluruh bagian aplikasi memakai alamat yang baru.
    location.reload();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <div className="text-[13px] font-semibold text-slate-900">Sambungkan ke mesin analisa</div>
          <button type="button" onClick={onTutup} className="rounded-[8px] p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-3">
          <div className="rounded-[8px] bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            Minta <b>alamat</b> dan <b>token</b> ke petugas yang menjalankan mesin. Cukup diisi
            sekali — perangkat ini akan mengingatnya.
          </div>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-700">Alamat mesin</span>
            <input
              value={alamat}
              onChange={(e) => { setAlamat(e.target.value); setUji(null); }}
              placeholder="https://xxxx.loca.lt  atau  http://192.168.1.5:18911"
              className="mt-0.5 w-full rounded-[8px] border border-slate-300 px-2.5 py-1.5 text-[12px] outline-none focus:border-[#0A4D82]"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-700">Token</span>
            <input
              value={token}
              onChange={(e) => { setToken(e.target.value); setUji(null); }}
              placeholder="kosongkan bila mesin tidak memakai token"
              className="mt-0.5 w-full rounded-[8px] border border-slate-300 px-2.5 py-1.5 font-mono text-[12px] outline-none focus:border-[#0A4D82]"
            />
          </label>

          {uji && uji !== "cek" ? (
            <div className={`rounded-[8px] px-3 py-2 text-[11px] ${uji.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
              {uji.ok ? <><b>Tersambung.</b> Mesin menjawab dengan benar.</> : <><b>Belum tersambung.</b> {uji.pesan}</>}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={coba}
              disabled={!alamat.trim() || uji === "cek"}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-slate-300 px-3 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Plug className="h-3.5 w-3.5" /> {uji === "cek" ? "Mencoba…" : "Coba sambungkan"}
            </button>
            <button
              type="button"
              onClick={simpan}
              disabled={!alamat.trim()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#0A4D82] px-3 text-[12px] font-semibold text-white hover:bg-[#08406e] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" /> Simpan
            </button>
          </div>

          <div className="text-[10px] text-slate-500">
            Alamat yang sedang dipakai: <code>{BRIDGE_URL}</code>
          </div>
        </div>
      </div>
    </div>
  );
}
