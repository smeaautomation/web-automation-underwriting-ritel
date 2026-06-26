import React, { useMemo, useState } from "react";
import { ChevronDown, ClipboardList, Download, FileText, Phone, Plus, Upload } from "lucide-react";
import { buildNextSortConfig, cls, findPolicy, policyCategory, sortRowsByColumn } from "../portalUtils.js";
import { PageIntro, PortalListViewToggle, PortalSortableHeader, SectionBox, Toolbar, WorkPanel } from "../components/portalComponents.jsx";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";

const CLAIM_TABLE_COLUMNS = [
  { label: "Status", key: "status" },
  { label: "Judul", key: "title" },
  { label: "Produk", key: "product" },
  { label: "No. Klaim", key: "id" },
  { label: "Kejadian", key: "lossDate" },
  { label: "Nilai Klaim", key: "amount" },
  { label: "Petugas", key: "assignedTo" },
  { label: "Aksi", key: "actions", sortable: false },
];

const CLAIM_SORT_ACCESSORS = {
  status: ({ claim }) => claim.status,
  title: ({ claim }) => claim.title,
  product: ({ policy }) => policy.product,
  id: ({ claim }) => claim.id,
  lossDate: ({ claim }) => claim.lossDate,
  amount: ({ claim }) => claim.amount,
  assignedTo: ({ claim }) => claim.assignedTo,
};

function ClaimActionButton({ children, icon: Icon, variant = "outline", onClick }) {
  const variantClass =
    variant === "primary"
      ? "border-[#004B78] bg-[#004B78] text-white hover:bg-[#003F65]"
      : variant === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
        : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-[#F8FAFC]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[12px] font-normal leading-4 transition-colors duration-200 ${variantClass}`}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      <span className="truncate">{children}</span>
    </button>
  );
}

function ClaimInfoTile({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E3EAF2] bg-[#FBFCFE] px-3 py-2">
      <div className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#9AAAC0]">{label}</div>
      <div className="mt-1 truncate text-[12px] font-normal leading-5 text-[#0C2454]">{value || "-"}</div>
    </div>
  );
}

function ClaimCard({ claim, policy, expanded, onToggle, onOpenAction }) {
  const activityText = claim.canUpload
    ? "Dokumen tambahan dibutuhkan"
    : claim.settled
      ? "Klaim selesai"
      : "Menunggu tindak lanjut petugas";

  return (
    <article className={cls("overflow-hidden rounded-2xl border bg-white shadow-[0_6px_18px_rgba(4,30,66,0.035)]", claim.canUpload ? "border-amber-200" : "border-[#D9E1EA]")}> 
      <button type="button" onClick={onToggle} className="block w-full cursor-pointer px-4 py-4 text-left transition-colors duration-200 hover:bg-[#F8FAFC]">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.85fr)_32px] lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8FA3BA]">Klaim</div>
              <div className="shrink-0 text-[12px] leading-5 text-[#304B68]">{claim.status}</div>
            </div>
            <div className="text-[13px] font-normal leading-5 tracking-normal text-[#0C2454]">{claim.title}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#0C2454]">{policy.product}</div>
            <div className="mt-1 text-[12px] font-normal leading-5 tracking-normal text-[#304B68]">{claim.id} - {policy.policyNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-3">
            <ClaimInfoTile label="Kejadian" value={claim.lossDate} />
            <ClaimInfoTile label="Nilai Klaim" value={claim.amount} />
            <div className="col-span-2 lg:col-span-1">
              <ClaimInfoTile label="Petugas" value={claim.assignedTo} />
            </div>
          </div>

          <div className="hidden justify-self-end text-[#5F7A99] lg:block">
            <ChevronDown className={cls("h-5 w-5 text-[#5F7A99] transition", expanded ? "rotate-180" : "")} />
          </div>
        </div>
      </button>

      {expanded ? (
        <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
          <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
            <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Klaim</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {claim.canUpload ? (
                <ClaimActionButton icon={Upload} variant="warning" onClick={() => onOpenAction("upload", claim, policy)}>
                  Upload Dokumen
                </ClaimActionButton>
              ) : claim.settled ? (
                <ClaimActionButton icon={Download} variant="primary" onClick={() => onOpenAction("download", claim, policy)}>
                  Unduh Bukti
                </ClaimActionButton>
              ) : (
                <ClaimActionButton icon={Phone} variant="primary" onClick={() => onOpenAction("contact", claim, policy)}>
                  Hubungi Petugas
                </ClaimActionButton>
              )}
              <ClaimActionButton icon={ClipboardList} onClick={() => onOpenAction("timeline", claim, policy)}>
                Lihat Riwayat
              </ClaimActionButton>
              <ClaimActionButton icon={FileText} onClick={() => onOpenAction("documents", claim, policy)}>
                Dokumen Klaim
              </ClaimActionButton>
            </div>

            <div className="mt-3 rounded-xl bg-[#FBFCFE] px-3 py-2 ring-1 ring-[#EEF2F6]">
              <div className="mb-2 text-[10px] font-normal uppercase tracking-[0.14em] text-[#9AAAC0]">Aktivitas Terakhir</div>
              <div className="grid gap-1 text-[12px] leading-5 text-[#304B68]">
                <div>{activityText}</div>
                <div>{claim.nextUpdate}</div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function ClaimTable({ rows, sortConfig, onSort, expandedId, onToggle, onOpenAction }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
        <div className="text-[13px] font-normal text-[#0C2454]">Tidak ada klaim yang cocok dengan filter ini.</div>
        <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau ajukan klaim baru bila ada kejadian yang perlu dilaporkan.</div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
      <div className="overflow-auto">
        <table className="w-full min-w-[1080px] text-left text-[12px]">
          <thead className="bg-[#EEF5FA] text-[#004B78]">
            <tr>
              {CLAIM_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className="px-4 py-3 font-medium">
                  {column.sortable === false ? <span className="inline-flex px-1.5 py-1">{column.label}</span> : <PortalSortableHeader label={column.label} columnKey={column.key} sortConfig={sortConfig} onSort={onSort} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EDF4] text-[#041E42]">
            {rows.map(({ claim, policy }) => (
              <tr key={claim.id} className="hover:bg-[#F8FAFC]">
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{claim.status}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{claim.title}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{policy.product}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{claim.id}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{claim.lossDate}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#041E42]">{claim.amount}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-[#304B68]">{claim.assignedTo}</td>
                <td className="whitespace-nowrap px-4 py-4 align-top">
                  <button type="button" onClick={() => onToggle(claim.id)} aria-expanded={expandedId === claim.id} className="inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]">
                    Aksi
                    <ChevronDown className={cls("h-3.5 w-3.5 transition", expandedId === claim.id ? "rotate-180" : "")} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {expandedId ? (() => {
        const selected = rows.find(({ claim }) => claim.id === expandedId);
        if (!selected) return null;
        const { claim, policy } = selected;
        return (
          <div className="border-t border-[#E3EAF2] bg-[#FBFCFE] p-3 md:p-4">
            <div className="rounded-xl bg-white p-3 shadow-[0_4px_12px_rgba(4,30,66,0.035)] ring-1 ring-[#E3EAF2]">
              <div className="text-[11px] font-normal uppercase tracking-[0.14em] text-[#8FA3BA]">Aksi Klaim</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {claim.canUpload ? <ClaimActionButton icon={Upload} variant="warning" onClick={() => onOpenAction("upload", claim, policy)}>Upload Dokumen</ClaimActionButton> : claim.settled ? <ClaimActionButton icon={Download} variant="primary" onClick={() => onOpenAction("download", claim, policy)}>Unduh Bukti</ClaimActionButton> : <ClaimActionButton icon={Phone} variant="primary" onClick={() => onOpenAction("contact", claim, policy)}>Hubungi Petugas</ClaimActionButton>}
                <ClaimActionButton icon={ClipboardList} onClick={() => onOpenAction("timeline", claim, policy)}>Lihat Riwayat</ClaimActionButton>
                <ClaimActionButton icon={FileText} onClick={() => onOpenAction("documents", claim, policy)}>Dokumen Klaim</ClaimActionButton>
              </div>
            </div>
          </div>
        );
      })() : null}
    </div>
  );
}

function ClaimActionModal({ target, onClose }) {
  if (!target) return null;

  const { action, claim, policy } = target;
  const title = action === "upload"
    ? "Upload Dokumen"
    : action === "download"
      ? "Unduh Bukti Penyelesaian"
      : action === "contact"
        ? "Hubungi Petugas"
        : action === "documents"
          ? "Dokumen Klaim"
          : "Riwayat Aktivitas Klaim";
  const description = action === "upload"
    ? "Unggah dokumen tambahan agar proses klaim bisa dilanjutkan."
    : action === "download"
      ? "Bukti penyelesaian klaim siap diunduh untuk arsip Anda."
      : action === "contact"
        ? `Petugas ${claim.assignedTo} akan menjadi kontak utama untuk klaim ini.`
        : action === "documents"
          ? "Daftar dokumen yang dibutuhkan untuk klaim ini."
          : "Riwayat status klaim dari pelaporan sampai tindak lanjut terakhir.";

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="border-b border-[#E3EAF2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-normal leading-5 text-[#0C2454]">{title}</div>
              <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{claim.id} - {policy.policyNumber}</div>
            </div>
            <button type="button" onClick={onClose} className="h-8 shrink-0 rounded-lg border border-[#D9E1EA] px-3 text-[12px] font-normal text-[#304B68] transition-colors hover:bg-[#F8FAFC]">
              Tutup
            </button>
          </div>
        </div>
        <div className="px-4 py-4 text-[12px] font-normal leading-6 text-[#304B68]">
          <div>{description}</div>
          {action === "documents" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {(claim.requiredDocs.length ? claim.requiredDocs : ["Belum ada dokumen tambahan"]).map((item) => (
                <span key={item} className="rounded-full border border-[#D9E1EA] bg-[#FBFCFE] px-3 py-1.5 text-[12px] text-[#304B68]">{item}</span>
              ))}
            </div>
          ) : null}
          {action === "timeline" ? (
            <div className="mt-3 max-h-[430px] overflow-auto rounded-xl bg-white px-1 py-1">
              {claim.history.map((item) => (
                <div key={`${item.date}-${item.title}`} className="relative ml-2 border-l border-[#D9E7F5] pb-5 pl-4 last:pb-0">
                  <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#1F5B94]" />
                  <div className="text-[12px] font-normal leading-5 text-[#0C2454]">{item.title}</div>
                  <div className="mt-1 text-[11px] font-normal leading-5 text-[#5F7A99]">{item.date}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#EEF5FC] px-2.5 py-1 text-[11px] font-normal leading-4 text-[#44617F]">Jasindo</span>
                    <span className="rounded-full bg-[#EEF5FC] px-2.5 py-1 text-[11px] font-normal leading-4 text-[#44617F]">Klaim</span>
                    <span className="text-[11px] font-normal leading-4 text-[#44617F]">Status: {claim.status}</span>
                  </div>
                  <div className="mt-3 text-[12px] font-normal leading-5 text-[#304B68]">
                    {item.description}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onClose} className="h-9 rounded-lg bg-[#004B78] px-4 text-[12px] font-normal text-white transition-colors hover:bg-[#003F65]">
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClaimsView({ claims, policies }) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("all");
  const [selectedClaimId, setSelectedClaimId] = useState("");
  const [actionTarget, setActionTarget] = useState(null);
  const [viewMode, setViewMode] = useState("card");
  const [sortConfig, setSortConfig] = useState({ key: "status", direction: "asc" });
  const demoClaims = useMemo(() => {
    const firstPolicy = policies[0];
    const secondPolicy = policies[1] || firstPolicy;
    const thirdPolicy = policies[2] || firstPolicy;
    if (!firstPolicy) return claims;

    return [
      {
        id: "CLM-DEMO-0001",
        policyId: firstPolicy.id,
        title: "Klaim Kebakaran Bangunan",
        status: "Butuh Dokumen",
        tone: "warning",
        lossDate: "20 Jun 2026",
        reportedDate: "21 Jun 2026",
        amount: "Rp 85.000.000",
        assignedTo: "Tim Klaim Properti",
        canUpload: true,
        settled: false,
        nextAction: "Upload estimasi perbaikan, foto kerusakan, dan kronologi kejadian.",
        nextUpdate: "Update berikutnya: 24 Jun 2026, 16:00 WIB",
        requiredDocs: ["Foto kerusakan", "Kronologi kejadian", "Estimasi perbaikan", "Identitas pelapor"],
        history: [
          { date: "21 Jun 2026, 09:15 WIB", title: "Klaim dibuat", description: "Customer mengajukan klaim dari menu Polis." },
          { date: "21 Jun 2026, 10:05 WIB", title: "Verifikasi awal", description: "Tim klaim melakukan pengecekan awal terhadap polis dan periode perlindungan." },
          { date: "22 Jun 2026, 14:20 WIB", title: "Dokumen tambahan diminta", description: "Customer diminta melengkapi foto kerusakan dan estimasi perbaikan." },
        ],
      },
      {
        id: "CLM-DEMO-0002",
        policyId: secondPolicy.id,
        title: "Klaim Kerusakan Kendaraan",
        status: "Dalam Review",
        tone: "info",
        lossDate: "18 Jun 2026",
        reportedDate: "18 Jun 2026",
        amount: "Rp 12.500.000",
        assignedTo: "Bengkel Rekanan",
        canUpload: false,
        settled: false,
        nextAction: "Menunggu hasil survey dari rekanan.",
        nextUpdate: "Update berikutnya: 25 Jun 2026, 10:00 WIB",
        requiredDocs: [],
        history: [
          { date: "18 Jun 2026, 13:00 WIB", title: "Klaim dilaporkan", description: "Laporan klaim kendaraan diterima." },
          { date: "19 Jun 2026, 09:30 WIB", title: "Survey dijadwalkan", description: "Survey kendaraan dijadwalkan bersama bengkel rekanan." },
        ],
      },
      {
        id: "CLM-DEMO-0003",
        policyId: thirdPolicy.id,
        title: "Klaim Perjalanan",
        status: "Selesai",
        tone: "success",
        lossDate: "03 Jun 2026",
        reportedDate: "04 Jun 2026",
        amount: "Rp 2.750.000",
        assignedTo: "Tim Klaim Travel",
        canUpload: false,
        settled: true,
        nextAction: "Klaim selesai dan bukti penyelesaian tersedia.",
        nextUpdate: "Selesai pada 10 Jun 2026, 15:30 WIB",
        requiredDocs: [],
        history: [
          { date: "04 Jun 2026, 08:40 WIB", title: "Klaim dibuat", description: "Klaim perjalanan diterima." },
          { date: "10 Jun 2026, 15:30 WIB", title: "Klaim selesai", description: "Pembayaran klaim tercatat selesai." },
        ],
      },
      ...claims,
    ];
  }, [claims, policies]);

  const openClaims = demoClaims.filter((claim) => !claim.settled);
  const settledClaims = demoClaims.filter((claim) => claim.settled);
  const actionNeeded = openClaims.filter((claim) => claim.canUpload).length;
  const statusFilters = [
    { key: "all", label: `Semua (${demoClaims.length})` },
    { key: "open", label: `Aktif (${openClaims.length})` },
    { key: "settled", label: `Berakhir (${settledClaims.length})` },
    { key: "documents", label: `Perlu Tindakan (${actionNeeded})` },
  ];

  const filteredClaims = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return demoClaims.filter((claim) => {
      const filterMatch = activeFilter === "all"
        || (activeFilter === "open" ? !claim.settled : false)
        || (activeFilter === "documents" ? claim.canUpload : false)
        || (activeFilter === "settled" ? claim.settled : false);
      const policy = findPolicy(policies, claim.policyId);
      const categoryMatch = activeCategoryFilter === "all" || policyCategory(policy) === activeCategoryFilter;
      const searchMatch = !keyword || [claim.id, claim.title, claim.status, policy.product, policy.policyNumber].some((field) => String(field).toLowerCase().includes(keyword));
      return filterMatch && categoryMatch && searchMatch;
    });
  }, [activeCategoryFilter, activeFilter, demoClaims, policies, search]);
  const claimRows = useMemo(() => filteredClaims.map((claim) => ({ claim, policy: findPolicy(policies, claim.policyId) })), [filteredClaims, policies]);
  const sortedClaimRows = useMemo(() => sortRowsByColumn(claimRows, sortConfig, CLAIM_SORT_ACCESSORS), [claimRows, sortConfig]);
  const handleSort = (key) => setSortConfig((current) => buildNextSortConfig(current, key));

  return (
    <div className="space-y-3">
      <PageIntro
        title="Klaim"
        description="Pantau klaim berjalan, lengkapi dokumen, dan lihat riwayat tindak lanjut pada polis terkait."
      />

      <WorkPanel>
        <Toolbar
          search={search}
          setSearch={setSearch}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
          filters={statusFilters}
          placeholder="Cari nomor klaim, polis, atau status"
        />
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <PolicyCategoryFilters activeCategory={activeCategoryFilter} onChange={setActiveCategoryFilter} className="flex flex-wrap gap-2" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <PortalListViewToggle viewMode={viewMode} onChange={setViewMode} />
            <button type="button" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#1B4F86] px-4 text-[12px] font-bold text-white hover:bg-[#154574]">
              <Plus className="h-4 w-4" />
              Ajukan Klaim
            </button>
          </div>
        </div>
      </WorkPanel>

      <WorkPanel>
        {viewMode === "table" ? (
          <ClaimTable
            rows={sortedClaimRows}
            sortConfig={sortConfig}
            onSort={handleSort}
            expandedId={selectedClaimId}
            onToggle={(id) => setSelectedClaimId(selectedClaimId === id ? "" : id)}
            onOpenAction={(action, selectedClaim, selectedPolicy) => setActionTarget({ action, claim: selectedClaim, policy: selectedPolicy })}
          />
        ) : sortedClaimRows.length ? (
          <div className="space-y-2">
            {sortedClaimRows.map(({ claim, policy }) => {
              return (
                <ClaimCard
                  key={claim.id}
                  claim={claim}
                  policy={policy}
                  expanded={selectedClaimId === claim.id}
                  onToggle={() => setSelectedClaimId(selectedClaimId === claim.id ? "" : claim.id)}
                  onOpenAction={(action, selectedClaim, selectedPolicy) => setActionTarget({ action, claim: selectedClaim, policy: selectedPolicy })}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D9E1EA] bg-white px-4 py-10 text-center">
            <div className="text-[13px] font-normal text-[#0C2454]">Tidak ada klaim yang cocok dengan filter ini.</div>
            <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau ajukan klaim baru bila ada kejadian yang perlu dilaporkan.</div>
          </div>
        )}
      </WorkPanel>

      <ClaimActionModal target={actionTarget} onClose={() => setActionTarget(null)} />
    </div>
  );
}
