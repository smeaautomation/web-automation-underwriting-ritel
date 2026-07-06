import { normalizeJourneyStep, readJourneyUrlState, replaceJourneyUrlState } from "./app/journeyUrlState.js";

export const VEHICLE_FLOW_URL_OPTIONS = {
  defaultStep: 1,
  defaultMode: "single",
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
