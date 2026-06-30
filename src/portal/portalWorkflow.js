import { formatRupiah } from "./portalUtils.js";

export function getContinueActionLabel(item) {
  const labels = {
    "renewal-review": "Review Data",
    "print-address": "Konfirmasi Alamat",
    "endorsement-data": "Lengkapi Data",
    "cancel-confirmation": "Konfirmasi Pembatalan",
  };
  return labels[item.actionType] || "Lanjutkan Tindakan";
}

export function getBillingType(item) {
  return item.status === "Perlu Tindakan"
    ? { label: "Tindakan Transaksi", shortLabel: "Tindakan", amountLabel: "Nominal", amountValue: "Belum ada tagihan", methodLabel: "Tindakan", actionLabel: getContinueActionLabel(item) }
    : { label: "Tagihan", shortLabel: "Tagihan", amountLabel: "Nominal", amountValue: `Rp ${formatRupiah(item.amount)}`, methodLabel: "Metode", actionLabel: item.status === "Lunas" ? "Lihat Bukti Bayar" : "Bayar Tagihan" };
}

export function buildPortalBillingItems({ billingItems = [], policies = [] }) {
  const primaryPolicy = policies[0];
  const vehiclePolicy = policies[1] || primaryPolicy;
  const travelPolicy = policies[2] || primaryPolicy;
  const renewalPolicy = policies.find((policy) => policy.id === "policy-renewal") || vehiclePolicy;
  const printPolicy = policies.find((policy) => policy.id === "policy-print-confirm") || primaryPolicy;
  const changePolicy = policies.find((policy) => policy.id === "policy-change-docs") || primaryPolicy;
  const cancelPolicy = policies.find((policy) => policy.id === "policy-cancel-draft") || primaryPolicy;

  if (!primaryPolicy) return billingItems;

  return [
    {
      id: "ACT-DEMO-0001",
      policyId: renewalPolicy.id,
      title: "Review data perpanjangan polis",
      status: "Perlu Tindakan",
      amount: 0,
      dueDate: "Sebelum tagihan dibuat",
      method: "Review data",
      actionType: "renewal-review",
      helper: "Tinjau data polis dan objek pertanggungan sebelum perpanjangan dibuat menjadi tagihan.",
    },
    {
      id: "ACT-DEMO-0002",
      policyId: printPolicy.id,
      title: "Konfirmasi alamat cetak polis",
      status: "Perlu Tindakan",
      amount: 0,
      dueDate: "Sebelum invoice dibuat",
      method: "Konfirmasi alamat",
      actionType: "print-address",
      helper: "Konfirmasi alamat pengiriman sebelum biaya cetak polis fisik dibuat menjadi invoice.",
    },
    {
      id: "ACT-DEMO-0003",
      policyId: changePolicy.id,
      title: "Lengkapi data perubahan polis",
      status: "Perlu Tindakan",
      amount: 0,
      dueDate: "Sebelum proses perubahan",
      method: "Lengkapi data",
      actionType: "endorsement-data",
      helper: "Tambahkan data perubahan yang masih kurang agar permintaan ubah polis bisa diproses.",
    },
    {
      id: "ACT-DEMO-0004",
      policyId: cancelPolicy.id,
      title: "Konfirmasi pembatalan polis",
      status: "Perlu Tindakan",
      amount: 0,
      dueDate: "Sebelum permintaan dikirim",
      method: "Konfirmasi pembatalan",
      actionType: "cancel-confirmation",
      helper: "Konfirmasi alasan pembatalan sebelum permintaan dikirim ke tim layanan.",
    },
    {
      id: "INV-DEMO-0001",
      policyId: primaryPolicy.id,
      title: "Tagihan cetak polis fisik",
      status: "Menunggu Pembayaran",
      amount: 30000,
      dueDate: "24 Jun 2026",
      method: "Virtual Account",
      helper: "Biaya cetak polis fisik Rp30.000 sudah termasuk cetak dan pengiriman ke alamat yang dikonfirmasi user.",
    },
    {
      id: "INV-DEMO-0002",
      policyId: vehiclePolicy.id,
      title: "Perpanjangan polis kendaraan",
      status: "Menunggu Pembayaran",
      amount: 3520000,
      dueDate: "28 Jun 2026",
      method: "Transfer Bank",
      helper: "Contoh tagihan perpanjangan yang masih menunggu pembayaran dari customer.",
    },
    {
      id: "INV-DEMO-0003",
      policyId: travelPolicy.id,
      title: "Invoice perubahan polis",
      status: "Lunas",
      amount: 150000,
      dueDate: "10 Jun 2026",
      method: "Virtual Account",
      helper: "Contoh biaya administrasi perubahan polis yang sudah tercatat pembayarannya.",
    },
    ...billingItems,
  ];
}

export function buildPortalClaims({ claims = [], policies = [] }) {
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
}
