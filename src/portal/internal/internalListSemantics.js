export const LIST_STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "ended", label: "Berakhir" },
  { key: "action", label: "Perlu Tindakan" },
];

export const LIST_VIEW_MODE_OPTIONS = [
  { key: "table", label: "Tabel" },
  { key: "card", label: "Card" },
];

export const INTERNAL_LIST_TABLE_STYLES = {
  table: "w-full text-left text-[12px]",
  head: "bg-[#EEF5FA] text-[#004B78]",
  headCell: "px-4 py-3 font-medium",
  body: "divide-y divide-[#E7EDF4] text-[#041E42]",
  row: "hover:bg-[#F8FAFC]",
  cell: "whitespace-nowrap px-4 py-4 align-top",
  primaryText: "text-[#041E42]",
  secondaryText: "text-[#304B68]",
  mutedText: "text-[#5F7A99]",
};

const DISPLAY_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function formatInternalDate(value) {
  if (!value || value === "-") return "-";
  const text = String(value).trim();
  const slashMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, day, month, year] = slashMatch;
    return `${Number(day)} ${DISPLAY_MONTHS[Number(month) - 1] || month} ${year}`;
  }
  const dashMatch = text.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dashMatch) {
    const [, day, month, year] = dashMatch;
    return `${Number(day)} ${DISPLAY_MONTHS[Number(month) - 1] || month} ${year}`;
  }
  return text;
}

export function formatInternalDateText(value) {
  if (!value || value === "-") return value || "-";
  return String(value).replace(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g, (match) => formatInternalDate(match));
}

export function defaultListViewMode(viewportWidth = 1024, matchesMobile = false) {
  return viewportWidth < 768 || matchesMobile ? "card" : "table";
}

export function buildPageNumbers(totalPages, visibleCount = 5) {
  const pageCount = Math.max(1, Number(totalPages) || 1);
  const visiblePageCount = Math.max(1, Number(visibleCount) || 5);
  const firstPages = Array.from({ length: Math.min(pageCount, visiblePageCount) }, (_, index) => index + 1);
  if (pageCount <= visiblePageCount) return firstPages;
  return [...firstPages, "ellipsis", pageCount];
}

function normalizeSortValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();
  return String(value).trim().toLowerCase();
}

export function buildNextSortConfig(currentSort, key) {
  if (currentSort?.key !== key) return { key, direction: "asc" };
  return { key, direction: currentSort.direction === "asc" ? "desc" : "asc" };
}

export function sortRowsByColumn(rows, sortConfig, accessors) {
  const accessor = sortConfig?.key ? accessors[sortConfig.key] : null;
  if (!accessor) return rows;

  const direction = sortConfig.direction === "desc" ? -1 : 1;
  return [...rows].sort((left, right) => {
    const leftValue = normalizeSortValue(accessor(left));
    const rightValue = normalizeSortValue(accessor(right));

    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return (leftValue - rightValue) * direction;
    }

    return String(leftValue).localeCompare(String(rightValue), "id", { numeric: true, sensitivity: "base" }) * direction;
  });
}

export function productCategory(row) {
  const value = `${row?.product || ""} ${row?.detailKey || ""} ${row?.category || ""}`.toLowerCase();
  if (value.includes("kebakaran") || value.includes("property") || value.includes("properti") || value.includes("gempa")) return "Properti";
  if (value.includes("mobil")) return "Mobil";
  if (value.includes("motor")) return "Motor";
  if (value.includes("life") || value.includes("edu") || value.includes("trip") || value.includes("travel") || value.includes("personal")) return "Personal";
  return "Lainnya";
}

export function transactionStatusGroup(row) {
  if (row?.policyStatus === "Aktif") return "active";
  if (row?.policyStatus === "Non Aktif") return "ended";
  return "action";
}

export function claimStatusGroup(row) {
  if (row?.status === "Settle") return "ended";
  if (row?.sla === "Hari ini" || row?.stage === "Verifikasi Dokumen" || row?.stage === "Menunggu Approval") return "action";
  return "active";
}

export function taskStatusGroup(row) {
  if (row?.status === "Berakhir") return "ended";
  if (row?.impact !== "Bisa Dilanjutkan" || row?.status === "Underwriter Approval") return "action";
  return "active";
}

export function offerStatusGroup(row) {
  if (row?.status === "Lanjut Pembayaran" || row?.status === "Data Dilengkapi") return "active";
  if (row?.status === "Butuh Review" || row?.followUp === "Hari ini" || row?.followUp === "1 hari lagi") return "action";
  return "active";
}

export function partnerStatusGroup(row) {
  if (row?.status === "Aktif") return "active";
  if (row?.status === "Checker" || row?.status === "Approver" || row?.status === "Draf") return "action";
  return "ended";
}

export function promotionStatusGroup(row) {
  if (row?.status === "Aktif") return "active";
  if (row?.status === "Berakhir") return "ended";
  return "action";
}

export function masterStatusGroup(row) {
  if (row?.status === "Aktif") return "active";
  if (row?.status === "Review") return "action";
  return "ended";
}

export function taskVisibleForRole(row, roleKey) {
  const role = String(roleKey || "maker").toLowerCase();
  if (role === "maker") return true;
  if (role === "checker") return row?.owner === "Checker";
  if (role === "approver") return row?.owner === "Approver";
  return row?.owner === "Maker";
}

export function taskReadOnlyForRole(row, roleKey) {
  const role = String(roleKey || "maker").toLowerCase();
  if (role === "maker") return row?.owner !== "Maker";
  if (role === "checker") return row?.owner !== "Checker";
  if (role === "approver") return row?.owner !== "Approver";
  return true;
}

export function buildStatusFilters(rows, groupForRow) {
  const summary = rows.reduce(
    (result, row) => {
      const group = groupForRow(row);
      result.all += 1;
      if (group in result) result[group] += 1;
      return result;
    },
    { all: 0, active: 0, ended: 0, action: 0 },
  );

  return LIST_STATUS_FILTERS.map((item) => ({
    ...item,
    label: `${item.label} (${summary[item.key]})`,
    count: summary[item.key],
  }));
}
