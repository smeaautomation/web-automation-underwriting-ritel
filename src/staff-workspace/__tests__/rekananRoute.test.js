import test from "node:test";
import assert from "node:assert/strict";

import {
  canonicalRekananConfigUrlFromUrl,
  readRekananConfigRouteFromUrl,
  rekananConfigUrlFromUrl,
  rekananListUrlFromUrl,
} from "../../portal/internal/menus/rekananRoute.js";

test("Rekanan config uses its own path instead of ap_config query", () => {
  const url = rekananConfigUrlFromUrl(
    "http://localhost/dashboard?journey=internal-workspace&menu=add-partner&ap_config=life-guard",
    { slug: "life-guard" },
  );

  assert.equal(url.pathname, "/dashboard/rekanan/life-guard");
  assert.equal(url.searchParams.get("journey"), "internal-workspace");
  assert.equal(url.searchParams.has("menu"), false);
  assert.equal(url.searchParams.has("ap_config"), false);
  assert.equal(url.searchParams.has("ap_config_id"), false);
  assert.equal(url.searchParams.has("ap_renew_id"), false);
  assert.equal(url.searchParams.has("ap_view"), false);
});

test("Rekanan config row actions are encoded in the path", () => {
  const detailUrl = rekananConfigUrlFromUrl(
    "http://localhost/dashboard?journey=internal-workspace&menu=add-partner",
    { slug: "life-guard", rowId: "rkn-momo-lg", view: "detail" },
  );
  const renewUrl = rekananConfigUrlFromUrl(
    "http://localhost/dashboard?journey=internal-workspace&menu=add-partner",
    { slug: "life-guard", rowId: "rkn-momo-lg", renew: true },
  );

  assert.equal(detailUrl.pathname, "/dashboard/rekanan/life-guard/rkn-momo-lg/detail");
  assert.equal(renewUrl.pathname, "/dashboard/rekanan/life-guard/rkn-momo-lg/perpanjang");
  assert.equal(detailUrl.searchParams.has("menu"), false);
  assert.equal(renewUrl.searchParams.has("menu"), false);
  assert.equal(detailUrl.searchParams.has("ap_config"), false);
  assert.equal(renewUrl.searchParams.has("ap_renew_id"), false);
});

test("Rekanan config path can be parsed back into config params", () => {
  assert.deepEqual(
    readRekananConfigRouteFromUrl("http://localhost/dashboard/rekanan/life-guard/rkn-momo-lg/detail?journey=internal-workspace&menu=add-partner"),
    { slug: "life-guard", id: "rkn-momo-lg", renewId: "", view: "detail" },
  );
  assert.deepEqual(
    readRekananConfigRouteFromUrl("http://localhost/dashboard/rekanan/life-guard/rkn-momo-lg/perpanjang?journey=internal-workspace&menu=add-partner"),
    { slug: "life-guard", id: "", renewId: "rkn-momo-lg", view: "" },
  );
});

test("Rekanan config still reads legacy ap_config links", () => {
  const params = readRekananConfigRouteFromUrl("http://localhost/dashboard?journey=internal-workspace&menu=add-partner&ap_config=life-guard&ap_config_id=rkn-momo-lg&ap_view=detail");

  assert.deepEqual(params, { slug: "life-guard", id: "rkn-momo-lg", renewId: "", view: "detail" });
});

test("Rekanan legacy ap_config links canonicalize to product paths", () => {
  const url = canonicalRekananConfigUrlFromUrl("http://localhost/dashboard?journey=internal-workspace&menu=add-partner&ap_config=life-guard&ap_config_id=rkn-momo-lg&ap_view=detail");

  assert.equal(url.pathname, "/dashboard/rekanan/life-guard/rkn-momo-lg/detail");
  assert.equal(url.searchParams.get("journey"), "internal-workspace");
  assert.equal(url.searchParams.has("menu"), false);
  assert.equal(url.searchParams.has("ap_config"), false);
  assert.equal(url.searchParams.has("ap_config_id"), false);
  assert.equal(url.searchParams.has("ap_view"), false);
});

test("Rekanan list url returns to the internal Rekanan menu", () => {
  const url = rekananListUrlFromUrl("http://localhost/dashboard/rekanan/life-guard/rkn-momo-lg/detail?journey=internal-workspace&menu=add-partner");

  assert.equal(url.pathname, "/dashboard");
  assert.equal(url.searchParams.get("journey"), "internal-workspace");
  assert.equal(url.searchParams.get("menu"), "add-partner");
  assert.equal(url.searchParams.has("ap_config"), false);
});
