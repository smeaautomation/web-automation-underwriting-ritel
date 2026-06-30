import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  History,
  Plus,
  Printer,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { DEFAULT_PRINT_REQUESTS } from "../portalData.js";
import { buildNextSortConfig, formatRupiah, policyCategory, sortRowsByColumn } from "../portalUtils.js";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";
import { PageIntro, PortalListViewToggle, PortalSortableHeader, Toolbar, WorkPanel } from "../components/portalComponents.jsx";
import { FieldInput, TextAreaInput } from "./SettingsView.jsx";

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "aktif", label: "Aktif" },
  { key: "berakhir", label: "Berakhir" },
];

const POLICY_TABLE_COLUMNS = [
  { label: "Tertanggung", key: "insuredName" },
  { label: "Nomor Polis", key: "policyNumber" },
  { label: "Produk", key: "product" },
  { label: "Periode Polis", key: "periodStart" },
  { label: "Premi", key: "annualPremium" },
  { label: "Pertanggungan", key: "insuredValue" },
  { label: "Aksi", key: "actions", sortable: false },
];

const POLICY_SORT_ACCESSORS = {
  insuredName: (item) => getPolicyInsuredName(item.policy),
  status: (item) => item.policy.status,
  product: (item) => item.policy.product,
  objectName: (item) => item.policy.objectName,
  policyNumber: (item) => item.policy.policyNumber,
  periodStart: (item) => item.policy.periodStart,
  annualPremium: (item) => item.policy.annualPremium,
  insuredValue: (item) => item.policy.insuredValue,
};

function getPolicyGroupKey(item) {
  if (item.policy.status === "Berakhir") return "berakhir";
  return "aktif";
}

function getPolicyInsuredName(policy) {
  if (!policy) return "-";
  return policy.insuredName || policy.holderName || policy.participant || "-";
}

function getPolicyPeriod(policy) {
  if (!policy) return "-";
  return `${policy.periodStart} - ${policy.periodEnd}`;
}

function PolicyPdfActionModal({ policy, type, onClose }) {
  if (!policy) return null;
  const isDownload = type === "download";
  const Icon = isDownload ? Download : ExternalLink;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-normal leading-5 text-[#0C2454]">
                <Icon className={`h-4 w-4 ${isDownload ? "text-[#0F766E]" : "text-[#1B4F86]"}`} />
                {isDownload ? "Unduh Polis" : "Lihat Polis"}
              </div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{policy.policyNumber}</div>
            </div>
            <button type="button" onClick={onClose} className="h-8 shrink-0 rounded-lg border border-[#D9E1EA] px-3 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
              Tutup
            </button>
          </div>
        </div>
        <div className="px-4 py-4">
          <p className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-3 text-[12px] font-normal leading-5 text-[#304B68]">
            {isDownload
              ? "Fungsi ini digunakan untuk mengunduh polis dalam bentuk file PDF."
              : "Fungsi ini digunakan untuk melihat file PDF polis sebelum diunduh atau dicetak."}
          </p>
          <div className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
            <div className="rounded-xl border border-[#E3EAF2] bg-white px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Tertanggung</div>
              <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{getPolicyInsuredName(policy)}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-white px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Produk</div>
              <div className="mt-1 text-[12px] font-normal leading-5 text-[#0C2454]">{policy.product}</div>
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

function PolicyActionButton({ children, icon: Icon, variant = "outline", onClick, disabled = false }) {
  const variantClass =
    variant === "primary"
      ? "border-[#004B78] bg-[#004B78] text-white shadow-sm hover:bg-[#003F65] disabled:border-[#CBD5E1] disabled:bg-[#CBD5E1]"
      : variant === "soft"
        ? "border-[#CFE3F5] bg-[#EEF6FC] text-[#1B4F86] hover:bg-[#E1EEFA] disabled:border-[#D9E1EA] disabled:bg-[#F1F5F9] disabled:text-[#94A3B8]"
        : variant === "danger"
          ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 disabled:border-[#E5E7EB] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
        : "border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC] disabled:border-[#E5E7EB] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-start gap-2 rounded-lg border px-3 text-[12px] font-normal leading-4 tracking-normal transition-colors duration-200 disabled:cursor-not-allowed ${variantClass}`}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      <span className="truncate">{children}</span>
    </button>
  );
}

function PolicyWalletCard({
  item,
  actionsOpen,
  onToggleActions,
  onOpenPolicy,
  onDownloadPolicy,
  onPrintPolicy,
  onEndorsePolicy,
  onClaimAction,
  onCancelPolicy,
  onOpenAuditTrail,
}) {
  const { policy, policyClaim } = item;
  return (
    <article className="relative overflow-visible rounded-2xl border border-[#D9E1EA] bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)]">
      <div className="px-4 py-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">Polis</div>
            </div>
            <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{getPolicyInsuredName(policy)}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.product}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.objectName}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#304B68]">{policy.policyNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] xl:grid-cols-4">
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Status</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policyClaim ? `${policy.status} / Klaim` : policy.status}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Periode Polis</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{getPolicyPeriod(policy)}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Premi</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">Rp {formatRupiah(policy.annualPremium)}</div>
            </div>
            <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
              <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">Pertanggungan</div>
              <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">Rp {formatRupiah(policy.insuredValue)}</div>
            </div>
          </div>

          <div className="relative w-full lg:w-auto lg:justify-self-end">
            <button
              type="button"
              onClick={onToggleActions}
              aria-label={`${actionsOpen ? "Tutup" : "Lihat"} aksi polis ${policy.policyNumber}`}
              aria-expanded={actionsOpen}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#004B78] px-3 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65] lg:mt-0 lg:w-auto"
            >
              Aksi
              <ChevronDown className={`h-4 w-4 transition ${actionsOpen ? "rotate-180" : ""}`} />
            </button>
            {actionsOpen ? (
              <div className="absolute left-0 right-0 z-20 mt-2 rounded-xl border border-[#D9E1EA] bg-white p-2 shadow-xl lg:left-auto lg:right-0 lg:w-[230px]">
                <div className="grid gap-1.5">
                  <PolicyActionButton icon={ExternalLink} variant="primary" onClick={() => onOpenPolicy(policy)}>
                    Lihat Polis
                  </PolicyActionButton>
                  <PolicyActionButton icon={History} onClick={() => onOpenAuditTrail(item)}>
                    Lihat Riwayat
                  </PolicyActionButton>
                  {policyClaim ? (
                    <PolicyActionButton icon={FileCheck2} onClick={() => onClaimAction(policy, policyClaim)}>
                      Lihat Klaim Terkait
                    </PolicyActionButton>
                  ) : null}
                  <PolicyActionButton icon={FileText} onClick={() => onClaimAction(policy, null)}>
                    Ajukan Klaim
                  </PolicyActionButton>
                  <PolicyActionButton icon={Download} onClick={() => onDownloadPolicy(policy)}>
                    Unduh Polis
                  </PolicyActionButton>
                  <PolicyActionButton icon={Printer} onClick={() => onPrintPolicy(policy)}>
                    Cetak Polis
                  </PolicyActionButton>
                  <PolicyActionButton icon={RefreshCw} onClick={() => onEndorsePolicy(policy)}>
                    Ubah Polis
                  </PolicyActionButton>
                  <PolicyActionButton icon={XCircle} variant="danger" onClick={() => onCancelPolicy(policy)}>
                    Batalkan Polis
                  </PolicyActionButton>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function PolicyWalletTable({ rows, sortConfig, onSort, openActionPolicyId, onToggleActions, onOpenPolicy, onDownloadPolicy, onPrintPolicy, onEndorsePolicy, onClaimAction, onCancelPolicy, onOpenAuditTrail }) {
  if (!rows.length) {
    return (
      <div className="mt-3 rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
        <div className="mt-3 text-[13px] font-bold text-[#041E42]">Tidak ada polis yang cocok dengan filter ini.</div>
        <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau gunakan pencarian lain untuk menemukan polis Anda.</div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-auto">
        <table className="w-full min-w-[1040px] text-left text-[12px]">
          <thead className="bg-[#EEF5FA] text-[#004B78]">
            <tr>
              {POLICY_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className="px-4 py-3 font-medium">
                  {column.sortable === false ? <span className="inline-flex px-1.5 py-1">{column.label}</span> : <PortalSortableHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={onSort} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
            {rows.map((item) => {
              const { policy, policyClaim } = item;
              const actionsOpen = openActionPolicyId === policy.id;
              return (
                <React.Fragment key={policy.id}>
                  <tr className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{getPolicyInsuredName(policy)}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{policy.policyNumber}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">
                      <div>{policy.product}</div>
                      <div className="mt-1 max-w-[260px] truncate text-[11px] text-[#5F7A99]">{policy.objectName}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{getPolicyPeriod(policy)}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">Rp {formatRupiah(policy.annualPremium)}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">Rp {formatRupiah(policy.insuredValue)}</td>
                    <td className="whitespace-nowrap px-4 py-4 align-top">
                      <button type="button" onClick={() => onToggleActions(policy.id)} aria-expanded={actionsOpen} className="inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]">
                        Aksi
                        <ChevronDown className={`h-3.5 w-3.5 transition ${actionsOpen ? "rotate-180" : ""}`} />
                      </button>
                    </td>
                  </tr>
                  {actionsOpen ? (
                    <tr className="bg-[#FBFCFE]">
                      <td colSpan={POLICY_TABLE_COLUMNS.length} className="px-4 pb-4 pt-0">
                        <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
                          <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Polis</div>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                            <PolicyActionButton icon={ExternalLink} variant="primary" onClick={() => onOpenPolicy(policy)}>Lihat Polis</PolicyActionButton>
                            <PolicyActionButton icon={History} onClick={() => onOpenAuditTrail(item)}>Lihat Riwayat</PolicyActionButton>
                            {policyClaim ? <PolicyActionButton icon={FileCheck2} onClick={() => onClaimAction(policy, policyClaim)}>Lihat Klaim Terkait</PolicyActionButton> : null}
                            <PolicyActionButton icon={FileText} onClick={() => onClaimAction(policy, null)}>Ajukan Klaim</PolicyActionButton>
                            <PolicyActionButton icon={Download} onClick={() => onDownloadPolicy(policy)}>Unduh Polis</PolicyActionButton>
                            <PolicyActionButton icon={Printer} onClick={() => onPrintPolicy(policy)}>Cetak Polis</PolicyActionButton>
                            <PolicyActionButton icon={RefreshCw} onClick={() => onEndorsePolicy(policy)}>Ubah Polis</PolicyActionButton>
                            <PolicyActionButton icon={XCircle} variant="danger" onClick={() => onCancelPolicy(policy)}>Batalkan Polis</PolicyActionButton>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PolicyPrintRequestModal({ policy, onClose, onSubmit, submitLabel = "Lanjutkan" }) {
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
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PoliciesView({ policies, claims, setSelectedPolicyId, onNavigate, onGoHome }) {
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
  const [pdfActionTarget, setPdfActionTarget] = useState(null);
  const [openActionPolicyId, setOpenActionPolicyId] = useState("");
  const [viewMode, setViewMode] = useState("card");
  const [sortConfig, setSortConfig] = useState({ key: "status", direction: "asc" });

  const policyItems = useMemo(() => {
    return policies.map((policy) => {
      const policyClaim = claims.find((item) => item.policyId === policy.id);
      const policyPrintRequests = printRequests.filter((item) => item.policyId === policy.id);

      return {
        policy,
        policyClaim,
        policyPrintRequests,
        claimRequest: claimRequests[policy.id],
        cancelRequest: cancelRequests[policy.id],
        endorseRequest: endorseRequests[policy.id],
      };
    });
  }, [cancelRequests, claimRequests, claims, endorseRequests, policies, printRequests]);

  const policySummary = useMemo(() => {
    return {
      all: policyItems.length,
      aktif: policyItems.filter((item) => item.policy.status === "Aktif").length,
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

      if (activeStatusFilter === "aktif" && policy.status !== "Aktif") return false;
      if (activeStatusFilter === "berakhir" && policy.status !== "Berakhir") return false;
      if (activeCategoryFilter !== "all" && policyCategory(policy) !== activeCategoryFilter) return false;

      if (!keyword) return true;

      return [
        policy.product,
        policy.objectName,
        policy.policyNumber,
        getPolicyInsuredName(policy),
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
  const visiblePolicyItems = useMemo(() => sortRowsByColumn(orderedPolicyItems, sortConfig, POLICY_SORT_ACCESSORS), [orderedPolicyItems, sortConfig]);
  const handleSort = (key) => setSortConfig((current) => buildNextSortConfig(current, key));

  const openPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setPdfActionTarget({ policy, type: "view" });
  };

  const downloadPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setPdfActionTarget({ policy, type: "download" });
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
        description="Kelola polis aktif, dokumen, klaim, perubahan, cetak, dan pembatalan."
      />

      <WorkPanel>
        <Toolbar
          search={search}
          setSearch={setSearch}
          activeFilter={activeStatusFilter}
          setActiveFilter={setActiveStatusFilter}
          filters={statusFilters}
          placeholder="Cari nomor polis, produk, objek, atau dokumen"
        />
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <PolicyCategoryFilters activeCategory={activeCategoryFilter} onChange={setActiveCategoryFilter} className="flex flex-wrap gap-2" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <PortalListViewToggle viewMode={viewMode} onChange={setViewMode} />
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Beli produk asuransi baru"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#1B4F86] px-4 text-[12px] font-bold text-white hover:bg-[#154574]"
            >
              <Plus className="h-4 w-4" />
              Beli Produk
            </button>
          </div>
        </div>
      </WorkPanel>

      <WorkPanel>
        {viewMode === "table" ? (
          <PolicyWalletTable
            rows={visiblePolicyItems}
            sortConfig={sortConfig}
            onSort={handleSort}
            openActionPolicyId={openActionPolicyId}
            onToggleActions={(policyId) => setOpenActionPolicyId(openActionPolicyId === policyId ? "" : policyId)}
            onOpenPolicy={openPolicy}
            onDownloadPolicy={downloadPolicy}
            onPrintPolicy={setPrintPolicy}
            onEndorsePolicy={endorsePolicy}
            onClaimAction={claimAction}
            onCancelPolicy={cancelPolicy}
            onOpenAuditTrail={setAuditTrailTarget}
          />
        ) : visiblePolicyItems.length ? (
          <div className="space-y-2">
            {visiblePolicyItems.map((item) => (
              <PolicyWalletCard
                key={item.policy.id}
                item={item}
                actionsOpen={openActionPolicyId === item.policy.id}
                onToggleActions={() => setOpenActionPolicyId(openActionPolicyId === item.policy.id ? "" : item.policy.id)}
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
      </WorkPanel>
      {printPolicy ? (
        <PolicyPrintRequestModal
          policy={printPolicy}
          onClose={() => setPrintPolicy(null)}
          submitLabel="Buka Keranjang"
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
            onNavigate?.("cart");
          }}
        />
      ) : null}
      <PolicyPdfActionModal
        policy={pdfActionTarget?.policy}
        type={pdfActionTarget?.type}
        onClose={() => setPdfActionTarget(null)}
      />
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
                  onNavigate?.("claims");
                }}
                className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]"
              >
                {claimPolicyTarget.policyClaim ? "Buka Klaim" : "Ajukan Klaim"}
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
                  onNavigate?.("cart");
                }}
                className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]"
              >
                Buka Keranjang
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
                        <span className="text-[#1B4F86]">Status: {event.status}</span>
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
                  onNavigate?.("cart");
                }}
                className="h-9 rounded-md bg-red-600 px-4 text-[12px] font-bold text-white hover:bg-red-700"
              >
                Buka Keranjang
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
