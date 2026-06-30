# Rekanan Configuration UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the Rekanan product configuration page into an operational prototype that clearly communicates tab completion, role/status behavior, validation timing, and final review.

**Architecture:** Keep the existing lightweight Rekanan configuration page as the UI owner. Add a small pure helper module for validation/completion/role UX so workflow behavior can be tested without rendering JSX. Update the page to consume those helpers and improve the Ringkasan tab into a real review page.

**Tech Stack:** React, Vite, lucide-react, Node test runner.

---

### Task 1: Extract Rekanan UX Helpers

**Files:**
- Create: `src/portal/internal/menus/rekanan-config/rekananConfigUx.js`
- Create: `src/staff-workspace/__tests__/rekananConfigUx.test.js`

- [ ] **Step 1: Write the failing helper tests**

```js
import assert from "node:assert/strict";
import test from "node:test";

import {
  buildStepValidationMessages,
  getRekananEditMode,
  getStepCompletion,
  getTabTone,
} from "../../portal/internal/menus/rekanan-config/rekananConfigUx.js";

const completeForm = {
  insuredCode: "009281",
  correspondenceEmail: "admin@rekanan.co.id",
  acquisitionCode: "110 - PS Perusahaan",
  masterPolicyNo: "P-MOMO-2026-001",
  startDate: "2026-07-01",
  endDate: "2027-06-30",
  pksDocumentName: "PKS.pdf",
  coverageType: "70501 - KECELAKAAN DIRI",
  ageMin: "5",
  ageMax: "65",
  npCriteria: "antara",
  currencyCode: "101 - RP.",
  npAMin: "10000000",
  riskClass: "Kelas III",
  riskExposure: "Tersebar",
  wordingType: "PSAKDI",
  clauses: ["Klausula 72 Jam"],
  policyFee: "25000",
};

test("Rekanan UX validation groups missing fields by tab", () => {
  const messages = buildStepValidationMessages({ ...completeForm, insuredCode: "", policyFee: "" });

  assert.deepEqual(messages[0], ["Kode tertanggung wajib diisi."]);
  assert.deepEqual(messages[3], ["Biaya polis wajib diisi."]);
});

test("Rekanan UX completion marks valid tabs complete and invalid tabs incomplete", () => {
  const completion = getStepCompletion(buildStepValidationMessages({ ...completeForm, ageMin: "", ageMax: "" }));

  assert.equal(completion[0].complete, true);
  assert.equal(completion[1].complete, false);
  assert.equal(completion[1].missingCount, 2);
});

test("Rekanan UX tab tone only shows errors after validation attempt", () => {
  const completion = getStepCompletion(buildStepValidationMessages({ ...completeForm, policyFee: "" }));

  assert.equal(getTabTone({ index: 3, activeIndex: 0, completion, validationAttempted: false }), "idle");
  assert.equal(getTabTone({ index: 3, activeIndex: 0, completion, validationAttempted: true }), "error");
  assert.equal(getTabTone({ index: 0, activeIndex: 0, completion, validationAttempted: true }), "activeComplete");
});

test("Rekanan edit mode follows Maker Checker Approver workflow", () => {
  assert.deepEqual(getRekananEditMode({ roleView: "Maker", configStatus: "Draft", detailOnly: false }), {
    canEdit: true,
    actionLabel: "Kirim ke Checker",
    modeLabel: "Editable",
  });
  assert.deepEqual(getRekananEditMode({ roleView: "Maker", configStatus: "Checker", detailOnly: false }), {
    canEdit: false,
    actionLabel: "",
    modeLabel: "Read only",
  });
  assert.deepEqual(getRekananEditMode({ roleView: "Approver", configStatus: "Approval", detailOnly: false }), {
    canEdit: false,
    actionLabel: "Setujui Rekanan",
    modeLabel: "Read only",
  });
});
```

- [ ] **Step 2: Run the helper tests and confirm they fail**

Run:

```bash
node --test src\staff-workspace\__tests__\rekananConfigUx.test.js
```

Expected: fail because `rekananConfigUx.js` does not exist.

- [ ] **Step 3: Implement the helper module**

Implement:

```js
import { nextWorkflowStatus } from "../rekananWorkflow.js";

export function buildStepValidationMessages(form) {
  return [
    [
      !form.insuredCode && "Kode tertanggung wajib diisi.",
      !form.correspondenceEmail && "Email korespondensi wajib diisi.",
      !form.acquisitionCode && "Kode akuisisi wajib dipilih.",
      !form.masterPolicyNo && "Nomor polis induk / nomor PKS wajib diisi.",
      !form.startDate && "Tanggal mulai pertanggungan wajib diisi.",
      !form.endDate && "Tanggal akhir pertanggungan wajib diisi.",
      !form.pksDocumentName && "Dokumen PKS & lampiran wajib diunggah.",
    ].filter(Boolean),
    [
      !form.coverageType && "Jenis pertanggungan wajib dipilih.",
      !form.ageMin && "Usia minimum peserta wajib diisi.",
      !form.ageMax && "Usia maksimum peserta wajib diisi.",
      Number(form.ageMin || 0) > Number(form.ageMax || 0) && "Minimal usia tidak boleh melebihi maksimal.",
      !form.npCriteria && "Kriteria validasi santunan wajib dipilih.",
      !form.currencyCode && "Mata uang wajib dipilih.",
      !form.npAMin && "Nilai pertanggungan meninggal dunia wajib diisi.",
      !form.riskClass && "Kelas risiko wajib dipilih.",
      !form.riskExposure && "Risk exposure wajib dipilih.",
    ].filter(Boolean),
    [!form.wordingType && "Wording wajib dipilih.", !(form.clauses || []).length && "Minimal satu klausula wajib dipilih."].filter(Boolean),
    [!form.policyFee && "Biaya polis wajib diisi."].filter(Boolean),
  ];
}

export function getStepCompletion(stepValidationMessages) {
  return stepValidationMessages.map((messages) => ({
    complete: messages.length === 0,
    missingCount: messages.length,
  }));
}

export function getTabTone({ index, activeIndex, completion, validationAttempted }) {
  if (index === activeIndex && completion[index]?.complete) return "activeComplete";
  if (index === activeIndex) return "active";
  if (validationAttempted && !completion[index]?.complete) return "error";
  if (completion[index]?.complete) return "complete";
  return "idle";
}

export function getRekananEditMode({ roleView, configStatus, detailOnly }) {
  const canEdit = !detailOnly && ((roleView === "Maker" && configStatus === "Draft") || (roleView === "Checker" && configStatus === "Checker"));
  const actionLabel = detailOnly ? "" : roleView === "Maker" && configStatus === "Draft" ? "Kirim ke Checker" : roleView === "Checker" && configStatus === "Checker" ? "Kirim ke Approver" : roleView === "Approver" && configStatus === "Approval" ? "Setujui Rekanan" : "";

  return {
    canEdit,
    actionLabel,
    modeLabel: canEdit ? "Editable" : "Read only",
  };
}
```

- [ ] **Step 4: Run helper tests and confirm they pass**

Run:

```bash
node --test src\staff-workspace\__tests__\rekananConfigUx.test.js
```

Expected: pass.

### Task 2: Wire Validation, Tab Indicators, and Role Mode Into the Page

**Files:**
- Modify: `src/portal/internal/menus/rekanan-config/RekananConfigPage.jsx`
- Test: `src/staff-workspace/__tests__/rekananConfigUx.test.js`

- [ ] **Step 1: Import helper functions**

Import `buildStepValidationMessages`, `getRekananEditMode`, `getStepCompletion`, and `getTabTone`.

- [ ] **Step 2: Replace local validation arrays with helper output**

Use:

```js
const stepValidationMessages = buildStepValidationMessages(form);
const stepCompletion = getStepCompletion(stepValidationMessages);
const currentStepErrors = stepValidationMessages[stepIndex] || [];
const { canEdit, actionLabel: finalActionLabel } = getRekananEditMode({ roleView, configStatus, detailOnly });
const canSubmit = Boolean(finalActionLabel) && !currentStepErrors.length;
```

- [ ] **Step 3: Persist validation attempt state**

Replace `showValidationNotice` with `validationAttempted`.

Set `validationAttempted` to `true` when the user clicks `Lanjut` or the final action and the current tab has missing fields.

Show `RequiredItemsNotice` when:

```js
canEdit && validationAttempted && currentStepErrors.length > 0
```

- [ ] **Step 4: Update tab indicators**

Use `getTabTone` per tab to decide dot, background, and icon styling.

Expected visible behavior:

- Initial load: no error indicators.
- After validation attempt: incomplete tabs show a small amber indicator.
- Complete tabs show a check icon.
- Active tab keeps the blue active underline.

- [ ] **Step 5: Add a non-navigating save draft action**

Implement `saveDraft()` to call:

```js
onStatusChange?.(configStatus, buildSubmittedForm(form));
```

Show a small inline `Draf tersimpan` state after clicking save.

### Task 3: Convert Ringkasan Into a Review Page

**Files:**
- Modify: `src/portal/internal/menus/rekanan-config/RekananConfigPage.jsx`

- [ ] **Step 1: Add compact review components**

Add local components:

- `SummaryTile`
- `CompletionRow`

Use them only in `RekananConfigPage.jsx`.

- [ ] **Step 2: Replace Ringkasan content**

Ringkasan should show:

- Completion status per tab.
- Tertanggung.
- Polis Induk / PKS.
- Periode.
- Produk.
- Workflow status.
- Role action.
- Fee fields.

- [ ] **Step 3: Keep technical details out**

Do not restore the removed long raw rows such as detailed benefits, klausula list, or T&C blocks in Ringkasan.

- [ ] **Step 4: Verify final UI behavior**

Run:

```bash
npm.cmd run build
node --test src\staff-workspace\__tests__\rekananConfigUx.test.js src\staff-workspace\__tests__\rekananWorkflow.test.js src\staff-workspace\__tests__\rekananPartnerStudio.test.js
```

Expected: all pass.

### Task 4: Final Verification and Commit

**Files:**
- Modify: `docs/superpowers/plans/2026-06-15-rekanan-configuration-ux-implementation.md`
- Modify: all files changed by Tasks 1-3

- [ ] **Step 1: Run full verification commands**

Run:

```bash
npm.cmd run build
node --test src\staff-workspace\__tests__\rekananConfigUx.test.js src\staff-workspace\__tests__\rekananWorkflow.test.js src\staff-workspace\__tests__\rekananPartnerStudio.test.js
```

- [ ] **Step 2: Review diff**

Run:

```bash
git diff -- src\portal\internal\menus\rekanan-config src\staff-workspace\__tests__ docs\superpowers\plans
```

- [ ] **Step 3: Commit and push**

Commit message:

```bash
git commit -m "Refine Rekanan configuration UX"
```

Push:

```bash
git push origin codex/rekanan-partner-studio
```
