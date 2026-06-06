# Rekanan Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Rekanan UI so the internal workspace shows a Promotion-style partner configuration list, product picker modal, and lightweight four-step configuration form.

**Architecture:** Keep the existing staff workspace route key `add-partner` for URL compatibility, but change the visible label to `Rekanan`. Replace the current catalog-only `AddPartnerMenu.jsx` with a self-contained Rekanan screen that owns its local prototype state and follows `PromotionMenu.jsx` interaction patterns. Use browser validation for the rendered UI because the repo does not have a React component test harness.

**Tech Stack:** React 19, Vite, lucide-react, existing staff workspace menu components and CSS utility classes.

---

### Task 1: Navigation Contract

**Files:**
- Modify: `src/staff-workspace/staffWorkspaceNavigation.js`
- Modify: `src/staff-workspace/__tests__/staffWorkspaceNavigation.test.js`

- [ ] **Step 1: Write the failing test**

Add this test to `src/staff-workspace/__tests__/staffWorkspaceNavigation.test.js`:

```js
import { STAFF_NAV_ITEMS, portalMenuUrlFromUrl, readPortalMenuFromUrl } from "../staffWorkspaceNavigation.js";

test("partner menu is labeled Rekanan while keeping add-partner route key", () => {
  const item = STAFF_NAV_ITEMS.find((navItem) => navItem.key === "add-partner");

  assert.equal(item.label, "Rekanan");
  assert.equal(item.slug, "add-partner");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/staff-workspace/__tests__/staffWorkspaceNavigation.test.js`

Expected: FAIL because the current label is `Add Partner`.

- [ ] **Step 3: Implement the label change**

In `src/staff-workspace/staffWorkspaceNavigation.js`, change:

```js
{ key: "add-partner", slug: "add-partner", label: "Add Partner", icon: User },
```

to:

```js
{ key: "add-partner", slug: "add-partner", label: "Rekanan", icon: User },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/staff-workspace/__tests__/staffWorkspaceNavigation.test.js`

Expected: PASS.

### Task 2: Rekanan Screen

**Files:**
- Replace: `src/portal/internal/menus/AddPartnerMenu.jsx`

- [ ] **Step 1: Replace catalog screen with Rekanan list state**

Create a local `REKANAN_ROWS` array with one row per partner-product configuration. Include `partnerName`, `product`, `policyNo`, `channel`, `status`, `category`, `period`, `updatedAt`, and `pic`.

- [ ] **Step 2: Add Promotion-style filters**

Use two pill rows:

```js
const statusFilters = [
  { label: "Semua", count: REKANAN_ROWS.length },
  { label: "Aktif", count: REKANAN_ROWS.filter((row) => row.status === "Aktif").length },
  { label: "Draf", count: REKANAN_ROWS.filter((row) => row.status === "Draf").length },
  { label: "Review", count: REKANAN_ROWS.filter((row) => row.status === "Review").length },
];

const categoryFilters = [
  { label: "Semua", icon: CreditCard },
  { label: "Properti", icon: Building2 },
  { label: "Mobil", icon: Car },
  { label: "Motor", icon: Settings },
  { label: "Personal", icon: User },
  { label: "Lainnya", icon: FileText },
];
```

- [ ] **Step 3: Add Rekanan table**

Render columns: `Nama Rekanan`, `Produk`, `Polis Induk/PKS`, `Channel`, `Status`, `Periode`, `Aksi`.

Each row action button is `Kelola`, with menu items:
- `Lihat Detail`
- `Edit Rekanan`
- `Nonaktifkan` when status is `Aktif`
- `Aktifkan` otherwise

- [ ] **Step 4: Add product picker modal**

Clicking `+ Tambah Rekanan` opens a modal titled `Pilih Produk Rekanan`. Show four choices:
- `Life Guard`
- `Trip Guard`
- `Edu Protect`
- `Travel Safe`

Selecting a product closes the modal and opens the form mode for that product.

### Task 3: Lightweight Four-Step Form

**Files:**
- Modify: `src/portal/internal/menus/AddPartnerMenu.jsx`

- [ ] **Step 1: Add form mode state**

Add local state:

```js
const [mode, setMode] = useState("list");
const [selectedProduct, setSelectedProduct] = useState(null);
const [stepIndex, setStepIndex] = useState(0);
```

- [ ] **Step 2: Render the form when mode is form**

Show title `Tambah Rekanan - ${selectedProduct.title}` for create mode and `Edit Rekanan - ${row.product}` for edit mode. Render four steps:
- `Informasi Rekanan`
- `Polis Induk`
- `T&C Khusus`
- `Ringkasan`

- [ ] **Step 3: Add fields per step**

Use simple controlled inputs for:
- Informasi Rekanan: `Nama Rekanan`, `Kode Rekanan`, `Nomor PKS`, `Periode Kerja Sama`, `Channel`, `PIC / Email`.
- Polis Induk: `Produk`, `Nomor Polis Induk / PKS`, `Kode Produk`, `Plan`, `Rate`, `Biaya Polis`, `Biaya Admin`, `Biaya Meterai`, `Ringkasan Manfaat`.
- T&C Khusus: `Wording`, standard clause checkboxes, `T&C Khusus Rekanan`, `Catatan Underwriting`.
- Ringkasan: read-only preview and actions `Simpan Draf`, `Kirim Review`.

- [ ] **Step 4: Add navigation controls**

Add `Kembali`, `Lanjut`, `Simpan Draf`, and `Kirim Review` controls. `Kembali` from the first step returns to the list.

### Task 4: Verification

**Files:**
- None expected unless bugs are found.

- [ ] **Step 1: Run lint**

Run: `npm run lint`

Expected: PASS, or only pre-existing warnings that do not involve changed files.

- [ ] **Step 2: Run build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 3: Browser QA**

Start dev server with `npm run dev -- --host 127.0.0.1`. Open:

`http://127.0.0.1:5173/dashboard?journey=internal-workspace&menu=add-partner`

Verify:
- Sidebar label is `Rekanan`.
- Page title is `Rekanan`.
- List table renders instead of product catalog.
- Filters match Promotion pattern.
- `+ Tambah Rekanan` opens the four-product picker.
- Selecting `Life Guard` opens the four-step form.
- `Kelola` dropdown contains the expected actions.
- Desktop and mobile layouts do not clip core text.
