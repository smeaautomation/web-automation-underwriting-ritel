import { normalizeJourneyStep, readJourneyUrlState, replaceJourneyUrlState } from "./app/journeyUrlState.js";

// defaultMode "multi": samakan dengan ESPPA — tidak ada saklar satu/banyak kendaraan yang
// terlihat nasabah, jadi begitu tidak ada ?mode= di URL, alur harus mendarat di MultiVehicleFlow
// (yang defaultnya sudah menampilkan tepat 1 kendaraan). Sebelumnya "single" di sini membuat
// perubahan default di MotorLatestExact.tsx tidak berpengaruh, karena readJourneyUrlState()
// sudah keburu mengisi `mode` jadi "single" lewat fallback ini sebelum kode lain sempat membaca.
export const VEHICLE_FLOW_URL_OPTIONS = {
  defaultStep: 1,
  defaultMode: "multi",
  maxStep: 3,
  validModes: ["single", "multi"],
};

export function readVehicleFlowUrlState() {
  return readJourneyUrlState(VEHICLE_FLOW_URL_OPTIONS);
}

export function replaceVehicleFlowUrlState(state = {}) {
  return replaceJourneyUrlState(state, VEHICLE_FLOW_URL_OPTIONS);
}

export function resolveVehicleFlowStep(step, { canOpenStepTwo = false } = {}) {
  const normalizedStep = normalizeJourneyStep(step, {
    fallback: VEHICLE_FLOW_URL_OPTIONS.defaultStep,
    min: 1,
    max: VEHICLE_FLOW_URL_OPTIONS.maxStep,
  });
  if (normalizedStep > 1 && !canOpenStepTwo) return VEHICLE_FLOW_URL_OPTIONS.defaultStep;
  return normalizedStep;
}
