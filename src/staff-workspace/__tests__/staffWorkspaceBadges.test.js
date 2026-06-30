import assert from "node:assert/strict";
import test from "node:test";

import { buildStaffActionBadges, withActionBadges } from "../staffWorkspaceBadges.js";

test("buildStaffActionBadges returns action counts for operational menus", () => {
  const badges = buildStaffActionBadges({ tasklist: 7, policies: 3, claims: 2 });

  assert.equal(badges.tasklist, 7);
  assert.equal(badges["transaksi-polis"], 3);
  assert.equal(badges["riwayat-klaim"], 2);
});

test("withActionBadges removes zero badges and applies positive counts", () => {
  const navItems = [
    { key: "dashboard", label: "Dashboard", badge: 99 },
    { key: "tasklist", label: "Tasklist" },
    { key: "riwayat-klaim", label: "Klaim" },
  ];

  const result = withActionBadges(navItems, { tasklist: 4, "riwayat-klaim": 0 });

  assert.equal(result.find((item) => item.key === "dashboard").badge, undefined);
  assert.equal(result.find((item) => item.key === "tasklist").badge, 4);
  assert.equal(result.find((item) => item.key === "riwayat-klaim").badge, undefined);
});
