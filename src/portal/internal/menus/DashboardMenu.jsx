import React, { useState } from "react";
import { ArrowRight, BadgeCheck, Bell, ClipboardCheck, CreditCard, FilePlus2, FileSearch, ListTodo, Shield, UserRound } from "lucide-react";

import { PROMOS } from "../menuData.js";
import { TASK_ROWS } from "./TasklistMenu.jsx";
import { POLICY_ROWS, policyStatusGroup } from "./TransactionsMenu.jsx";
import { CLAIM_ROWS } from "./ClaimsMenu.jsx";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { PageIntro } from "../menuShared.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { cls } from "../menuUtils.js";

const ACTIVE_TASK_ROWS = TASK_ROWS.filter((task) => task.status !== "Berakhir");
const TODAY_TASK_ROWS = ACTIVE_TASK_ROWS.filter((task) => task.sla === "Hari ini" || task.dueDate === "24 Jun 2026");
const ISSUED_POLICY_ROWS = POLICY_ROWS.filter((policy) => policyStatusGroup(policy) === "active");
const OUTSTANDING_CLAIM_ROWS = CLAIM_ROWS.filter((claim) => claim.status === "Outstanding");
const PAID_CLAIM_ROWS = CLAIM_ROWS.filter((claim) => claim.status === "Settle");
const ACTIVE_PROMO_ROWS = PROMOS.filter((promo) => promo.status === "Aktif");

const KPI_ITEMS = [
  { key: "tasklist", label: "Tugas Perlu Diproses", value: ACTIVE_TASK_ROWS.length, helper: `${TODAY_TASK_ROWS.length} SLA hari ini`, icon: ListTodo, tone: "action" },
  { key: "buat-penawaran", label: "Penawaran Aktif", value: 24, helper: "4 menunggu respons", icon: FilePlus2, tone: "default" },
  { key: "add-partner", label: "Rekanan Dalam Review", value: 3, helper: "Checker dan approver", icon: UserRound, tone: "warning" },
  { key: "transaksi-polis", label: "Polis Terbit", value: ISSUED_POLICY_ROWS.length, helper: "Tercatat aktif", icon: Shield, tone: "success" },
  { key: "riwayat-klaim", label: "Klaim Outstanding", value: OUTSTANDING_CLAIM_ROWS.length, helper: `${PAID_CLAIM_ROWS.length} sudah dibayar`, icon: FileSearch, tone: "warning" },
  { key: "promotion", label: "Promosi Aktif", value: ACTIVE_PROMO_ROWS.length, helper: "Kuota dan periode aktif", icon: CreditCard, tone: "default" },
];

const PRIORITY_ITEMS = [
  { menu: "tasklist", area: "Tugas", title: "Rina Maharani", detail: "Penggunaan kendaraan dan riwayat klaim Asuransi Mobil - Total Loss perlu keputusan Maker.", owner: "Maker", sla: "Hari ini", tone: "action" },
  { menu: "buat-penawaran", area: "Penawaran", title: "Dewi Lestari", detail: "Penawaran Travel Safe masih menunggu pembayaran nasabah.", owner: "Nasabah", sla: "Hari ini", tone: "warning" },
  { menu: "add-partner", area: "Rekanan", title: "PT Global Kesehatan Prima", detail: "Konfigurasi Travel Safe menunggu approver.", owner: "Approver", sla: "Hari ini", tone: "action" },
  { menu: "transaksi-polis", area: "Polis", title: "Fajar Nugroho", detail: "Polis Asuransi Sepeda Motor - Total Loss sudah terbit dan dokumennya tersedia.", owner: "Checker", sla: "Terbit", tone: "default" },
  { menu: "riwayat-klaim", area: "Klaim", title: "Alya Permata", detail: "Klaim kebakaran CLM-2026-000911 berada di tahap verifikasi dokumen.", owner: "Tertanggung", sla: "Hari ini", tone: "action" },
  { menu: "promotion", area: "Promosi", title: "JAS26TRV8", detail: "Promo Travel Safe aktif, cek kuota berkala.", owner: "Digital Channel", sla: "Aktif", tone: "default" },
  { menu: "tasklist", area: "Tugas", title: "Budi Hartono", detail: "Riwayat klaim 3 tahun pada Asuransi Kebakaran menunggu review Checker.", owner: "Checker", sla: "25 Jun", tone: "warning" },
  { menu: "transaksi-polis", area: "Polis", title: "Dimas Saputra", detail: "Polis Travel Safe domestik sudah terbit dengan invoice INV-2026-000214.", owner: "Jakarta 2", sla: "Terbit", tone: "default" },
  { menu: "riwayat-klaim", area: "Klaim", title: "CV Tirta Abadi", detail: "Klaim kebakaran CLM-2026-000910 menunggu approval asuransi.", owner: "Handler", sla: "Hari ini", tone: "warning" },
  { menu: "add-partner", area: "Rekanan", title: "PT Edukasi Link Nusantara", detail: "Data polis induk rekanan perlu validasi dokumen.", owner: "Approver", sla: "3 hari", tone: "default" },
];

const ACTIVITY_ITEMS = [
  { time: "14:05", title: "Tugas Rina Maharani diprioritaskan", area: "Tugas" },
  { time: "13:42", title: "Penawaran Travel Safe menunggu pembayaran", area: "Penawaran" },
  { time: "11:18", title: "Klaim Alya Permata masuk verifikasi dokumen", area: "Klaim" },
  { time: "10:47", title: "Rekanan PT Global Kesehatan dikirim ke approver", area: "Rekanan" },
  { time: "10:12", title: "Polis Fajar Nugroho tersedia di daftar polis terbit", area: "Polis" },
  { time: "09:58", title: "Promo JAS26TRV8 diperbarui kuotanya", area: "Promosi" },
  { time: "09:21", title: "Tugas Budi Hartono masuk antrian Checker", area: "Tugas" },
  { time: "08:54", title: "Klaim CV Tirta Abadi menunggu analisa", area: "Klaim" },
  { time: "08:30", title: "Penawaran Edu Protect dibagikan ke calon nasabah", area: "Penawaran" },
  { time: "08:05", title: "Polis Dimas Saputra tercatat lunas dan terbit", area: "Polis" },
];

function toneClass(tone) {
  if (tone === "success") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (tone === "warning") return "border-amber-200 bg-amber-50 text-amber-700";
  if (tone === "action") return "border-[#F2A62A]/40 bg-[#FFF8E8] text-[#A86D00]";
  return "border-[#D9E1EA] bg-white text-[#004B78]";
}

function CompactHeader({ roleView, onRoleChange }) {
  return (
    <PageIntro
      title="Dasbor"
      description="Ringkasan pekerjaan, tindak lanjut, prioritas hari ini, dan aktivitas terbaru yang terkait dengan akun anda."
      action={<InternalPageActions roleView={roleView} simulationKey="dashboard" onRoleChange={onRoleChange} />}
    />
  );
}

function CompactSection({ title, icon = Shield, children, emphasis = false, className = "" }) {
  const SectionIcon = icon;
  return (
    <section className={cls("min-w-0 rounded-xl border bg-white p-3", emphasis ? "border-[#BFD0E4] shadow-[0_8px_20px_rgba(4,30,66,0.05)]" : "border-[#D9E1EA]", className)}>
      <div className="mb-3 flex items-center gap-2 text-[12px] font-bold text-[#041E42]">
        <SectionIcon className="h-4 w-4 text-[#004B78]" />
        {title}
      </div>
      {children}
    </section>
  );
}

function KpiCard({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <button type="button" onClick={() => onNavigate?.(item.key)} className="flex min-h-[76px] items-center justify-between gap-3 rounded-xl border border-[#D9E1EA] bg-white p-3 text-left transition-colors hover:border-[#BFD0E4] hover:bg-[#FCFDFE]">
      <span className="flex min-w-0 items-center gap-2">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EEF5FA] text-[#004B78]">
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[12px] font-bold leading-5 text-[#041E42]">{item.label}</span>
          <span className="mt-0.5 block text-[11px] leading-4 text-[#5F7A99]">{item.helper}</span>
        </span>
      </span>
      <span className={cls("grid h-8 min-w-8 shrink-0 place-items-center rounded-lg border px-2 text-[15px] font-medium", toneClass(item.tone))}>{item.value}</span>
    </button>
  );
}

function PriorityList({ items, onNavigate, relaxed = false }) {
  const shouldScroll = items.length > 5;
  return (
    <div className="relative">
      <div className={cls(
        "grid gap-1.5 pr-0.5",
        relaxed ? "xl:gap-2" : "",
        shouldScroll ? "max-h-[292px] overflow-y-auto overscroll-contain" : "",
      )}>
        {items.map((item) => (
          <button key={`${item.area}-${item.title}`} type="button" onClick={() => onNavigate?.(item.menu)} className={cls("grid gap-3 rounded-xl border border-[#E3EAF2] bg-white px-3 text-left transition-colors hover:border-[#BFD0E4] hover:bg-[#FCFDFE] md:grid-cols-[112px_minmax(0,1fr)_76px] md:items-center", relaxed ? "py-2" : "py-2")}>
            <span className="relative pl-2.5">
              <span className={cls("absolute left-0 top-1 h-9 w-1 rounded-full", item.tone === "warning" ? "bg-[#F2A62A]" : "bg-[#004B78]")} />
              <span className="block text-[10px] font-normal uppercase tracking-[0.12em] text-[#8FA3BA]">{item.area}</span>
              <span className="mt-0.5 block text-[12px] font-normal leading-5 text-[#0C2454]">{item.title}</span>
            </span>
            <span className="line-clamp-2 text-[12px] leading-5 text-[#304B68]">{item.detail}</span>
            <span className={cls("inline-flex h-6 items-center justify-center rounded-lg border px-2 text-[11px] font-medium", toneClass(item.tone))}>{item.sla}</span>
          </button>
        ))}
      </div>
      {shouldScroll ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-xl bg-gradient-to-t from-white to-white/0" /> : null}
    </div>
  );
}

function ActivityTimeline({ items }) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={`${item.time}-${item.title}`} className="flex items-start gap-3 rounded-xl bg-[#FCFDFE] px-2.5 py-2">
          <span className="grid h-7 w-12 shrink-0 place-items-center rounded-lg bg-[#F6F8FA] text-[10px] font-medium text-[#004B78]">{item.time}</span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] leading-5 text-[#0C2454]">{item.title}</span>
            <span className="mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-[#8FA3BA]">{item.area}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function MainActionCard({ item, onNavigate }) {
  const label = item ? `Buka ${item.area}` : "Buka Tugas";
  return (
    <button
      type="button"
      onClick={() => onNavigate?.(item?.menu || "tasklist")}
      className={cls(
        "group flex min-h-[156px] w-full flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition hover:border-[#004B78]/60 md:flex-row md:items-center md:gap-5",
        item?.tone === "warning"
          ? "border-amber-200 bg-gradient-to-br from-[#FFF8E8] via-white to-[#F1F8FE]"
          : "border-[#BFD0E4] bg-gradient-to-br from-[#F1F8FE] via-white to-[#FFF8E8]",
      )}
    >
      <span className="flex min-w-0 items-start gap-3">
        <span className={cls("grid h-11 w-11 shrink-0 place-items-center rounded-xl border", item?.tone === "warning" ? "border-[#F2A62A]/40 bg-[#FFF0C2] text-[#A86D00]" : "border-blue-100 bg-[#EEF5FA] text-[#004B78]")}>
          <Bell className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="inline-flex rounded-full border border-[#F2A62A]/30 bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A86D00]">Prioritas utama</span>
          <span className="mt-3 block text-[18px] font-bold leading-6 text-[#041E42]">{item?.title || "Tidak ada prioritas mendesak"}</span>
          <span className="mt-1 block max-w-xl text-[12px] leading-5 text-[#304B68]">{item?.detail || "Semua pekerjaan utama sedang aman untuk saat ini."}</span>
        </span>
      </span>
      <span className="mt-4 inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition group-hover:bg-[#003F65] md:mt-0">
        {label}
        <ArrowRight className="h-4 w-4" />
      </span>
    </button>
  );
}

export default function DashboardMenu({ staffRole = "Maker", onNavigate }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const mainPriority = PRIORITY_ITEMS[0];

  return (
    <div className="space-y-3">
      <CompactHeader roleView={roleView} onRoleChange={setRoleView} />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-3 shadow-sm">
        <div className="grid min-w-0 gap-3 xl:grid-cols-2">
          <CompactSection title="Yang Perlu Diproses" icon={Bell}>
            <MainActionCard item={mainPriority} onNavigate={onNavigate} />
          </CompactSection>

          <CompactSection title="Ringkasan Hari Ini" icon={ListTodo}>
            <div className="grid gap-2 sm:grid-cols-2">
              {KPI_ITEMS.map((item) => <KpiCard key={item.key} item={item} onNavigate={onNavigate} />)}
            </div>
          </CompactSection>
        </div>

        <div className="mt-3 grid min-w-0 gap-3 xl:grid-cols-2">
          <CompactSection title="Prioritas Hari Ini" icon={BadgeCheck} emphasis>
            <PriorityList items={PRIORITY_ITEMS} onNavigate={onNavigate} relaxed />
          </CompactSection>

          <CompactSection title="Aktivitas Terakhir" icon={ClipboardCheck}>
            <div className="max-h-[292px] overflow-y-auto pr-0.5">
              <ActivityTimeline items={ACTIVITY_ITEMS} />
            </div>
          </CompactSection>
        </div>
      </section>
    </div>
  );
}
