export function isVehicleStnkRequirementMet(flowType, selected) {
  if (flowType !== "carComp") return true;
  if (!selected) return false;
  if (selected.ui?.stnkMode !== "scan") return true;
  return Boolean(selected.stnkRead);
}
