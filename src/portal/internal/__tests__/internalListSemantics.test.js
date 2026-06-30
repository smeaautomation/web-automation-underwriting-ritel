import assert from "node:assert/strict";
import test from "node:test";

import {
  INTERNAL_LIST_TABLE_STYLES,
  LIST_VIEW_MODE_OPTIONS,
  buildPageNumbers,
  claimStatusGroup,
  defaultListViewMode,
  masterStatusGroup,
  offerStatusGroup,
  partnerStatusGroup,
  productCategory,
  promotionStatusGroup,
  taskReadOnlyForRole,
  taskVisibleForRole,
  transactionStatusGroup,
} from "../internalListSemantics.js";

test("transaction policy statuses map to shared list filter groups", () => {
  assert.equal(transactionStatusGroup({ policyStatus: "Aktif" }), "active");
  assert.equal(transactionStatusGroup({ policyStatus: "Non Aktif" }), "ended");
  assert.equal(transactionStatusGroup({ policyStatus: "Belum Terbit" }), "action");
  assert.equal(transactionStatusGroup({ policyStatus: "Batal" }), "action");
});

test("claim statuses map to shared list filter groups", () => {
  assert.equal(claimStatusGroup({ status: "Settle" }), "ended");
  assert.equal(claimStatusGroup({ status: "Outstanding", stage: "Analisa Kerugian", sla: "1 hari" }), "active");
  assert.equal(claimStatusGroup({ status: "Outstanding", stage: "Verifikasi Dokumen", sla: "2 hari" }), "action");
  assert.equal(claimStatusGroup({ status: "Outstanding", stage: "Review Benefit", sla: "Hari ini" }), "action");
  assert.equal(claimStatusGroup({ status: "Outstanding", stage: "Menunggu Approval", sla: "3 hari" }), "action");
});

test("offer, partner, promotion, and master data menus use shared list groups", () => {
  assert.equal(offerStatusGroup({ status: "Data Dilengkapi" }), "active");
  assert.equal(offerStatusGroup({ status: "Butuh Review" }), "action");
  assert.equal(partnerStatusGroup({ status: "Aktif" }), "active");
  assert.equal(partnerStatusGroup({ status: "Checker" }), "action");
  assert.equal(partnerStatusGroup({ status: "Draf" }), "action");
  assert.equal(promotionStatusGroup({ status: "Aktif" }), "active");
  assert.equal(promotionStatusGroup({ status: "Berakhir" }), "ended");
  assert.equal(masterStatusGroup({ status: "Aktif" }), "active");
  assert.equal(masterStatusGroup({ status: "Review" }), "action");
});

test("product names map to shared category filters", () => {
  assert.equal(productCategory({ product: "Asuransi Kebakaran" }), "Properti");
  assert.equal(productCategory({ product: "Asuransi Property All Risk" }), "Properti");
  assert.equal(productCategory({ product: "Asuransi Mobil TLO" }), "Mobil");
  assert.equal(productCategory({ product: "Asuransi Sepeda Motor TLO" }), "Motor");
  assert.equal(productCategory({ product: "Life Guard" }), "Personal");
  assert.equal(productCategory({ product: "Travel Safe" }), "Personal");
  assert.equal(productCategory({ product: "Produk Khusus" }), "Lainnya");
});

test("list view modes expose shared table and card labels", () => {
  assert.deepEqual(LIST_VIEW_MODE_OPTIONS.map((item) => item.label), ["Tabel", "Card"]);
  assert.equal(defaultListViewMode(1024), "table");
  assert.equal(defaultListViewMode(375), "card");
});

test("internal list table styles match tasklist baseline", () => {
  assert.equal(INTERNAL_LIST_TABLE_STYLES.table, "w-full text-left text-[12px]");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.head, "bg-[#EEF5FA] text-[#004B78]");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.headCell, "px-4 py-3 font-medium");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.body, "divide-y divide-[#E7EDF4] text-[#041E42]");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.row, "hover:bg-[#F8FAFC]");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.cell, "whitespace-nowrap px-4 py-4 align-top");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.primaryText, "font-medium text-[#041E42]");
  assert.equal(INTERNAL_LIST_TABLE_STYLES.secondaryText, "text-[#304B68]");
});

test("pagination only exposes real page numbers", () => {
  assert.deepEqual(buildPageNumbers(1), [1]);
  assert.deepEqual(buildPageNumbers(2), [1, 2]);
  assert.deepEqual(buildPageNumbers(3), [1, 2, 3]);
  assert.deepEqual(buildPageNumbers(125), [1, 2, 3, 4, 5, "ellipsis", 125]);
});

test("maker can see escalated business tasks but only owns maker tasks", () => {
  assert.equal(taskVisibleForRole({ owner: "Maker" }, "maker"), true);
  assert.equal(taskVisibleForRole({ owner: "Checker" }, "maker"), true);
  assert.equal(taskVisibleForRole({ owner: "Approver" }, "maker"), true);
  assert.equal(taskReadOnlyForRole({ owner: "Maker" }, "maker"), false);
  assert.equal(taskReadOnlyForRole({ owner: "Checker" }, "maker"), true);
  assert.equal(taskReadOnlyForRole({ owner: "Approver" }, "maker"), true);
});

test("checker and approver only see their own assigned task queues", () => {
  assert.equal(taskVisibleForRole({ owner: "Maker" }, "checker"), false);
  assert.equal(taskVisibleForRole({ owner: "Checker" }, "checker"), true);
  assert.equal(taskVisibleForRole({ owner: "Approver" }, "checker"), false);
  assert.equal(taskVisibleForRole({ owner: "Approver" }, "approver"), true);
  assert.equal(taskVisibleForRole({ owner: "Checker" }, "approver"), false);
  assert.equal(taskReadOnlyForRole({ owner: "Checker" }, "checker"), false);
});
