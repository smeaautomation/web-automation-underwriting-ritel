import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ClipboardCheck, ExternalLink, Eye, FileCheck2, FileText, History, KeyRound, Send, ShieldCheck, X } from "lucide-react";

import { InternalListPageIntro, InternalTableShell, ListFilterPanel, StatusPill } from "../../portal/internal/internalListComponents.jsx";
import { INTERNAL_LIST_TABLE_STYLES } from "../../portal/internal/internalListSemantics.js";
import { cls } from "../../portal/internal/menuUtils.js";

const DEMO_TOKEN = "demo-travel-poc-2047941002600013";
const PUBLIC_VERIFY_URL = `/verify/${DEMO_TOKEN}`;
const CURRENT_USER_NAME = "Ridho Priutomo";

const DEMO_E_POLICY = {
    id: "EPOL-204794-00013",
    policyNumber: "204.794.100.26.00013/555/000",
    product: "Jasindo Travel Insurance",
    policyHolder: "Rina Amelia",
    branch: "Digital Channel",
    period: "05 Juni 2026 - 05 Juni 2027",
    expiresAt: "05 Juni 2027",
    ePolicyStatus: "Valid",
    signatureStatus: "Ditandatangani",
    qrStatus: "QR Aktif",
    mandateStatus: "Mandat Aktif",
    approvalId: "APR-TRV-2026-001",
    deliveryStatus: "Terkirim",
    issuedAt: "05 Juni 2026, 14.51 WIB",
    deliveredAt: "05 Juni 2026, 14.52.10 WIB",
    documentId: "DOC-204794-00013",
    verificationRef: "VRF-20260605-204794-00013",
    storageKey: "epolicy/retail/travel/2026/06/2047941002600013-555-000.pdf",
    hash: "76a3dc3e4b6021b880a102b231eb3d38361af747af3540a449ab57e4ba97059f",
    signerName: CURRENT_USER_NAME,
    signerTitle: "Group Head Underwriting Ritel",
    mandateNumber: "MDT-RET-2026-0007",
    mandateDate: "03 Juni 2026",
    mandatePeriod: "01 Juni 2026 - 31 Desember 2026",
    deliveryChannel: "Email / WhatsApp / aplikasi",
    deliveryTarget: "Masked customer/channel reference",
    auditEvents: [
      ["05 Juni 2026, 14.49.08 WIB", "POLICY_SERVICE", "Validasi data polis", "Data produk, periode, nomor polis, dan kanal penerbitan valid"],
      ["05 Juni 2026, 14.50.32 WIB", "PDF_SERVICE", "Membentuk PDF final", "PDF final dibuat dari spesimen yang terhubung ke approval aktif"],
      ["05 Juni 2026, 14.51.05 WIB", "SIGNATURE_RULE", "Menerapkan mandat penandatangan", "Mandat aktif cocok dengan produk, spesimen, dan kanal penerbitan"],
      ["05 Juni 2026, 14.51.24 WIB", "HASH_SERVICE", "Merekam fingerprint dokumen", "SHA-256 final tersimpan dan menjadi dasar verifikasi file"],
      ["05 Juni 2026, 14.52.10 WIB", "DELIVERY_SERVICE", "Mengirim e-policy", "Dokumen tersedia untuk kanal distribusi dan halaman QR aktif"],
    ],
  };

const E_POLICY_ROWS = [
  DEMO_E_POLICY,
  {
    ...DEMO_E_POLICY,
    id: "EPOL-204794-00014",
    policyNumber: "204.794.100.26.00014/555/000",
    product: "Jasindo Travel Insurance",
    policyHolder: "Andi Pratama",
    period: "12 Juni 2026 - 12 Juni 2027",
    expiresAt: "12 Juni 2027",
    issuedAt: "12 Juni 2026, 09.18 WIB",
    deliveredAt: "12 Juni 2026, 09.19.22 WIB",
    documentId: "DOC-204794-00014",
    verificationRef: "VRF-20260612-204794-00014",
    storageKey: "epolicy/retail/travel/2026/06/2047941002600014-555-000.pdf",
    hash: "2582196381246eff98fb06da51a7cf92f62669a0eb45cf0a4de0ea8d16fa129b",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-302118-00482",
    policyNumber: "302.118.200.26.00482/310/000",
    product: "Jasindo Property",
    policyHolder: "PT Sinar Karya Utama",
    branch: "Kantor Cabang Jakarta",
    period: "01 Juli 2026 - 01 Juli 2027",
    expiresAt: "01 Juli 2027",
    issuedAt: "01 Juli 2026, 11.06 WIB",
    deliveredAt: "01 Juli 2026, 11.08.40 WIB",
    documentId: "DOC-302118-00482",
    verificationRef: "VRF-20260701-302118-00482",
    storageKey: "epolicy/retail/property/2026/07/3021182002600482-310-000.pdf",
    hash: "f3ddf48bde60a6f9cb3853a415a244ceba436cf817ac16efea21ce76c031a91b",
    deliveryChannel: "Email / aplikasi",
    approvalId: "APR-PRP-2026-002",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-411227-00891",
    policyNumber: "411.227.300.26.00891/220/000",
    product: "Jasindo Oto Plus",
    policyHolder: "Maya Kartika",
    branch: "Kantor Cabang Bandung",
    period: "18 Mei 2026 - 18 Mei 2027",
    expiresAt: "18 Mei 2027",
    issuedAt: "18 Mei 2026, 15.34 WIB",
    deliveredAt: "18 Mei 2026, 15.36.05 WIB",
    documentId: "DOC-411227-00891",
    verificationRef: "VRF-20260518-411227-00891",
    storageKey: "epolicy/retail/motor/2026/05/4112273002600891-220-000.pdf",
    hash: "aa31c3c365671f5c5e471d84e0b65212c8445236d8424f1fd2b6b587bf093787",
    deliveryChannel: "WhatsApp / aplikasi",
    approvalId: "APR-MTR-2026-003",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-411227-00903",
    policyNumber: "411.227.300.26.00903/220/000",
    product: "Jasindo Oto Plus",
    policyHolder: "Budi Santoso",
    branch: "Kantor Cabang Surabaya",
    period: "28 Juni 2026 - 28 Juni 2027",
    expiresAt: "28 Juni 2027",
    ePolicyStatus: "Perlu Tindakan",
    qrStatus: "QR Tidak Aktif",
    deliveryStatus: "Menunggu Kirim Ulang",
    issuedAt: "28 Juni 2026, 16.42 WIB",
    deliveredAt: "Belum terkirim",
    documentId: "DOC-411227-00903",
    verificationRef: "VRF-20260628-411227-00903",
    storageKey: "epolicy/retail/motor/2026/06/4112273002600903-220-000.pdf",
    hash: "b570867e20be46e716213aacf01fb78b03b9810cf854a510ba2fca83c64ca332",
    deliveryChannel: "Email / WhatsApp",
    approvalId: "APR-MTR-2026-003",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-204794-00126",
    policyNumber: "204.794.100.26.00126/555/000",
    product: "Jasindo Travel Insurance",
    policyHolder: "Dewi Lestari",
    period: "14 Juli 2026 - 14 Juli 2027",
    expiresAt: "14 Juli 2027",
    issuedAt: "14 Juli 2026, 08.42 WIB",
    deliveredAt: "14 Juli 2026, 08.43.18 WIB",
    documentId: "DOC-204794-00126",
    verificationRef: "VRF-20260714-204794-00126",
    storageKey: "epolicy/retail/travel/2026/07/2047941002600126-555-000.pdf",
    hash: "31192f37f18bf1a15be711f767d26e50e2dbce87fb73893bf512cb4419d9c8a4",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-204794-00842",
    policyNumber: "204.794.100.25.00842/555/000",
    product: "Jasindo Travel Insurance",
    policyHolder: "Fajar Nugroho",
    period: "10 Juli 2025 - 10 Juli 2026",
    expiresAt: "10 Juli 2026",
    ePolicyStatus: "Kedaluwarsa",
    qrStatus: "QR Kedaluwarsa",
    approvalId: "APR-TRV-2025-009",
    issuedAt: "10 Juli 2025, 13.20 WIB",
    deliveredAt: "10 Juli 2025, 13.21.04 WIB",
    documentId: "DOC-204794-00842",
    verificationRef: "VRF-20250710-204794-00842",
    storageKey: "epolicy/retail/travel/2025/07/2047941002500842-555-000.pdf",
    hash: "33b405c64f74d6f3152ad1a02c27ce69bc18f28c7eb1689e367c98ad41a19ac3",
    signerName: "Siti Rahmawati",
    mandateNumber: "MDT-RET-2025-0009",
    mandateDate: "02 Januari 2025",
    mandatePeriod: "02 Januari 2025 - 31 Desember 2025",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-302118-00511",
    policyNumber: "302.118.200.26.00511/310/000",
    product: "Jasindo Property",
    policyHolder: "CV Bumi Sejahtera",
    branch: "Kantor Cabang Semarang",
    period: "07 Juli 2026 - 07 Juli 2027",
    expiresAt: "07 Juli 2027",
    ePolicyStatus: "Dicabut",
    signatureStatus: "Dicabut",
    qrStatus: "QR Tidak Aktif",
    deliveryStatus: "Dokumen Ditarik",
    approvalId: "APR-PRP-2026-002",
    issuedAt: "07 Juli 2026, 10.12 WIB",
    deliveredAt: "07 Juli 2026, 10.13.27 WIB",
    documentId: "DOC-302118-00511",
    verificationRef: "VRF-20260707-302118-00511",
    storageKey: "epolicy/retail/property/2026/07/3021182002600511-310-000.pdf",
    hash: "1d432c25740581bc84c3996443c58470db53b6ecab545af38140be4411b5ad12",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-411227-00944",
    policyNumber: "411.227.300.26.00944/220/000",
    product: "Jasindo Oto Plus",
    policyHolder: "Nadia Permatasari",
    branch: "Kantor Cabang Medan",
    period: "16 Juli 2026 - 16 Juli 2027",
    expiresAt: "16 Juli 2027",
    ePolicyStatus: "Perlu Tindakan",
    signatureStatus: "Menunggu Tanda Tangan",
    qrStatus: "QR Tidak Aktif",
    deliveryStatus: "Belum Dikirim",
    issuedAt: "Belum diterbitkan",
    deliveredAt: "Belum terkirim",
    documentId: "DOC-411227-00944",
    verificationRef: "Menunggu penerbitan",
    storageKey: "Menunggu PDF final",
    hash: "Belum tersedia",
    approvalId: "APR-MTR-2026-003",
  },
  {
    ...DEMO_E_POLICY,
    id: "EPOL-302118-00528",
    policyNumber: "302.118.200.26.00528/310/000",
    product: "Jasindo Property",
    policyHolder: "PT Aruna Niaga",
    branch: "Kantor Cabang Makassar",
    period: "17 Juli 2026 - 17 Juli 2027",
    expiresAt: "17 Juli 2027",
    ePolicyStatus: "Perlu Tindakan",
    signatureStatus: "Gagal Ditandatangani",
    qrStatus: "QR Tidak Aktif",
    deliveryStatus: "Belum Dikirim",
    issuedAt: "17 Juli 2026, 07.54 WIB",
    deliveredAt: "Belum terkirim",
    documentId: "DOC-302118-00528",
    verificationRef: "Menunggu penerbitan ulang",
    storageKey: "epolicy/failed/property/2026/07/3021182002600528-310-000.pdf",
    hash: "97d49bc5db3cc2d54320cac1f85fe1245111cc0b97b54b7d419a6cb517098a80",
    approvalId: "APR-PRP-2026-002",
  },
];

const APPROVAL_ROWS = [
  {
    id: "APR-TRV-2026-001",
    product: "Jasindo Travel Insurance",
    specimen: "Travel Retail v1.0",
    mandateNumber: "MDT-RET-2026-0007",
    approvedBy: CURRENT_USER_NAME,
    approvedAt: "03 Juni 2026, 10.15 WIB",
    period: "01 Juni 2026 - 31 Desember 2026",
    status: "Aktif",
    issuedCount: 3,
    templateHash: "c5bfcf86277eeaa606336e769233b53b2acc749b900820959b3c3e41a650d9f1",
    scope: "Penerbitan otomatis polis Travel Retail sesuai spesimen v1.0",
  },
  {
    id: "APR-PRP-2026-002",
    product: "Jasindo Property",
    specimen: "Property Retail v2.1",
    mandateNumber: "MDT-RET-2026-0011",
    approvedBy: CURRENT_USER_NAME,
    approvedAt: "20 Juni 2026, 13.40 WIB",
    period: "20 Juni 2026 - 31 Desember 2026",
    status: "Aktif",
    issuedCount: 3,
    templateHash: "93bd45b72c87dac112f239a78d02c0f4934ddaa7b2ec18275d0eabb1b601ec24",
    scope: "Penerbitan otomatis polis Property Retail sesuai spesimen v2.1",
  },
  {
    id: "APR-MTR-2026-003",
    product: "Jasindo Oto Plus",
    specimen: "Motor Retail v1.4",
    mandateNumber: "MDT-RET-2026-0013",
    approvedBy: CURRENT_USER_NAME,
    approvedAt: "01 Mei 2026, 09.05 WIB",
    period: "01 Mei 2026 - 31 Juli 2026",
    status: "Aktif",
    issuedCount: 3,
    templateHash: "8537d675ebd983f36e91bca834cb98b196c5c81277f4ac2953603cccdfceae71",
    scope: "Penerbitan otomatis polis kendaraan sesuai spesimen Motor Retail v1.4",
  },
  {
    id: "APR-TRV-2025-009",
    product: "Jasindo Travel Insurance",
    specimen: "Travel Retail v0.9",
    mandateNumber: "MDT-RET-2025-0009",
    approvedBy: "Siti Rahmawati",
    approvedAt: "02 Januari 2025, 09.30 WIB",
    period: "02 Januari 2025 - 31 Desember 2025",
    status: "Kedaluwarsa",
    issuedCount: 1,
    templateHash: "72d0b390cbe427f355ec6040520c077524155ea2a9d9f56931fd415f17a9f62a",
    scope: "Penerbitan otomatis polis Travel Retail sesuai spesimen v0.9",
  },
];

const STATUS_FILTERS = [
  { key: "all", label: "Semua (10)" },
  { key: "valid", label: "Valid (5)" },
  { key: "action", label: "Perlu Tindakan (3)" },
  { key: "expired", label: "Kedaluwarsa (1)" },
  { key: "revoked", label: "Dicabut (1)" },
];

const APPROVAL_STATUS_FILTERS = [
  { key: "all", label: "Semua (4)" },
  { key: "mine", label: "Persetujuan Saya (3)" },
  { key: "active", label: "Aktif (3)" },
  { key: "expired", label: "Kedaluwarsa (1)" },
];

const CATEGORY_FILTERS = [
  { key: "Semua", label: "Semua", icon: FileText },
  { key: "Travel", label: "Travel", icon: ShieldCheck },
  { key: "Properti", label: "Properti", icon: FileCheck2 },
  { key: "Kendaraan", label: "Kendaraan", icon: KeyRound },
];

function shortHash(value) {
  const source = String(value || "");
  if (source.length <= 18) return source || "-";
  return `${source.slice(0, 8)}...${source.slice(-8)}`;
}

function ePolicyStatusGroup(row) {
  if (row.ePolicyStatus === "Valid" && row.qrStatus === "QR Aktif") return "valid";
  if (row.ePolicyStatus === "Kedaluwarsa") return "expired";
  if (row.ePolicyStatus === "Dicabut") return "revoked";
  return "action";
}

function policyStatusTone(status) {
  if (status === "Valid") return "success";
  if (status === "Dicabut") return "danger";
  if (status === "Kedaluwarsa") return "muted";
  return "warning";
}

function signatureStatusTone(status) {
  if (status === "Ditandatangani") return "success";
  if (status === "Dicabut" || status === "Gagal Ditandatangani") return "danger";
  return "warning";
}

function approvalStatusTone(status) {
  return status === "Aktif" ? "success" : "muted";
}

function ePolicyCategory(row) {
  const text = `${row.product} ${row.policyNumber}`.toLowerCase();
  if (text.includes("travel")) return "Travel";
  if (text.includes("property") || text.includes("kebakaran")) return "Properti";
  if (text.includes("motor") || text.includes("mobil") || text.includes("oto")) return "Kendaraan";
  return "Semua";
}

function EPolicyActionMenu({ row, onViewDetail }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const closeWhenOutside = (event) => {
      if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeMenu = () => setOpen(false);

    document.addEventListener("mousedown", closeWhenOutside);
    document.addEventListener("touchstart", closeWhenOutside);
    window.addEventListener("resize", closeMenu);
    return () => {
      document.removeEventListener("mousedown", closeWhenOutside);
      document.removeEventListener("touchstart", closeWhenOutside);
      window.removeEventListener("resize", closeMenu);
    };
  }, [open]);

  const toggleMenu = () => {
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const menuHeight = 60;
      const opensUpward = rect.bottom + menuHeight + 8 > window.innerHeight;
      setPosition({
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
        top: opensUpward ? rect.top - menuHeight - 8 : rect.bottom + 8,
      });
    }
    setOpen((current) => !current);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-3 text-[12px] font-medium text-[#004B78] shadow-sm transition hover:bg-[#F8FAFC]"
      >
        Kelola
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open ? createPortal(
        <div
          ref={menuRef}
          role="menu"
          style={{ left: position.left, top: position.top }}
          className="fixed z-[80] w-48 rounded-xl border border-[#D9E1EA] bg-white p-2 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onViewDetail(row);
            }}
            className="flex h-11 w-full items-center gap-2 rounded-lg border border-[#CFE3F5] bg-[#F7FBFF] px-3 text-left text-[12px] font-medium text-[#004B78] transition-colors hover:bg-[#EEF5FA]"
          >
            <Eye className="h-4 w-4" />
            Lihat Detail
          </button>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

function DetailField({ label, value, mono = false, className = "" }) {
  return (
    <div className={cls("min-w-0", className)}>
      <dt className="text-[10px] font-semibold uppercase text-[#8FA3BA]">{label}</dt>
      <dd className={cls("mt-1 break-words text-[12px] leading-5 text-[#0C2454]", mono && "font-mono text-[11px]")}>{value || "-"}</dd>
    </div>
  );
}

function DetailSection({ title, icon, children, className = "" }) {
  const TitleIcon = icon;

  return (
    <section className={cls("min-w-0", className)}>
      <h3 className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-[#041E42]">
        <TitleIcon className="h-4 w-4 text-[#1B4F86]" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function DetailModal({ row, onClose }) {
  const [activeTab, setActiveTab] = useState("mandate-delivery");
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const titleId = useId();
  const tabPanelId = useId();

  useEffect(() => {
    if (!row) return undefined;

    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !modalRef.current) return;

      const focusable = [...modalRef.current.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [onClose, row]);

  if (!row) return null;

  const tabs = [
    { key: "mandate-delivery", label: "Mandat & Delivery", icon: ClipboardCheck },
    { key: "technical", label: "Detail Teknis", icon: KeyRound },
    { key: "audit", label: "Riwayat Audit", icon: History },
  ];
  const activeTabId = `${tabPanelId}-${activeTab}-tab`;

  const handleTabKeyDown = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;

    const tabButtons = [...event.currentTarget.querySelectorAll('[role="tab"]')];
    const currentIndex = tabButtons.indexOf(document.activeElement);
    if (currentIndex < 0) return;

    event.preventDefault();
    let nextIndex = currentIndex;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabButtons.length - 1;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabButtons.length) % tabButtons.length;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabButtons.length;
    tabButtons[nextIndex].focus();
    tabButtons[nextIndex].click();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[920px] flex-col overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E3EAF2] px-4 py-3">
          <div className="min-w-0">
            <h2 id={titleId} className="flex items-center gap-2 text-[14px] font-semibold leading-5 text-[#0C2454]">
              <ShieldCheck className="h-4 w-4 text-[#1B4F86]" />
              Detail Penerbitan Polis
            </h2>
            <div className="mt-1 truncate text-[12px] leading-5 text-[#5F7A99]">{row.policyNumber} - {row.product}</div>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Tutup detail polis" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] transition-colors hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1B4F86]/30">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <section className="border-b border-[#E3EAF2] px-4 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={policyStatusTone(row.ePolicyStatus)}>{row.ePolicyStatus}</StatusPill>
              <StatusPill tone={signatureStatusTone(row.signatureStatus)}>{row.signatureStatus}</StatusPill>
              <StatusPill tone={row.qrStatus === "QR Aktif" ? "info" : "danger"}>{row.qrStatus}</StatusPill>
              <StatusPill tone="muted">{row.mandateStatus}</StatusPill>
            </div>
            <dl className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
              <DetailField label="Pemegang polis" value={row.policyHolder} />
              <DetailField label="Produk" value={row.product} />
              <DetailField label="Periode polis" value={row.period} />
              <DetailField label="Berakhir pada" value={row.expiresAt} />
            </dl>
          </section>

          <div className="border-b border-[#E3EAF2] bg-[#FBFCFE] px-4 pt-3">
            <div role="tablist" aria-label="Bagian detail polis" onKeyDown={handleTabKeyDown} className="flex gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    id={`${tabPanelId}-${tab.key}-tab`}
                    aria-selected={active}
                    aria-controls={tabPanelId}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setActiveTab(tab.key)}
                    className={cls(
                      "inline-flex h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-[12px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1B4F86]/25",
                      active ? "border-[#004B78] text-[#004B78]" : "border-transparent text-[#5F7A99] hover:text-[#0C2454]",
                    )}
                  >
                    <TabIcon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div id={tabPanelId} role="tabpanel" aria-labelledby={activeTabId} className="p-4">
            {activeTab === "mandate-delivery" ? (
              <div className="grid gap-6 lg:grid-cols-2 lg:divide-x lg:divide-[#E3EAF2]">
                <DetailSection title="Mandat penandatangan" icon={ClipboardCheck}>
                  <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <DetailField label="Nomor mandat" value={row.mandateNumber} />
                    <DetailField label="ID approval" value={row.approvalId} mono />
                    <DetailField label="Tanggal mandat" value={row.mandateDate} />
                    <DetailField label="Masa berlaku" value={row.mandatePeriod} />
                    <DetailField label="Penandatangan" value={row.signerName} />
                    <DetailField label="Jabatan" value={row.signerTitle} className="sm:col-span-2" />
                  </dl>
                </DetailSection>
                <DetailSection title="Bukti delivery" icon={Send} className="lg:pl-6">
                  <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <DetailField label="Kanal" value={row.deliveryChannel} />
                    <DetailField label="Status" value={row.deliveryStatus} />
                    <DetailField label="Waktu kirim" value={row.deliveredAt} />
                    <DetailField label="Tujuan" value={row.deliveryTarget} />
                  </dl>
                </DetailSection>
              </div>
            ) : null}

            {activeTab === "technical" ? (
              <DetailSection title="Identitas dan integritas dokumen" icon={FileText}>
                <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  <DetailField label="ID dokumen" value={row.documentId} />
                  <DetailField label="Referensi verifikasi" value={row.verificationRef} />
                  <DetailField label="SHA-256 ringkas" value={shortHash(row.hash)} mono />
                  <DetailField label="SHA-256 lengkap" value={row.hash} mono />
                  <DetailField label="Storage key" value={row.storageKey} mono className="sm:col-span-2" />
                </dl>
              </DetailSection>
            ) : null}

            {activeTab === "audit" ? (
              <DetailSection title="Audit penerbitan" icon={History}>
                <div className="overflow-auto rounded-lg border border-[#D9E1EA]">
                  <table className="w-full min-w-[780px] text-left text-[12px]">
                    <thead className="bg-[#EEF5FA] text-[#004B78]">
                      <tr>
                        <th className="px-3 py-3 font-medium">Waktu</th>
                        <th className="px-3 py-3 font-medium">Aktor</th>
                        <th className="px-3 py-3 font-medium">Aktivitas</th>
                        <th className="px-3 py-3 font-medium">Hasil</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EDF4] text-[#304B68]">
                      {row.auditEvents.map(([time, actor, action, result]) => (
                        <tr key={`${time}-${action}`} className="hover:bg-[#F8FAFC]">
                          <td className="px-3 py-3">{time}</td>
                          <td className="px-3 py-3 font-mono text-[11px] text-[#004B78]">{actor}</td>
                          <td className="px-3 py-3 font-semibold text-[#041E42]">{action}</td>
                          <td className="px-3 py-3">{result}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </DetailSection>
            ) : null}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <a href={PUBLIC_VERIFY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#CFE3F5] bg-white px-4 text-[12px] font-medium text-[#1B4F86] hover:bg-[#F7FBFF]">
            <ExternalLink className="h-4 w-4" />
            Halaman Publik
          </a>
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] transition-colors hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

function ApprovalDetailModal({ row, onClose }) {
  const closeButtonRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!row) return undefined;
    closeButtonRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose, row]);

  if (!row) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/35 p-3 md:place-items-center">
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[720px] flex-col overflow-hidden rounded-xl border border-[#D9E1EA] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E3EAF2] px-4 py-3">
          <div className="min-w-0">
            <h2 id={titleId} className="flex items-center gap-2 text-[14px] font-semibold text-[#0C2454]">
              <ClipboardCheck className="h-4 w-4 text-[#1B4F86]" />
              Detail Approval
            </h2>
            <div className="mt-1 text-[12px] text-[#5F7A99]">{row.id} - {row.product}</div>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Tutup detail approval" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] text-[#304B68] hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1B4F86]/30">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={approvalStatusTone(row.status)}>{row.status}</StatusPill>
            {row.approvedBy === CURRENT_USER_NAME ? <StatusPill tone="info">Persetujuan Saya</StatusPill> : null}
            <StatusPill tone="muted">{row.issuedCount} polis terbit</StatusPill>
          </div>
          <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DetailField label="Spesimen" value={row.specimen} />
            <DetailField label="Nomor mandat" value={row.mandateNumber} />
            <DetailField label="Disetujui oleh" value={row.approvedBy} />
            <DetailField label="Waktu approval" value={row.approvedAt} />
            <DetailField label="Masa berlaku" value={row.period} className="sm:col-span-2" />
            <DetailField label="Ruang lingkup" value={row.scope} className="sm:col-span-2" />
            <DetailField label="Hash spesimen" value={row.templateHash} mono className="sm:col-span-2" />
          </dl>
        </div>

        <div className="flex justify-end border-t border-[#E3EAF2] bg-[#FBFCFE] px-4 py-3">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-[#D9E1EA] bg-white px-4 text-[12px] font-medium text-[#304B68] hover:bg-[#F8FAFC]">Tutup</button>
        </div>
      </div>
    </div>
  );
}

export default function EPolicyEvidenceView() {
  const [activeList, setActiveList] = useState("policies");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [selectedRow, setSelectedRow] = useState(null);
  const [selectedApproval, setSelectedApproval] = useState(null);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return E_POLICY_ROWS.filter((row) => {
      const statusMatch = statusFilter === "all" || ePolicyStatusGroup(row) === statusFilter;
      const categoryMatch = categoryFilter === "Semua" || ePolicyCategory(row) === categoryFilter;
      const searchMatch = !keyword || [row.policyNumber, row.product, row.policyHolder, row.documentId, row.verificationRef, row.branch]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return statusMatch && categoryMatch && searchMatch;
    });
  }, [categoryFilter, search, statusFilter]);

  const filteredApprovals = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return APPROVAL_ROWS.filter((row) => {
      const statusMatch = statusFilter === "all"
        || (statusFilter === "mine" && row.approvedBy === CURRENT_USER_NAME)
        || (statusFilter === "active" && row.status === "Aktif")
        || (statusFilter === "expired" && row.status === "Kedaluwarsa");
      const categoryMatch = categoryFilter === "Semua" || ePolicyCategory(row) === categoryFilter;
      const searchMatch = !keyword || [row.id, row.product, row.specimen, row.mandateNumber, row.approvedBy]
        .some((value) => String(value).toLowerCase().includes(keyword));
      return statusMatch && categoryMatch && searchMatch;
    });
  }, [categoryFilter, search, statusFilter]);

  const changeList = (nextList) => {
    setActiveList(nextList);
    setStatusFilter("all");
    setCategoryFilter("Semua");
    setSearch("");
  };

  return (
    <div className="space-y-3">
      <InternalListPageIntro
        title="Otorisasi Polis"
        description="Approval penerbitan dan polis elektronik yang diterbitkan berdasarkan mandat internal."
      />

      <div role="tablist" aria-label="Daftar otorisasi polis" className="inline-flex h-11 rounded-lg border border-[#D9E1EA] bg-white p-1 shadow-sm">
        {[
          { key: "policies", label: `Penerbitan Polis (${E_POLICY_ROWS.length})`, icon: FileText },
          { key: "approvals", label: `Daftar Approval (${APPROVAL_ROWS.length})`, icon: ClipboardCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeList === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => changeList(item.key)}
              className={cls(
                "inline-flex h-9 items-center gap-2 rounded-md px-3 text-[12px] font-medium transition-colors",
                active ? "bg-[#004B78] text-white" : "text-[#5F7A99] hover:bg-[#EEF5FA] hover:text-[#004B78]",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      <ListFilterPanel
        statusFilters={activeList === "policies" ? STATUS_FILTERS : APPROVAL_STATUS_FILTERS}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        categories={CATEGORY_FILTERS}
        activeCategory={categoryFilter}
        onCategoryChange={setCategoryFilter}
        search={search}
        onSearchChange={setSearch}
        searchLabel={activeList === "policies" ? "Cari penerbitan polis" : "Cari approval"}
        searchPlaceholder={activeList === "policies" ? "Cari nomor polis, produk, pemegang polis" : "Cari ID approval, produk, spesimen, atau mandat"}
      />

      {activeList === "policies" ? (
        <InternalTableShell footer={`Menampilkan ${filteredRows.length} dari ${E_POLICY_ROWS.length} data penerbitan polis`}>
          <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1140px] table-fixed font-normal")}>
            <colgroup>
              <col className="w-[215px]" />
              <col className="w-[250px]" />
              <col className="w-[170px]" />
              <col className="w-[185px]" />
              <col className="w-[135px]" />
              <col className="w-[140px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
              <tr>
                {["Nomor Polis", "Produk / Pemegang Polis", "Approval", "Tanda Tangan", "Status Polis", "Berakhir Pada", "Aksi"].map((label) => (
                  <th key={label} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
              {filteredRows.map((row) => (
                <tr key={row.id} className={INTERNAL_LIST_TABLE_STYLES.row}>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "text-[#041E42]")}>{row.policyNumber}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <div className={INTERNAL_LIST_TABLE_STYLES.secondaryText}>{row.product}</div>
                    <div className="mt-1 truncate text-[11px] text-[#5F7A99]">{row.policyHolder}</div>
                  </td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "font-mono text-[11px] text-[#1B4F86]")}>{row.approvalId}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill tone={signatureStatusTone(row.signatureStatus)}>{row.signatureStatus}</StatusPill></td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill tone={policyStatusTone(row.ePolicyStatus)}>{row.ePolicyStatus}</StatusPill></td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.expiresAt}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><EPolicyActionMenu row={row} onViewDetail={setSelectedRow} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRows.length ? null : <div className="px-5 py-10 text-center text-[13px] font-semibold text-[#65759B]">Tidak ada polis yang sesuai filter.</div>}
        </InternalTableShell>
      ) : (
        <InternalTableShell footer={`Menampilkan ${filteredApprovals.length} dari ${APPROVAL_ROWS.length} approval`}>
          <table className={cls(INTERNAL_LIST_TABLE_STYLES.table, "min-w-[1180px] table-fixed font-normal")}>
            <colgroup>
              <col className="w-[180px]" />
              <col className="w-[260px]" />
              <col className="w-[190px]" />
              <col className="w-[190px]" />
              <col className="w-[210px]" />
              <col className="w-[100px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead className={cls(INTERNAL_LIST_TABLE_STYLES.head, "font-normal")}>
              <tr>
                {["ID Approval", "Produk / Spesimen", "Nomor Mandat", "Disetujui Oleh", "Masa Berlaku", "Status", "Aksi"].map((label) => (
                  <th key={label} className={cls(INTERNAL_LIST_TABLE_STYLES.headCell, "!font-normal")}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className={INTERNAL_LIST_TABLE_STYLES.body}>
              {filteredApprovals.map((row) => (
                <tr key={row.id} className={INTERNAL_LIST_TABLE_STYLES.row}>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, "font-mono text-[11px] text-[#1B4F86]")}>{row.id}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <div className={INTERNAL_LIST_TABLE_STYLES.secondaryText}>{row.product}</div>
                    <div className="mt-1 text-[11px] text-[#5F7A99]">{row.specimen}</div>
                  </td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.mandateNumber}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}>
                    <div className={INTERNAL_LIST_TABLE_STYLES.secondaryText}>{row.approvedBy}</div>
                    {row.approvedBy === CURRENT_USER_NAME ? <div className="mt-1 text-[11px] font-semibold text-[#1B4F86]">Akun Saya</div> : null}
                  </td>
                  <td className={cls(INTERNAL_LIST_TABLE_STYLES.cell, INTERNAL_LIST_TABLE_STYLES.secondaryText)}>{row.period}</td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><StatusPill tone={approvalStatusTone(row.status)}>{row.status}</StatusPill></td>
                  <td className={INTERNAL_LIST_TABLE_STYLES.cell}><EPolicyActionMenu row={row} onViewDetail={setSelectedApproval} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredApprovals.length ? null : <div className="px-5 py-10 text-center text-[13px] font-semibold text-[#65759B]">Tidak ada approval yang sesuai filter.</div>}
        </InternalTableShell>
      )}

      <DetailModal key={selectedRow?.id || "closed"} row={selectedRow} onClose={() => setSelectedRow(null)} />
      <ApprovalDetailModal key={selectedApproval?.id || "approval-closed"} row={selectedApproval} onClose={() => setSelectedApproval(null)} />
    </div>
  );
}
