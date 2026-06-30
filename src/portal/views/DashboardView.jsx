import React from "react";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  Headphones,
  Phone,
  Shield,
} from "lucide-react";
import { cls } from "../portalUtils.js";
import { buildPortalBillingItems, buildPortalClaims, getBillingType } from "../portalWorkflow.js";
import { PageIntro, SectionBox, WorkPanel } from "../components/portalComponents.jsx";

export function DashboardMetric({ label, value, helper, tone = "default", icon = Shield }) {
  const Icon = icon;
  const toneClass = {
    success: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    warning: "bg-amber-50 text-amber-700 ring-amber-100",
    danger: "bg-rose-50 text-rose-700 ring-rose-100",
    default: "bg-[#EEF5FA] text-[#004B78] ring-blue-100",
  }[tone] || "bg-[#EEF5FA] text-[#004B78] ring-blue-100";

  return (
    <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
      <div className="flex items-center gap-3">
        <div className={cls("grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1", toneClass)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-bold text-[#041E42]">{label}</div>
          <div className="mt-0.5 truncate text-[11px] leading-4 text-[#5F7A99]">{helper}</div>
        </div>
        <div
          className={cls(
            "grid min-w-10 shrink-0 place-items-center rounded-lg border px-2 py-1 text-[16px] font-bold",
            tone === "warning" || tone === "danger" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-[#D9E1EA] bg-white text-[#004B78]",
          )}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

export function DashboardView({ policies, claims, billingItems, setActiveMenu }) {
  const activePolicies = policies.filter((policy) => policy.status === "Aktif");
  const portalBillingItems = buildPortalBillingItems({ billingItems, policies });
  const portalClaims = buildPortalClaims({ claims, policies });
  const openClaims = portalClaims.filter((claim) => !claim.settled);
  const cartActions = portalBillingItems.filter((item) => item.status === "Perlu Tindakan");
  const unpaidBills = portalBillingItems.filter((item) => item.status !== "Lunas" && item.status !== "Perlu Tindakan");
  const uploadClaims = openClaims.filter((claim) => claim.canUpload);
  const nearestPolicy = activePolicies[0];
  const requiredActionCount = cartActions.length + unpaidBills.length + uploadClaims.length;
  const firstCartAction = cartActions[0];
  const mainAction = firstCartAction
    ? {
        title: getBillingType(firstCartAction).actionLabel,
        helper: `${firstCartAction.title}. ${firstCartAction.helper}`,
        tone: firstCartAction.tone || "warning",
        actionLabel: "Buka Keranjang",
        onClick: () => setActiveMenu("cart"),
      }
    : unpaidBills[0]
    ? {
        title: "Bayar tagihan aktif",
        helper: `${unpaidBills[0].title}. ${unpaidBills[0].helper}`,
        tone: unpaidBills[0].tone,
        actionLabel: "Bayar",
        onClick: () => setActiveMenu("cart"),
      }
    : uploadClaims[0]
      ? {
          title: "Lengkapi dokumen klaim",
          helper: `${uploadClaims[0].title}. ${uploadClaims[0].nextAction}`,
          tone: uploadClaims[0].tone,
          actionLabel: "Buka",
          onClick: () => setActiveMenu("claims"),
        }
      : {
          title: "Tidak ada tindakan mendesak",
          helper: "Tidak ada tagihan atau klaim yang membutuhkan tindakan segera.",
          tone: "success",
          actionLabel: "Lihat polis",
          onClick: () => setActiveMenu("policies"),
        };
  const activityItems = [
    firstCartAction ? { label: "Tindakan", title: firstCartAction.title, helper: firstCartAction.helper } : null,
    unpaidBills[0] ? { label: "Tagihan", title: unpaidBills[0].title, helper: unpaidBills[0].helper } : null,
    openClaims[0] ? { label: "Klaim", title: openClaims[0].title, helper: openClaims[0].nextAction } : null,
    nearestPolicy ? { label: "Polis", title: nearestPolicy.product, helper: `Periode ${nearestPolicy.periodStart} - ${nearestPolicy.periodEnd}` } : null,
  ].filter(Boolean);

  return (
    <WorkPanel>
      <div className="space-y-3">
        <PageIntro
          title="Dasbor"
          description="Ringkasan perlindungan, tagihan, klaim, dan aktivitas terbaru akun anda."
          action={
            <button type="button" onClick={() => setActiveMenu("help")} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
              <Phone className="h-4 w-4" />
              Bantuan
            </button>
          }
        />

        <div className="grid gap-3 xl:grid-cols-2">
            <SectionBox title="Yang Perlu Anda Lakukan" icon={Bell}>
              <button
                type="button"
                onClick={mainAction.onClick}
                className={cls(
                  "group flex min-h-[150px] w-full flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition hover:border-[#004B78]/60 md:flex-row md:items-center md:gap-5",
                  mainAction.tone === "danger"
                    ? "border-rose-200 bg-gradient-to-br from-rose-50 via-white to-[#FFF8E8]"
                    : mainAction.tone === "warning"
                      ? "border-amber-200 bg-gradient-to-br from-[#FFF8E8] via-white to-[#F1F8FE]"
                      : "border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-[#F1F8FE]",
                )}
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span
                    className={cls(
                      "grid h-11 w-11 shrink-0 place-items-center rounded-xl border",
                      mainAction.tone === "danger"
                        ? "border-rose-200 bg-rose-100 text-rose-700"
                        : mainAction.tone === "warning"
                          ? "border-[#F2A62A]/40 bg-[#FFF0C2] text-[#A86D00]"
                          : "border-emerald-200 bg-emerald-100 text-emerald-700",
                    )}
                  >
                    <Bell className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="inline-flex rounded-full border border-[#F2A62A]/30 bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A86D00]">Prioritas utama</span>
                    <span className="mt-3 block text-[18px] font-bold leading-6 text-[#041E42]">{mainAction.title}</span>
                    <span className="mt-1 block max-w-xl text-[12px] leading-5 text-[#304B68]">{mainAction.helper}</span>
                  </span>
                </span>
                <span className="mt-4 inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white transition group-hover:bg-[#003F65] md:mt-0">
                  {mainAction.actionLabel}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </SectionBox>

            <SectionBox title="Ringkasan Akun" icon={Shield}>
              <div className="grid gap-2 sm:grid-cols-2">
                <DashboardMetric label="Polis Aktif" value={activePolicies.length} helper="Perlindungan yang masih berjalan." tone="success" icon={Shield} />
                <DashboardMetric label="Tagihan" value={unpaidBills.length} helper="Invoice yang perlu ditindaklanjuti." tone={unpaidBills.length ? "warning" : "success"} icon={CreditCard} />
                <DashboardMetric label="Klaim Berjalan" value={openClaims.length} helper="Klaim yang masih diproses." tone={openClaims.length ? "warning" : "success"} icon={FileText} />
                <DashboardMetric label="Perlu Tindakan" value={requiredActionCount} helper="Transaksi, tagihan, atau dokumen klaim." tone={requiredActionCount ? "warning" : "success"} icon={Bell} />
              </div>
            </SectionBox>
        </div>

        <div className="grid gap-3 xl:grid-cols-2">
            <SectionBox title="Polis Anda" icon={CalendarClock}>
              <div className="grid gap-2 sm:grid-cols-2">
                {activePolicies.slice(0, 2).map((policy) => (
                  <button key={policy.id} type="button" onClick={() => setActiveMenu("policies")} className="flex min-h-[96px] w-full flex-col justify-between gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 py-2 text-left transition hover:border-[#004B78]/60 hover:bg-[#F8FAFC]">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-bold text-[#041E42]">{policy.product}</div>
                      <div className="truncate text-[11px] text-[#5F7A99]">{policy.objectName}</div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[#EEF2F6] pt-2">
                      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AAAC0]">Berakhir</div>
                      <div className="truncate text-[11px] font-bold text-[#004B78]">{policy.periodEnd}</div>
                    </div>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setActiveMenu("policies")} className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-bold text-[#004B78] hover:bg-[#F8FAFC]">
                Lihat semua polis
                <ArrowRight className="h-4 w-4" />
              </button>
            </SectionBox>

            <SectionBox title="Aktivitas Terbaru" icon={ClipboardList}>
              <div className="space-y-2">
                {activityItems.map((item, index) => (
                  <div key={`${item.label}-${item.title}`} className="flex gap-3 rounded-lg bg-[#FCFDFE] px-2.5 py-2">
                    <div className="flex flex-col items-center">
                      <span className={cls("h-2.5 w-2.5 rounded-full", index === 0 ? "bg-[#F2A62A]" : "bg-[#004B78]")} />
                      {index < activityItems.length - 1 ? <span className="mt-1 h-full min-h-8 w-px bg-[#D9E1EA]" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">{item.label}</div>
                      <div className="mt-0.5 truncate text-[12px] font-bold text-[#041E42]">{item.title}</div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] leading-4 text-[#5F7A99]">{item.helper}</div>
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => setActiveMenu("help")} className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-bold text-[#004B78] hover:bg-[#F8FAFC]">
                  <Headphones className="h-4 w-4" />
                  Butuh bantuan?
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </SectionBox>
        </div>
      </div>
    </WorkPanel>
  );
}
