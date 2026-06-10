import assert from "node:assert/strict";
import test from "node:test";

import {
  buildSubmittedRekananRow,
  defaultRoleForWorkflowStatus,
  listStatusFromWorkflowStatus,
  nextWorkflowStatus,
} from "../../portal/internal/menus/rekananWorkflow.js";

const submittedForm = {
  partnerName: "PT Simulasi Rekanan Nusantara",
  partnerCode: "SRN",
  pksNo: "PKS-SRN-2026-001",
  period: "01-07-2026 - 30-06-2027",
  channel: "Partner Portal",
  picEmail: "testing.rekanan@jasindo.co.id",
  policyNo: "POL-SRN-705-2026",
  product: "Life Guard",
};

test("Maker submission creates a new Rekanan row in Checker review queue", () => {
  const row = buildSubmittedRekananRow({
    form: submittedForm,
    productTitle: "Life Guard",
    productCategory: "Personal",
    nextStatus: "Checker",
  });

  assert.equal(row.partnerName, "PT Simulasi Rekanan Nusantara");
  assert.equal(row.partnerCode, "SRN");
  assert.equal(row.product, "Life Guard");
  assert.equal(row.policyNo, "POL-SRN-705-2026");
  assert.equal(row.status, "Review");
  assert.equal(row.workflowStatus, "Checker");
});

test("workflow status maps to the role that should own the default view", () => {
  assert.equal(defaultRoleForWorkflowStatus("Draft"), "Maker");
  assert.equal(defaultRoleForWorkflowStatus("Checker"), "Checker");
  assert.equal(defaultRoleForWorkflowStatus("Approval"), "Approver");
  assert.equal(defaultRoleForWorkflowStatus("Active"), "Approver");
});

test("workflow transitions preserve Maker, Checker, Approver handoff order", () => {
  assert.equal(nextWorkflowStatus("Maker", "Draft"), "Checker");
  assert.equal(nextWorkflowStatus("Checker", "Checker"), "Approval");
  assert.equal(nextWorkflowStatus("Approver", "Approval"), "Active");
  assert.equal(nextWorkflowStatus("Maker", "Checker"), "");
});

test("list status still follows the existing Draf/Review/Aktif grouping", () => {
  assert.equal(listStatusFromWorkflowStatus("Draft"), "Draf");
  assert.equal(listStatusFromWorkflowStatus("Checker"), "Review");
  assert.equal(listStatusFromWorkflowStatus("Approval"), "Review");
  assert.equal(listStatusFromWorkflowStatus("Active"), "Aktif");
});
