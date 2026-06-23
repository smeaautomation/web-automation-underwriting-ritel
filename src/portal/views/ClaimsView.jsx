import React, { useState } from "react";
import { ClipboardList, Download, FileText, Phone, Plus, Upload } from "lucide-react";
import { cls, findPolicy, policyCategory, statusClass } from "../portalUtils.js";
import { WorkPanel, Toolbar, InfoBox, PageIntro, SectionBox, Timeline, ClaimRow } from "../components/portalComponents.jsx";
import { PolicyCategoryFilters } from "../components/PolicyCategoryFilters.jsx";

export function ClaimsView({ claims, policies }) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("all");
  const [selectedClaimId, setSelectedClaimId] = useState("");
  const openClaims = claims.filter((claim) => !claim.settled);
  const settledClaims = claims.filter((claim) => claim.settled);
  const actionNeeded = openClaims.filter((claim) => claim.canUpload).length;
  const statusFilters = [
    { key: "all", label: `Semua (${claims.length})` },
    { key: "open", label: `Berjalan (${openClaims.length})` },
    { key: "documents", label: `Butuh Dokumen (${actionNeeded})` },
    { key: "settled", label: `Selesai (${settledClaims.length})` },
  ];
  const keyword = search.trim().toLowerCase();
  const filteredClaims = claims.filter((claim) => {
    const filterMatch = activeFilter === "all"
      || (activeFilter === "open" ? !claim.settled : false)
      || (activeFilter === "documents" ? claim.canUpload : false)
      || (activeFilter === "settled" ? claim.settled : false);
    const policy = findPolicy(policies, claim.policyId);
    const categoryMatch = activeCategoryFilter === "all" || policyCategory(policy) === activeCategoryFilter;
    const searchMatch = !keyword || [claim.id, claim.title, claim.status, policy.product, policy.policyNumber].some((field) => String(field).toLowerCase().includes(keyword));
    return filterMatch && categoryMatch && searchMatch;
  });
  const selectedClaim = filteredClaims.find((claim) => claim.id === selectedClaimId);

  return (
    <div className="space-y-3">
      <PageIntro
        title="Klaim"
        description="Pantau status klaim, lengkapi dokumen, dan lihat tindak lanjut terbaru."
      />

      <WorkPanel>
        <Toolbar
          search={search}
          setSearch={setSearch}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
          filters={statusFilters}
          placeholder="Cari nomor klaim, polis, atau status"
          action={
            <button type="button" className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1B4F86] px-3.5 text-[12px] font-bold text-white hover:bg-[#154574]">
              <Plus className="h-4 w-4" />
              Ajukan Klaim
            </button>
          }
        />
        <PolicyCategoryFilters activeCategory={activeCategoryFilter} onChange={setActiveCategoryFilter} />
      </WorkPanel>

      <WorkPanel>
        <div className="overflow-hidden rounded-xl border border-[#D9E1EA] bg-white">
          <div className="hidden bg-[#E8EEF5] px-4 py-3 text-[11px] font-black text-[#1E4F82] lg:grid lg:grid-cols-[minmax(220px,1.25fr)_minmax(200px,1fr)_135px_140px_150px_82px]">
            <div>Nomor Klaim</div>
            <div>Polis</div>
            <div>Kejadian</div>
            <div>Nilai Klaim</div>
            <div>Status Dokumen</div>
            <div>Aksi</div>
          </div>
          <div className="space-y-2 p-2 lg:space-y-0 lg:p-0">
            {filteredClaims.map((claim) => {
              const rowPolicy = findPolicy(policies, claim.policyId);
              return (
                <ClaimRow
                  key={claim.id}
                  claim={claim}
                  policy={rowPolicy}
                  selected={selectedClaim?.id === claim.id}
                  onClick={() => setSelectedClaimId(selectedClaimId === claim.id ? "" : claim.id)}
                >
                  <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                      <InfoBox label="Tanggal Kejadian" value={claim.lossDate} />
                      <InfoBox label="Tanggal Lapor" value={claim.reportedDate} />
                      <InfoBox label="Estimasi Nilai" value={claim.amount} />
                      <InfoBox label="Petugas" value={claim.assignedTo} />
                    </div>
                    <div className="space-y-2">
                      {claim.canUpload ? (
                        <button type="button" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#F2A62A] px-4 text-[12px] font-bold text-white hover:bg-[#DF9620]">
                          <Upload className="h-4 w-4" />
                          Upload Dokumen
                        </button>
                      ) : claim.settled ? (
                        <button type="button" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
                          <Download className="h-4 w-4" />
                          Unduh Bukti Penyelesaian
                        </button>
                      ) : (
                        <button type="button" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#004B78] px-4 text-[12px] font-bold text-white hover:bg-[#003F65]">
                          <Phone className="h-4 w-4" />
                          Hubungi Petugas
                        </button>
                      )}
                      <div className={cls("rounded-md border px-3 py-2 text-[12px] leading-5", statusClass(claim.tone))}>{claim.nextAction}</div>
                      <div className="rounded-md border border-[#D9E1EA] bg-white px-3 py-2 text-[12px] leading-5 text-[#5F7A99]">E-polis tidak perlu dicetak untuk pengajuan klaim melalui portal.</div>
                      <div className="rounded-md border border-[#D9E1EA] bg-white px-3 py-2 text-[12px] leading-5 text-[#5F7A99]">{claim.nextUpdate}</div>
                    </div>
                    <details className="xl:col-span-2">
                      <summary className="cursor-pointer text-[12px] font-bold text-[#004B78]">Lihat timeline dan dokumen klaim</summary>
                      <div className="mt-2 grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <SectionBox title="Timeline Klaim" icon={ClipboardList}>
                          <Timeline items={claim.history.map((item) => ({ ...item, actor: "Jasindo" }))} />
                        </SectionBox>
                        <SectionBox title="Dokumen yang Diperlukan" icon={FileText}>
                          {claim.requiredDocs.length ? (
                            <div className="space-y-2">
                              {claim.requiredDocs.map((item) => (
                                <div key={item} className="rounded-md border border-[#D9E1EA] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#304B68]">{item}</div>
                              ))}
                            </div>
                          ) : (
                            <div className="rounded-md border border-[#D9E1EA] bg-white px-3 py-2 text-[12px] text-[#5F7A99]">Belum ada dokumen tambahan yang diminta.</div>
                          )}
                        </SectionBox>
                      </div>
                    </details>
                  </div>
                </ClaimRow>
              );
            })}
          </div>
          {!filteredClaims.length ? (
            <div className="px-4 py-10 text-center">
              <div className="text-[13px] font-bold text-[#041E42]">Tidak ada klaim yang cocok dengan filter ini.</div>
              <div className="mt-1 text-[12px] text-[#5F7A99]">Ubah filter atau ajukan klaim baru bila ada kejadian yang perlu dilaporkan.</div>
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex items-center justify-between text-[12px] text-[#5F7A99]">
          <span>Showing Page 1 of 1</span>
          <div className="flex gap-2">
            <button type="button" disabled className="h-8 rounded-lg border border-[#D9E1EA] px-3 font-bold text-[#B8C6D6]">Prev</button>
            <button type="button" className="h-8 rounded-lg bg-[#7E9BBB] px-3 font-bold text-white">Next</button>
          </div>
        </div>
      </WorkPanel>
    </div>
  );
}
