import React, { useState } from "react";
import { ArrowRight, BadgeCheck, ClipboardCheck, CreditCard, FilePlus2, FileSearch, ListTodo, Shield, UserRound } from "lucide-react";

import { PROMOS, TASKS } from "../menuData.js";
import { InternalPageActions } from "../InternalPageActions.jsx";
import { FilterPills, PageIntro } from "../menuShared.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { cls } from "../menuUtils.js";

const KPI_ITEMS = [
  { key: "tasklist", label: "Tugas Perlu Diproses", value: TASKS.length, helper: "3 SLA hari ini", icon: ListTodo, tone: "action" },
  { key: "buat-penawaran", label: "Penawaran Aktif", value: 24, helper: "4 menunggu respons", icon: FilePlus2, tone: "default" },
  { key: "add-partner", label: "Rekanan Dalam Review", value: 3, helper: "Checker dan approver", icon: UserRound, tone: "warning" },
  { key: "riwayat-klaim", label: "Klaim Outstanding", value: 7, helper: "3 perlu tindakan", icon: FileSearch, tone: "warning" },
  { key: "promotion", label: "Promosi Aktif", value: PROMOS.filter((promo) => promo.status === "Aktif").length, helper: "Kuota dan periode aktif", icon: CreditCard, tone: "default" },
];

const PRIORITY_ITEMS = [
  { menu: "tasklist", area: "Tugas", title: "Rina Maharani", detail: "Asuransi Mobil - Total Loss perlu review perubahan.", owner: "Maker", sla: "Hari ini", tone: "action" },
  { menu: "buat-penawaran", area: "Penawaran", title: "Dewi Lestari", detail: "Menunggu pembayaran Travel Safe.", owner: "Nasabah", sla: "Hari ini", tone: "warning" },
  { menu: "add-partner", area: "Rekanan", title: "PT Global Kesehatan Prima", detail: "Konfigurasi Travel Safe menunggu approver.", owner: "Approver", sla: "Hari ini", tone: "action" },
  { menu: "transaksi-polis", area: "Polis", title: "Fajar Nugroho", detail: "Polis kebakaran masih review checker.", owner: "Checker", sla: "1 hari", tone: "warning" },
  { menu: "riwayat-klaim", area: "Klaim", title: "Alya Permata", detail: "Verifikasi dokumen klaim kebakaran.", owner: "Tertanggung", sla: "Hari ini", tone: "action" },
  { menu: "promotion", area: "Promosi", title: "JAS26TRV8", detail: "Promo Travel Safe aktif, cek kuota berkala.", owner: "Digital Channel", sla: "Aktif", tone: "default" },
  { menu: "tasklist", area: "Tugas", title: "Budi Santoso", detail: "Perubahan okupasi properti menunggu keputusan maker.", owner: "Maker", sla: "Hari ini", tone: "warning" },
  { menu: "transaksi-polis", area: "Polis", title: "Nadia Putri", detail: "Polis kendaraan siap diterbitkan setelah review cabang.", owner: "Checker", sla: "2 hari", tone: "default" },
  { menu: "riwayat-klaim", area: "Klaim", title: "CV Tirta Abadi", detail: "Klaim kebakaran menunggu analisa lanjutan dari asuransi.", owner: "Handler", sla: "1 hari", tone: "warning" },
  { menu: "add-partner", area: "Rekanan", title: "PT Edukasi Link Nusantara", detail: "Data polis induk rekanan perlu validasi dokumen.", owner: "Approver", sla: "3 hari", tone: "default" },
];

const ACTIVITY_ITEMS = [
  { time: "14:05", title: "Tugas Rina Maharani diprioritaskan", area: "Tugas" },
  { time: "13:42", title: "Penawaran Travel Safe menunggu pembayaran", area: "Penawaran" },
  { time: "11:18", title: "Klaim Alya Permata masuk verifikasi dokumen", area: "Klaim" },
  { time: "10:47", title: "Rekanan PT Global Kesehatan dikirim ke approver", area: "Rekanan" },
  { time: "10:12", title: "Polis Fajar Nugroho selesai direview checker", area: "Polis" },
  { time: "09:58", title: "Promo JAS26TRV8 diperbarui kuotanya", area: "Promosi" },
  { time: "09:21", title: "Tugas Budi Santoso masuk antrian maker", area: "Tugas" },
  { time: "08:54", title: "Klaim CV Tirta Abadi menunggu analisa", area: "Klaim" },
  { time: "08:30", title: "Penawaran Edu Protect dibagikan ke calon nasabah", area: "Penawaran" },
  { time: "08:05", title: "Polis Nadia Putri siap proses penerbitan", area: "Polis" },
];

const NEXT_ACTIONS = [
  { menu: "tasklist", title: "Review perubahan Rina Maharani", detail: "Penggunaan kendaraan dan riwayat klaim perlu keputusan.", action: "Buka Tugas", tone: "action" },
  { menu: "buat-penawaran", title: "Follow up pembayaran Travel Safe", detail: "Penawaran aktif sudah siap lanjut ke pembayaran.", action: "Cek Penawaran", tone: "warning" },
  { menu: "add-partner", title: "Selesaikan review rekanan", detail: "Konfigurasi Travel Safe menunggu approval internal.", action: "Buka Rekanan", tone: "default" },
  { menu: "riwayat-klaim", title: "Cek klaim Alya Permata", detail: "Dokumen klaim sudah masuk dan perlu verifikasi handler.", action: "Buka Klaim", tone: "warning" },
  { menu: "promotion", title: "Pantau promo aktif", detail: "Kuota promo Travel Safe perlu dicek sebelum habis.", action: "Buka Promosi", tone: "default" },
];

const FILTERS = ["Semua", "Tugas", "Penawaran", "Rekanan", "Polis", "Klaim", "Promosi"];
const FILTER_TO_MENU = {
  Tugas: "tasklist",
  Penawaran: "buat-penawaran",
  Rekanan: "add-partner",
  Polis: "transaksi-polis",
  Klaim: "riwayat-klaim",
  Promosi: "promotion",
};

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
    <section className={cls("min-w-0 rounded-xl border bg-white p-1", emphasis ? "border-[#BFD0E4] shadow-[0_8px_20px_rgba(4,30,66,0.05)]" : "border-[#D9E1EA]", className)}>
      <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-[#041E42]">
        <SectionIcon className="h-3.5 w-3.5 text-[#004B78]" />
        {title}
      </div>
      {children}
    </section>
  );
}

function KpiCard({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <button type="button" onClick={() => onNavigate?.(item.key)} className="flex items-center justify-between gap-3 rounded-xl border border-[#D9E1EA] bg-white px-2.5 py-1 text-left transition-colors hover:border-[#BFD0E4] hover:bg-[#FCFDFE]">
      <span className="flex min-w-0 items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EEF5FA] text-[#004B78]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0">
          <span className="block text-[12px] font-normal leading-5 text-[#304B68]">{item.label}</span>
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
        shouldScroll ? "max-h-[246px] overflow-y-auto overscroll-contain" : "",
      )}>
        {items.map((item) => (
          <button key={`${item.area}-${item.title}`} type="button" onClick={() => onNavigate?.(item.menu)} className={cls("grid gap-2 rounded-xl border border-[#E3EAF2] bg-white px-2.5 text-left transition-colors hover:border-[#BFD0E4] hover:bg-[#FCFDFE] md:grid-cols-[96px_minmax(0,1fr)_70px] md:items-center", relaxed ? "py-1.5" : "py-1.5")}>
            <span className="relative pl-2.5">
              <span className={cls("absolute left-0 top-1 h-8 w-1 rounded-full", item.tone === "warning" ? "bg-[#F2A62A]" : "bg-[#004B78]")} />
              <span className="block text-[10px] font-normal uppercase tracking-[0.12em] text-[#8FA3BA]">{item.area}</span>
              <span className="mt-0.5 block text-[12px] font-normal leading-5 text-[#0C2454]">{item.title}</span>
            </span>
            <span className="text-[12px] leading-5 text-[#304B68]">{item.detail}</span>
            <span className={cls("inline-flex h-6 items-center justify-center rounded-lg border px-2 text-[11px] font-medium", toneClass(item.tone))}>{item.sla}</span>
          </button>
        ))}
      </div>
      {shouldScroll ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-xl bg-gradient-to-t from-white to-white/0" /> : null}
    </div>
  );
}

function HorizontalScroll({ children }) {
  return (
    <div className="relative min-w-0">
      <div className="-mx-1 flex min-w-0 max-w-full gap-1.5 overflow-x-auto px-1 pb-1 overscroll-x-contain">
        {children}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-xl bg-gradient-to-l from-white to-white/0" />
    </div>
  );
}

function NextActionList({ onNavigate }) {
  return (
    <HorizontalScroll>
      {NEXT_ACTIONS.map((item) => (
        <button key={item.title} type="button" onClick={() => onNavigate?.(item.menu)} className="group min-w-[270px] rounded-xl border border-[#E3EAF2] bg-white p-1 text-left transition-colors hover:border-[#BFD0E4] hover:bg-[#FCFDFE]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[12px] font-medium leading-5 text-[#0C2454]">{item.title}</div>
              <div className="mt-1 text-[11px] leading-4 text-[#5F7A99]">{item.detail}</div>
            </div>
            <span className={cls("h-2 w-2 shrink-0 rounded-full", item.tone === "action" ? "bg-[#004B78]" : item.tone === "warning" ? "bg-[#F2A62A]" : "bg-[#8FA3BA]")} />
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#004B78]">
            {item.action}
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      ))}
    </HorizontalScroll>
  );
}

function ActivityStrip() {
  return (
    <HorizontalScroll>
      {ACTIVITY_ITEMS.map((item) => (
        <div key={`${item.time}-${item.title}`} className="flex min-w-[280px] items-start gap-2 rounded-xl border border-[#E3EAF2] bg-white px-2 py-1">
          <span className="grid h-6 w-11 shrink-0 place-items-center rounded-lg bg-[#F6F8FA] text-[10px] font-medium text-[#004B78]">{item.time}</span>
          <span className="min-w-0">
            <span className="block text-[12px] leading-5 text-[#0C2454]">{item.title}</span>
          </span>
        </div>
      ))}
    </HorizontalScroll>
  );
}

export default function DashboardMenu({ staffRole = "Maker", onNavigate }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const [activeFilter, setActiveFilter] = useState("Semua");
  const activeMenu = FILTER_TO_MENU[activeFilter];
  const filteredKpis = activeMenu ? KPI_ITEMS.filter((item) => item.key === activeMenu) : KPI_ITEMS;
  const filteredPriorities = (activeMenu ? PRIORITY_ITEMS.filter((item) => item.menu === activeMenu).slice(0, 3) : PRIORITY_ITEMS);

  return (
    <div className="space-y-1">
      <CompactHeader roleView={roleView} onRoleChange={setRoleView} />

      <FilterPills items={FILTERS} active={activeFilter} onChange={setActiveFilter} />

      <section className="rounded-xl border border-[#D9E1EA] bg-[#F6F8FA] p-1.5 shadow-sm">
        <div className="grid min-w-0 gap-1.5 xl:grid-cols-[minmax(0,0.9fr)_minmax(520px,1.1fr)]">
          <div className="grid min-w-0 gap-1.5">
            <CompactSection title="Ringkasan Hari Ini" icon={ListTodo}>
              <div className="grid gap-2 md:grid-cols-2">
                {filteredKpis.map((item) => <KpiCard key={item.key} item={item} onNavigate={onNavigate} />)}
              </div>
            </CompactSection>
            {activeFilter === "Semua" ? (
              <CompactSection title="Pekerjaan Berikutnya" icon={BadgeCheck} emphasis>
                <NextActionList onNavigate={onNavigate} />
              </CompactSection>
            ) : null}
          </div>
          <div className="grid min-w-0 gap-1.5">
            <CompactSection title="Prioritas Hari Ini" icon={BadgeCheck} emphasis>
              <PriorityList items={filteredPriorities} onNavigate={onNavigate} relaxed />
            </CompactSection>
            {activeFilter === "Semua" ? (
              <CompactSection title="Aktivitas Terakhir" icon={ClipboardCheck}>
                <ActivityStrip />
              </CompactSection>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
