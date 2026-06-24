import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeJourneyOption,
  normalizeJourneyStep,
  readJourneyUrlStateFromUrl,
  writeJourneyUrlStateToUrl,
} from "../journeyUrlState.js";
import { clearSharedJourneyParamsFromUrl, normalizeJourneyEntryUrlFromUrl, resolvePathRouteFromUrl, sanitizeJourneyForRole } from "../journeyAccess.js";

test("normalizes journey step inside configured range", () => {
  assert.equal(normalizeJourneyStep("2", { max: 3 }), 2);
  assert.equal(normalizeJourneyStep("9", { fallback: 1, max: 3 }), 1);
  assert.equal(normalizeJourneyStep("abc", { fallback: 1 }), 1);
});

test("normalizes options against allowed values", () => {
  assert.equal(normalizeJourneyOption("multi", { fallback: "single", validValues: ["single", "multi"] }), "multi");
  assert.equal(normalizeJourneyOption("legacy", { fallback: "single", validValues: ["single", "multi"] }), "single");
});

test("reads step mode and view from url", () => {
  const state = readJourneyUrlStateFromUrl("http://localhost/?journey=property-external&step=3&mode=multi&view=payment", {
    defaultMode: "single",
    validModes: ["single", "multi"],
    validViews: ["payment"],
  });
  assert.deepEqual(state, { step: 3, mode: "multi", view: "payment" });
});

test("writes state while preserving unrelated query params", () => {
  const url = writeJourneyUrlStateToUrl("http://localhost/?journey=property-external&role=guest", {
    step: 2,
    mode: "multi",
  }, {
    defaultMode: "single",
    validModes: ["single", "multi"],
  });
  assert.equal(url.searchParams.get("journey"), "property-external");
  assert.equal(url.searchParams.get("role"), "guest");
  assert.equal(url.searchParams.get("step"), "2");
  assert.equal(url.searchParams.get("mode"), "multi");
});

test("omits default step mode and empty view", () => {
  const url = writeJourneyUrlStateToUrl("http://localhost/?journey=motor-external&step=3&mode=multi&view=payment", {
    step: 1,
    mode: "single",
    view: "",
  }, {
    defaultMode: "single",
    validModes: ["single", "multi"],
    validViews: ["payment"],
  });
  assert.equal(url.searchParams.get("journey"), "motor-external");
  assert.equal(url.searchParams.has("step"), false);
  assert.equal(url.searchParams.has("mode"), false);
  assert.equal(url.searchParams.has("view"), false);
});

test("clears shared flow params without removing navigation identity", () => {
  const url = clearSharedJourneyParamsFromUrl(
    "http://localhost/?journey=motor-external&role=guest&step=3&mode=multi&view=payment&share=abc&offer=xyz&foo=bar",
  );

  assert.equal(url.searchParams.get("journey"), "motor-external");
  assert.equal(url.searchParams.get("role"), "guest");
  assert.equal(url.searchParams.get("foo"), "bar");
  ["step", "mode", "view", "share", "offer"].forEach((key) => {
    assert.equal(url.searchParams.has(key), false);
  });
});

test("normalizes internal workspace entry to dashboard", () => {
  const url = normalizeJourneyEntryUrlFromUrl(
    "http://localhost/promotion?journey=review-internal&role=internal&menu=promotion",
    "internal-workspace",
  );

  assert.equal(url.pathname, "/dashboard");
  assert.equal(url.searchParams.has("menu"), false);
  assert.equal(url.searchParams.get("journey"), "review-internal");
  assert.equal(url.searchParams.get("role"), "internal");
});

test("removed partner config journey is no longer routable", () => {
  assert.equal(sanitizeJourneyForRole("partner-config", "internal"), "");
  assert.equal(resolvePathRouteFromUrl("http://localhost/internal/rekanan"), null);
});

test("resolves slash based guest journey routes", () => {
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/personal/life-guard/tinjau-penawaran"),
    { journey: "life-guard-external", role: "guest", view: "offer-indicative" },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/perjalanan/travel-safe/tinjau-penawaran"),
    { journey: "travel-safe-external", role: "guest", view: "offer-indicative" },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/kendaraan/mobil-tlo/data-lanjutan"),
    { journey: "car-tlo-external", role: "guest", step: 2 },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/kendaraan/mobil-tlo/tinjau-penawaran"),
    { journey: "car-tlo-external", role: "guest", step: 1 },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/properti/kebakaran/tinjau-penawaran"),
    { journey: "property-external", role: "guest", view: "offer-indicative", viewer: "customer" },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/guest/properti/kebakaran/pembayaran"),
    { journey: "property-external", role: "guest", view: "payment", viewer: "customer" },
  );
});

test("resolves slash based internal journey routes", () => {
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/internal/kendaraan/motor"),
    { journey: "motor-internal", role: "internal" },
  );
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/internal/properti/all-risk"),
    { journey: "property-all-risk-internal", role: "internal" },
  );
});

test("slash based internal route keeps internal role despite conflicting query", () => {
  assert.deepEqual(
    resolvePathRouteFromUrl("http://localhost/internal/properti/kebakaran?role=guest"),
    { journey: "property-internal", role: "internal" },
  );
});
