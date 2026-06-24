import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { DEFAULT_PRINT_REQUESTS } from "../portalData.js";
import { formatRupiah, policyCategory } from "../portalUtils.js";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";
import { WorkPanel, Toolbar, PageIntro } from "../components/portalComponents.jsx";
import { FieldInput, TextAreaInput } from "./SettingsView.jsx";

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "aktif", label: "Aktif" },
  { key: "berakhir", label: "Berakhir" },
  { key: "tindakan", label: "Perlu Tindakan" },
];

const PILL_TONE_CLASS = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-[#CFE3F5] bg-[#EEF6FC] text-[#1B4F86]",
  default: "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]",
};

function isActionNeeded(policy) {
  return Boolean(policy.requiresAction);
}

function getPolicyGroupKey(item) {
  if (item.actionNeeded) return "tindakan";
  if (item.policy.status === "Berakhir") return "berakhir";
  return "aktif";
}

function StatusPill({ children, tone = "default", icon: Icon }) {
  return (
    <span className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium ${PILL_TONE_CLASS[tone] || PILL_TONE_CLASS.default}`}>
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </span>
  );
}

function PolicyActionButton({ children, icon: Icon, variant = "outline", onClick }) {
  const variantClass =
    variant === "primary"
      ? "border-[#004B78] bg-[#004B78] text-white shadow-sm hover:bg-[#003F65]"
      : variant === "soft"
        ? "border-[#CFE3F5] bg-[#EEF6FC] text-[#1B4F86] hover:bg-[#E1EEFA]"
        : variant === "danger"
          ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
        : "border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[12px] font-normal leading-4 tracking-normal transition-colors duration-200 ${variantClass}`}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      <span className="truncate">{children}</span>
    </button>
  );
}

function PolicyActivityPill({ tone = "info", children }) {
  const toneClass =
    tone === "danger"
      ? "border-red-100 bg-red-50 text-red-700"
      : tone === "claim"
        ? "border-emerald-100 bg-emerald-50 text-emerald-700"
        : tone === "change"
          ? "border-amber-100 bg-amber-50 text-amber-800"
      : tone === "success"
        ? "border-emerald-100 bg-emerald-50 text-emerald-700"
        : "border-[#CFE3F5] bg-[#F7FBFF] text-[#304B68]";

  return (
    <div className={`rounded-full border px-3 py-1.5 text-[12px] font-normal leading-4 ${toneClass}`}>
      {children}
    </div>
  );
}

function PolicyWalletCard({
  item,
  expanded,
  onToggle,
  onOpenPolicy,
  onDownloadPolicy,
  onPrintPolicy,
  onEndorsePolicy,
  onClaimAction,
  onCancelPolicy,
  onOpenAuditTrail,
}) {
  const { policy, policyClaim, policyPrintRequests, claimRequest, endorseRequest, cancelRequest, actionNeeded } = item;
  const actionSummary = policy.actionSummary || policy.actionTitle || "";
  const actionHelper = policy.actionHelper || policy.actionDescription || "";
  const latestPrintRequest = policyPrintRequests[0];
  const activities = [
    latestPrintRequest ? { key: "print", tone: "info", text: `Cetak polis: ${latestPrintRequest.status}` } : null,
    claimRequest ? { key: "claim", tone: "claim", text: `Klaim: ${claimRequest.status}` } : null,
    endorseRequest ? { key: "endorse", tone: "change", text: `Ubah polis: ${endorseRequest.status}` } : null,
    cancelRequest ? { key: "cancel", tone: "danger", text: `Pembatalan: ${cancelRequest.status}` } : null,
  ].filter(Boolean);
  const visibleActivities = activities.slice(0, 3);
  const hiddenActivityCount = Math.max(0, activities.length - visibleActivities.length);
  const actionGridClass = policyClaim
    ? "sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7"
    : "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6";
  return (
    <article className={`overflow-hidden rounded-2xl border bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)] ${actionNeeded ? "border-amber-200" : "border-[#D9E1EA]"}`}>
      <button type="button" onClick={onToggle} className="block w-full cursor-pointer px-4 py-4 text-left transition-colors duration-200 hover:bg-[#F8FAFC]">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_32px] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusPill tone={policy.tone}>{policy.status}</StatusPill>
              {actionNeeded ? <StatusPill tone="warning" icon={CircleAlert}>Perlu tindakan</StatusPill> : null}
              {policyClaim ? <StatusPill tone="info" icon={FileCheck2}>Klaim</StatusPill> : null}
            </div>
            <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.product}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.objectName}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#304B68]">{policy.policyNumber}</div>
            {actionNeeded && actionSummary ? (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-900">
                <div className="font-black">{actionSummary}</div>
                {actionHelper ? <div className="mt-0.5 font-semibold text-amber-800">{actionHelper}</div> : null}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Periode</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.periodStart} - {policy.periodEnd}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Premi</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">Rp {formatRupiah(policy.annualPremium)}</div>
            </div>
            <div className="col-span-2 rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2 lg:col-span-1">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Pertanggungan</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">Rp {formatRupiah(policy.insuredValue)}</div>
            </div>
          </div>

          <div className="hidden justify-self-end lg:block">
            <ChevronDown className={`h-5 w-5 text-[#5F7A99] transition ${expanded ? "rotate-180" : ""}`} />
          </div>
        </div>
        <div className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#004B78] px-3 text-[12px] font-bold text-white lg:hidden">
          {expanded ? "Tutup Aksi" : "Lihat Aksi"}
          <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded ? (
        <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
          <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Polis</div>
              </div>
            </div>

            <div className={`mt-3 grid gap-2 ${actionGridClass}`}>
              <div>
                <PolicyActionButton icon={ExternalLink} variant="primary" onClick={() => onOpenPolicy(policy)}>
                  Lihat Polis
                </PolicyActionButton>
              </div>
              {policyClaim ? (
                <div>
                  <PolicyActionButton icon={FileCheck2} onClick={() => onClaimAction(policy, policyClaim)}>
                    Lihat Klaim Terkait
                  </PolicyActionButton>
                </div>
              ) : null}
              <div>
                <PolicyActionButton icon={FileText} onClick={() => onClaimAction(policy, null)}>
                  Ajukan Klaim
                </PolicyActionButton>
              </div>
              <div>
                <PolicyActionButton icon={Download} onClick={() => onDownloadPolicy(policy)}>
                  Unduh Polis
                </PolicyActionButton>
              </div>
              <div>
                <PolicyActionButton icon={Printer} onClick={() => onPrintPolicy(policy)}>
                  Cetak Polis
                </PolicyActionButton>
              </div>
              <div>
                <PolicyActionButton icon={RefreshCw} onClick={() => onEndorsePolicy(policy)}>
                  Ubah Polis
                </PolicyActionButton>
              </div>
              <div>
                <PolicyActionButton icon={XCircle} variant="danger" onClick={() => onCancelPolicy(policy)}>
                  Batalkan Polis
                </PolicyActionButton>
              </div>
            </div>
            {activities.length ? (
              <div className="mt-3 rounded-xl bg-[#FBFCFE] px-3 py-2 ring-1 ring-[#EEF2F6]">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <div className="text-[10px] font-normal uppercase tracking-[0.14em] text-[#9AAAC0]">Aktivitas Terakhir</div>
                  <button type="button" onClick={() => onOpenAuditTrail(item)} className="rounded-full border border-[#CFE3F5] bg-white px-2.5 py-1 text-[11px] font-normal leading-4 text-[#1B4F86] transition-colors hover:bg-[#EEF6FC] hover:text-[#004B78]">
                    Lihat Riwayat
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {visibleActivities.map((activity) => (
                    <PolicyActivityPill key={activity.key} tone={activity.tone}>
                      {activity.text}
                    </PolicyActivityPill>
                  ))}
                  {hiddenActivityCount ? (
                    <PolicyActivityPill>
                      +{hiddenActivityCount} lainnya
                    </PolicyActivityPill>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function PolicyPrintRequestModal({ policy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    recipient: "Dita",
    phone: "0812-1797-0000",
    deliveryAddress: "Jl. Jenderal Sudirman Kav. 1, Jakarta Pusat",
    note: "",
  });
  const updateForm = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <Printer className="h-4 w-4 text-[#1B4F86]" />
                Cetak Polis
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{policy.product} - {policy.policyNumber}</div>
            </div>
            <button type="button" onClick={onClose} className="h-8 shrink-0 rounded-lg border border-[#D9E1EA] px-3 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
              Tutup
            </button>
          </div>
        </div>

        <div className="px-4 py-4">
          <div className="rounded-xl border border-[#CFE3F5] bg-[#F7FBFF] px-3 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-normal uppercase tracking-[0.12em] text-[#7E91A8]">Biaya cetak & kirim</div>
                <div className="mt-1 text-[18px] font-normal leading-none text-[#0C2454]">Rp30.000</div>
              </div>
              <div className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-normal text-emerald-700">
                Opsional
              </div>
            </div>
            <div className="mt-2 text-[12px] font-normal leading-5 text-[#5F7A99]">
              E-polis tetap gratis. Biaya ini sudah termasuk cetak fisik dan pengiriman ke alamat tujuan.
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <FieldInput label="Nama Penerima" value={form.recipient} onChange={updateForm("recipient")} />
            <FieldInput label="Nomor Handphone" value={form.phone} onChange={updateForm("phone")} />
            <div className="sm:col-span-2">
              <TextAreaInput label="Alamat Pengiriman" value={form.deliveryAddress} onChange={updateForm("deliveryAddress")} />
            </div>
            <div className="sm:col-span-2">
              <TextAreaInput label="Catatan Pengiriman" value={form.note} onChange={updateForm("note")} placeholder="Contoh: kirim ke resepsionis kantor." />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-[#D9E1EA] px-4 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-white">
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSubmit(form)}
            className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}

export function PoliciesView({ policies, claims, billingItems, selectedPolicyId, setSelectedPolicyId }) {
  const [search, setSearch] = useState("");
  const [activeStatusFilter, setActiveStatusFilter] = useState("all");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("all");
  const [printPolicy, setPrintPolicy] = useState(null);
  const [printRequests, setPrintRequests] = useState(() => {
    const firstPolicy = policies[0];
    return firstPolicy
      ? [
          {
            id: "PRN-DEMO-0001",
            policyId: firstPolicy.id,
            requestedAt: "24 Jun 2026, 14:10 WIB",
            status: "Menunggu pembayaran",
            deliveryAddress: "Alamat terdaftar",
            helper: "Biaya cetak polis fisik Rp30.000 sudah termasuk pengiriman.",
          },
          ...DEFAULT_PRINT_REQUESTS,
        ]
      : DEFAULT_PRINT_REQUESTS;
  });
  const [endorseRequests, setEndorseRequests] = useState(() => {
    const firstPolicy = policies[0];
    return firstPolicy
      ? {
          [firstPolicy.id]: {
            status: "Draft dibuat",
            helper: "Permintaan ubah polis sudah disiapkan.",
          },
        }
      : {};
  });
  const [cancelPolicyTarget, setCancelPolicyTarget] = useState(null);
  const [cancelRequests, setCancelRequests] = useState(() => {
    const firstPolicy = policies[0];
    return firstPolicy
      ? {
          [firstPolicy.id]: {
            status: "Draft dibuat",
          },
        }
      : {};
  });
  const [claimRequests, setClaimRequests] = useState(() => {
    const firstPolicy = policies[0];
    return firstPolicy
      ? {
          [firstPolicy.id]: {
            status: "Draft dibuat",
          },
        }
      : {};
  });
  const [claimPolicyTarget, setClaimPolicyTarget] = useState(null);
  const [endorsePolicyTarget, setEndorsePolicyTarget] = useState(null);
  const [auditTrailTarget, setAuditTrailTarget] = useState(null);

  const policyItems = useMemo(() => {
    return policies.map((policy) => {
      const policyClaim = claims.find((item) => item.policyId === policy.id);
      const policyPrintRequests = printRequests.filter((item) => item.policyId === policy.id);
      const actionNeeded = isActionNeeded(policy);

      return {
        policy,
        policyClaim,
        policyPrintRequests,
        claimRequest: claimRequests[policy.id],
        cancelRequest: cancelRequests[policy.id],
        actionNeeded,
        endorseRequest: endorseRequests[policy.id],
      };
    });
  }, [cancelRequests, claimRequests, claims, endorseRequests, policies, printRequests]);

  const policySummary = useMemo(() => {
    return {
      all: policyItems.length,
      tindakan: policyItems.filter((item) => item.actionNeeded).length,
      aktif: policyItems.filter((item) => item.policy.status === "Aktif" && !item.actionNeeded).length,
      berakhir: policyItems.filter((item) => item.policy.status === "Berakhir").length,
    };
  }, [policyItems]);

  const statusFilters = STATUS_FILTERS.map((item) => ({
    key: item.key,
    label: `${item.label} (${policySummary[item.key]})`,
  }));

  const filteredPolicyItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return policyItems.filter((item) => {
      const { policy } = item;

      if (activeStatusFilter === "tindakan" && !item.actionNeeded) return false;
      if (activeStatusFilter === "aktif" && (policy.status !== "Aktif" || item.actionNeeded)) return false;
      if (activeStatusFilter === "berakhir" && policy.status !== "Berakhir") return false;
      if (activeCategoryFilter !== "all" && policyCategory(policy) !== activeCategoryFilter) return false;

      if (!keyword) return true;

      return [
        policy.product,
        policy.objectName,
        policy.policyNumber,
        policy.actionSummary,
        policy.actionTitle,
        policy.actionHelper,
        policy.actionDescription,
        policy.status,
        ...policy.documents,
        ...policy.benefits,
      ].some((field) => String(field).toLowerCase().includes(keyword));
    });
  }, [activeCategoryFilter, activeStatusFilter, policyItems, search]);

  const orderedPolicyItems = useMemo(() => {
    const groupOrder = ["tindakan", "aktif", "berakhir"];
    return [...filteredPolicyItems].sort((a, b) => groupOrder.indexOf(getPolicyGroupKey(a)) - groupOrder.indexOf(getPolicyGroupKey(b)));
  }, [filteredPolicyItems]);

  const openPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
  };

  const downloadPolicy = (policy) => {
  };

  const endorsePolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setEndorsePolicyTarget(policy);
  };

  const claimAction = (policy, policyClaim) => {
    setSelectedPolicyId(policy.id);
    setClaimPolicyTarget({ policy, policyClaim });
  };

  const cancelPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setCancelPolicyTarget(policy);
  };

  return (
    <div className="space-y-3">
      <PageIntro
        title="Polis"
        description="Lihat polis aktif, riwayat perlindungan, dokumen, ubah polis, cetak polis, dan status perpanjangan."
      />

      <WorkPanel>
        <Toolbar
          search={search}
          setSearch={setSearch}
          activeFilter={activeStatusFilter}
          setActiveFilter={setActiveStatusFilter}
          filters={statusFilters}
          placeholder="Cari nomor polis, produk, objek, atau dokumen"
          action={
            <button type="button" className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1B4F86] px-3.5 text-[12px] font-bold text-white hover:bg-[#154574]">
              <Plus className="h-4 w-4" />
              Beli Produk
            </button>
          }
        />
        <PolicyCategoryFilters activeCategory={activeCategoryFilter} onChange={setActiveCategoryFilter} />
      </WorkPanel>

      <WorkPanel>
        {orderedPolicyItems.length ? (
          <div className="space-y-2">
            {orderedPolicyItems.map((item) => (
              <PolicyWalletCard
                key={item.policy.id}
                item={item}
                expanded={selectedPolicyId === item.policy.id}
                onToggle={() => setSelectedPolicyId(selectedPolicyId === item.policy.id ? "" : item.policy.id)}
                onOpenPolicy={openPolicy}
                onDownloadPolicy={downloadPolicy}
                onPrintPolicy={setPrintPolicy}
                onEndorsePolicy={endorsePolicy}
                onClaimAction={claimAction}
                onCancelPolicy={cancelPolicy}
                onOpenAuditTrail={setAuditTrailTarget}
              />
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
            <div className="mt-3 text-[13px] font-bold text-[#041E42]">Tidak ada polis yang cocok dengan filter ini.</div>
            <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau gunakan pencarian lain untuk menemukan polis Anda.</div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between text-[12px] text-[#5F7A99]">
          <span>Showing Page 1 of 1</span>
          <div className="flex gap-2">
            <button type="button" disabled className="h-8 rounded-lg border border-[#D9E1EA] px-3 font-bold text-[#B8C6D6]">Prev</button>
            <button type="button" className="h-8 rounded-lg bg-[#7E9BBB] px-3 font-bold text-white">Next</button>
          </div>
        </div>
      </WorkPanel>
      {printPolicy ? (
        <PolicyPrintRequestModal
          policy={printPolicy}
          onClose={() => setPrintPolicy(null)}
          onSubmit={(form) => {
            setPrintRequests((prev) => [
              {
                id: `PRN-${Date.now().toString().slice(-8)}`,
                policyId: printPolicy.id,
                requestedAt: "24 Jun 2026, 14:10 WIB",
                status: "Menunggu pembayaran",
                deliveryAddress: form.deliveryAddress,
                helper: "Biaya cetak polis fisik Rp30.000 sudah termasuk pengiriman. Setelah pembayaran dikonfirmasi, polis akan dicetak dan dikirim ke alamat tujuan.",
              },
              ...prev,
            ]);
            setPrintPolicy(null);
          }}
        />
      ) : null}
      {claimPolicyTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
          <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="border-b border-[#E3EAF2] px-4 py-3">
              <div className="text-[13px] font-normal leading-5 text-[#0C2454]">
                {claimPolicyTarget.policyClaim ? "Lihat Klaim Terkait" : "Ajukan Klaim"}
              </div>
              <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">
                {claimPolicyTarget.policy.product} - {claimPolicyTarget.policy.policyNumber}
              </div>
            </div>
            <div className="px-4 py-4 text-[12px] font-normal leading-6 text-[#304B68]">
              {claimPolicyTarget.policyClaim
                ? `Buka detail klaim ${claimPolicyTarget.policyClaim.id} yang terkait dengan polis ini.`
                : "Mulai pengajuan klaim baru untuk polis ini. Data polis akan dipakai sebagai konteks awal pengajuan."}
            </div>
            <div className="flex flex-col gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setClaimPolicyTarget(null)} className="h-9 rounded-lg border border-[#D9E1EA] px-4 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-white">
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setClaimRequests((prev) => ({
                    ...prev,
                    [claimPolicyTarget.policy.id]: {
                      status: claimPolicyTarget.policyClaim ? "Dibuka" : "Draft dibuat",
                    },
                  }));
                  setClaimPolicyTarget(null);
                }}
                className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]"
              >
                Lanjutkan
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {endorsePolicyTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
          <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="border-b border-[#E3EAF2] px-4 py-3">
              <div className="text-[13px] font-normal leading-5 text-[#0C2454]">Ubah Polis</div>
              <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{endorsePolicyTarget.product} - {endorsePolicyTarget.policyNumber}</div>
            </div>
            <div className="px-4 py-4 text-[12px] font-normal leading-6 text-[#304B68]">
              Buat draft perubahan polis untuk memperbarui data, objek, atau klausul yang diperlukan.
            </div>
            <div className="flex flex-col gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setEndorsePolicyTarget(null)} className="h-9 rounded-lg border border-[#D9E1EA] px-4 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-white">
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndorseRequests((prev) => ({
                    ...prev,
                    [endorsePolicyTarget.id]: {
                      status: "Draft dibuat",
                      helper: "Permintaan ubah polis sudah disiapkan. Tahap berikutnya adalah mengisi perubahan data atau klausul yang dibutuhkan.",
                    },
                  }));
                  setEndorsePolicyTarget(null);
                }}
                className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]"
              >
                Buat Draft
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {auditTrailTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
          <div className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
            <div className="border-b border-[#E3EAF2] px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-normal leading-5 text-[#0C2454]">Riwayat Aktivitas Polis</div>
                  <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{auditTrailTarget.policy.product} - {auditTrailTarget.policy.policyNumber}</div>
                </div>
                <button type="button" onClick={() => setAuditTrailTarget(null)} className="h-8 shrink-0 rounded-lg border border-[#D9E1EA] px-3 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
                  Tutup
                </button>
              </div>
            </div>
            <div className="max-h-[60vh] overflow-auto px-4 py-4">
              <div className="space-y-3">
                {[
                  { title: "Polis aktif", time: "12 Apr 2025, 00:00 WIB", actor: "System", channel: "Portal", status: "Aktif", detail: "Perlindungan berjalan sesuai periode polis." },
                  ...(auditTrailTarget.policyPrintRequests[0]
                    ? [{ title: "Permintaan cetak polis", time: auditTrailTarget.policyPrintRequests[0].requestedAt, actor: "Customer", channel: "Polis", status: auditTrailTarget.policyPrintRequests[0].status, detail: "Biaya cetak dan pengiriman Rp30.000." }]
                    : []),
                  ...(auditTrailTarget.claimRequest
                    ? [{ title: "Pengajuan klaim", time: "24 Jun 2026, 14:18 WIB", actor: "Customer", channel: "Polis", status: auditTrailTarget.claimRequest.status, detail: "Pengajuan klaim tercatat pada polis ini." }]
                    : []),
                  ...(auditTrailTarget.endorseRequest
                    ? [{ title: "Perubahan polis", time: "24 Jun 2026, 14:21 WIB", actor: "Customer", channel: "Polis", status: auditTrailTarget.endorseRequest.status, detail: "Draft perubahan polis dibuat untuk ditinjau." }]
                    : []),
                  ...(auditTrailTarget.cancelRequest
                    ? [{ title: "Pembatalan polis", time: "24 Jun 2026, 14:25 WIB", actor: "Customer", channel: "Polis", status: auditTrailTarget.cancelRequest.status, detail: "Draft pembatalan polis dibuat dan menunggu tindak lanjut." }]
                    : []),
                ].map((event, index) => (
                  <div key={`${event.title}-${index}`} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-2.5 w-2.5 rounded-full bg-[#1B4F86]" />
                      <div className="mt-1 h-full w-px bg-[#D9E1EA]" />
                    </div>
                    <div className="min-w-0 pb-3">
                      <div className="text-[12px] font-normal leading-5 text-[#0C2454]">{event.title}</div>
                      <div className="mt-0.5 text-[11px] font-normal leading-5 text-[#7E91A8]">{event.time}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-normal leading-4 text-[#5F7A99]">
                        <span className="rounded-full bg-[#F1F5F9] px-2 py-1">{event.actor}</span>
                        <span className="rounded-full bg-[#F1F5F9] px-2 py-1">{event.channel}</span>
                        <span className="rounded-full bg-[#EEF6FC] px-2 py-1 text-[#1B4F86]">{event.status}</span>
                      </div>
                      <div className="mt-2 text-[12px] font-normal leading-5 text-[#304B68]">{event.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {cancelPolicyTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
          <div className="w-full max-w-[460px] rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
                <XCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-black text-[#041E42]">Batalkan Polis?</div>
                <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">
                  Permintaan pembatalan untuk {cancelPolicyTarget.policyNumber} akan dilanjutkan setelah Anda konfirmasi.
                </div>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[12px] leading-5 text-red-700">
              Aksi ini sensitif. Pastikan data polis sudah benar sebelum membuat permintaan pembatalan.
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setCancelPolicyTarget(null)} className="h-9 rounded-md border border-[#D9E1EA] px-4 text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]">
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  setCancelRequests((prev) => ({
                    ...prev,
                    [cancelPolicyTarget.id]: {
                      status: "Draft dibuat",
                    },
                  }));
                  setCancelPolicyTarget(null);
                }}
                className="h-9 rounded-md bg-red-600 px-4 text-[12px] font-bold text-white hover:bg-red-700"
              >
                Ya, Buat Draft Pembatalan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
