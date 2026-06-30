import React from "react";
import { Bike, Car, ClipboardList, FileText, Home, User } from "lucide-react";
import { cls } from "../portalUtils.js";
import { POLICY_FILTERS } from "../portalData.js";

const CATEGORY_ICONS = {
  all: ClipboardList,
  properti: Home,
  mobil: Car,
  motor: Bike,
  personal: User,
  lainnya: FileText,
};

export function PolicyCategoryFilters({ activeCategory, onChange, className = "mt-3 flex flex-wrap gap-2" }) {
  return (
    <div className={className}>
      {POLICY_FILTERS.category.map((item) => {
        const Icon = CATEGORY_ICONS[item.key] || FileText;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            aria-pressed={activeCategory === item.key}
            className={cls(
              "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[12px] font-bold",
              activeCategory === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
