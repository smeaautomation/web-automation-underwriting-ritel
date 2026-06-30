import test from "node:test";
import assert from "node:assert/strict";

import { STAFF_NAV_ITEMS, portalMenuUrlFromUrl, readPortalMenuFromUrl } from "../staffWorkspaceNavigation.js";

test("workspace entry ignores stale menu path and opens dashboard", () => {
  const menu = readPortalMenuFromUrl("http://localhost/promotion?journey=internal-workspace&role=internal", "dashboard");

  assert.equal(menu, "dashboard");
});

test("workspace menu query keeps explicit internal menu selection", () => {
  const menu = readPortalMenuFromUrl("http://localhost/dashboard?journey=internal-workspace&role=internal&menu=promotion", "dashboard");

  assert.equal(menu, "promotion");
});

test("workspace menu url stores internal menu without changing the entry path", () => {
  const url = portalMenuUrlFromUrl("http://localhost/promotion?journey=internal-workspace&role=internal", "promotion");

  assert.equal(url.pathname, "/dashboard");
  assert.equal(url.searchParams.get("menu"), "promotion");
  assert.equal(url.searchParams.get("journey"), "internal-workspace");
});

test("partner menu is labeled Rekanan while keeping add-partner route key", () => {
  const item = STAFF_NAV_ITEMS.find((navItem) => navItem.key === "add-partner");

  assert.equal(item.label, "Rekanan");
  assert.equal(item.slug, "add-partner");
});

test("workspace menu reads Rekanan product paths as the Rekanan menu", () => {
  const menu = readPortalMenuFromUrl("http://localhost/dashboard/rekanan/life-guard?journey=internal-workspace", "dashboard");

  assert.equal(menu, "add-partner");
});

test("workspace menu preserves Rekanan product path while staying on Rekanan", () => {
  const url = portalMenuUrlFromUrl("http://localhost/dashboard/rekanan/life-guard?journey=internal-workspace&menu=add-partner", "add-partner");

  assert.equal(url.pathname, "/dashboard/rekanan/life-guard");
  assert.equal(url.searchParams.get("journey"), "internal-workspace");
  assert.equal(url.searchParams.has("menu"), false);
});
