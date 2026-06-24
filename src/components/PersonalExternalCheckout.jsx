import { Check, CheckCircle2, Wallet } from "lucide-react";

const PAYMENT_OPTIONS = ["Virtual Account", "QRIS", "E-Wallet"];

function cls(...args) {
  return args.filter(Boolean).join(" ");
}

export function PersonalDataConfirmation({ checked, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cls(
        "flex w-full items-start gap-3 rounded-[16px] border px-4 py-4 text-left transition",
        checked ? "border-[#0A4D82] bg-[#F8FBFE]" : "border-[#D8E1EA] bg-white hover:border-[#A9C7E3]",
      )}
    >
      <span className={cls("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition", checked ? "border-[#0A4D82] bg-[#0A4D82] text-white" : "border-[#B7C7D8] bg-white text-transparent")}>
        <Check className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-6 text-slate-900">Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini.</span>
        <span className="mt-1 block text-[13px] leading-6 text-slate-600">
          Konfirmasi ini mencakup data yang telah terisi sebelumnya, data yang saya ubah, serta data yang saya lengkapi atau tambahkan. Saya menyatakan data tersebut benar dan sesuai keadaan sebenarnya menurut pengetahuan saya.
        </span>
      </span>
    </button>
  );
}

export function PersonalExternalCheckout({
  productName,
  premiumLabel,
  paymentMethod,
  paymentStatus,
  onSelectPaymentMethod,
  onBack,
  onConfirmPayment,
}) {
  const canPay = Boolean(paymentMethod && !paymentStatus);

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-[18px] border border-[#D8E1EA] bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-[20px] font-bold text-slate-900">Ringkasan Sebelum Pembayaran</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Tinjau kembali ringkasan SPAU elektronik, manfaat perlindungan, premi, dan data peserta sebelum melanjutkan pembayaran.</p>
        </div>
        <div className="rounded-[16px] border border-[#D8E1EA] bg-[#F8FBFE] p-4">
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Produk</div>
          <div className="mt-1 text-[16px] font-bold text-slate-900">{productName}</div>
          <div className="mt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Total Pembayaran</div>
          <div className="mt-1 text-[28px] font-black text-[#0A4D82]">{premiumLabel}</div>
        </div>
      </section>

      <section className="rounded-[18px] border border-[#D8E1EA] bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-[20px] font-bold text-slate-900">Pilih Metode Pembayaran</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Pilih metode pembayaran yang ingin digunakan untuk melanjutkan proses polis.</p>
        </div>
        <div className="space-y-3">
          {PAYMENT_OPTIONS.map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => onSelectPaymentMethod(method)}
              className={cls(
                "flex w-full items-center justify-between rounded-xl border px-4 py-4 text-left transition",
                paymentMethod === method ? "border-[#0A4D82] bg-[#F8FBFE] shadow-sm" : "border-slate-200 bg-white hover:border-[#C9D5E3] hover:bg-[#FBFDFF]",
              )}
            >
              <span className="font-semibold text-slate-900">{method}</span>
              {paymentMethod === method ? <CheckCircle2 className="h-5 w-5 text-[#0A4D82]" /> : null}
            </button>
          ))}
        </div>
        {paymentStatus ? <div className="mt-4 rounded-xl border border-[#CFE0F0] bg-[#F8FBFE] p-4 text-sm text-[#0A4D82]">{paymentStatus}</div> : null}
      </section>

      <div className="flex flex-col gap-3 md:flex-row">
        <button type="button" onClick={onBack} className="flex h-[48px] flex-1 items-center justify-center rounded-[12px] border border-[#D5DEEA] bg-white px-5 text-sm font-semibold text-[#0A4D82] shadow-sm hover:bg-[#F8FBFE]">
          Kembali ke Data Lanjutan
        </button>
        <button
          type="button"
          disabled={!canPay}
          onClick={onConfirmPayment}
          className={cls("flex h-[48px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold uppercase tracking-wide text-white shadow-sm", canPay ? "bg-[#F5A623] hover:brightness-105" : "cursor-not-allowed bg-slate-400")}
        >
          <Wallet className="h-4 w-4" />
          Lanjutkan Pembayaran
        </button>
      </div>
    </div>
  );
}
