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

const SETTLED_PAYMENT_STATUSES = new Set(["Lunas", "Periode Berakhir"]);

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "tindakan", label: "Perlu Tindakan" },
  { key: "aktif", label: "Aktif" },
  { key: "berakhir", label: "Berakhir" },
];

const PILL_TONE_CLASS = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-[#CFE3F5] bg-[#EEF6FC] text-[#1B4F86]",
  default: "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]",
};

function isActionNeeded(policy, billing) {
  return Boolean(billing) || Boolean(policy.paymentStatus && !SETTLED_PAYMENT_STATUSES.has(policy.paymentStatus));
}

function getPolicyGroupKey(item) {
  if (item.actionNeeded) return "tindakan";
  if (item.policy.status === "Berakhir") return "berakhir";
  return "aktif";
}

function StatusPill({ children, tone = "default", icon: Icon }) {
  return (
    <span className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-black ${PILL_TONE_CLASS[tone] || PILL_TONE_CLASS.default}`}>
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </span>
  );
}

function PolicyActionButton({ children, icon: Icon, variant = "outline", onClick }) {
  const variantClass =
    variant === "primary"
      ? "bg-[#004B78] text-white shadow-sm hover:bg-[#003F65]"
      : variant === "soft"
        ? "bg-[#EEF5FA] text-[#304B68] hover:bg-[#E1EEFA]"
        : variant === "danger"
          ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
        : "border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-[12px] font-bold leading-4 transition ${variantClass}`}
    >
      {Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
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
}) {
  const { policy, policyClaim, policyBilling, policyPrintRequests, endorseRequest, actionNeeded } = item;
  const actionSummary = policyBilling
    ? `${policyBilling.status}: Rp ${formatRupiah(policyBilling.amount)} jatuh tempo ${policyBilling.dueDate}`
    : actionNeeded
      ? policy.paymentStatus
      : "";
  const statusDetailLabel = policy.status === "Berakhir" ? "Status Polis" : "Status Bayar";
  const statusDetailValue = policy.status === "Berakhir" ? policy.status : policy.paymentStatus;

  return (
    <article className={`overflow-hidden rounded-xl border bg-white shadow-[0_8px_22px_rgba(4,30,66,0.05)] ${actionNeeded ? "border-amber-200" : "border-[#D9E1EA]"}`}>
      <button type="button" onClick={onToggle} className="block w-full cursor-pointer px-3 py-3 text-left transition hover:bg-[#F8FAFC] md:px-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_32px] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusPill tone={policy.tone}>{policy.status}</StatusPill>
              {actionNeeded ? <StatusPill tone="warning" icon={CircleAlert}>Perlu tindakan</StatusPill> : null}
              {policyClaim ? <StatusPill tone="info" icon={FileCheck2}>Klaim</StatusPill> : null}
            </div>
            <div className="text-[15px] font-black leading-5 text-[#041E42] md:text-[16px]">{policy.product}</div>
            <div className="mt-1 text-[13px] font-semibold leading-5 text-[#304B68]">{policy.objectName}</div>
            <div className="mt-1 font-mono text-[12px] font-bold text-[#5F7A99]">{policy.policyNumber}</div>
            {actionSummary && !actionSummary.toLowerCase().includes("metode bayar") ? (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-bold leading-5 text-amber-800">
                {actionSummary}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
            <div className="rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2">
              <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Periode</div>
              <div className="mt-1 font-bold text-[#041E42]">{policy.periodStart} - {policy.periodEnd}</div>
            </div>
            <div className="rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2">
              <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Premi</div>
              <div className="mt-1 font-bold text-[#041E42]">Rp {formatRupiah(policy.annualPremium)}</div>
            </div>
            <div className="col-span-2 rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2 lg:col-span-1">
              <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Pertanggungan</div>
              <div className="mt-1 font-bold text-[#041E42]">Rp {formatRupiah(policy.insuredValue)}</div>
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
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_292px]">
            <div className="space-y-3">
              <div className="rounded-xl border border-[#D9E1EA] bg-white px-3 py-3 text-[12px]">
                <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">{statusDetailLabel}</div>
                <div className="mt-1 font-bold text-[#041E42]">{statusDetailValue}</div>
                <div className="mt-1 text-[11px] leading-4 text-[#5F7A99]">
                  {policy.status === "Berakhir" ? "Riwayat polis tetap bisa dilihat untuk kebutuhan dokumen." : "Status ini mengikuti data polis dan pembayaran terakhir."}
                </div>
              </div>

              {endorseRequest ? (
                <div className="rounded-xl border border-[#CFE3F5] bg-[#EEF6FC] p-3 text-[12px] text-[#1B4F86]">
                  <div className="font-black">Ubah Polis: {endorseRequest.status}</div>
                  <div className="mt-1 leading-5">{endorseRequest.helper}</div>
                </div>
              ) : null}
            </div>

            <div className="rounded-xl border border-[#D9E1EA] bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Aksi Polis</div>
                  <div className="mt-1 text-[12px] font-bold text-[#041E42]">Pilih tindakan yang ingin dilakukan</div>
                </div>
              </div>
              <div className="mt-3">
                <PolicyActionButton icon={ExternalLink} variant="primary" onClick={() => onOpenPolicy(policy)}>
                  Lihat Polis
                </PolicyActionButton>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
                {policyClaim ? (
                  <PolicyActionButton icon={FileCheck2} onClick={() => onClaimAction(policy, policyClaim)}>
                    Lihat Klaim Terkait
                  </PolicyActionButton>
                ) : null}
                <PolicyActionButton icon={FileText} onClick={() => onClaimAction(policy, null)}>
                  Ajukan Klaim
                </PolicyActionButton>
                <PolicyActionButton icon={Download} variant="soft" onClick={() => onDownloadPolicy(policy)}>
                  Unduh Polis
                </PolicyActionButton>
                <PolicyActionButton icon={Printer} onClick={() => onPrintPolicy(policy)}>
                  Cetak Polis
                </PolicyActionButton>
                <PolicyActionButton icon={RefreshCw} onClick={() => onEndorsePolicy(policy)}>
                  Ubah Polis
                </PolicyActionButton>
              </div>
              <div className="mt-3 border-t border-[#E3EAF2] pt-3">
                <PolicyActionButton icon={XCircle} variant="danger" onClick={() => onCancelPolicy(policy)}>
                  Batalkan Polis
                </PolicyActionButton>
              </div>
            </div>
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
      <div className="w-full max-w-[520px] rounded-xl border border-[#D9E1EA] bg-white p-3 shadow-2xl md:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-[#041E42]">Cetak Polis</div>
            <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{policy.product} - {policy.policyNumber}</div>
          </div>
          <button type="button" onClick={onClose} className="h-8 rounded-md border border-[#D9E1EA] px-3 text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]">
            Tutup
          </button>
        </div>

        <div className="mt-3 grid gap-3">
          <FieldInput label="Nama Penerima" value={form.recipient} onChange={updateForm("recipient")} />
          <FieldInput label="Nomor Handphone" value={form.phone} onChange={updateForm("phone")} />
          <TextAreaInput label="Alamat Pengiriman" value={form.deliveryAddress} onChange={updateForm("deliveryAddress")} />
          <TextAreaInput label="Catatan Pengiriman" value={form.note} onChange={updateForm("note")} placeholder="Contoh: kirim ke resepsionis kantor." />
        </div>

        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800">
          Cetakan fisik akan dikirim ke alamat yang Anda konfirmasi. Biaya pengiriman dapat dikenakan sesuai ketentuan perusahaan.
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-md border border-[#D9E1EA] px-4 text-[12px] font-bold text-[#304B68] hover:bg-[#F8FAFC]">
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSubmit(form)}
            className="h-9 rounded-md bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]"
          >
            Kirim Permintaan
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
  const [printRequests, setPrintRequests] = useState(DEFAULT_PRINT_REQUESTS);
  const [endorseRequests, setEndorseRequests] = useState({});
  const [actionNotice, setActionNotice] = useState(null);
  const [cancelPolicyTarget, setCancelPolicyTarget] = useState(null);

  const policyItems = useMemo(() => {
    return policies.map((policy) => {
      const policyClaim = claims.find((item) => item.policyId === policy.id);
      const policyBilling = billingItems.find((item) => item.policyId === policy.id);
      const policyPrintRequests = printRequests.filter((item) => item.policyId === policy.id);
      const actionNeeded = isActionNeeded(policy, policyBilling);

      return {
        policy,
        policyClaim,
        policyBilling,
        policyPrintRequests,
        actionNeeded,
        endorseRequest: endorseRequests[policy.id],
      };
    });
  }, [billingItems, claims, endorseRequests, policies, printRequests]);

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
        policy.paymentStatus,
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

  const showActionNotice = (title, message) => setActionNotice({ title, message });

  const openPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    showActionNotice("Lihat Polis", `Dokumen polis ${policy.policyNumber} dipilih. Aksi ini siap diarahkan ke viewer PDF resmi.`);
  };

  const downloadPolicy = (policy) => {
    showActionNotice("Unduh Polis", `Unduhan polis ${policy.policyNumber} disiapkan dari dokumen e-polis.`);
  };

  const endorsePolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setEndorseRequests((prev) => ({
      ...prev,
      [policy.id]: {
        status: "Draft dibuat",
        helper: "Permintaan ubah polis sudah disiapkan. Tahap berikutnya adalah mengisi perubahan data atau klausul yang dibutuhkan.",
      },
    }));
    showActionNotice("Ubah Polis", `Draft perubahan polis untuk ${policy.policyNumber} sudah dibuat di detail polis.`);
  };

  const claimAction = (policy, policyClaim) => {
    setSelectedPolicyId(policy.id);
    showActionNotice(
      policyClaim ? "Lihat Klaim Terkait" : "Ajukan Klaim",
      policyClaim
        ? `Klaim ${policyClaim.id} untuk ${policy.policyNumber} dipilih.`
        : `Pengajuan klaim baru untuk ${policy.policyNumber} siap dimulai.`,
    );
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

      {actionNotice ? (
        <div className="rounded-xl border border-[#CFE3F5] bg-[#EEF6FC] px-4 py-3 text-[12px] text-[#1B4F86]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="font-black">{actionNotice.title}</div>
              <div className="mt-1 leading-5">{actionNotice.message}</div>
            </div>
            <button type="button" onClick={() => setActionNotice(null)} className="h-8 rounded-md border border-[#CFE3F5] bg-white px-3 font-bold hover:bg-[#F8FAFC]">
              Tutup
            </button>
          </div>
        </div>
      ) : null}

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
                requestedAt: "Hari ini",
                status: "Diproses",
                deliveryAddress: form.deliveryAddress,
                helper: "Permintaan diterima. Tim layanan akan memproses cetakan polis dan mengirimkan update ke kontak terdaftar.",
              },
              ...prev,
            ]);
            showActionNotice("Cetak Polis", `Permintaan cetak polis ${printPolicy.policyNumber} berhasil dikirim.`);
            setPrintPolicy(null);
          }}
        />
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
                  showActionNotice("Batalkan Polis", `Permintaan pembatalan polis ${cancelPolicyTarget.policyNumber} sudah dibuat sebagai draft.`);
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
