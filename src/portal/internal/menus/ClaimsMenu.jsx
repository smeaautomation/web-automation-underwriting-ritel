import React, { useMemo, useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Clock3, FileText, Search, ShieldCheck, WalletCards } from "lucide-react";

import { PageIntro, WorkPanel } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

const CLAIM_ROWS = [
  { claimNo: "CLM-2026-000901", policyNo: "204.705.100.26.00008/555/000", claimant: "Budi Santoso", product: "Life Guard", branch: "RO Jakarta", lossDate: "12/05/2026", reportDate: "13/05/2026", claimAmount: 50000000, paidAmount: 50000000, status: "Settle", stage: "Dibayar", handler: "Siti Rahma", sla: "Selesai" },
  { claimNo: "CLM-2026-000902", policyNo: "204.297.100.26.00014/555/000", claimant: "PT Sinar Pertiwi", product: "Asuransi Property All Risk", branch: "RO Bandung", lossDate: "14/05/2026", reportDate: "15/05/2026", claimAmount: 825000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Raka Pradana", sla: "2 hari" },
  { claimNo: "CLM-2026-000903", policyNo: "204.201.100.26.00012/555/000", claimant: "PT Maju Jaya Abadi", product: "Asuransi Kebakaran", branch: "RO Bekasi", lossDate: "16/05/2026", reportDate: "17/05/2026", claimAmount: 350000000, paidAmount: 0, status: "Outstanding", stage: "Verifikasi Dokumen", handler: "Maya Putri", sla: "Hari ini" },
  { claimNo: "CLM-2026-000904", policyNo: "204.601.100.26.00015/555/000", claimant: "Dewi Lestari", product: "Asuransi Mobil TLO", branch: "RO Jakarta", lossDate: "18/05/2026", reportDate: "18/05/2026", claimAmount: 185000000, paidAmount: 0, status: "Outstanding", stage: "Analisa Kerugian", handler: "Taqwim", sla: "1 hari" },
  { claimNo: "CLM-2026-000905", policyNo: "204.728.100.26.00010/555/000", claimant: "Budi Santoso", product: "Trip Guard", branch: "Digital Channel", lossDate: "20/05/2026", reportDate: "20/05/2026", claimAmount: 10000000, paidAmount: 10000000, status: "Settle", stage: "Dibayar", handler: "Nadia Fitri", sla: "Selesai" },
  { claimNo: "CLM-2026-000906", policyNo: "204.794.100.26.00011/555/000", claimant: "Rina Amelia", product: "Travel Safe", branch: "RO Yogyakarta", lossDate: "21/05/2026", reportDate: "22/05/2026", claimAmount: 7500000, paidAmount: 0, status: "Outstanding", stage: "Review Benefit", handler: "Yoga Pratama", sla: "3 hari" },
  { claimNo: "CLM-2026-000907", policyNo: "204.605.100.26.00016/555/000", claimant: "Ahmad Fadli", product: "Asuransi Sepeda Motor TLO", branch: "RO Jakarta", lossDate: "22/05/2026", reportDate: "23/05/2026", claimAmount: 28000000, paidAmount: 28000000, status: "Settle", stage: "Dibayar", handler: "Taqwim", sla: "Selesai" },
  { claimNo: "CLM-2026-000908", policyNo: "204.203.100.26.00013/555/000", claimant: "PT Nusantara Sentosa", product: "Asuransi Gempa Bumi", branch: "RO Padang", lossDate: "23/05/2026", reportDate: "24/05/2026", claimAmount: 450000000, paidAmount: 0, status: "Outstanding", stage: "Survey Risiko", handler: "Indra Kurnia", sla: "2 hari" },
  { claimNo: "CLM-2026-000909", policyNo: "204.705.100.26.00009/555/000", claimant: "SDN 01 Menteng", product: "Edu Protect", branch: "Head Office - Graha Jasindo", lossDate: "24/05/2026", reportDate: "24/05/2026", claimAmount: 25000000, paidAmount: 25000000, status: "Settle", stage: "Dibayar", handler: "Resdy", sla: "Selesai" },
  { claimNo: "CLM-2026-000910", policyNo: "204.201.100.26.00017/555/000", claimant: "CV Tirta Abadi", product: "Asuransi Kebakaran", branch: "RO Surabaya", lossDate: "25/05/2026", reportDate: "26/05/2026", claimAmount: 210000000, paidAmount: 0, status: "Outstanding", stage: "Menunggu Approval", handler: "Ridho", sla: "Hari ini" },
];

const STATUS_OPTIONS = ["Semua Status", "Outstanding", "Settle"];
const PRODUCT_OPTIONS = ["Semua Produk", ...Array.from(new Set(CLAIM_ROWS.map((row) => row.product))).sort((a, b) => a.localeCompare(b, "id"))];
const BRANCH_OPTIONS = ["Semua Cabang", ...Array.from(new Set(CLAIM_ROWS.map((row) => row.branch))).sort((a, b) => a.localeCompare(b, "id"))];

function normalizeRole(role) {
  const normalized = String(role || "").trim().toLowerCase();
  if (normalized === "checker" || normalized === "approver") return normalized;
  return "maker";
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value).replace(/\s/g, " ");
}

function statusClass(status) {
  if (status === "Settle") return "border-emerald-100 bg-emerald-50 text-emerald-700";
  return "border-amber-100 bg-amber-50 text-amber-700";
}

function buildClaimTimeline(row) {
  const settled = row.status === "Settle";
  return [
    { title: "Klaim Diajukan", date: row.reportDate, detail: `Pengajuan klaim diterima dari ${row.claimant}.`, done: true },
    { title: "Verifikasi Dokumen", date: row.reportDate, detail: "Dokumen klaim dan data polis diperiksa oleh petugas klaim.", done: true },
    { title: "Survey / Analisa Kerugian", date: row.lossDate, detail: row.stage === "Survey Risiko" || row.stage === "Analisa Kerugian" ? `Sedang dalam tahap ${row.stage.toLowerCase()}.` : "Nilai kerugian dan validitas manfaat dianalisis.", done: settled || !["Verifikasi Dokumen", "Survey Risiko"].includes(row.stage) },
    { title: "Persetujuan Klaim", date: settled ? "Selesai" : row.sla, detail: settled ? "Klaim disetujui sesuai manfaat pertanggungan." : "Menunggu validasi final dan approval pembayaran.", done: settled || row.stage === "Menunggu Approval" },
    { title: "Pembayaran ke Nasabah", date: settled ? "Dibayarkan" : "Belum dibayarkan", detail: settled ? `${formatCurrency(row.paidAmount)} sudah dibayarkan ke nasabah.` : "Pembayaran akan diproses setelah klaim disetujui.", done: settled },
  ];
}

function SelectFilter({ label, value, options, onChange }) {
  return (
    <label className="space-y-1.5">
      <span className="text-[12px] font-black text-[#0C2454]">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-[#D6E0EA] bg-white px-3 text-[12px] font-semibold text-[#0C2454] outline-none transition focus:border-[#005BAC] focus:ring-2 focus:ring-blue-100">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryCard({ icon, label, value, note }) {
  const Visual = icon;
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-[#005BAC]">
          <Visual className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
          <div className="mt-0.5 text-[20px] font-black leading-none text-[#041E42]">{value}</div>
        </div>
      </div>
      <div className="mt-3 text-[11px] font-semibold text-[#5F7A99]">{note}</div>
    </div>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
      <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
      <div className="mt-1 text-[13px] font-black text-[#041E42]">{value}</div>
    </div>
  );
}

function ClaimDetailView({ claim, onBack }) {
  const timeline = buildClaimTimeline(claim);
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageIntro title="Detail Klaim" description="Timeline perjalanan klaim sejak diajukan sampai proses pembayaran ke nasabah." />
        <button type="button" onClick={onBack} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D6E0EA] bg-white px-4 text-[12px] font-black text-[#0C2454] transition hover:bg-blue-50">
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          Kembali
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-4">
        <SummaryCard icon={ShieldCheck} label="Status Klaim" value={claim.status} note={claim.stage} />
        <SummaryCard icon={FileText} label="No Polis" value={claim.policyNo} note={claim.product} />
        <SummaryCard icon={WalletCards} label="Nilai Klaim" value={formatCurrency(claim.claimAmount)} note={`Dibayar ${formatCurrency(claim.paidAmount)}`} />
        <SummaryCard icon={Building2} label="Cabang" value={claim.branch} note={`Handler ${claim.handler}`} />
      </div>

      <WorkPanel>
        <div className="grid gap-3 md:grid-cols-3">
          <DetailField label="Nama Tertanggung" value={claim.claimant} />
          <DetailField label="Tanggal Kejadian" value={claim.lossDate} />
          <DetailField label="Tanggal Klaim Diajukan" value={claim.reportDate} />
        </div>

        <div className="mt-5">
          <h3 className="text-[16px] font-black text-[#041E42]">Timeline Perjalanan Klaim</h3>
          <div className="mt-4 space-y-0">
            {timeline.map((item, index) => {
              const isLast = index === timeline.length - 1;
              return (
                <div key={item.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3">
                  <div className="flex flex-col items-center">
                    <div className={cls("grid h-8 w-8 place-items-center rounded-full border text-white", item.done ? "border-[#009A44] bg-[#009A44]" : "border-[#D6E0EA] bg-[#9AAFC5]")}>
                      {item.done ? <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} /> : <Clock3 className="h-4 w-4" strokeWidth={2.4} />}
                    </div>
                    {!isLast ? <div className={cls("h-full min-h-12 w-px", item.done ? "bg-[#BFE8CE]" : "bg-[#D6E0EA]")} /> : null}
                  </div>
                  <div className={cls("pb-5", isLast ? "pb-0" : "")}>
                    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-[14px] font-black text-[#041E42]">{item.title}</div>
                        <span className={cls("w-fit rounded-md border px-2.5 py-1 text-[11px] font-black", item.done ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-amber-100 bg-amber-50 text-amber-700")}>{item.done ? "Selesai" : "Outstanding"}</span>
                      </div>
                      <div className="mt-1 text-[12px] font-bold text-[#5F7A99]">{item.date}</div>
                      <p className="mt-2 text-[12px] leading-5 text-[#304B68]">{item.detail}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </WorkPanel>
    </div>
  );
}

export default function ClaimsMenu({ staffRole = "Maker", branch = "RO Jakarta" }) {
  const role = normalizeRole(staffRole);
  const canSeeAllBranches = role === "checker" || role === "approver";
  const [statusFilter, setStatusFilter] = useState("Semua Status");
  const [productFilter, setProductFilter] = useState("Semua Produk");
  const [branchFilter, setBranchFilter] = useState("Semua Cabang");
  const [search, setSearch] = useState("");
  const [selectedClaim, setSelectedClaim] = useState(null);

  const scopedRows = useMemo(() => {
    if (canSeeAllBranches) return CLAIM_ROWS;
    return CLAIM_ROWS.filter((row) => row.branch === branch);
  }, [branch, canSeeAllBranches]);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return scopedRows.filter((row) => {
      const statusMatch = statusFilter === "Semua Status" || row.status === statusFilter;
      const productMatch = productFilter === "Semua Produk" || row.product === productFilter;
      const branchMatch = !canSeeAllBranches || branchFilter === "Semua Cabang" || row.branch === branchFilter;
      const searchMatch = !needle || [row.claimNo, row.policyNo, row.claimant, row.product, row.branch, row.stage, row.handler].some((value) => String(value).toLowerCase().includes(needle));
      return statusMatch && productMatch && branchMatch && searchMatch;
    });
  }, [branchFilter, canSeeAllBranches, productFilter, scopedRows, search, statusFilter]);

  const summary = useMemo(() => {
    const outstanding = scopedRows.filter((row) => row.status === "Outstanding");
    const settled = scopedRows.filter((row) => row.status === "Settle");
    const totalClaim = scopedRows.reduce((total, row) => total + row.claimAmount, 0);
    return { outstanding: outstanding.length, settled: settled.length, total: scopedRows.length, totalClaim };
  }, [scopedRows]);

  const description = canSeeAllBranches
    ? "Menampilkan seluruh klaim settle dan outstanding lintas cabang."
    : `Menampilkan klaim settle dan outstanding yang tercatat pada ${branch}.`;

  if (selectedClaim) {
    return <ClaimDetailView claim={selectedClaim} onBack={() => setSelectedClaim(null)} />;
  }

  return (
    <div className="space-y-3">
      <PageIntro title="Riwayat Klaim" description={description} />

      <div className="grid gap-3 lg:grid-cols-4">
        <SummaryCard icon={FileText} label="Total Klaim" value={summary.total} note={canSeeAllBranches ? "Seluruh cabang" : branch} />
        <SummaryCard icon={Clock3} label="Outstanding" value={summary.outstanding} note="Masih dalam proses penanganan" />
        <SummaryCard icon={CheckCircle2} label="Settle" value={summary.settled} note="Klaim sudah selesai dibayarkan" />
        <SummaryCard icon={ShieldCheck} label="Nilai Klaim" value={formatCurrency(summary.totalClaim)} note="Akumulasi nilai klaim pada scope aktif" />
      </div>

      <WorkPanel>
        <div className="flex flex-col gap-3 border-b border-[#E1E8F0] pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#5F7A99]">Scope Data</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[12px] font-black text-[#005BAC]">{staffRole}</span>
              <span className="rounded-full border border-[#D9E1EA] bg-[#F8FAFC] px-3 py-1 text-[12px] font-bold text-[#304B68]">{canSeeAllBranches ? "Seluruh Cabang" : branch}</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[620px] lg:grid-cols-4">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-[12px] font-black text-[#0C2454]">Cari Klaim</span>
              <div className="flex h-10 items-center gap-2 rounded-lg border border-[#D6E0EA] bg-white px-3 transition focus-within:border-[#005BAC] focus-within:ring-2 focus-within:ring-blue-100">
                <Search className="h-4 w-4 text-[#5F7A99]" strokeWidth={2.2} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="No polis, nama, produk..." className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
              </div>
            </label>
            <SelectFilter label="Status Klaim" value={statusFilter} options={STATUS_OPTIONS} onChange={setStatusFilter} />
            <SelectFilter label="Produk" value={productFilter} options={PRODUCT_OPTIONS} onChange={setProductFilter} />
          </div>
        </div>

        {canSeeAllBranches ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <SelectFilter label="Cabang" value={branchFilter} options={BRANCH_OPTIONS} onChange={setBranchFilter} />
            <button type="button" onClick={() => { setStatusFilter("Semua Status"); setProductFilter("Semua Produk"); setBranchFilter("Semua Cabang"); setSearch(""); }} className="h-10 rounded-lg border border-[#BBD5F2] px-4 text-[12px] font-black text-[#005BAC] transition hover:bg-blue-50">
              Reset Filter
            </button>
          </div>
        ) : null}

        <div className="mt-4 overflow-hidden rounded-lg border border-[#D9E1EA] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-[1080px] w-full border-collapse text-left text-[12px]">
              <thead className="bg-[#F7FAFD] text-[#0C2454]">
                <tr>
                  <th className="px-4 py-3 font-black">No Polis</th>
                  <th className="px-4 py-3 font-black">Nama Tertanggung</th>
                  <th className="px-4 py-3 font-black">Produk</th>
                  <th className="px-4 py-3 font-black">Cabang</th>
                  <th className="px-4 py-3 font-black">Tgl Kejadian</th>
                  <th className="px-4 py-3 font-black">Nilai Klaim</th>
                  <th className="px-4 py-3 font-black">Status Klaim</th>
                  <th className="px-4 py-3 font-black">Tahapan</th>
                  <th className="px-4 py-3 font-black">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E8F0]">
                {filteredRows.map((row) => (
                  <tr key={row.claimNo} className="text-[#0C2454] transition hover:bg-blue-50/40">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.policyNo}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.claimant}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.product}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FB] px-2.5 py-1 font-bold text-[#304B68]">
                        <Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {row.branch}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.lossDate}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-black">{formatCurrency(row.claimAmount)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={cls("inline-flex rounded-md border px-2.5 py-1 text-[11px] font-black", statusClass(row.status))}>{row.status}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-black text-[#041E42]">{row.stage}</div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#5F7A99]">{row.handler} | SLA {row.sla}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button type="button" onClick={() => setSelectedClaim(row)} className="h-8 rounded-md border border-[#7DB7F0] px-3 text-[11px] font-black text-[#005BAC] transition hover:bg-blue-50">
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-[13px] font-bold text-[#5F7A99]">
                      Tidak ada klaim yang sesuai filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 border-t border-[#E1E8F0] bg-[#FBFCFE] px-4 py-3 text-[12px] font-semibold text-[#5F7A99] sm:flex-row sm:items-center sm:justify-between">
            <span>Menampilkan {filteredRows.length} dari {scopedRows.length} klaim pada scope aktif.</span>
            <span>{canSeeAllBranches ? "Checker/Approver melihat seluruh cabang." : "Maker hanya melihat cabangnya sendiri."}</span>
          </div>
        </div>
      </WorkPanel>
    </div>
  );
}
