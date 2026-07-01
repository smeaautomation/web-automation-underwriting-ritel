import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, ChevronRight, Eye, History, Lock, MonitorCog, ShieldCheck, SlidersHorizontal, UserRound, X } from "lucide-react";

import { InternalPageActions } from "../InternalPageActions.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { PageIntro, WorkPanel } from "../menuShared.jsx";

function cls(...classes) {
  return classes.filter(Boolean).join(" ");
}

function SettingSection({ title, icon: Icon, children }) {
  return (
    <section className="rounded-lg bg-white p-3">
      <div className="mb-2.5 flex items-center gap-2 text-[13px] font-bold text-[#041E42]">
        <Icon className="h-4 w-4 text-[#004B78]" />
        {title}
      </div>
      {children}
    </section>
  );
}

function InfoItem({ icon: Icon, label, value, helper }) {
  return (
    <div className="flex min-h-[64px] min-w-0 items-start gap-3 rounded-lg border border-[#D9E1EA] bg-white px-3 py-2.5">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="break-words text-[12px] font-bold leading-5 text-[#041E42]">{value}</div>
        <div className="text-[11px] leading-4 text-[#5F7A99]">{label}{helper ? ` - ${helper}` : ""}</div>
      </div>
    </div>
  );
}

function ToggleRow({ title, helper, checked, onChange, disabled = false }) {
  return (
    <label className={cls("flex min-h-[58px] items-center justify-between gap-3 border-b border-[#E1E8F0] py-2.5 last:border-b-0", disabled && "cursor-not-allowed opacity-60")}>
      <span className="min-w-0">
        <span className="block text-[12px] font-bold leading-5 text-[#041E42]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#5F7A99]">{helper}</span>
      </span>
      <span className={cls("relative h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-[#004B78]" : "bg-[#D9E1EA]")}>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={cls("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition", checked ? "left-4" : "left-0.5")} />
      </span>
    </label>
  );
}

function ActionCard({ icon: Icon, title, helper, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[62px] w-full items-start gap-3 rounded-lg border border-[#D9E1EA] bg-white px-3 py-2.5 text-left transition hover:border-[#004B78]/60 hover:bg-[#F8FAFC]"
    >
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-bold leading-5 text-[#041E42]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#5F7A99]">{helper}</span>
      </span>
      <ChevronRight className="ml-auto mt-2 h-4 w-4 shrink-0 text-[#9AAAC0]" />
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
        <div className="mt-4 rounded-lg border border-[#D9E1EA] bg-[#F8FAFC] px-3 py-2 text-[12px] leading-5 text-[#304B68]">{item.note}</div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="inline-flex h-9 items-center justify-center rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsMenu({ sessionName, staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [securityModal, setSecurityModal] = useState(null);
  const [notifications, setNotifications] = useState({
    newTask: true,
    sla: true,
    revision: true,
    approval: roleView !== "maker",
  });
  const [preferences, setPreferences] = useState({
    compact: true,
    tableDefault: true,
    showBranch: roleView !== "maker",
  });

  const updateNotification = (key) => (value) => setNotifications((prev) => ({ ...prev, [key]: value }));
  const updatePreference = (key) => (value) => setPreferences((prev) => ({ ...prev, [key]: value }));
  const roleLabel = roleView.charAt(0).toUpperCase() + roleView.slice(1);
  const isMaker = roleView === "maker";
  const branchLabel = isMaker ? "RO Jakarta" : "Group Underwriting Ritel";
  const securityActions = [
    {
      icon: Lock,
      title: "Ubah kata sandi",
      helper: "Perbarui password akun internal.",
      description: "Fungsi ini digunakan untuk mengganti kata sandi akun internal.",
      note: "Pada versi produksi, staff akan melalui verifikasi akun sebelum kata sandi baru disimpan.",
    },
    {
      icon: History,
      title: "Riwayat akses",
      helper: "Lihat sesi dan perangkat yang terakhir digunakan.",
      description: "Fungsi ini digunakan untuk melihat sesi login dan perangkat yang terakhir mengakses akun internal.",
      note: "Riwayat akses membantu tim mengenali aktivitas login yang tidak biasa.",
    },
    {
      icon: Eye,
      title: "Audit aktivitas",
      helper: "Pantau perubahan data penting yang dilakukan akun ini.",
      description: "Fungsi ini digunakan untuk melihat jejak aktivitas penting seperti perubahan data, keputusan approval, dan tindak lanjut klaim.",
      note: "Audit aktivitas menjaga akuntabilitas proses internal dan memudahkan penelusuran jika ada koreksi data.",
    },
  ];

  useEffect(() => {
    if (!isMaker) return;
    setNotifications((prev) => ({ ...prev, approval: false }));
    setPreferences((prev) => ({ ...prev, showBranch: false }));
  }, [isMaker]);

  return (
    <div className="space-y-3">
      <PageIntro
        title="Setelan"
        description="Atur profil kerja, notifikasi, tampilan, dan keamanan akun internal."
        action={<InternalPageActions roleView={roleView} simulationKey="setelan" onRoleChange={setRoleView} />}
      />

      <WorkPanel>
        <SettingSection title="Profil Kerja" icon={UserRound}>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <InfoItem icon={UserRound} label="Nama Staff" value={sessionName || "Internal"} />
            <InfoItem icon={ShieldCheck} label="Role Aktif" value={roleLabel} helper="Mengikuti simulasi role." />
            <InfoItem icon={MonitorCog} label="Cabang / Unit" value={branchLabel} />
            <InfoItem icon={CheckCircle2} label="Status Akses" value="Terverifikasi" helper="Akun internal aktif." />
          </div>
        </SettingSection>
      </WorkPanel>

      <div className="grid gap-3 xl:grid-cols-2">
        <WorkPanel>
          <SettingSection title="Notifikasi Kerja" icon={Bell}>
            <div className="rounded-lg border border-[#D9E1EA] bg-white px-3">
              <ToggleRow title="Tugas baru" helper="Notifikasi saat ada tugas masuk ke antrean role Anda." checked={notifications.newTask} onChange={updateNotification("newTask")} />
              <ToggleRow title="SLA mendekati jatuh tempo" helper="Pengingat untuk tugas, polis, klaim, rekanan, dan promosi." checked={notifications.sla} onChange={updateNotification("sla")} />
              <ToggleRow title="Revisi dari nasabah" helper="Update saat data atau dokumen sudah diperbaiki." checked={notifications.revision} onChange={updateNotification("revision")} />
              <ToggleRow title="Approval dan keputusan" helper="Tersedia untuk Checker dan Approver." checked={!isMaker && notifications.approval} disabled={isMaker} onChange={updateNotification("approval")} />
            </div>
          </SettingSection>
        </WorkPanel>

        <WorkPanel>
          <SettingSection title="Preferensi Tampilan" icon={SlidersHorizontal}>
            <div className="rounded-lg border border-[#D9E1EA] bg-white px-3">
              <ToggleRow title="Mode ringkas" helper="Kurangi tinggi baris untuk daftar kerja yang panjang." checked={preferences.compact} onChange={updatePreference("compact")} />
              <ToggleRow title="Default tampilan tabel" helper="Buka menu operasional langsung dalam tampilan tabel." checked={preferences.tableDefault} onChange={updatePreference("tableDefault")} />
              <ToggleRow title="Tampilkan filter cabang" helper="Tersedia untuk Checker dan Approver." checked={!isMaker && preferences.showBranch} disabled={isMaker} onChange={updatePreference("showBranch")} />
            </div>
          </SettingSection>
        </WorkPanel>
      </div>

      <WorkPanel>
          <SettingSection title="Keamanan Akun" icon={Lock}>
            <div className="grid gap-2 md:grid-cols-3">
            {securityActions.map((item) => (
              <ActionCard key={item.title} icon={item.icon} title={item.title} helper={item.helper} onClick={() => setSecurityModal(item)} />
            ))}
          </div>
        </SettingSection>
      </WorkPanel>
      <SecurityModal item={securityModal} onClose={() => setSecurityModal(null)} />
    </div>
  );
}
