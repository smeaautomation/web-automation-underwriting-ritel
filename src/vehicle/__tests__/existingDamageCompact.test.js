import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const motorLatestSource = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");
const multiVehicleSource = readFileSync(new URL("../MultiVehicleFlow.jsx", import.meta.url), "utf8");
const multiVehicleDomainSource = readFileSync(new URL("../multiVehicleDomain.js", import.meta.url), "utf8");
const vehicleShareTokenStoreSource = readFileSync(new URL("../../vehicleShareTokenStore.js", import.meta.url), "utf8");
const vehicleFlowUiSource = readFileSync(new URL("../../vehicleFlowUi.tsx", import.meta.url), "utf8");
const carDomainSource = readFileSync(new URL("../../carDomain.js", import.meta.url), "utf8");
const propertyPrototypeSource = readFileSync(new URL("../../PropertyPrototype.jsx", import.meta.url), "utf8");
const propertyExternalPrototypeSource = readFileSync(new URL("../../PropertyExternalPrototype.jsx", import.meta.url), "utf8");
const multiPropertySource = readFileSync(new URL("../../property/MultiPropertyFlow.jsx", import.meta.url), "utf8");

test("vehicle existing damage uses compact customer-facing copy without redundant row label", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.match(source, /Kerusakan pada kendaraan saat ini\?<span className="text-\[#F5A623\]"> \*<\/span><\/div>\s*<div className="mt-0\.5 text-\[11px\] leading-4 text-slate-500">Contoh: baret, penyok, retak kaca, lampu pecah\.<\/div>/);
    assert.doesNotMatch(source, /Kerusakan sebelum polis/);
    assert.doesNotMatch(source, /Kerusakan saat ini/);
    assert.doesNotMatch(source, /Ada kerusakan pada kendaraan\?/);
  }
});

test("additional equipment question includes compact examples", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.match(source, /Aksesori\/perlengkapan non-standar pada kendaraan\?<span className="text-\[#F5A623\]"> \*<\/span><\/div>\s*<div className="mt-0\.5 text-\[11px\] leading-4 text-slate-500">Contoh: dashcam, audio tambahan, velg non-standar\.<\/div>/);
    assert.doesNotMatch(source, /Perlengkapan tambahan/);
    assert.doesNotMatch(source, /Ada aksesori non-standar\?/);
    assert.doesNotMatch(source, /Apakah ada aksesori non-standar\?/);
  }
});

test("single vehicle existing damage captures damage area before photos", () => {
  assert.match(motorLatestSource, /FieldLabel label="Area kerusakan"/);
  assert.match(motorLatestSource, /underwriting\.existingDamageDescription/);
});

test("claim history uses compact question copy after existing damage", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    const damageIndex = source.indexOf("Kerusakan pada kendaraan saat ini?");
    const claimIndex = source.indexOf("Klaim asuransi kendaraan dalam 3 tahun terakhir?");

    assert.ok(damageIndex >= 0, "existing damage compact question should be present");
    assert.ok(claimIndex > damageIndex, "claim history question should render after existing damage");
    assert.match(source, /Klaim asuransi kendaraan dalam 3 tahun terakhir\?<span className="text-\[#F5A623\]"> \*<\/span><\/div>\s*<div className="mt-0\.5 text-\[11px\] leading-4 text-slate-500">Termasuk klaim yang disetujui, ditolak, atau masih diproses\.<\/div>/);
    assert.match(source, /Jumlah klaim/);
    assert.doesNotMatch(source, /Ada klaim asuransi dalam 3 tahun terakhir\?/);
    assert.doesNotMatch(source, /Pernah diajukan klaim asuransi dalam 3 tahun terakhir\?/);
    assert.doesNotMatch(source, /Centang jika kendaraan pernah diajukan klaim/);
  }
});

test("single vehicle advanced questions are grouped in advanced vehicle information", () => {
  assert.match(motorLatestSource, /aria-label="Pertanyaan kendaraan lanjutan"/);

  const coverageIndex = motorLatestSource.indexOf("Jangka Waktu Pertanggungan (Mulai)");
  const groupIndex = motorLatestSource.indexOf('aria-label="Pertanyaan kendaraan lanjutan"');
  const equipmentIndex = motorLatestSource.indexOf("Aksesori/perlengkapan non-standar pada kendaraan?", groupIndex);
  const damageIndex = motorLatestSource.indexOf("Kerusakan pada kendaraan saat ini?", groupIndex);
  const claimIndex = motorLatestSource.indexOf("Klaim asuransi kendaraan dalam 3 tahun terakhir?", groupIndex);

  assert.ok(groupIndex > coverageIndex, "material fact questions should follow coverage information");
  assert.ok(equipmentIndex > groupIndex, "equipment question should be in the advanced vehicle question group");
  assert.ok(damageIndex > equipmentIndex, "damage question should follow equipment question");
  assert.ok(claimIndex > damageIndex, "claim question should follow damage question");
});

test("single vehicle page two matches multi vehicle two-section structure", () => {
  const stepTwoIndex = motorLatestSource.indexOf("const renderStepTwoContent");
  const policyIndex = motorLatestSource.indexOf("Informasi Calon Pemegang Polis Lanjutan", stepTwoIndex);
  const vehicleIndex = motorLatestSource.indexOf("Informasi Kendaraan Lanjutan", policyIndex);
  const coverageIndex = motorLatestSource.indexOf("Jangka Waktu Pertanggungan (Mulai)", vehicleIndex);
  const conditionIndex = motorLatestSource.indexOf("Kondisi & riwayat kendaraan", coverageIndex);
  const photoIndex = motorLatestSource.indexOf("Foto Kondisi Kendaraan Saat Ini", conditionIndex);
  const confirmationIndex = motorLatestSource.indexOf("!isInternalMode", photoIndex);

  assert.ok(policyIndex > stepTwoIndex, "policy holder section should use the advanced policy holder title");
  assert.ok(vehicleIndex > policyIndex, "advanced vehicle section should follow policy holder section");
  assert.ok(coverageIndex > vehicleIndex, "coverage should be a subsection inside advanced vehicle information");
  assert.ok(conditionIndex > coverageIndex, "vehicle condition and history should follow coverage inside advanced vehicle information");
  assert.ok(photoIndex > conditionIndex, "standard vehicle photos should sit under vehicle condition and history");
  assert.ok(confirmationIndex > photoIndex, "data confirmation should stay after the two page-two sections");
  assert.doesNotMatch(motorLatestSource, /Data Pemegang Polis/);
  assert.doesNotMatch(motorLatestSource, /Data Kendaraan/);
  assert.doesNotMatch(motorLatestSource, /Informasi Pertanggungan/);
  assert.doesNotMatch(motorLatestSource, /<div className="rounded-\[16px\] border border-\[#D8E1EA\] bg-\[#F8FBFE\] px-4 py-4 md:px-5">\s*<div className="space-y-4">\s*<div>\s*<div className="text-\[18px\] font-bold tracking-tight text-slate-900">Foto Kendaraan<\/div>/);
});

test("single vehicle page two separates vehicle data from condition history", () => {
  const vehicleIndex = motorLatestSource.indexOf("Informasi Kendaraan Lanjutan");
  const coverageIndex = motorLatestSource.indexOf("Jangka Waktu Pertanggungan (Mulai)", vehicleIndex);
  const dataVehicleIndex = motorLatestSource.indexOf(">Data kendaraan</div>", coverageIndex);
  const plateIndex = motorLatestSource.indexOf("Nomor Polisi / TNKB", dataVehicleIndex);
  const conditionIndex = motorLatestSource.indexOf("Kondisi & riwayat kendaraan", plateIndex);

  assert.ok(coverageIndex > vehicleIndex, "coverage period should sit directly under advanced vehicle title");
  assert.ok(dataVehicleIndex > coverageIndex, "vehicle data subheading should follow coverage period");
  assert.ok(plateIndex > dataVehicleIndex, "plate field should sit under vehicle data subheading");
  assert.ok(conditionIndex > plateIndex, "condition/history should follow vehicle identity data");
});

test("single vehicle page two sections use plain white cards like step one", () => {
  assert.match(motorLatestSource, /rounded-\[24px\] border border-\[#D8E1EA\] bg-white p-4 shadow-sm md:p-5">\s*<div className="space-y-4">\s*<div className="text-\[18px\] font-bold tracking-tight text-slate-900">Informasi Calon Pemegang Polis Lanjutan/);
  assert.match(motorLatestSource, /rounded-\[24px\] border border-\[#D8E1EA\] bg-white p-4 shadow-sm md:p-5">\s*<div className="space-y-4">\s*<div className="text-\[18px\] font-bold tracking-tight text-slate-900">Informasi Kendaraan Lanjutan<\/div>\s*<div className="grid gap-4 md:grid-cols-2">\s*<div>\s*<FieldLabel label="Jangka Waktu Pertanggungan \(Mulai\)" required \/>/);
  assert.doesNotMatch(motorLatestSource, /rounded-\[16px\] border border-\[#D8E1EA\] bg-\[#F8FBFE\][\s\S]*?Informasi Calon Pemegang Polis Lanjutan/);
  assert.doesNotMatch(motorLatestSource, /rounded-\[16px\] border border-\[#D8E1EA\] bg-\[#F8FBFE\][\s\S]*?Informasi Kendaraan Lanjutan/);
});

test("single vehicle standard photos are the fourth condition card", () => {
  const groupIndex = motorLatestSource.indexOf('aria-label="Pertanyaan kendaraan lanjutan"');
  const claimIndex = motorLatestSource.indexOf("Klaim asuransi kendaraan dalam 3 tahun terakhir?", groupIndex);
  const photoIndex = motorLatestSource.indexOf("Foto Kondisi Kendaraan Saat Ini", claimIndex);
  const photoListIndex = motorLatestSource.indexOf('aria-label="Daftar foto kendaraan standar"', photoIndex);
  const groupEndIndex = motorLatestSource.indexOf("!isInternalMode", photoListIndex);

  assert.ok(photoIndex > claimIndex, "standard photo card should follow the claim history card");
  assert.ok(photoListIndex > photoIndex, "standard photo list should be inside the standard photo card");
  assert.ok(groupEndIndex > photoListIndex, "standard photos should stay inside the condition/history area");
  assert.match(motorLatestSource, /<div className="space-y-2 pt-1">\s*<div className="flex flex-col gap-0\.5 sm:flex-row sm:items-center sm:justify-between">\s*<div className="text-\[14px\] font-semibold tracking-tight text-slate-900">Foto Kondisi Kendaraan Saat Ini<span className="text-\[#F5A623\]"> \*<\/span><\/div>/);
  assert.doesNotMatch(motorLatestSource, /Foto Kondisi Kendaraan Saat Pengajuan/);
  assert.doesNotMatch(motorLatestSource, /<div className="border-t border-\[#D8E1EA\] pt-3">\s*<div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">\s*<div className="text-\[14px\] font-bold tracking-tight text-slate-900">Foto Kondisi Kendaraan Saat Ini<\/div>/);
  assert.doesNotMatch(motorLatestSource, /Buka kamera untuk mencatat kondisi kendaraan saat pengajuan\./);
  assert.doesNotMatch(motorLatestSource, /Tersimpan untuk verifikasi\./);
});

test("single vehicle advanced questions use compact spacing", () => {
  assert.match(motorLatestSource, /aria-label="Pertanyaan kendaraan lanjutan" className="space-y-2 pt-1"/);
  assert.match(motorLatestSource, /rounded-\[10px\] border border-\[#D8E1EA\] bg-white px-2\.5 py-2/);
  assert.match(motorLatestSource, /text-\[12px\] font-medium leading-5 text-slate-700 md:text-\[13px\]/);
  assert.match(motorLatestSource, /grid grid-cols-2 gap-1\.5 md:w-\[176px\]/);
  assert.doesNotMatch(motorLatestSource, /aria-label="Pertanyaan kendaraan lanjutan" className="space-y-4"/);
  assert.doesNotMatch(motorLatestSource, /rounded-xl border border-\[#D8E1EA\] bg-white p-2\.5/);
  assert.doesNotMatch(motorLatestSource, /text-\[11px\] leading-4 text-slate-500">Ada aksesori non-standar/);
});

test("single vehicle equipment requires both detail and total value", () => {
  assert.match(motorLatestSource, /FieldLabel label="Rincian" compact required/);
  assert.match(motorLatestSource, /Total nilai<span className="text-\[#F5A623\]"> \*<\/span>/);
  assert.match(motorLatestSource, /equipmentInclusion === "included" && equipmentDeclaredAmount > 0/);
  assert.match(motorLatestSource, /Total nilai perlengkapan tambahan belum diisi\./);
});

test("existing damage explains prior damage is recorded as initial condition", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.match(source, /Kerusakan dicatat sebagai kondisi awal; klaim mengikuti ketentuan polis\./);
    assert.doesNotMatch(source, /Dicatat sebagai kondisi awal polis\. Klaim tetap mengikuti ketentuan polis\./);
  }
});

test("single vehicle page two uses compact OCR rows", () => {
  assert.match(motorLatestSource, /Unggah KTP/);
  assert.match(motorLatestSource, /Unggah ulang/);
  assert.doesNotMatch(motorLatestSource, />STNK<\/div>/);
  assert.match(motorLatestSource, /Unggah STNK/);
  assert.match(motorLatestSource, /Informasi Kendaraan Lanjutan[\s\S]*?onClick=\{captureStnk\}[\s\S]*?className="inline-flex h-10 w-\[124px\] shrink-0 items-center justify-center gap-2 rounded-\[8px\] border border-\[#D5DDE6\] bg-white px-3 text-\[12px\] font-semibold text-\[#0A4D82\] hover:bg-\[#F8FBFE\]"[\s\S]*?\{selected\.stnkRead \? "Unggah ulang" : "Unggah STNK"\}/);
  assert.doesNotMatch(motorLatestSource, /<FileText className="h-3\.5 w-3\.5 text-\[#0A4D82\]" \/>\s*<div>KTP<\/div>/);
  assert.doesNotMatch(motorLatestSource, /Verifikasi KTP/);
  assert.doesNotMatch(motorLatestSource, /Gunakan Foto KTP/);
  assert.doesNotMatch(motorLatestSource, /Ambil foto KTP/);
  assert.doesNotMatch(motorLatestSource, /Isi otomatis dengan foto KTP/);
});

test("single vehicle KTP defaults to manual entry with optional upload", () => {
  assert.match(motorLatestSource, /ui: \{ extOpen: false, dataMode: "manual", stnkMode: "manual" \}/);
  assert.match(motorLatestSource, /const canShowInsuredStepTwoFields = true;/);
  assert.match(motorLatestSource, /documentChecks\[flowType\]\?\.ktp\?\.status !== "idle"/);
  assert.match(motorLatestSource, /const idNumberDigits = digitsOnly\(selected\?\.insured\.nik \|\| ""\);/);
  assert.match(motorLatestSource, /const idNumberRequirementMet = selected\?\.insured\.customerType === "Perusahaan \/ Badan Usaha" \? idNumberDigits\.length >= 15 : idNumberDigits\.length === 16;/);
  assert.match(motorLatestSource, /FieldLabel label=\{selected\.insured\.customerType === "Perusahaan \/ Badan Usaha" \? "NPWP" : "NIK"\} required/);
  assert.match(motorLatestSource, /<div className="md:col-span-2">\s*<FieldLabel label=\{selected\.insured\.customerType === "Perusahaan \/ Badan Usaha" \? "NPWP" : "NIK"\} required \/>/);
  assert.match(motorLatestSource, /<div className="grid gap-2 md:grid-cols-\[minmax\(0,1fr\)_auto\] md:items-center">\s*<TextInput value=\{selected\.insured\.nik\}/);
  assert.match(motorLatestSource, /onClick=\{captureKtp\}[\s\S]*?className="inline-flex h-10 w-\[124px\] shrink-0 items-center justify-center gap-2 rounded-\[8px\]/);
  assert.doesNotMatch(motorLatestSource, /<TextInput value=\{selected\.insured\.nik\}[\s\S]*?className="pr-32"/);
  assert.doesNotMatch(motorLatestSource, /className="absolute right-1 top-1 inline-flex h-8/);
  assert.match(motorLatestSource, /\{selected\.ktpRead \? "Unggah ulang" : "Unggah KTP"\}/);
  assert.doesNotMatch(motorLatestSource, /<label className="text-\[13px\] font-semibold text-slate-800">\s*\{selected\.insured\.customerType === "Perusahaan \/ Badan Usaha" \? "NPWP" : "NIK"\}/);
  assert.doesNotMatch(motorLatestSource, /onClick=\{\(\) => setAt\(flowType, "ui\.dataMode", "manual"\)\}/);
});

test("single vehicle address uses a map button beside the address field", () => {
  assert.match(motorLatestSource, /FieldLabel label="Alamat Calon Pemegang Polis"/);
  assert.match(motorLatestSource, /<div className="grid gap-2 md:grid-cols-\[minmax\(0,1fr\)_auto\] md:items-center">\s*<TextInput[\s\S]*?placeholder="Ketik alamat calon pemegang polis"[\s\S]*?className="inline-flex h-10 w-\[124px\] shrink-0 items-center justify-center gap-2 rounded-\[8px\][\s\S]*?Pilih di Peta/);
  assert.doesNotMatch(motorLatestSource, /Ambil Lokasi Sekarang/);
  assert.doesNotMatch(motorLatestSource, /Lokasi calon pemegang polis tersimulasi - Jl\. Pahlawan/);
  assert.doesNotMatch(motorLatestSource, /<div className="flex flex-wrap gap-2\.5">[\s\S]*?Pilih di Peta/);
});

test("multi vehicle KTP upload aligns with full width NIK field", () => {
  // Ikon field dipindah ke FieldLabel (samakan dengan ESPPA) — FieldLabel NIK/NPWP
  // sekarang membawa prop `icon` juga, jadi regex-nya tidak lagi berhenti tepat di "required />".
  assert.match(multiVehicleSource, /<div className="md:col-span-2">\s*<FieldLabel label=\{policyForm\.customerType === "Perusahaan \/ Badan Usaha" \? "NPWP" : "NIK"\} required icon=\{/);
  assert.match(multiVehicleSource, /<div className="grid gap-2 md:grid-cols-\[minmax\(0,1fr\)_auto\] md:items-center">\s*<TextInput[\s\S]*?placeholder=\{policyForm\.customerType === "Perusahaan \/ Badan Usaha" \? "NPWP" : "NIK"\}[\s\S]*?w-\[124px\][\s\S]*?Unggah KTP/);
});

test("single vehicle OCR rows do not show scan status helper text", () => {
  assert.doesNotMatch(motorLatestSource, /Berhasil dibaca/);
  assert.doesNotMatch(motorLatestSource, /Data tetap bisa dikoreksi manual/);
  assert.doesNotMatch(motorLatestSource, /Data kendaraan tetap bisa dikoreksi/);
  assert.doesNotMatch(motorLatestSource, /Ambil foto untuk isi otomatis data pemegang polis/);
  assert.doesNotMatch(motorLatestSource, /Ambil foto untuk isi otomatis data kendaraan/);
});

test("STNK is an assistive upload and vehicle fields stay editable", () => {
  {
    const vehicleSectionIndex = motorLatestSource.indexOf("Informasi Kendaraan Lanjutan");
    const uploadIndex = motorLatestSource.indexOf("Unggah STNK", vehicleSectionIndex);
    const plateIndex = motorLatestSource.indexOf("Nomor Polisi / TNKB", vehicleSectionIndex);
    const chassisIndex = motorLatestSource.indexOf("Nomor Rangka", vehicleSectionIndex);
    const engineIndex = motorLatestSource.indexOf("Nomor Mesin", vehicleSectionIndex);

    assert.ok(vehicleSectionIndex >= 0, "single advanced vehicle section should exist");
    assert.ok(plateIndex > vehicleSectionIndex, "single plate field should stay visible in advanced vehicle section");
    assert.ok(uploadIndex > plateIndex, "single STNK upload action should sit beside the plate field");
    assert.ok(chassisIndex > uploadIndex, "single chassis field should stay visible after STNK upload action");
    assert.ok(engineIndex > uploadIndex, "single engine field should stay visible after STNK upload action");
    assert.match(motorLatestSource, /FieldLabel label="Nomor Polisi \/ TNKB" \/>[\s\S]*?<div className="grid gap-2 md:grid-cols-\[minmax\(0,1fr\)_auto\] md:items-center">[\s\S]*?<TextInput[\s\S]*?value=\{selected\.vehicle\.plateNumber\}[\s\S]*?onClick=\{captureStnk\}[\s\S]*?\{selected\.stnkRead \? "Unggah ulang" : "Unggah STNK"\}/);
    assert.doesNotMatch(motorLatestSource, />STNK<\/div>/);
  }

  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.doesNotMatch(source, /Data tetap bisa dikoreksi\./);
    assert.match(source, /Unggah STNK/);
    assert.match(source, /Unggah ulang/);
    assert.doesNotMatch(source, /Verifikasi STNK/);
    assert.doesNotMatch(source, /Data STNK/);
    assert.doesNotMatch(source, /Ambil foto STNK/);
    assert.doesNotMatch(source, /ui\.stnkMode", "manual/);
    assert.doesNotMatch(source, /canShowStnkVehicleFields/);
  }
});

test("multi vehicle STNK upload sits beside the plate field", () => {
  assert.match(multiVehicleSource, /FieldLabel label="Nomor Polisi \/ TNKB" required \/>[\s\S]*?<div className="grid gap-2 md:grid-cols-\[minmax\(0,1fr\)_auto\] md:items-center">[\s\S]*?<TextInput value=\{vehicle\.vehicle\.plateNumber\}[\s\S]*?onClick=\{captureStnk\}[\s\S]*?\{stnkUploaded \? "Unggah ulang" : "Unggah STNK"\}/);
  assert.doesNotMatch(multiVehicleSource, /<div className="mb-4 flex justify-end">[\s\S]*?\{stnkUploaded \? "Unggah ulang" : "Unggah STNK"\}/);
});

test("vehicle flows do not collect vehicle color", () => {
  for (const source of [motorLatestSource, multiVehicleSource, multiVehicleDomainSource]) {
    assert.doesNotMatch(source, /Warna Kendaraan/);
    assert.doesNotMatch(source, /vehicle\.color/);
    assert.doesNotMatch(source, /color:/);
  }
});

test("single vehicle imports the STNK upload icon used in page two", () => {
  assert.match(motorLatestSource, /import \{[\s\S]*?\bUpload,[\s\S]*?\} from "lucide-react";/);
  assert.match(motorLatestSource, /<Upload className="h-3\.5 w-3\.5" \/>/);
});

test("single vehicle material facts are compact without a subsection title", () => {
  assert.doesNotMatch(motorLatestSource, /Fakta Material Kendaraan/);
  assert.doesNotMatch(motorLatestSource, /Jawab 3 pertanyaan berikut sesuai kondisi kendaraan\./);
  assert.doesNotMatch(motorLatestSource, /Centang hanya jika kondisi berikut berlaku\./);
  assert.match(motorLatestSource, /<div className="text-\[14px\] font-semibold tracking-tight text-slate-900">Kondisi & riwayat kendaraan<\/div>/);
  assert.doesNotMatch(motorLatestSource, /text-\[11px\] font-semibold uppercase tracking-\[0\.12em\] text-slate-400">Kondisi & riwayat kendaraan/);

  const vehicleSectionIndex = motorLatestSource.indexOf("Informasi Kendaraan Lanjutan");
  const groupIndex = motorLatestSource.indexOf('aria-label="Pertanyaan kendaraan lanjutan"', vehicleSectionIndex);
  assert.ok(groupIndex > vehicleSectionIndex, "material fact questions should stay inside advanced vehicle information");
});

test("single vehicle STNK unread warning waits for an upload attempt", () => {
  assert.match(motorLatestSource, /showStnkUnreadWarning/);
  assert.match(motorLatestSource, /selected\.ui\.stnkMode === "scan" && !selected\.stnkRead/);
  assert.match(motorLatestSource, /documentChecks\[flowType\]\?\.stnk\?\.status !== "idle"/);
  assert.doesNotMatch(motorLatestSource, /flowType === "carComp" && !selected\.stnkRead \? "Foto STNK belum terbaca/);
});

test("single vehicle final action shows requirements only after submit attempt", () => {
  assert.match(motorLatestSource, /stepTwoPendingItems/);
  assert.match(motorLatestSource, /stepTwoSubmitAttempted/);
  assert.match(motorLatestSource, /setStepTwoSubmitAttempted\(true\)/);
  assert.match(motorLatestSource, /Lengkapi data wajib dan foto kendaraan untuk mengirim penawaran final\./);
  assert.match(motorLatestSource, /stepTwoPendingItems\.map/);
  assert.doesNotMatch(motorLatestSource, /\sdisabled=\{!readyForNextStage\}/);
  assert.doesNotMatch(motorLatestSource, /\sdisabled=\{isInternalMode \? !readyForNextStage : !canCustomerProceedToPayment\}/);
  assert.match(motorLatestSource, /data-disabled=\{!readyForNextStage\}/);
});

test("material fact labels and binary choices are not bold", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.doesNotMatch(source, /Perlengkapan tambahan/);
    assert.doesNotMatch(source, /Kerusakan sebelum polis/);
    assert.doesNotMatch(source, />Riwayat klaim<\/div>/);
    assert.doesNotMatch(source, /h-8 rounded-\[8px\] border px-2 text-\[12px\] font-semibold transition/);
  }
});

test("single vehicle material fact expanded details follow multi vehicle spacing", () => {
  assert.match(motorLatestSource, /equipmentStatus === "yes" \? \(\s*<div className="mt-2\.5 grid gap-2\.5 md:grid-cols-2">/);
  assert.match(motorLatestSource, /existingDamageStatus === "yes" \? \(\s*<div className="mt-2\.5 space-y-2">/);
  assert.match(motorLatestSource, /hasClaimHistory \? \(\s*<div className="mt-2\.5 grid gap-2 md:grid-cols-\[140px_minmax\(0,1fr\)\] md:items-center">/);
});

test("material facts use explicit binary choices", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.match(source, /Aksesori\/perlengkapan non-standar pada kendaraan\?/);
    assert.match(source, /Contoh: dashcam, audio tambahan, velg non-standar\./);
    assert.match(source, /Kerusakan pada kendaraan saat ini\?/);
    assert.match(source, /Contoh: baret, penyok, retak kaca, lampu pecah\./);
    assert.match(source, /Klaim asuransi kendaraan dalam 3 tahun terakhir\?/);
    assert.match(source, /Termasuk klaim yang disetujui, ditolak, atau masih diproses\./);
    assert.match(source, /Tidak ada/);
    assert.match(source, /Ada/);
    assert.doesNotMatch(source, /Centang hanya jika kondisi berikut berlaku/);
    assert.doesNotMatch(source, /Centang jika kendaraan pernah diajukan klaim/);
  }
});

test("material fact questions are mandatory and have no default selection", () => {
  for (const source of [motorLatestSource, multiVehicleSource]) {
    assert.match(source, /Aksesori\/perlengkapan non-standar pada kendaraan\?<span className="text-\[#F5A623\]"> \*<\/span>/);
    assert.match(source, /Kerusakan pada kendaraan saat ini\?<span className="text-\[#F5A623\]"> \*<\/span>/);
    assert.match(source, /Klaim asuransi kendaraan dalam 3 tahun terakhir\?<span className="text-\[#F5A623\]"> \*<\/span>/);
    assert.doesNotMatch(source, /equipmentStatus !== "yes" \? "border-\[#0A4D82\]/);
    assert.doesNotMatch(source, /existingDamageStatus !== "yes" \? "border-\[#0A4D82\]/);
    assert.doesNotMatch(source, /!hasClaimHistory \? "border-\[#0A4D82\]/);
  }
  assert.match(motorLatestSource, /claimHistory: ""/);
  assert.match(multiVehicleDomainSource, /claimHistory: ""/);
  assert.match(motorLatestSource, /existingDamageStatus: ""/);
  assert.match(multiVehicleDomainSource, /existingDamageStatus: ""/);
  assert.match(motorLatestSource, /status: "", inclusion: "", declaredValue: "", description: ""/);
  assert.match(multiVehicleDomainSource, /status: "", inclusion: "", declaredValue: "", description: ""/);
});

test("single vehicle existing damage uses compact photo capture", () => {
  assert.match(motorLatestSource, /FieldLabel label="Area kerusakan" compact required/);
  assert.match(motorLatestSource, /Kerusakan dicatat sebagai kondisi awal; klaim mengikuti ketentuan polis\./);
  assert.match(motorLatestSource, /Foto kerusakan/);
  assert.match(motorLatestSource, /Foto area yang rusak dengan jelas\./);
  assert.doesNotMatch(motorLatestSource, /Foto kerusakan 1/);
  assert.doesNotMatch(motorLatestSource, /Foto area kerusakan/);
  assert.doesNotMatch(motorLatestSource, /Ambil foto area yang terlihat jelas\./);
  assert.doesNotMatch(motorLatestSource, /Dicatat sebagai kondisi awal polis\. Klaim tetap mengikuti ketentuan polis\./);
});

test("single vehicle coverage period follows multi vehicle date fields", () => {
  assert.match(motorLatestSource, /FieldLabel label="Jangka Waktu Pertanggungan \(Mulai\)" required/);
  assert.match(motorLatestSource, /FieldLabel label="Jangka Waktu Pertanggungan \(Akhir\)" required/);
  assert.match(motorLatestSource, /type="date"/);
  assert.doesNotMatch(motorLatestSource, /Tanggal Mulai Perlindungan/);
  assert.doesNotMatch(motorLatestSource, /Tanggal akhir perlindungan/);
  assert.doesNotMatch(motorLatestSource, /Pilih tanggal mulai pertanggungan/);
  assert.doesNotMatch(motorLatestSource, /Informasi Pertanggungan/);
});

test("single vehicle sum insured field shows current sale value helper", () => {
  assert.match(motorLatestSource, /function VehicleSumInsuredHint\(\)/);
  assert.match(motorLatestSource, /Isi sesuai perkiraan \{trigger\}\./);
  assert.match(motorLatestSource, /harga jual kendaraan Anda saat ini/);
  assert.match(motorLatestSource, /Perkiraan nilai kendaraan di pasar bebas dengan merek, tipe, model, tahun, dan kondisi yang sama\./);
  assert.match(motorLatestSource, /<VehicleSumInsuredHint \/>/);
});

test("commercial vehicle usage asks for commercial detail in single and multi flows", () => {
  assert.match(motorLatestSource, /const COMMERCIAL_USAGE_OPTIONS = \[/);
  assert.match(motorLatestSource, /Angkutan Umum Bertrayek/);
  assert.match(motorLatestSource, /Rental\/Sewa Lepas Kunci/);
  assert.match(motorLatestSource, /selected\.quote\.usage === "Komersial" && "md:grid-cols-2"/);
  assert.match(motorLatestSource, /FieldLabel label="Detail penggunaan komersial"/);
  assert.match(motorLatestSource, /setAt\(flowType, "quote\.commercialUsage", ""\)/);
  assert.match(motorLatestSource, /selected\.quote\.usage !== "Komersial" \|\| Boolean\(String\(selected\.quote\.commercialUsage/);

  assert.match(multiVehicleSource, /const COMMERCIAL_USAGE_OPTIONS = \[/);
  assert.match(multiVehicleSource, /vehicle\.quote\.usage === "Komersial" && "md:grid-cols-2"/);
  assert.match(multiVehicleSource, /FieldLabel label="Detail penggunaan komersial" required/);
  assert.match(multiVehicleSource, /updateQuote\(\{ usage: value, commercialUsage: value === "Komersial" \? vehicle\.quote\.commercialUsage : "" \}\)/);
});

test("vehicle separates step two SPAU confirmation from step three legal consent", () => {
  assert.match(motorLatestSource, /Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini\./);
  assert.match(motorLatestSource, /Konfirmasi ini mencakup data yang telah terisi sebelumnya, data yang saya ubah, serta data yang saya lengkapi atau tambahkan\./);
  assert.match(multiVehicleSource, /Saya telah memeriksa dan mengonfirmasi seluruh data dalam SPAU elektronik ini\./);
  assert.match(multiVehicleSource, /Konfirmasi ini mencakup data yang telah terisi sebelumnya, data yang saya ubah, serta data yang saya lengkapi atau tambahkan\./);

  assert.match(motorLatestSource, /seluruh informasi\/keterangan yang dicantumkan dalam SPAU ini dibuat dengan sejujurnya/);
  assert.match(motorLatestSource, /Pelanggaran tersebut mengakibatkan ditolaknya setiap klaim yang diajukan/);
  assert.match(motorLatestSource, /detailLinkLabel: "Kebijakan Privasi"/);
  assert.doesNotMatch(motorLatestSource, /Persetujuan ini berlaku atas data SPAU elektronik yang telah Anda periksa pada langkah Data Lanjutan/);

  assert.match(multiVehicleSource, /import \{ ConsentModal \} from "\.\.\/vehicleFlowUi";/);
  assert.match(multiVehicleSource, /const \[policyConsentOpen, setPolicyConsentOpen\] = React\.useState\(false\);/);
  assert.match(multiVehicleSource, /onClick=\{\(\) => setPolicyConsentOpen\(true\)\} className="inline p-0 font-medium text-\[#0A4D82\] underline underline-offset-2 hover:text-\[#0D5B98\]">Syarat dan Ketentuan Persetujuan/);
  assert.match(multiVehicleSource, /<ConsentModal\s+open=\{policyConsentOpen\}/);
});

test("vehicle step three adds promo code and keeps SPAU consent inside continue payment", () => {
  assert.match(motorLatestSource, /function TermsGroupAccordion\(/);
  assert.match(motorLatestSource, /function buildVehicleTerms\(/);
  assert.match(motorLatestSource, /Klausul dan\/atau Endorsement yang Melekat/);
  assert.match(motorLatestSource, /Tambah(?:kan)? Perluasan Jaminan/);
  assert.match(motorLatestSource, /SectionCard title="Kode Promo" subtitle="Masukkan kode promo yang tersedia untuk penawaran ini\."/);
  assert.match(motorLatestSource, /value=\{selected\.promoCode \|\| ""\}/);
  assert.match(motorLatestSource, /SectionCard title="Pilih Metode Pembayaran"/);
  assert.ok(motorLatestSource.indexOf('SectionCard title="Kode Promo"') < motorLatestSource.indexOf('SectionCard title="Pilih Metode Pembayaran"'));
  assert.match(motorLatestSource, /<SectionCard title="Lanjutkan Pembayaran" subtitle=\{requiresPolicyConsent \?/);
  assert.match(motorLatestSource, /requiresPolicyConsent \? <div className="rounded-2xl border border-\[#D8E1EA\] bg-white px-4 py-4">/);
  assert.doesNotMatch(motorLatestSource, /requiresSpauConsent \? <SectionCard title="Persetujuan SPAU Elektronik">/);

  // MultiVehicleFlow.jsx step 3 tidak lagi memakai komponen SectionCard untuk bagian-bagian
  // ini — disatukan jadi satu kartu bersambung (permintaan pemakai: "formnya belum nyambung
  // dari atas kebawah"), jadi judul+subjudul dirender manual, bukan lewat prop SectionCard.
  assert.match(multiVehicleSource, /text-\[18px\] font-bold text-slate-900">Kode Promo<\/div>\s*\n\s*<div className="mt-1 text-sm leading-6 text-slate-500">Masukkan kode promo yang tersedia untuk penawaran ini\.<\/div>/);
  assert.match(multiVehicleSource, /value=\{policyForm\.promoCode \|\| ""\}/);
  assert.match(multiVehicleSource, /text-\[18px\] font-bold text-slate-900">Lanjutkan Pembayaran<\/div>\s*\n\s*<div className="mt-1 text-sm leading-6 text-slate-500">\{requiresPolicyConsent \?/);
  assert.doesNotMatch(multiVehicleSource, /requiresSpauConsent \? <SectionCard title="Persetujuan SPAU Elektronik">/);
  assert.match(readFileSync(new URL("../multiVehiclePolicyForm.js", import.meta.url), "utf8"), /promoCode: ""/);
});

test("single vehicle standard photos use compact copy and layout", () => {
  assert.match(motorLatestSource, /Foto Kondisi Kendaraan Saat Ini<span className="text-\[#F5A623\]"> \*<\/span>/);
  assert.match(motorLatestSource, /standardVehiclePhotosTaken/);
  assert.match(motorLatestSource, /foto lengkap/);
  assert.match(motorLatestSource, /Tampak depan \+ plat nomor/);
  assert.match(motorLatestSource, /Tampak belakang \+ plat nomor/);
  assert.match(motorLatestSource, /Foto tampak depan kendaraan dengan plat nomor terbaca jelas\./);
  assert.match(motorLatestSource, /Foto tampak belakang kendaraan dengan plat nomor terbaca jelas\./);
  assert.match(motorLatestSource, /Foto sisi kanan kendaraan utuh, dari ujung depan sampai belakang\./);
  assert.match(motorLatestSource, /Foto sisi kiri kendaraan utuh, dari ujung depan sampai belakang\./);
  assert.match(motorLatestSource, /Dashboard \+ odometer/);
  assert.match(motorLatestSource, /Foto dashboard dengan angka odometer terbaca jelas\./);
  assert.match(motorLatestSource, /Foto nomor rangka\/VIN jika aman dan mudah diakses\./);
  assert.match(motorLatestSource, /aria-label="Daftar foto kendaraan standar"/);
  assert.match(motorLatestSource, /rounded-\[10px\] border border-\[#D8E1EA\] bg-white px-2\.5 py-2/);
  assert.match(motorLatestSource, /text-\[14px\] font-semibold tracking-tight text-slate-900">Foto Kondisi Kendaraan Saat Ini/);
  assert.match(motorLatestSource, /aria-label="Daftar foto kendaraan standar" className="space-y-1\.5"/);
  assert.match(motorLatestSource, /uploaded \? "Ulangi foto" : "Buka kamera"/);
  assert.doesNotMatch(motorLatestSource, /grid grid-cols-1 gap-2 md:grid-cols-3/);
  assert.doesNotMatch(motorLatestSource, /min-h-\[58px\] md:h-24/);
  assert.doesNotMatch(motorLatestSource, /Ambil foto standar kendaraan sebelum polis aktif\./);
  assert.doesNotMatch(motorLatestSource, /Depan \+ plat terlihat/);
  assert.doesNotMatch(motorLatestSource, /Belakang \+ plat terlihat/);
  assert.doesNotMatch(motorLatestSource, /Interior\/dashboard \+ odometer/);
  assert.doesNotMatch(motorLatestSource, /Pastikan bagian depan kendaraan dan plat nomor terlihat jelas\./);
  assert.doesNotMatch(motorLatestSource, /Pastikan bagian belakang kendaraan dan plat nomor terlihat jelas\./);
  assert.doesNotMatch(motorLatestSource, /Foto sisi kanan kendaraan secara utuh, dari depan sampai belakang\./);
  assert.doesNotMatch(motorLatestSource, /Foto sisi kiri kendaraan secara utuh, dari depan sampai belakang\./);
  assert.doesNotMatch(motorLatestSource, /Pastikan dashboard dan angka odometer terlihat jelas\./);
  assert.doesNotMatch(motorLatestSource, /Foto area nomor rangka\/VIN jika dapat diakses dengan aman\./);
  assert.doesNotMatch(motorLatestSource, /Kerusakan sebelum polis diisi di section terpisah\./);
});

test("multi vehicle standard photos and submit requirements match single vehicle", () => {
  assert.match(multiVehicleSource, /Foto Kondisi Kendaraan Saat Ini<span className="text-\[#F5A623\]"> \*<\/span>/);
  assert.match(multiVehicleSource, /\{uploadCount\}\/\{slots\.length\} foto lengkap/);
  assert.match(multiVehicleSource, /const \[stepTwoSubmitAttempted, setStepTwoSubmitAttempted\] = React\.useState\(false\);/);
  assert.match(multiVehicleSource, /showStepTwoPendingPrompt \? <PendingItems items=\{stepTwoBlockingItems\} \/> : null/);
  assert.doesNotMatch(multiVehicleSource, /disabled=\{isInternalMode \? !canAdvanceStepTwo : !canCustomerProceedToPayment\}/);
});

test("single vehicle simulation fills required step two material facts", () => {
  assert.match(motorLatestSource, /setShowPremiumDetails\(true\);/);
  assert.match(motorLatestSource, /nik: "3173010101010001"/);
  assert.match(motorLatestSource, /claimHistory: "Tidak Ada"/);
  assert.match(motorLatestSource, /existingDamageStatus: type === "carComp" \? "none" : ""/);
  assert.match(motorLatestSource, /readyForNextStage = !!\(selected && calc && uploadsComplete && equipmentRequirementMet && claimHistoryRequirementMet && stnkPhotoComplete && dataComplete && periodComplete/);
});

test("multi vehicle simulation fills quote and required advanced data", () => {
  assert.match(motorLatestSource, /quoted: true/);
  assert.match(motorLatestSource, /idNumber: includeAdvancedData \? "3173010101010001" : prev\.idNumber/);
  assert.match(motorLatestSource, /status: "none",\s*enabled: false,\s*amount: "",\s*inclusion: "",\s*declaredValue: "",\s*description: ""/);
});

test("vehicle offer handoff always opens the customer review step first", () => {
  assert.match(motorLatestSource, /const sharedOfferView = "offer-indicative";/);
  assert.match(motorLatestSource, /const requestedView = view === "payment" \? "payment" : view === "offer-final" \? "offer-final" : "offer-indicative";/);
  assert.match(motorLatestSource, /if \(shareData\?\.offerMode === "multi"\) setVehicleObjectMode\("multi"\);/);
  assert.match(motorLatestSource, /openOfferPreview\(shareUrl\);/);
  assert.doesNotMatch(motorLatestSource, /const sharedOfferView = step > 1 \? "offer-final" : "offer-indicative";/);
});

test("multi vehicle indicative offer uses share modal handoff", () => {
  assert.match(multiVehicleSource, /onSendIndicativeOffer = null/);
  assert.match(motorLatestSource, /onSendIndicativeOffer=\{handleSendIndicative\}/);
  assert.match(multiVehicleSource, /if \(onSendIndicativeOffer\) onSendIndicativeOffer\(\);/);
  assert.match(multiVehicleSource, /else updatePolicy\(\{ notice: "Penawaran awal beberapa kendaraan siap dikirim ke calon pemegang polis\." \}\);/);
});

test("vehicle final offer from internal opens share modal before customer page", () => {
  const handlerMatch = motorLatestSource.match(/const handleSendFinalizedOffer = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(handlerMatch, "handleSendFinalizedOffer should exist");
  const handlerBody = handlerMatch[1];
  assert.match(handlerBody, /setShowOfferShareModal\(true\);/);
  assert.doesNotMatch(handlerBody, /openOfferPreview\(shareUrl\);/);
  assert.match(motorLatestSource, /onSendFinalOffer=\{handleSendFinalizedOffer\}/);
});

test("vehicle shared offer urls use opaque token storage", () => {
  assert.match(vehicleShareTokenStoreSource, /const VEHICLE_SHARE_TOKEN_PREFIX = "vso_";/);
  assert.match(vehicleShareTokenStoreSource, /window\.localStorage\.setItem\(storageKeyForToken\(token\), serialized\);/);
  assert.match(motorLatestSource, /createVehicleShareToken\(params\.shareData\)/);
  assert.match(motorLatestSource, /readVehicleSharePayload\(shareToken\)/);
  assert.doesNotMatch(motorLatestSource, /shareData: decodeShareToken\(shareToken\)/);
  assert.doesNotMatch(motorLatestSource, /const json = JSON\.stringify\(payload\);\s*const bytes = new TextEncoder/);
});

test("multi vehicle data step keeps completion status inside each vehicle card", () => {
  assert.match(multiVehicleSource, /const missingCoreItems = \[/);
  assert.match(multiVehicleSource, /TNKB belum diisi/);
  assert.match(multiVehicleSource, /const missingDataCount = missingCoreItems\.length \+ materialFactItems\.length;/);
  assert.match(multiVehicleSource, /missingDataCount \? `\$\{missingDataCount\} data belum lengkap` : "Data lengkap"/);
  assert.match(multiVehicleSource, /\$\{uploadCount\}\/\$\{slots\.length\} foto/);
  assert.match(multiVehicleSource, /<div className="mt-0\.5 truncate text-\[12px\] text-slate-500">\{closedSummary\}<\/div>/);
  assert.doesNotMatch(multiVehicleSource, /missingCoreItems\[0\]/);
  assert.doesNotMatch(multiVehicleSource, /function VehicleCompletionSummary/);
  assert.doesNotMatch(multiVehicleSource, /Kelengkapan kendaraan/);
  assert.doesNotMatch(multiVehicleSource, /<VehicleCompletionSummary rows=\{vehicleCompletionRows\} \/>/);
});

test("multi vehicle shared offer opens as read only review before edit", () => {
  assert.match(motorLatestSource, /sharedPreview=\{isSharedCustomerPreview\}/);
  assert.match(multiVehicleSource, /sharedPreview = false/);
  assert.match(multiVehicleSource, /const \[editingSection, setEditingSection\] = React\.useState\(""\);/);
  assert.match(multiVehicleSource, /const policySectionLocked = sharedPreview && editingSection !== "policy";/);
  assert.match(multiVehicleSource, /const vehicleSectionLocked = sharedPreview && editingSection !== "vehicle";/);
  assert.match(multiVehicleSource, /<fieldset disabled=\{policySectionLocked\}/);
  assert.match(multiVehicleSource, /disabled=\{vehicleSectionLocked\}/);
  assert.match(multiVehicleSource, /sharedEditButton\("policy"\)/);
  assert.match(multiVehicleSource, /sharedEditButton\("vehicle"\)/);
  assert.match(multiVehicleSource, /Tinjau Penawaran/);
  assert.match(multiVehicleSource, /Edit Data/);
  assert.match(multiVehicleSource, /Selesai Edit/);
  assert.doesNotMatch(multiVehicleSource, /Ringkasan Penawaran Anda/);
  assert.doesNotMatch(multiVehicleSource, /function SharedMultiVehiclePreview/);
  assert.doesNotMatch(multiVehicleSource, /Mode edit penawaran/);
  assert.doesNotMatch(multiVehicleSource, /sharedStepOneEditing/);
});

test("multi vehicle shared preview uses the original editable form in disabled mode", () => {
  assert.match(multiVehicleSource, /const VehicleIcon = flowType === "motor" \? Bike : Car;/);
  assert.match(multiVehicleSource, /<VehicleIcon className="h-4 w-4 shrink-0" \/>/);
  assert.match(multiVehicleSource, /function VehicleQuoteCard\(\{ flowType, vehicle, quote, index, canRemove, disabled = false/);
  assert.match(multiVehicleSource, /<fieldset disabled=\{disabled\} data-vehicle-accordion/);
  assert.match(multiVehicleSource, /<VehicleQuoteCard[\s\S]*?disabled=\{vehicleSectionLocked\}/);
  assert.doesNotMatch(multiVehicleSource, /text-\[11px\] text-slate-500">Harga Pertanggungan/);
});

test("multi vehicle object removal follows the property delete button pattern", () => {
  assert.match(multiVehicleSource, /const \[confirmRemove, setConfirmRemove\] = React\.useState\(false\);/);
  assert.match(multiVehicleSource, /title=\{`Hapus \$\{vehicleLabel\}`\}[\s\S]*?className="inline-flex h-9 w-9 items-center justify-center rounded-\[10px\] border border-slate-300 bg-white text-slate-500 hover:bg-slate-50"/);
  assert.match(multiVehicleSource, /title=\{`Hapus \$\{vehicleLabel\}`\}[\s\S]*?<Trash2 className="h-4 w-4" \/>/);
  assert.match(multiVehicleSource, /<span className="text-\[12px\] font-medium text-rose-600">Hapus\?<\/span>/);
  assert.match(multiVehicleSource, /title=\{`Konfirmasi hapus \$\{vehicleLabel\}`\}[\s\S]*?<Check className="h-4 w-4" \/>/);
  assert.match(multiVehicleSource, /title=\{`Batal hapus \$\{vehicleLabel\}`\}[\s\S]*?<X className="h-4 w-4" \/>/);
  assert.match(multiVehicleSource, /<Trash2 className="h-3 w-3" \/>[\s\S]*?Hapus/);
  assert.match(motorLatestSource, /<Trash2 className="h-3 w-3" \/>[\s\S]*?Hapus/);
});

test("external self serve purchase requires policy consent but not data confirmation", () => {
  assert.match(motorLatestSource, /const requiresSharedOfferDataConfirmation = !isInternalMode && hasSharedOfferJourney;/);
  assert.match(motorLatestSource, /const requiresPolicyConsent = !isInternalMode;/);
  assert.match(motorLatestSource, /const hasRequiredDataConfirmation = !requiresSharedOfferDataConfirmation \|\| dataConfirmed;/);
  assert.match(motorLatestSource, /const hasRequiredSpauConsent = !requiresPolicyConsent \|\| Boolean\(selected\?\.agree\);/);
  assert.match(motorLatestSource, /!isInternalMode && requiresSharedOfferDataConfirmation \? \(/);
  assert.match(motorLatestSource, /if \(requiresPolicyConsent && !selected\.agree\)/);
  assert.match(motorLatestSource, /requiresPolicyConsent \? <div className="rounded-2xl border border-\[#D8E1EA\] bg-white px-4 py-4">/);
  assert.doesNotMatch(motorLatestSource, /if \(!selected\.agree\) paymentPendingItems\.push/);

  assert.match(multiVehicleSource, /const requiresSharedOfferDataConfirmation = !isInternalMode && Boolean\(sharedPreview \|\| policyForm\.requiresDataConfirmation \|\| policyForm\.preparedByInternal \|\| policyForm\.sharedOfferSnapshot\);/);
  assert.match(multiVehicleSource, /const requiresPolicyConsent = !isInternalMode;/);
  assert.match(motorLatestSource, /requiresDataConfirmation: true,/);
  assert.match(multiVehicleSource, /const hasRequiredSpauConsent = !requiresPolicyConsent \|\| Boolean\(policyForm\.consentApproved\);/);
  assert.match(multiVehicleSource, /!isInternalMode && requiresSharedOfferDataConfirmation \? \(/);
  // Lihat catatan di tes "vehicle step three adds promo code..." — SectionCard sudah diganti
  // div manual saat step 3 disatukan jadi satu kartu bersambung.
  assert.match(multiVehicleSource, /text-\[18px\] font-bold text-slate-900">Lanjutkan Pembayaran<\/div>\s*\n\s*<div className="mt-1 text-sm leading-6 text-slate-500">\{requiresPolicyConsent \?/);
  assert.match(multiVehicleSource, /requiresPolicyConsent \? <div className="rounded-2xl border border-\[#D8E1EA\] bg-white px-4 py-4">/);
  assert.match(multiVehicleSource, /if \(requiresPolicyConsent && !policyForm\.consentApproved\) paymentPendingItems\.push\("Buka dan setujui Syarat dan Ketentuan Persetujuan atas SPAU elektronik ini\."\);/);
  assert.match(multiVehicleSource, /requiresPolicyConsent && !policyForm\.consentApproved/);
  assert.doesNotMatch(multiVehicleSource, /const canPay = Boolean\(dataConfirmed && policyForm\.consentApproved/);

  assert.match(multiPropertySource, /const hasRequiredSpauConsent = !requiresDataConfirmation \|\| Boolean\(policyForm\.consentApproved\);/);
  assert.match(multiPropertySource, /if \(requiresDataConfirmation && !policyForm\.consentApproved\)/);
  assert.match(multiPropertySource, /requiresDataConfirmation \? <div className="rounded-2xl border border-\[#D8E1EA\] bg-white px-4 py-4">/);
  assert.match(multiPropertySource, /import \{ ConsentModal \} from "\.\.\/vehicleFlowUi";/);
  assert.match(multiPropertySource, /const \[policyConsentOpen, setPolicyConsentOpen\] = React\.useState\(false\);/);
  assert.match(multiPropertySource, /onClick=\{\(\) => setPolicyConsentOpen\(true\)\} className="inline p-0 font-medium text-\[#0A4D82\] underline underline-offset-2 hover:text-\[#0D5B98\]">Syarat dan Ketentuan Persetujuan/);
  assert.match(multiPropertySource, /<ConsentModal\s+open=\{policyConsentOpen\}/);
  assert.doesNotMatch(multiPropertySource, /onClick=\{\(\) => updatePolicy\(\{ consentApproved: true \}\)\} className="inline p-0 font-medium text-\[#0A4D82\] underline underline-offset-2 hover:text-\[#0D5B98\]">Syarat dan Ketentuan Persetujuan/);
  assert.doesNotMatch(multiPropertySource, /const canPay = Boolean\(hasRequiredDataConfirmation && policyForm\.consentApproved/);

  assert.match(propertyPrototypeSource, /const hasRequiredSpauConsent = !requiresDataConfirmation \|\| Boolean\(policyConsentApproved\);/);
  assert.match(propertyPrototypeSource, /if \(requiresDataConfirmation && !policyConsentApproved\)/);
  assert.match(propertyPrototypeSource, /requiresDataConfirmation \? <div className="rounded-\[6px\] border border-\[#D5DDE6\] bg-white px-3 py-3">/);
  assert.doesNotMatch(propertyPrototypeSource, /const canConfirmPayment = hasRequiredDataConfirmation && Boolean\(paymentMethod\) && policyConsentApproved/);

  assert.match(propertyExternalPrototypeSource, /const canPay = Boolean\(paymentMethod\);/);
  assert.doesNotMatch(propertyExternalPrototypeSource, /const \[agreed, setAgreed\]/);
  assert.doesNotMatch(propertyExternalPrototypeSource, /setShowConsentModal/);
  assert.doesNotMatch(propertyExternalPrototypeSource, /Persetujuan kebijakan belum disetujui/);
});

test("multi vehicle deductible copy is shown per vehicle and extension wording stays consistent", () => {
  assert.doesNotMatch(multiVehicleSource, /Rincian premi per kendaraan/);
  assert.match(multiVehicleSource, /vehicles\.map\(\(vehicle, index\) => \{/);
  assert.match(multiVehicleSource, /grid-cols-\[minmax\(0,1fr\)_145px\][\s\S]*sm:grid-cols-\[minmax\(0,1fr\)_160px\]/);
  assert.match(multiVehicleSource, /truncate font-medium text-slate-700">\{label\}/);
  assert.match(multiVehicleSource, /<span>Premi<\/span>/);
  assert.match(multiVehicleSource, /Rp \{formatRupiah\(quote\.mainPremium\)\}/);
  assert.match(multiVehicleSource, /<span className="font-medium text-slate-700">Risiko sendiri:<\/span> \{mainDeductibleText\(flowType\)\}/);
  assert.doesNotMatch(multiVehicleSource, /rounded-lg bg-slate-50 px-3 py-2 text-\[12px\] leading-5 text-slate-500/);
  assert.match(multiVehicleSource, /Kerugian Sebagian \/ Kerugian Total Konstruktif: Rp300\.000; Kerugian Total Akibat Pencurian: 5% dari harga pertanggungan\./);
  assert.match(motorLatestSource, /Kerugian Sebagian \/ Kerugian Total Konstruktif: Rp300\.000; Kerugian Total Akibat Pencurian: 5% dari harga pertanggungan\./);
  assert.doesNotMatch(multiVehicleSource, /Mengikuti kategori kendaraan/);
  assert.doesNotMatch(motorLatestSource, /Kerugian sebagian dan kerugian total:/);
  assert.doesNotMatch(multiVehicleSource, /shrink-0 text-right font-bold text-\[#0A4D82\]/);

  assert.match(multiVehicleSource, /return "Tidak dikenakan\.";[\s\S]*driverPa/);
  assert.doesNotMatch(multiVehicleSource, /Tanpa risiko sendiri saat klaim/);
  assert.doesNotMatch(motorLatestSource, /Tanpa risiko sendiri saat klaim/);
  assert.doesNotMatch(vehicleFlowUiSource, /deductibleIsDirect/);
  assert.doesNotMatch(carDomainSource, /Tanpa risiko sendiri saat klaim/);
});

test("equipment cap helper only appears after value exceeds the cap", () => {
  assert.match(motorLatestSource, /equipmentEnteredAmount > equipmentCap/);
  assert.match(motorLatestSource, /equipmentValueExceedsCap \? <span/);
  assert.doesNotMatch(motorLatestSource, /equipmentInclusion === "additional" \? \(\s*<div className="mt-1 text-\[11px\] leading-4 text-slate-500">\s*Maks\. dijamin/);
});

test("equipment cap helper is rendered beside the total value label", () => {
  assert.match(motorLatestSource, /<label className="text-\[12px\] font-semibold text-slate-800">\s*Total nilai/);
  assert.match(motorLatestSource, /equipmentValueExceedsCap \? <span className="ml-2 text-\[11px\] font-medium text-slate-500">\s*Maks\. dijamin/);
  assert.doesNotMatch(motorLatestSource, /<TextInput[\s\S]*?<\/TextInput>[\s\S]*?Maks\. dijamin/);
});

test("vehicle payment terms include property-style additional terms without removing vehicle clauses", () => {
  assert.match(motorLatestSource, /return \{ clauses, warranties \};/);
  assert.match(motorLatestSource, /title="Klausul dan\/atau Endorsement yang Melekat"[\s\S]*?items=\{vehicleTerms\.clauses\}/);
  assert.match(motorLatestSource, /title="Ketentuan Tambahan"[\s\S]*?items=\{vehicleTerms\.warranties\}/);
  assert.match(motorLatestSource, /vehicleTerms\.clauses\.length \+ vehicleTerms\.warranties\.length/);

  assert.match(multiVehicleSource, /function buildMultiVehicleTerms\(flowType, vehicles = \[\]\)/);
  assert.match(multiVehicleSource, /<OfferSummarySection title="Ringkasan Syarat dan Ketentuan">/);
  assert.match(multiVehicleSource, /title="Klausul dan\/atau Endorsement yang Melekat"[\s\S]*?items=\{vehicleTerms\.clauses\}/);
  assert.match(multiVehicleSource, /title="Ketentuan Tambahan"[\s\S]*?items=\{vehicleTerms\.warranties\}/);
  assert.match(multiVehicleSource, /totalVehicleTerms/);
});

test("property promo code follows vehicle promo layout", () => {
  for (const source of [propertyPrototypeSource, multiPropertySource]) {
    assert.match(source, /Kode Promo/);
    assert.match(source, /Masukkan kode promo yang tersedia untuk penawaran ini\./);
    assert.match(source, /flex flex-col gap-2 sm:flex-row/);
    assert.match(source, /focus:border-\[#0A4D82\] focus:ring-4 focus:ring-\[#0A4D82\]\/10/);
    assert.match(source, /bg-\[#F5A623\][\s\S]*?Cek Promo/);
  }
  assert.match(propertyPrototypeSource, /promoCode=\{promoCode\}/);
  assert.match(propertyPrototypeSource, /onPromoCodeChange=\{setPromoCode\}/);
  assert.match(multiPropertySource, /value=\{policyForm\.promoCode \|\| ""\}/);
  assert.match(multiPropertySource, /updatePolicy\(\{ promoCode: event\.target\.value \}\)/);
});

test("multi property internal handoff uses share callbacks instead of IT placeholder notices", () => {
  assert.match(multiPropertySource, /onSendIndicativeOffer = null/);
  assert.match(multiPropertySource, /onSendFinalOffer = null/);
  assert.match(multiPropertySource, /if \(onSendIndicativeOffer\) onSendIndicativeOffer\(\);/);
  assert.match(multiPropertySource, /else updatePolicy\(\{ notice: "Penawaran awal beberapa properti siap dikirim ke calon pemegang polis\." \}\);/);
  assert.match(multiPropertySource, /if \(onSendFinalOffer\) onSendFinalOffer\(\);/);
  assert.match(multiPropertySource, /else updatePolicy\(\{ notice: "Penawaran final beberapa properti siap dikirim ke calon pemegang polis\." \}\);/);
  assert.doesNotMatch(multiPropertySource, /Integrasi pengiriman akan mengikuti handoff IT/);
});

test("equipment value treatment keeps mobile stacked and desktop compact", () => {
  assert.match(motorLatestSource, /grid gap-2 md:col-span-2 md:flex md:items-center md:gap-3/);
  assert.match(motorLatestSource, /grid gap-2 md:flex md:w-auto md:items-center/);
  assert.match(motorLatestSource, /md:min-w-\[220px\] md:justify-center/);
});
