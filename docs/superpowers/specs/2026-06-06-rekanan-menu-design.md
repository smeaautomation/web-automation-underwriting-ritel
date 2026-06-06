# Rekanan Menu Redesign

## Context

The current internal workspace menu item `Add Partner` renders a product catalog. That does not match the intended business purpose. The feature should manage B2B2C partner product configurations: a partner may have a master policy or PKS, special terms and conditions, and product-specific configuration that later becomes the basis for realization in other existing transaction flows.

The menu should be renamed to `Rekanan`. The page title should also be `Rekanan`.

## Goals

- Replace the current product-catalog first screen with a list-oriented Rekanan control room.
- Keep one row equal to one partner-product configuration.
- Match the visual and interaction pattern of the existing Promotion menu where practical.
- Add a lightweight creation flow: product picker modal first, then a full-page form.
- Keep realization out of this form because realization belongs to existing downstream menus or flows.

## Main Rekanan Page

The Rekanan page shows existing partner-product configurations in a table/list layout similar to Promotion.

Header:
- Title: `Rekanan`
- Primary action: `+ Tambah Rekanan`
- Subtitle: `Kelola konfigurasi rekanan, polis induk/PKS, dan ketentuan khusus produk.`

Filters follow the existing Promosi/Promotion menu pattern:
- Status filter follows Promotion style: `Semua`, `Aktif`, `Draf`, `Review`.
- Category filter follows Promotion style: `Semua Produk`, `Personal`, `Properti`, `Kendaraan`, `Lainnya`.
- Search supports partner name, product name, master policy number, and PKS number.

Table columns:
- `Nama Rekanan`
- `Produk`
- `Polis Induk/PKS`
- `Channel`
- `Status`
- `Periode`
- `Aksi`

Status values:
- `Aktif`: configuration is approved and available as a reference.
- `Draf`: configuration is still being prepared.
- `Review`: configuration is waiting for review or approval.

Row actions follow Promotion:
- Button label: `Kelola`
- Dropdown items: `Lihat Detail`, `Edit Rekanan`, and `Nonaktifkan` or `Aktifkan` depending on status.

## Add Rekanan Flow

Clicking `+ Tambah Rekanan` opens a small product picker modal. The modal is only for selecting the product template; it does not collect configuration data.

Initial product choices:
- `Life Guard`
- `Trip Guard`
- `Edu Protect`
- `Travel Safe`

After the user chooses a product, the modal closes and the user navigates to a full-page lightweight configuration form for that product.

## Lightweight Configuration Form

The form is newly built rather than reusing the full `PartnerConfigStudio` UI. It may reuse business concepts and data labels from `PartnerConfigStudio`, but the user experience should be simpler and scoped to the Rekanan workflow.

The form uses four steps:

1. `Informasi Rekanan`
   - Partner name.
   - Partner code.
   - PKS number.
   - Cooperation period.
   - Channel.
   - PIC and email.

2. `Polis Induk`
   - Selected product.
   - Master policy number or PKS.
   - Product code.
   - Plan.
   - Rate.
   - Policy, admin, and stamp duty fees when relevant.
   - Benefit summary.

3. `T&C Khusus`
   - Wording.
   - Standard clause checklist.
   - Partner-specific special terms and conditions.
   - Underwriting note.

4. `Ringkasan`
   - Read-only preview of the configuration.
   - Actions: `Simpan Draf` and `Kirim Review`.

The form may differ by product in later iterations. The initial implementation should keep a shared shell and allow product-specific field sections where necessary.

## Navigation Behavior

- Sidebar label changes from `Add Partner` to `Rekanan`.
- Existing URLs may continue to use `menu=add-partner` internally for compatibility, but the visible label should be `Rekanan`.
- Opening the Rekanan page should show the list view, not the product catalog.
- Choosing `Edit Rekanan` opens the lightweight form for the selected row.
- Choosing `Lihat Detail` opens a read-only view or modal consistent with Promotion behavior.

## Data Model For UI Prototype

Each Rekanan list row should represent one configuration:

- Partner name.
- Product name using the same naming as Promotion.
- Master policy or PKS number.
- Channel.
- Status: `Aktif`, `Draf`, or `Review`.
- Period.
- Last update or owner may be shown as supporting detail if space allows.

Example rows:
- `PT Momotrip Axia Indonesia`, `Life Guard`, `P-MOMO-2026-001`, `Partner Portal`, `Aktif`.
- `PT Momotrip Axia Indonesia`, `Trip Guard`, `PKS-TRIP-2026-014`, `Internal Assisted`, `Review`.
- `PT Momotrip Axia Indonesia`, `Travel Safe`, `P-MOMO-2026-001`, `Partner Portal`, `Draf`.

## Validation And Testing

Implementation should verify:

- The `Rekanan` sidebar item and page title render correctly.
- The Rekanan page initially shows the list view.
- Filters match the Promotion menu pattern.
- `+ Tambah Rekanan` opens a product picker modal with the four initial products.
- Selecting a product opens the lightweight four-step form.
- Row `Kelola` actions are present and match the Promotion action pattern.
- Desktop and mobile layouts avoid clipping or overlapping text.

## Out Of Scope

- Building the downstream realization process.
- Replacing all `PartnerConfigStudio` functionality.
- Implementing a full mapping engine for partner payloads.
- Persisting real backend data.
- Changing existing Promotion behavior.
