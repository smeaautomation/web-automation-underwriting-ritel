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
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { DEFAULT_PRINT_REQUESTS } from "../portalData.js";
import { formatRupiah, policyCategory } from "../portalUtils.js";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";
import { WorkPanel, Toolbar, InfoBox, PageIntro } from "../components/portalComponents.jsx";
import { FieldInput, TextAreaInput } from "./SettingsView.jsx";

const SETTLED_PAYMENT_STATUSES = new Set(["Lunas", "Periode Berakhir"]);

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "tindakan", label: "Perlu Tindakan" },
  { key: "aktif", label: "Aktif" },
  { key: "berakhir", label: "Berakhir" },
];

const GROUP_META = {
  tindakan: {
    title: "Perlu Tindakan",
    helper: "Polis yang butuh keputusan cepat: pembayaran, metode bayar, atau follow-up layanan.",
    icon: CircleAlert,
    tone: "warning",
  },
  aktif: {
    title: "Aktif",
    helper: "Perlindungan berjalan dan dokumen utama siap digunakan.",
    icon: ShieldCheck,
    tone: "success",
  },
  berakhir: {
    title: "Berakhir",
    helper: "Riwayat polis lama tetap bisa dilihat untuk referensi dokumen.",
    icon: FileCheck2,
    tone: "default",
  },
};

const PILL_TONE_CLASS = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-[#CFE3F5] bg-[#EEF6FC] text-[#1B4F86]",
  default: "border-[#D9E1EA] bg-[#F8FAFC] text-[#5F7A99]",
};

const GROUP_TONE_CLASS = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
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
      ? "bg-[#004B78] text-white hover:bg-[#003F65]"
      : variant === "soft"
        ? "bg-[#EEF5FA] text-[#304B68] hover:bg-[#E1EEFA]"
        : "border border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-md px-3 text-[12px] font-bold transition ${variantClass}`}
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
}) {
  const { policy, policyClaim, policyBilling, policyPrintRequests, endorseRequest, actionNeeded } = item;
  const hasEndorsementDocument = policy.documents.some((documentName) => documentName.toLowerCase().includes("endorse"));
  const benefitsPreview = policy.benefits.slice(0, 3).join(", ");

  return (
    <article className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-[0_8px_22px_rgba(4,30,66,0.05)]">
      <button type="button" onClick={onToggle} className="block w-full px-3 py-3 text-left transition hover:bg-[#F8FAFC] md:px-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.85fr)_32px] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusPill tone={policy.tone}>{policy.status}</StatusPill>
              {actionNeeded ? <StatusPill tone="warning" icon={CircleAlert}>Perlu tindakan</StatusPill> : null}
              {policyBilling ? <StatusPill tone={policyBilling.tone || "warning"} icon={ReceiptText}>Tagihan</StatusPill> : null}
              {policyClaim ? <StatusPill tone="info" icon={FileCheck2}>Klaim</StatusPill> : null}
              {hasEndorsementDocument ? <StatusPill tone="info" icon={RefreshCw}>Endorsement</StatusPill> : null}
            </div>
            <div className="text-[15px] font-black leading-5 text-[#041E42] md:text-[16px]">{policy.product}</div>
            <div className="mt-1 text-[13px] font-semibold leading-5 text-[#304B68]">{policy.objectName}</div>
            <div className="mt-1 font-mono text-[12px] font-bold text-[#5F7A99]">{policy.policyNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
            <div className="rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2">
              <div className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Berakhir</div>
              <div className="mt-1 font-bold text-[#041E42]">{policy.periodEnd}</div>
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
      </button>

      {expanded ? (
        <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
                <InfoBox label="Periode" value={`${policy.periodStart} - ${policy.periodEnd}`} />
                <InfoBox label="Premi Tahunan" value={`Rp ${formatRupiah(policy.annualPremium)}`} />
                <InfoBox label="Pertanggungan" value={`Rp ${formatRupiah(policy.insuredValue)}`} />
                <InfoBox label="Status Bayar" value={policy.paymentStatus} />
                <InfoBox label="Manfaat Utama" value={benefitsPreview} />
              </div>

              <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
                <div className="flex items-center gap-2 text-[12px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">
                  <FileText className="h-4 w-4" />
                  Dokumen Polis
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {policy.documents.map((documentName) => {
                    const endorsementDocument = documentName.toLowerCase().includes("endorse");
                    return (
                      <div key={documentName} className="rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2 text-[12px]">
                        <div className="font-bold text-[#041E42]">{documentName}</div>
                        <div className="mt-1 text-[#5F7A99]">{endorsementDocument ? "Dokumen perubahan polis tersedia." : "Siap dilihat atau diunduh."}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-2 text-[12px] lg:grid-cols-3">
                {policyBilling ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    <div className="font-black">Tagihan: {policyBilling.status}</div>
                    <div className="mt-1 leading-5">{policyBilling.title} - Rp {formatRupiah(policyBilling.amount)}</div>
                    <div className="mt-1 leading-5">{policyBilling.helper}</div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
                    <div className="font-black">Pembayaran aman</div>
                    <div className="mt-1 leading-5">Tidak ada tagihan terbuka untuk polis ini.</div>
                  </div>
                )}

                <div className="rounded-xl border border-[#D9E1EA] bg-white p-3 text-[#5F7A99]">
                  <div className="font-black text-[#041E42]">Klaim</div>
                  <div className="mt-1 leading-5">{policyClaim ? `${policyClaim.id} - ${policyClaim.status}` : "Belum ada klaim aktif untuk polis ini."}</div>
                </div>

                <div className="rounded-xl border border-[#D9E1EA] bg-white p-3 text-[#5F7A99]">
                  <div className="font-black text-[#041E42]">Cetak Polis</div>
                  {policyPrintRequests.length ? (
                    <div className="mt-1 space-y-1 leading-5">
                      {policyPrintRequests.map((request) => (
                        <div key={request.id}>
                          {request.status} - {request.requestedAt}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 leading-5">Belum ada permintaan cetak polis.</div>
                  )}
                </div>
              </div>

              {endorseRequest ? (
                <div className="rounded-xl border border-[#CFE3F5] bg-[#EEF6FC] p-3 text-[12px] text-[#1B4F86]">
                  <div className="font-black">Endorse: {endorseRequest.status}</div>
                  <div className="mt-1 leading-5">{endorseRequest.helper}</div>
                </div>
              ) : null}
            </div>

            <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
              <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">Aksi cepat</div>
              <div className="mt-3 grid gap-2">
                <PolicyActionButton icon={ExternalLink} variant="primary" onClick={() => onOpenPolicy(policy)}>
                  Lihat Polis
                </PolicyActionButton>
                <PolicyActionButton icon={Download} variant="soft" onClick={() => onDownloadPolicy(policy)}>
                  Unduh PDF
                </PolicyActionButton>
                <PolicyActionButton icon={Printer} onClick={() => onPrintPolicy(policy)}>
                  Cetak Polis
                </PolicyActionButton>
                <PolicyActionButton icon={RefreshCw} onClick={() => onEndorsePolicy(policy)}>
                  Endorse
                </PolicyActionButton>
                <PolicyActionButton icon={FileCheck2} onClick={() => onClaimAction(policy, policyClaim)}>
                  {policyClaim ? "Lihat Klaim Terkait" : "Ajukan Klaim"}
                </PolicyActionButton>
              </div>
              <div className="mt-3 rounded-lg border border-[#E3EAF2] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-4 text-[#5F7A99]">
                Semua aksi tetap berada di konteks polis yang dipilih, sehingga user tidak perlu mencari ulang nomor polis.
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

  const groupedPolicies = useMemo(() => {
    return Object.keys(GROUP_META)
      .map((key) => ({
        key,
        ...GROUP_META[key],
        items: filteredPolicyItems.filter((item) => getPolicyGroupKey(item) === key),
      }))
      .filter((group) => group.items.length);
  }, [filteredPolicyItems]);

  const showActionNotice = (title, message) => setActionNotice({ title, message });

  const openPolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    showActionNotice("Lihat Polis", `Dokumen polis ${policy.policyNumber} dipilih. Aksi ini siap diarahkan ke viewer PDF resmi.`);
  };

  const downloadPolicy = (policy) => {
    showActionNotice("Unduh PDF", `Unduhan PDF untuk ${policy.policyNumber} disiapkan dari dokumen e-polis.`);
  };

  const endorsePolicy = (policy) => {
    setSelectedPolicyId(policy.id);
    setEndorseRequests((prev) => ({
      ...prev,
      [policy.id]: {
        status: "Draft dibuat",
        helper: "Permintaan endorse sudah disiapkan. Tahap berikutnya adalah mengisi perubahan data atau klausul yang dibutuhkan.",
      },
    }));
    showActionNotice("Endorse", `Draft endorse untuk ${policy.policyNumber} sudah dibuat di detail polis.`);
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

  return (
    <div className="space-y-3">
      <PageIntro
        title="Polis"
        description="Lihat polis aktif, riwayat perlindungan, dokumen, endorse, cetak polis, dan status perpanjangan."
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
        <div className="flex flex-col gap-2 rounded-xl border border-[#D9E1EA] bg-[#F8FAFC] p-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#004B78] text-white">
              <WalletCards className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[15px] font-black text-[#041E42]">Daftar Polis</div>
              <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">
                Urutan dibuat berdasarkan kebutuhan user: yang perlu tindakan muncul dulu, lalu polis aktif, kemudian riwayat.
              </div>
            </div>
          </div>
          <div className="text-[12px] font-bold text-[#5F7A99]">{filteredPolicyItems.length} polis tampil</div>
        </div>

        {groupedPolicies.length ? (
          <div className="mt-3 space-y-4">
            {groupedPolicies.map((group) => {
              const GroupIcon = group.icon;
              return (
                <section key={group.key} className="space-y-2">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                      <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${GROUP_TONE_CLASS[group.tone]}`}>
                        <GroupIcon className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-[13px] font-black text-[#041E42]">{group.title}</div>
                        <div className="mt-0.5 text-[12px] leading-5 text-[#5F7A99]">{group.helper}</div>
                      </div>
                    </div>
                    <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#9AAAC0]">{group.items.length} polis</div>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((item) => (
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
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#EEF5FA] text-[#1B4F86]">
              <WalletCards className="h-6 w-6" />
            </div>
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
    </div>
  );
}
