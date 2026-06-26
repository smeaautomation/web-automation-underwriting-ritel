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

export function PolicyCategoryFilters({ activeCategory, onChange }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {POLICY_FILTERS.category.map((item) => {
        const Icon = CATEGORY_ICONS[item.key] || FileText;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            aria-pressed={activeCategory === item.key}
            className={cls(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-[12px] font-bold",
              activeCategory === item.key ? "border-[#004B78] bg-[#004B78] text-white" : "border-[#D9E1EA] bg-white text-[#004B78] hover:bg-[#EEF5FA]",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
