import React from "react";
import { Building2, ClipboardList, CreditCard, ExternalLink, FilePlus2, HelpCircle, Headphones, Mail, MapPin, MessageSquareWarning, Phone, PhoneCall, Shield, Wrench } from "lucide-react";
import { DEFAULT_OFFICIAL_CONTACTS } from "../portalData.js";
import { WorkPanel, PageIntro, SmallActionCard } from "../components/portalComponents.jsx";

const CONTACT_ICONS = {
  phone: Phone,
  mail: Mail,
  headphones: Headphones,
  phoneCall: PhoneCall,
  mapPin: MapPin,
};

export function HelpView({ contacts, onNavigate }) {
  const primaryContact = contacts[0] || DEFAULT_OFFICIAL_CONTACTS[0];
  const helpTopics = [
    { title: "Saya butuh polis", helper: "Lihat detail, buka e-polis, unduh PDF, atau minta cetakan fisik.", icon: Shield, menu: "policies" },
    { title: "Saya ingin lapor klaim", helper: "Pantau klaim berjalan atau mulai pengajuan klaim dari polis terkait.", icon: FilePlus2, menu: "claims" },
    { title: "Pembayaran dan perpanjangan", helper: "Cek tagihan, invoice, metode bayar, dan transaksi yang perlu diselesaikan.", icon: CreditCard, menu: "cart" },
    { title: "Perubahan data", helper: "Kelola kontak, preferensi notifikasi, dan keamanan akun Anda.", icon: ClipboardList, menu: "settings" },
  ];
  const officialServiceLinks = [
    { title: "Bantuan Resmi", helper: "Form dan kanal bantuan di website Jasindo.", href: "https://jasindo.co.id/layanan_nasabah/bantuan", icon: HelpCircle },
    { title: "Kantor Cabang", helper: "Alamat, kontak, dan peta Representative Office.", href: "https://jasindo.co.id/layanan_nasabah/cabang", icon: MapPin },
    { title: "Bengkel Rekanan", helper: "Daftar bengkel rekanan untuk kebutuhan klaim kendaraan.", href: "https://jasindo.co.id/layanan_nasabah/bengkel", icon: Wrench },
    { title: "Tata Cara Pengaduan", helper: "Informasi prosedur layanan dan penyelesaian pengaduan.", href: "https://jasindo.co.id/p/tata-cara-pelayanan-dan-penyelesaian-pengaduan", icon: MessageSquareWarning },
  ];

  return (
    <div className="space-y-3">
      <PageIntro
        title="Bantuan"
        description="Temukan bantuan untuk polis, klaim, pembayaran, perubahan data, dan kanal resmi Jasindo."
        action={
          <a href={primaryContact.href} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F2A62A] px-4 text-[12px] font-bold text-white hover:bg-[#DF9620]">
            <Phone className="h-4 w-4" />
            Hubungi {primaryContact.value}
          </a>
        }
      />

      <WorkPanel>
        <div className="grid gap-2 md:grid-cols-2">
          {contacts.map((contact) => {
            const Icon = typeof contact.icon === "string" ? CONTACT_ICONS[contact.icon] || Phone : contact.icon || Phone;
            return (
              <a key={contact.label} href={contact.href} target={contact.href?.startsWith("http") ? "_blank" : undefined} rel={contact.href?.startsWith("http") ? "noopener noreferrer" : undefined} className="flex min-w-0 items-start gap-3 rounded-lg border border-[#D9E1EA] bg-white px-3 py-2.5 hover:border-[#004B78]/60">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EEF5FA] text-[#004B78]">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="break-words text-[12px] font-bold leading-5 text-[#041E42]">{contact.value}</div>
                  <div className="text-[11px] leading-4 text-[#5F7A99]">{contact.label} - {contact.helper}</div>
                </div>
              </a>
            );
          })}
        </div>
      </WorkPanel>

      <WorkPanel>
        <div className="rounded-lg bg-white p-3">
          <div className="mb-2.5 flex items-center gap-2 text-[13px] font-bold text-[#041E42]">
            <Building2 className="h-4 w-4 text-[#004B78]" />
            Layanan Resmi Jasindo
          </div>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            {officialServiceLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a key={item.title} href={item.href} target="_blank" rel="noopener noreferrer" className="group rounded-lg border border-[#D9E1EA] bg-white px-3 py-3 text-left transition hover:border-[#004B78]/60 hover:bg-[#F8FAFC]">
                  <div className="flex items-start justify-between gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-[#004B78]" />
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9AAAC0] transition group-hover:text-[#004B78]" />
                  </div>
                  <span className="mt-2 block text-[12px] font-bold text-[#041E42]">{item.title}</span>
                  <span className="mt-1 block text-[11px] leading-4 text-[#5F7A99]">{item.helper}</span>
                </a>
              );
            })}
          </div>
        </div>
      </WorkPanel>

      <WorkPanel>
        <div className="rounded-lg bg-white p-3">
          <div className="mb-2.5 flex items-center gap-2 text-[13px] font-bold text-[#041E42]">
            <Headphones className="h-4 w-4 text-[#004B78]" />
            Pilih Kebutuhan Bantuan
          </div>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            {helpTopics.map((topic) => (
              <SmallActionCard key={topic.title} icon={topic.icon} title={topic.title} helper={topic.helper} onClick={() => onNavigate?.(topic.menu)} />
            ))}
          </div>
        </div>

      </WorkPanel>
    </div>
  );
}
