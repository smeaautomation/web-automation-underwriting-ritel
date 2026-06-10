import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, Car, CheckCircle2, Clock3, Copy, Download, FileText, Grid2X2, History, Home, Mail, MessageCircle, Plus, QrCode, Search, Send, ShoppingCart, User, X } from "lucide-react";

import { PRODUCTS, productBaseUrl } from "../menuData.js";
import { PageIntro, ProductCategoryIcon, WorkPanel } from "../menuShared.jsx";
import { cls } from "../menuUtils.js";

const STAFF_TRACKING_TOKEN = "46xs3";
const QR_LOGO_SRC = "/production-assets/Jasindo_Positive-2.adb9525c.png";

const OFFER_STATS = [
  { icon: Send, label: "Penawaran Hari Ini", value: "24", note: "4 menunggu respons nasabah" },
  { icon: MessageCircle, label: "Dikirim via WhatsApp", value: "18", note: "Channel paling aktif" },
  { icon: QrCode, label: "QR Dibuat", value: "9", note: "Dipakai untuk assisted selling" },
  { icon: CheckCircle2, label: "Konversi", value: "10", note: "Berlanjut ke transaksi polis" },
];

const OFFER_HISTORY = [
  { customer: "Andi Wijaya", product: "Life Guard", channel: "WhatsApp", sentAt: "29/05/2026 10:42", status: "Menunggu Respons", owner: "Taqwim", followUp: "1 hari lagi" },
  { customer: "Dewi Lestari", product: "Travel Safe", channel: "Link", sentAt: "29/05/2026 09:18", status: "Lanjut Pembayaran", owner: "Taqwim", followUp: "Hari ini" },
  { customer: "SDN 01 Menteng", product: "Edu Protect", channel: "QR", sentAt: "28/05/2026 16:05", status: "Data Dilengkapi", owner: "Resdy", followUp: "Selesai" },
  { customer: "PT Sinar Pertiwi", product: "Property All Risk", channel: "Email", sentAt: "28/05/2026 13:32", status: "Butuh Review", owner: "Raka", followUp: "Besok" },
];

const PRODUCT_NOTES = {
  "Life Guard": { sent: 7, conversion: "42%", segment: "Personal accident", next: "Follow up benefit meninggal dunia" },
  "Edu Protect": { sent: 5, conversion: "36%", segment: "Sekolah / institusi", next: "Pastikan pilihan paket di master data" },
  "Trip Guard": { sent: 4, conversion: "28%", segment: "Perjalanan domestik", next: "Highlight durasi perjalanan" },
  "Travel Safe": { sent: 3, conversion: "34%", segment: "Perjalanan internasional", next: "Cek negara tujuan dan periode" },
  "Asuransi Kebakaran": { sent: 2, conversion: "22%", segment: "Properti retail", next: "Minta data lokasi risiko" },
  "Property All Risk": { sent: 1, conversion: "18%", segment: "Commercial property", next: "Siapkan review okupasi" },
  "Asuransi Sepeda Motor - Total Loss": { sent: 1, conversion: "25%", segment: "Kendaraan roda dua", next: "Cek foto kendaraan" },
  "Asuransi Mobil - Total Loss": { sent: 1, conversion: "31%", segment: "Kendaraan pribadi", next: "Validasi tahun kendaraan" },
  "Asuransi Mobil - Komprehensif": { sent: 0, conversion: "0%", segment: "Kendaraan pribadi", next: "Mulai dari simulasi premi" },
};

function productSlug(product) {
  return product.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function productTrackingUrl(product) {
  return `${productBaseUrl(product)}/${STAFF_TRACKING_TOKEN}`;
}

function qrImageUrl(productUrl) {
  return `https://quickchart.io/qr?text=${encodeURIComponent(productUrl)}&size=640&margin=2&format=png&ecLevel=H`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function drawRoundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

async function createStyledQrBlob(productUrl) {
  const response = await fetch(qrImageUrl(productUrl));
  const qrObjectUrl = URL.createObjectURL(await response.blob());

  try {
    const [qrImage, logoImage] = await Promise.all([loadImage(qrObjectUrl), loadImage(QR_LOGO_SRC)]);
    const size = 720;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = size;
    canvas.height = size;

    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#FFFFFF";
    drawRoundRect(ctx, 20, 20, 680, 680, 34);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(qrImage, 78, 78, 564, 564);

    const gradient = ctx.createLinearGradient(48, 48, 672, 48);
    gradient.addColorStop(0, "#0072CE");
    gradient.addColorStop(1, "#F39200");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    drawRoundRect(ctx, 48, 48, 624, 624, 22);
    ctx.stroke();

    const logoBadgeSize = 148;
    const logoBadgeX = (size - logoBadgeSize) / 2;
    const logoBadgeY = (size - logoBadgeSize) / 2;
    ctx.fillStyle = "#FFFFFF";
    drawRoundRect(ctx, logoBadgeX, logoBadgeY, logoBadgeSize, logoBadgeSize, 20);
    ctx.fill();
    ctx.drawImage(logoImage, 0, 0, 308, 370, 310, 310, 92, 108);
    ctx.drawImage(logoImage, 306, 0, 54, 58, 398, 300, 20, 22);

    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("QR export failed"))), "image/png");
    });
  } finally {
    URL.revokeObjectURL(qrObjectUrl);
  }
}

function buildWhatsappText(product, linkProduk) {
  const namaStaff = "Taqwim";

  return `Halo Bapak/Ibu,

Saya ${namaStaff} dari Asuransi Jasindo.

Berikut tautan produk ${product.title}:

${linkProduk}

Bapak/Ibu dapat membuka tautan tersebut untuk melihat informasi produk dan melakukan simulasi premi secara mandiri.

Apabila membutuhkan bantuan, silakan hubungi saya kembali melalui WhatsApp ini.

Terima kasih.
${namaStaff}
Asuransi Jasindo`;
}

function WhatsAppLogo({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="currentColor">
      <path d="M16.02 3.2c-7.03 0-12.75 5.7-12.75 12.72 0 2.25.59 4.45 1.72 6.38L3.16 29l6.85-1.8a12.7 12.7 0 0 0 6 1.52h.01c7.03 0 12.75-5.7 12.75-12.73S23.05 3.2 16.02 3.2Zm0 23.36h-.01c-1.9 0-3.76-.51-5.39-1.47l-.39-.23-4.06 1.07 1.08-3.96-.26-.41a10.56 10.56 0 0 1-1.62-5.64c0-5.84 4.77-10.59 10.65-10.59 2.84 0 5.52 1.1 7.53 3.1a10.51 10.51 0 0 1 3.12 7.5c0 5.83-4.78 10.58-10.65 10.58Zm5.83-7.92c-.32-.16-1.9-.93-2.19-1.04-.3-.11-.51-.16-.73.16-.21.32-.83 1.04-1.02 1.25-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.6-1.6a9.8 9.8 0 0 1-1.8-2.24c-.19-.32-.02-.49.14-.65.15-.14.32-.38.48-.57.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.57-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.1-1.12 2.67 0 1.58 1.15 3.1 1.31 3.31.16.21 2.27 3.46 5.5 4.85.77.33 1.37.53 1.84.68.77.24 1.47.21 2.02.13.62-.09 1.9-.77 2.17-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
    </svg>
  );
}

function statusClass(status) {
  if (status === "Lanjut Pembayaran" || status === "Data Dilengkapi") return "border-emerald-100 bg-emerald-50 text-emerald-700";
  if (status === "Butuh Review") return "border-amber-100 bg-amber-50 text-amber-700";
  return "border-blue-100 bg-blue-50 text-[#005BAC]";
}

function StatCard({ icon, label, value, note }) {
  const Visual = icon;
  return (
    <div className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-[#005BAC]">
          <Visual className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">{label}</div>
          <div className="mt-0.5 text-[22px] font-black leading-none text-[#041E42]">{value}</div>
        </div>
      </div>
      <div className="mt-3 text-[11px] font-semibold text-[#5F7A99]">{note}</div>
    </div>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <label className="space-y-1.5">
      <span className="text-[12px] font-black text-[#0C2454]">Cari Produk</span>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-[#D6E0EA] bg-white px-3 transition focus-within:border-[#005BAC] focus-within:ring-2 focus-within:ring-blue-100">
        <Search className="h-4 w-4 text-[#5F7A99]" strokeWidth={2.2} />
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Nama produk atau kategori..." className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold text-[#0C2454] outline-none placeholder:text-[#7E93AA]" />
      </div>
    </label>
  );
}

function OfferProductRow({ product, selected, onSelect }) {
  const [copyLabel, setCopyLabel] = useState("Salin Link");
  const [qrOpen, setQrOpen] = useState(false);
  const [qrPreviewUrl, setQrPreviewUrl] = useState("");
  const [qrPreviewLoading, setQrPreviewLoading] = useState(false);
  const productUrl = productBaseUrl(product);
  const trackedProductUrl = productTrackingUrl(product);
  const whatsappText = buildWhatsappText(product, trackedProductUrl);
  const note = PRODUCT_NOTES[product.title] || { sent: 0, conversion: "0%", segment: product.category, next: "Mulai dari simulasi premi" };
  const secondaryButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#D9E1EA] bg-white px-2 text-center text-[11px] font-bold leading-4 text-[#004B78] hover:bg-[#EEF5FA]";

  useEffect(() => {
    if (!qrOpen) return undefined;
    let active = true;
    let objectUrl = "";
    createStyledQrBlob(trackedProductUrl)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setQrPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setQrPreviewUrl(qrImageUrl(trackedProductUrl));
      })
      .finally(() => {
        if (active) setQrPreviewLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setQrPreviewUrl("");
    };
  }, [qrOpen, trackedProductUrl]);

  function openQrPreview() {
    setQrPreviewUrl("");
    setQrPreviewLoading(true);
    setQrOpen(true);
  }

  async function copyLink() {
    try {
      await navigator.clipboard?.writeText(trackedProductUrl);
      setCopyLabel("Tersalin");
    } catch {
      setCopyLabel("Gagal salin");
    }
    window.setTimeout(() => setCopyLabel("Salin Link"), 1400);
  }

  async function downloadQr() {
    const fileName = `qr-${productSlug(product)}.png`;
    try {
      const blob = await createStyledQrBlob(trackedProductUrl);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      const link = document.createElement("a");
      link.href = qrImageUrl(trackedProductUrl);
      link.download = fileName;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }

  return (
    <div className={cls("grid gap-3 rounded-xl border bg-white p-3 transition md:grid-cols-[150px_minmax(0,1fr)_340px] md:items-center", selected ? "border-[#005BAC] shadow-[0_12px_30px_rgba(0,91,172,0.12)]" : "border-[#D9E1EA] hover:border-[#004B78]/50 hover:bg-[#F8FAFC]")}>
      <button type="button" onClick={onSelect} className="block overflow-hidden rounded-lg text-left">
        <img src={product.image} alt={product.title} className="h-[120px] w-full object-cover md:h-[96px]" loading="lazy" decoding="async" />
      </button>
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF5FA] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#004B78]">
          <ProductCategoryIcon category={product.category} />
          {product.category}
        </div>
        <button type="button" onClick={onSelect} className="mt-2 block text-left text-[14px] font-black leading-5 text-[#041E42] transition hover:text-[#005BAC] md:text-[15px]">{product.title}</button>
        <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{product.desc}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="rounded-md border border-[#D9E1EA] bg-[#F8FAFC] px-2 py-1 text-[11px] font-bold text-[#304B68]">{note.sent} terkirim</span>
          <span className="rounded-md border border-emerald-100 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">Konversi {note.conversion}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={productUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center justify-center rounded-lg bg-[#F2A62A] px-2 text-center text-[11px] font-bold leading-4 text-white hover:bg-[#DF9620]">
          <Plus className="h-3.5 w-3.5" />
          Buat
        </a>
        <button type="button" onClick={copyLink} className={secondaryButtonClass}>
          <Copy className="h-3.5 w-3.5" />
          {copyLabel}
        </button>
        <a href={`https://web.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
          <WhatsAppLogo className="h-4 w-4" />
          WhatsApp
        </a>
        <button type="button" onClick={openQrPreview} className={secondaryButtonClass}>
          <QrCode className="h-3.5 w-3.5" />
          QR
        </button>
      </div>
      {qrOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-[#041E42]/40 p-3 md:place-items-center">
          <button type="button" aria-label="Tutup QR" onClick={() => setQrOpen(false)} className="absolute inset-0" />
          <div className="relative w-full max-w-[420px] rounded-xl border border-[#D9E1EA] bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-[#041E42]">QR {product.title}</div>
                <div className="mt-1 text-[12px] leading-5 text-[#5F7A99]">QR merepresentasikan URL produk dengan token tracking.</div>
              </div>
              <button type="button" onClick={() => setQrOpen(false)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F8FAFC]" aria-label="Tutup modal QR">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 rounded-xl border border-[#E7EDF4] bg-[#F8FAFC] p-4">
              {qrPreviewLoading ? (
                <div className="mx-auto grid h-64 w-64 place-items-center rounded-lg bg-white text-[12px] font-bold text-[#5F7A99] shadow-sm">Menyiapkan QR...</div>
              ) : (
                <img src={qrPreviewUrl || qrImageUrl(trackedProductUrl)} alt={`QR ${product.title}`} className="mx-auto h-64 w-64 rounded-lg bg-white object-contain shadow-sm" loading="lazy" decoding="async" />
              )}
              <div className="mt-3 truncate rounded-lg bg-white px-3 py-2 text-center text-[11px] font-semibold text-[#5F7A99]">{trackedProductUrl}</div>
            </div>
            <button type="button" onClick={downloadQr} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#F2A62A] px-4 text-[12px] font-bold text-white hover:bg-[#DF9620]">
              <Download className="h-4 w-4" />
              Unduh QR
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ProductInsightPanel({ product }) {
  const note = PRODUCT_NOTES[product.title] || { sent: 0, conversion: "0%", segment: product.category, next: "Mulai dari simulasi premi" };
  const trackedUrl = productTrackingUrl(product);
  return (
    <section className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
      <div className="flex items-start gap-3">
        <img src={product.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" loading="lazy" decoding="async" />
        <div className="min-w-0">
          <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#5F7A99]">Produk Terpilih</div>
          <h2 className="mt-1 text-[18px] font-black leading-6 text-[#041E42]">{product.title}</h2>
          <p className="mt-1 text-[12px] leading-5 text-[#5F7A99]">{note.segment}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Terkirim</div>
          <div className="mt-1 text-[20px] font-black text-[#041E42]">{note.sent}</div>
        </div>
        <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-3">
          <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Konversi</div>
          <div className="mt-1 text-[20px] font-black text-[#041E42]">{note.conversion}</div>
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3">
        <div className="text-[11px] font-black uppercase text-[#005BAC]">Catatan Follow Up</div>
        <div className="mt-1 text-[12px] font-semibold leading-5 text-[#0C2454]">{note.next}</div>
      </div>
      <div className="mt-4">
        <div className="text-[11px] font-bold uppercase text-[#5F7A99]">Tracking Link</div>
        <div className="mt-2 truncate rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] px-3 py-2 text-[11px] font-semibold text-[#304B68]">{trackedUrl}</div>
      </div>
    </section>
  );
}

function OfferHistoryTable({ rows }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#D9E1EA] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-[12px]">
          <thead className="bg-[#F7FAFD] text-[#0C2454]">
            <tr>
              {["Nasabah", "Produk", "Channel", "Waktu Kirim", "Status", "Owner", "Follow Up"].map((column) => <th key={column} className="px-4 py-3 font-black">{column}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E8F0]">
            {rows.map((row) => (
              <tr key={`${row.customer}-${row.product}`} className="text-[#0C2454] transition hover:bg-blue-50/40">
                <td className="whitespace-nowrap px-4 py-3 font-black">{row.customer}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.product}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.channel}</td>
                <td className="whitespace-nowrap px-4 py-3">{row.sentAt}</td>
                <td className="whitespace-nowrap px-4 py-3"><span className={cls("inline-flex rounded-md border px-2.5 py-1 text-[11px] font-black", statusClass(row.status))}>{row.status}</span></td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{row.owner}</td>
                <td className="whitespace-nowrap px-4 py-3 font-black text-[#005BAC]">{row.followUp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TemplatePanel({ product }) {
  const trackedUrl = productTrackingUrl(product);
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-lg border border-[#D9E1EA] bg-white p-4 shadow-[0_8px_20px_rgba(4,30,66,0.04)]">
        <div className="mb-3 flex items-center gap-2 text-[14px] font-black text-[#041E42]">
          <Mail className="h-4 w-4 text-[#005BAC]" strokeWidth={2.2} />
          Template Pesan
        </div>
        <div className="rounded-lg border border-[#D9E1EA] bg-[#FBFCFE] p-4 text-[13px] leading-6 text-[#304B68]">
          <p className="font-bold text-[#041E42]">Halo Bapak/Ibu,</p>
          <p className="mt-2">Saya Taqwim dari Asuransi Jasindo ingin membagikan informasi produk <strong>{product.title}</strong>. Bapak/Ibu dapat membuka tautan berikut untuk melihat informasi produk dan melakukan simulasi premi secara mandiri.</p>
          <p className="mt-2 font-bold text-[#005BAC]">{trackedUrl}</p>
          <p className="mt-2">Apabila membutuhkan bantuan pengisian data, silakan hubungi saya kembali melalui WhatsApp ini.</p>
        </div>
      </section>
      <ProductInsightPanel product={product} />
    </div>
  );
}

export default function OfferMenu() {
  const [activeTab, setActiveTab] = useState("catalog");
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [selectedProductTitle, setSelectedProductTitle] = useState("Edu Protect");
  const categories = [
    { label: "Semua", icon: Grid2X2 },
    { label: "Kecelakaan Diri", icon: User },
    { label: "Harta Benda", icon: Home },
    { label: "Kendaraan", icon: Car },
  ];
  const selectedProduct = PRODUCTS.find((product) => product.title === selectedProductTitle) || PRODUCTS[0];

  const filteredProducts = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      const categoryMatch = category === "Semua" || product.category === category;
      const searchMatch = !keyword || [product.title, product.category, product.desc].some((value) => String(value).toLowerCase().includes(keyword));
      return categoryMatch && searchMatch;
    });
  }, [category, query]);

  const tabs = [
    { key: "catalog", label: "Katalog Produk", icon: ShoppingCart },
    { key: "history", label: "Riwayat Terkirim", icon: History },
    { key: "template", label: "Template Share", icon: FileText },
  ];

  return (
    <div className="space-y-3">
      <PageIntro
        title="Penawaran"
        description="Buat link produk, bagikan penawaran ke calon nasabah, pantau riwayat terkirim, dan siapkan template komunikasi dari satu workspace."
        action={
          <a href={productBaseUrl(selectedProduct)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#F2A62A] px-4 text-[12px] font-black text-white transition hover:bg-[#DF9620]">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Buat Penawaran
          </a>
        }
      />

      <div className="grid gap-3 lg:grid-cols-4">
        {OFFER_STATS.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <WorkPanel>
        <div className="rounded-xl border border-[#D9E1EA] bg-white p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={cls("inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[12px] font-black transition", activeTab === tab.key ? "border-[#005BAC] bg-[#005BAC] text-white" : "border-[#D9E1EA] bg-white text-[#304B68] hover:bg-blue-50")}>
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            {activeTab === "catalog" ? <div className="lg:w-[360px]"><SearchBox value={query} onChange={setQuery} /></div> : null}
          </div>

          {activeTab === "catalog" ? (
            <div className="mt-4 grid gap-3 border-t border-[#E1E8F0] pt-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {categories.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button key={item.label} type="button" onClick={() => setCategory(item.label)} className={cls("inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold", category === item.label ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#5F7A99] hover:bg-[#F6F8FA]")}>
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-3">
                  {filteredProducts.map((product) => (
                    <OfferProductRow key={product.title} product={product} selected={selectedProduct.title === product.title} onSelect={() => setSelectedProductTitle(product.title)} />
                  ))}
                  {filteredProducts.length === 0 ? <div className="rounded-lg border border-[#D9E1EA] bg-white p-8 text-center text-[13px] font-bold text-[#5F7A99]">Tidak ada produk yang sesuai pencarian.</div> : null}
                </div>
              </div>
              <ProductInsightPanel product={selectedProduct} />
            </div>
          ) : null}

          {activeTab === "history" ? (
            <div className="mt-4 space-y-3 border-t border-[#E1E8F0] pt-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] font-semibold leading-5 text-[#5F7A99]">Pantau penawaran yang sudah dikirim dan prioritas follow up berikutnya.</p>
                <span className="w-fit rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-black text-[#005BAC]">{OFFER_HISTORY.length} penawaran</span>
              </div>
              <OfferHistoryTable rows={OFFER_HISTORY} />
            </div>
          ) : null}

          {activeTab === "template" ? (
            <div className="mt-4 border-t border-[#E1E8F0] pt-4">
              <TemplatePanel product={selectedProduct} />
            </div>
          ) : null}
        </div>
      </WorkPanel>
    </div>
  );
}
