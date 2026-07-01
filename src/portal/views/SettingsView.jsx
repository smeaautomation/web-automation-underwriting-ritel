import React, { useState } from "react";
import { Bell, CheckCircle2, ClipboardEdit, History, Lock, Mail, MapPin, Phone, ShieldCheck, UserRound, X } from "lucide-react";
import { WorkPanel, PageIntro } from "../components/portalComponents.jsx";

const DATA_UPDATE_URL = "https://jasindo.co.id/layanan_nasabah/pengkinian-data-nasabah";

function cls(...classes) {
  return classes.filter(Boolean).join(" ");
}

function SettingSection({ title, icon: Icon, children, action }) {
  return (
    <section className="rounded-lg bg-white p-3">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-[#041E42]">
          <Icon className="h-4 w-4 shrink-0 text-[#004B78]" />
          <span className="truncate">{title}</span>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value, helper, icon: Icon }) {
  return (
    <div className="flex min-h-[64px] min-w-0 items-start gap-3 rounded-lg border border-[#D9E1EA] bg-white px-3 py-2.5">
      {Icon ? (
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
          <Icon className="h-4 w-4" />
        </span>
      ) : null}
      <div className="min-w-0">
        <div className="break-words text-[12px] font-bold leading-5 text-[#041E42]">{value || "-"}</div>
        <div className="text-[11px] leading-4 text-[#5F7A99]">{label}{helper ? ` - ${helper}` : ""}</div>
      </div>
    </div>
  );
}

function ToggleRow({ title, helper, checked, onChange }) {
  return (
    <label className="flex min-h-[58px] items-center justify-between gap-3 border-b border-[#E1E8F0] py-2.5 last:border-b-0">
      <span className="min-w-0">
        <span className="block text-[12px] font-bold leading-5 text-[#041E42]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#5F7A99]">{helper}</span>
      </span>
      <span className={cls("relative h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-[#004B78]" : "bg-[#D9E1EA]")}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={cls("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition", checked ? "left-4" : "left-0.5")} />
      </span>
    </label>
  );
}

function SecurityAction({ icon: Icon, title, helper, tone = "default", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls(
        "flex min-h-[62px] w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition hover:border-[#004B78]/60 hover:bg-[#F8FAFC]",
        tone === "brand" ? "border-[#B8D7EF] bg-[#F1F8FE]" : "border-[#D9E1EA] bg-white",
      )}
    >
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-bold leading-5 text-[#041E42]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#5F7A99]">{helper}</span>
      </span>
    </button>
  );
}

function SecurityModal({ item, onClose }) {
  if (!item) return null;
  const Icon = item.icon;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[460px] rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EEF5FA] text-[#004B78]">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-bold leading-5 text-[#041E42]">{item.title}</div>
              <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{item.description}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[#D9E1EA] text-[#5F7A99] hover:bg-[#F8FAFC]" aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-[#D9E1EA] bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#304B68]">
          {item.note}
        </div>

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="inline-flex h-9 items-center justify-center rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

export function FieldInput({ label, value, onChange, type = "text", placeholder }) {
  return (
    <label className="block">
      <span className="text-[11px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 text-[13px] font-normal text-[#0C2454] outline-none transition placeholder:text-[#9AAAC0] focus:border-[#004B78] focus:ring-2 focus:ring-[#004B78]/10"
      />
    </label>
  );
}

export function TextAreaInput({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="text-[11px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        className="mt-1 w-full rounded-lg border border-[#D9E1EA] bg-white px-3 py-2 text-[13px] font-normal leading-6 text-[#0C2454] outline-none transition placeholder:text-[#9AAAC0] focus:border-[#004B78] focus:ring-2 focus:ring-[#004B78]/10"
      />
    </label>
  );
}

export function SettingsView({ sessionName }) {
  const [securityModal, setSecurityModal] = useState(null);
  const [preferences, setPreferences] = useState({
    whatsapp: true,
    email: true,
    sms: false,
    renewal: true,
    claim: true,
  });

  const profile = {
    name: sessionName,
    email: "ridho02789@asuransijasindo.co.id",
    phone: "0812-1797-0000",
    identityNumber: "3174********0001",
    status: "Terverifikasi",
    address: "Jl. Jenderal Sudirman Kav. 1, Jakarta Pusat",
    correspondenceAddress: "Sama dengan alamat utama",
  };

  const updatePreference = (key) => (value) => setPreferences((prev) => ({ ...prev, [key]: value }));
  const securityActions = [
    {
      icon: Lock,
      title: "Ubah kata sandi",
      helper: "Perbarui password akun portal.",
      description: "Fungsi ini digunakan untuk mengganti kata sandi akun portal Anda.",
      note: "Pada versi produksi, pengguna akan diarahkan ke proses verifikasi sebelum kata sandi baru disimpan.",
    },
    {
      icon: ShieldCheck,
      title: "Verifikasi dua langkah",
      helper: "Aktif untuk akses dan perubahan data sensitif.",
      description: "Fungsi ini digunakan untuk mengatur verifikasi tambahan saat login atau mengubah data penting.",
      note: "Saat ini verifikasi dua langkah ditampilkan sebagai simulasi status aktif untuk menjaga keamanan akun.",
      tone: "brand",
    },
    {
      icon: History,
      title: "Riwayat perangkat",
      helper: "Lihat perangkat terakhir yang mengakses akun.",
      description: "Fungsi ini digunakan untuk melihat daftar perangkat dan waktu akses terakhir ke akun Anda.",
      note: "Riwayat perangkat akan membantu pengguna mengenali akses yang tidak biasa pada akun portal.",
    },
  ];

  return (
    <div className="space-y-3">
      <PageIntro
        title="Setelan"
        description="Kelola kontak, notifikasi, keamanan akun, dan preferensi layanan Anda."
        action={
          <a href={DATA_UPDATE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
            <ClipboardEdit className="h-4 w-4" />
            Ajukan Perubahan Data
          </a>
        }
      />

      <WorkPanel>
        <SettingSection title="Data Akun" icon={UserRound}>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            <InfoRow label="Nama" value={profile.name} icon={UserRound} />
            <InfoRow label="Status Akun" value={profile.status} helper="Data utama sudah diverifikasi." icon={CheckCircle2} />
            <InfoRow label="Nomor Identitas" value={profile.identityNumber} helper="Ditampilkan sebagian untuk keamanan." icon={ShieldCheck} />
            <InfoRow label="Nomor Handphone" value={profile.phone} helper="Dipakai untuk OTP dan update penting." icon={Phone} />
            <InfoRow label="Email" value={profile.email} helper="Dipakai untuk login, e-polis, invoice, dan klaim." icon={Mail} />
            <InfoRow label="Alamat Korespondensi" value={profile.correspondenceAddress} icon={MapPin} />
          </div>
        </SettingSection>
      </WorkPanel>

      <div className="grid gap-3 xl:grid-cols-2">
        <WorkPanel>
          <SettingSection title="Notifikasi" icon={Bell}>
            <div className="rounded-lg border border-[#D9E1EA] bg-white px-3">
              <ToggleRow title="WhatsApp" helper="Pengingat polis, klaim, dan pembayaran." checked={preferences.whatsapp} onChange={updatePreference("whatsapp")} />
              <ToggleRow title="Email" helper="Dokumen, e-polis, invoice, dan ringkasan transaksi." checked={preferences.email} onChange={updatePreference("email")} />
              <ToggleRow title="SMS" helper="Cadangan untuk kode dan informasi penting." checked={preferences.sms} onChange={updatePreference("sms")} />
              <ToggleRow title="Pengingat polis" helper="Pemberitahuan sebelum polis berakhir." checked={preferences.renewal} onChange={updatePreference("renewal")} />
              <ToggleRow title="Update klaim" helper="Notifikasi ketika status klaim berubah." checked={preferences.claim} onChange={updatePreference("claim")} />
            </div>
          </SettingSection>
        </WorkPanel>

        <WorkPanel>
          <SettingSection title="Keamanan" icon={Lock}>
            <div className="grid gap-2">
              {securityActions.map((item) => (
                <SecurityAction key={item.title} icon={item.icon} title={item.title} helper={item.helper} tone={item.tone} onClick={() => setSecurityModal(item)} />
              ))}
            </div>
          </SettingSection>
        </WorkPanel>
      </div>

      <SecurityModal item={securityModal} onClose={() => setSecurityModal(null)} />
    </div>
  );
}
