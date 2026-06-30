# Rekanan Configuration UX Design

Date: 2026-06-15

## Purpose

The Rekanan configuration page is a prototype reference for Group TI. Its main job is to communicate the operational workflow and required data shape for partner configuration, not to become a polished final production implementation.

The page should make it clear how Maker, Checker, and Approver work on the same Rekanan configuration, what each role can edit, and which fields are required before a configuration can move to the next status.

## Scope

This design covers only the product configuration page after a user has selected a Rekanan product.

In scope:

- The Rekanan configuration page layout.
- The four-step tab structure.
- Field grouping and labels.
- Validation timing and presentation.
- Role-based edit/read-only behavior.
- The Ringkasan review experience.
- Testing helper controls for the prototype.

Out of scope:

- The Rekanan list page.
- The product selection modal.
- Backend implementation.
- Authentication and real role permissions.
- Final Group TI technical architecture.

## UX Direction

Use an operational wizard style. The page should feel like a working internal process: fill, review, submit, hand off.

It should not feel like a landing page, marketing page, or large dashboard. Keep the UI direct, compact, and clear enough that Group TI can infer the business process from the prototype.

## Page Structure

The top of the page should be a thin working header:

- Title: `Konfigurasi Rekanan - <Nama Produk>`.
- Optional state in the title for detail or renewal modes, such as `Detail Rekanan` or `Perpanjang Rekanan`.
- Right-side icon tools only:
  - Fill simulation data.
  - Switch role view.
- No large hero header.
- No separate product/view/status summary strip.
- No long explanatory role text.

The main content uses four tabs:

- Informasi Umum
- Obyek Pertanggungan
- Wording & Klausula
- Ringkasan

Tabs should be freely clickable. Users can move between tabs even when required fields are incomplete.

## Field Strategy

The old partner configuration fields remain the source of truth because they reflect the backend-oriented data shape.

The prototype may improve labels and grouping, but it should not change the meaning of the data.

Important field groups:

- Informasi Umum:
  - Kode Tertanggung
  - Nama Tertanggung
  - NPWP
  - Alamat Korespondensi
  - Email Korespondensi
  - Kode Akuisisi
  - Nomor Polis Induk / Nomor PKS
  - Daftar QQ Tambahan
  - Tanggal Mulai Pertanggungan
  - Tanggal Akhir Pertanggungan
  - Unggah Dokumen PKS & Lampiran
- Obyek Pertanggungan:
  - Jenis Pertanggungan
  - Kode Produk
  - Batasan Usia Peserta - Minimal
  - Batasan Usia Peserta - Maksimal
- Nilai Pertanggungan sebagai section tersendiri
  - Kelas Risiko
  - Risk Exposure
  - Rate Premi
  - Premi Minimal
- Wording & Klausula:
  - Wording
  - Daftar klausula
  - Klausula tambahan
  - T&C Khusus Rekanan
- Ringkasan:
- Kelengkapan per tab.
- Identitas utama konfigurasi.
  - Status and role handoff state.
  - Fee fields.

## Nilai Pertanggungan Section

The Nilai Pertanggungan fields should be grouped because benefits A, B, and C are one conceptual package.

Fields:

- Kriteria Validasi Santunan
- Mata Uang
- Nilai Pertanggungan Meninggal Dunia (A) - Minimal
- Nilai Pertanggungan Meninggal Dunia (A) - Maksimal
- Nilai Pertanggungan Cacat Tetap (B) (% dari Meninggal Dunia)
- Nilai Pertanggungan Pengobatan (C) (% dari Meninggal Dunia)

Do not use short `NP` labels in visible UI. Keep `NPWP` unchanged because it is a different acronym.

## Validation Behavior

Do not show validation warnings on first page load.

Validation should appear only after the user attempts to continue, submit, or complete the current role action.

Validation should be presented near the relevant section or as a compact warning panel. It should guide the user to missing data without blocking tab navigation.

When validation has been attempted:

- Tabs with incomplete required fields may show a subtle indicator.
- The active tab may show the specific missing field list.
- The bottom action should remain visible, but final submission should not proceed until required fields are complete.

## Role and Status Behavior

The prototype should show workflow behavior through what the user can do, not through long explanatory text.

Statuses:

- Draf
- Checker
- Approver
- Aktif

Role behavior:

- Maker can edit while status is Draf.
- After Maker sends to Checker, Maker sees the submitted configuration as read-only.
- Checker can edit while status is Checker.
- Checker sends to Approver after review.
- Approver sees the configuration as read-only.
- Approver can approve the Rekanan into Aktif.

Read-only fields should remain legible. Use a slightly muted background and disabled interaction, but avoid making the form look broken or low contrast.

## Ringkasan

Ringkasan should be a real review page, not a leftover technical summary.

It should show:

- Completion status for each tab.
- Field identitas utama seperti tertanggung, polis induk, periode, dan produk.
- Current workflow status.
- Current role action.
- Fee fields:
  - Biaya Polis
  - Biaya Materai (Sesuai Star)
  - Diskon (%)
  - Brokerage / Komisi (%)

Avoid showing long raw detail blocks that repeat the form without adding review value.

## Primary Actions

Primary action labels depend on role and status:

- Maker in Draf: `Kirim ke Checker`
- Checker in Checker status: `Kirim ke Approver`
- Approver in Approver status: `Setujui Rekanan`

Secondary actions:

- `Simpan Draf` while editable.
- `Kembali` at the bottom of the form if needed.

Testing helper controls:

- Fill simulation data.
- Switch role view.

These should be icon-only helper tools in the header area. They are prototype aids, not business features.

## Design Constraints

- Keep the page visually aligned with the internal workspace and Promotion menu patterns.
- Use compact enterprise UI patterns.
- Avoid large decorative cards, hero areas, product images, and excessive explanatory copy.
- Preserve the old field data shape for backend alignment.
- Use Indonesian labels consistently.

## Acceptance Criteria

- The configuration page has no large header or hero section.
- The four tabs are visible and can be clicked in any order.
- Required warnings do not appear on initial load.
- Required warnings appear after the user attempts to continue or submit.
- Visible benefit labels use `Nilai Pertanggungan`, not `NP`.
- `NPWP` remains unchanged.
- Maker, Checker, and Approver show different edit/action behavior.
- Maker cannot edit after submitting to Checker.
- Checker can edit during Checker status.
- Approver is read-only and can approve.
- Ringkasan acts as a review page with completion and fee information.
- Testing helper controls remain small and icon-based.

## Implementation Notes

The current lightweight Rekanan page is the correct base. Future implementation should refine the existing page instead of restoring the older Partner Config Studio experience.

The implementation should keep changes scoped to:

- `src/portal/internal/menus/rekanan-config/RekananConfigPage.jsx`
- Rekanan workflow helpers when role/status behavior needs adjustment.
- Existing Rekanan tests for workflow and routing.

No unrelated menu or Promotion changes should be included in this UX pass.
