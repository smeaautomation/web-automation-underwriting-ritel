import React from "react";
import { CheckCircle2 } from "lucide-react";

function cls(...values) {
  return values.filter(Boolean).join(" ");
}

/**
 * Node stepper "Langkah 1/2/3" bergaya ESPPA (esppadev.asuransijasindo.co.id) — dipakai
 * bersama oleh properti (asalnya) dan kendaraan, supaya keduanya benar-benar sama, bukan
 * dua implementasi yang mirip tapi diam-diam berbeda. Sebelumnya kendaraan punya
 * StepNode sendiri yang lebih sederhana (tanpa cincin cahaya saat aktif, tanpa varian
 * ukuran esppa) sehingga tampilannya berbeda dari properti walau keduanya meniru situs
 * yang sama.
 */
export function StepNode({ step, title, subtitle, active, done, icon, onClick, variant = "default" }) {
  const isEsppa = variant === "esppa";
  const content = (
    <div className="relative flex flex-1 flex-col items-center text-center">
      <div
        className={cls(
          "flex items-center justify-center rounded-full border-2 bg-white",
          isEsppa ? "h-10 w-10" : "h-[42px] w-[42px]",
          done
            ? "border-green-600 text-green-600"
            : active
              ? "border-[#0A4D82] text-[#0A4D82] shadow-[0_0_0_4px_rgba(10,77,130,0.16)]"
              : "border-[#C4D3E3] text-[#8EA4BD]",
        )}
      >
        {done ? <CheckCircle2 className={cls(isEsppa ? "h-[15px] w-[15px]" : "h-[17px] w-[17px]")} /> : icon}
      </div>
      <div className={cls("uppercase leading-none", isEsppa ? "mt-[10px] text-[11px] font-medium tracking-[0.08em] text-[#6F88A2]" : "mt-[11px] text-[13px] font-medium tracking-[0.02em] text-[#6F88A2]")}>{step}</div>
      <div className={cls("font-bold leading-none text-[#071323]", isEsppa ? "mt-[6px] text-[15px] md:text-[16px]" : "mt-[7px] text-[17px]")}>{title}</div>
      <div className={cls("font-medium leading-none", isEsppa ? "mt-[8px] text-[12px]" : "mt-[8px] text-[13px]", active ? "text-[#FF8A00]" : done ? "text-green-600" : "text-[#6F88A2]")}>{subtitle}</div>
    </div>
  );
  if (!onClick) return content;
  return (
    <button type="button" onClick={onClick} className="relative flex flex-1 justify-center">
      {content}
    </button>
  );
}

/**
 * Bingkai kotak stepper bergaya ESPPA — kotak biru muda (bg-[#EDF4FB], border
 * border-[#CBD9E7]) berisi node-node StepNode dan garis penghubung tipis, DUDUK DI DALAM
 * kartu form yang sama (bukan kartu terapung terpisah di atasnya). Ini persis pola yang
 * dipakai properti dan lebih dekat ke situs ESPPA asli dibanding versi lama kendaraan
 * (kartu terpisah dengan bayangan sendiri).
 */
export function EsppaStepperBox({ children, className = "" }) {
  return (
    <div className={cls("rounded-[8px] border border-[#CBD9E7] bg-[#EDF4FB] px-4 pb-[18px] pt-[16px] sm:px-8 md:px-12 md:pb-[22px] md:pt-[18px]", className)}>
      <div className="relative flex flex-col gap-6 md:flex-row md:gap-0">
        <div className="pointer-events-none absolute left-[8.7%] right-[8.7%] top-[20px] hidden h-[3px] bg-[#CDDCEB] md:block" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
