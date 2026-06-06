# Vehicle Angle Fort Cyber Pre-labeler

Scope: pre-label foto kendaraan untuk review angle `front`, `rear`, `side`.

Sumber model:
- GitHub: https://github.com/fort-cyber/car-orientation
- Hugging Face: https://huggingface.co/fort-cyber/Car-orientation-image
- Paper/dataset: CFV Dataset, Apache-2.0

Script lokal:

```powershell
& 'C:\Users\2789\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' scripts\vehicle-fort-cyber-angle.py path\to\image.jpg
```

Dependency tambahan jika runtime belum punya `timm`:

```powershell
& 'C:\Users\2789\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' -m pip install timm
```

Contoh infer satu foto:

```powershell
& 'C:\Users\2789\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' scripts\vehicle-fort-cyber-angle.py public\production-assets\vehicle-car-comp.jpg
```

Contoh infer dari manifest JSON yang punya field `file_path`:

```powershell
& 'C:\Users\2789\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' scripts\vehicle-fort-cyber-angle.py --manifest output\vehicle-angle-dataset-manifest.json --output output\vehicle-angle-fort-cyber-proposed.json
```

Mapping default:
- angle dekat 0 derajat sampai 59 derajat, termasuk wrap-around 360 derajat, menjadi `front`
- angle dekat 180 derajat sampai 59 derajat menjadi `rear`
- sisanya menjadi `side`
- tuning awal dari folder `Tertanggung` juga memakai guard kecil: kalau raw class model adalah `left` atau `right` dan angle masih dekat zona side, label tetap `side`

Output Fort Cyber harus diperlakukan sebagai `proposed_label` dengan `label_status: needs_review`, bukan label final.

Evaluasi tuning awal dari folder `Tertanggung`:
- kandidat foto kendaraan exterior: 215 image
- pseudo-label eksplisit dari nama file `depan/belakang/kanan/kiri/samping`: 175 image
- sebelum tuning: 154/175 cocok = 88.00%
- setelah tuning: 159/175 cocok = 90.86%
- error tersisa paling sering: side view yang masih terbaca `rear`, terutama angle diagonal, motor/truck/box, atau foto crop dekat

## UI Review Lokal

Jalankan server review:

```powershell
node scripts\vehicle-angle-review-server.mjs
```

Lalu buka:

```text
http://127.0.0.1:18910
```

Default server akan membaca folder KBM utama:

```text
D:\OD SMEA\OneDrive - Asuransi Jasa Indonesia\Automation\OCR Engine\2025-09-15 - Dokumen Penunjang Data Latih AI\2025-09-16 - KBM
```

Output review tersimpan otomatis ke:

```text
output\vehicle-angle-reviewed-labels.json
output\vehicle-angle-reviewed-labels.csv
```

Saat tombol `Run Fort Cyber` dipakai, UI juga menyimpan waktu proses ke field:

```text
fort_cyber_elapsed_ms
```

UI memakai Fort Cyber sebagai worker persistent. Prediksi pertama setelah server start masih memuat model, sedangkan prediksi berikutnya memakai model yang sudah loaded.

Untuk flow VPS, UI mendukung upload foto langsung. Foto disimpan ke folder `uploads` di dalam output dir, lalu sistem langsung menjalankan prediksi angle setelah file dipilih.

Intake guard:
- Upload yang jelas dokumen, misalnya nama file mengandung `KTP`, `STNK`, `SIM`, `NPWP`, `BPKB`, `dokumen`, atau `identity`, langsung diberi `Kategori angle = invalid` dan `Detail angle = document`.
- Pola dokumen kendaraan seperti `Data Kendaraan`, `Faktur Kendaraan`, `Harga OTR`, `Harga Pasaran`, `Bukti Penyerahan Mobil`, `Persetujuan`, dan `Perubahan TSI` juga ditolak sebelum angle model berjalan.
- Foto detail/interior kendaraan seperti `Kabin`, `Dashboard`, `Speedometer`, `No Rangka`, `Kap Mesin`, `Blok Mesin`, `Head Unit`, dan `Accessories/Tambahan` diberi `Kategori angle = invalid` dan `Detail angle = vehicle_detail`.
- Content guard cepat di `scripts/vehicle-photo-intake-guard.py` juga menolak pola kartu/dokumen besar yang kuat sebelum angle model dan OCR plat berjalan.
- Jika guard menolak foto, OCR plat otomatis `skipped`.
- Guard dibuat konservatif: pada smoke test lokal 30 sampel foto mobil tidak ada yang tertolak, sampel KTP sintetis tertolak, 7 dokumen kendaraan dan 6 foto detail/interior dari folder `Tertanggung` tertolak.

Output upload POC dibuat ringkas:
- `Kategori angle`
- `Detail angle`
- `Nomor polisi`

OCR nomor polisi:
- OCR hanya berjalan untuk kategori angle `front` dan `rear`.
- OCR dilewati untuk `side` agar latency dan false positive lebih rendah.
- Engine OCR dipisah dari angle engine melalui `scripts/vehicle-paddle-plate-ocr.py`.
- OCR berjalan sebagai worker persistent (`--serve-stdio`) agar model PaddleOCR tidak reload untuk setiap upload.
- Upload response tidak menunggu OCR selesai; UI menampilkan `Reading...` lalu polling `api/ocr`.
- Post-process plat Indonesia wajib: uppercase, koreksi OCR umum `O/0`, `I/1`, `S/5`, `B/8`, validasi kode wilayah, digit 1-4, suffix 0-3 huruf, filter watermark tanggal/GPS, dan status `found` vs `needs_review`.
- `found` hanya dipakai untuk kandidat kuat: digit minimal 3, ada suffix huruf, dan confidence tidak rendah.
- Kandidat parsial atau lemah tetap disimpan sebagai `needs_review`, sehingga UI menampilkan `Candidate: ...` bukan menganggapnya pasti benar.

Audit OCR lokal 2026-06-01 dari 195 foto front/rear gabungan `Tertanggung` + `KBM`:
- OCR engine berhasil: 195/195
- `found` kuat: 135/195 = 69.23%
- `needs_review`: 21/195
- `found + needs_review`: 156/195 = 80.00%
- `not_found`: 39/195
- rata-rata inferensi batch persistent dengan crop-pass: 3.572 ms per foto, sekitar 3,6 detik
- cold-start upload lokal bervariasi: sekitar 23-110 detik untuk OCR pertama, tergantung cache/model sudah hangat atau belum
- upload berikutnya dengan worker warm: sekitar 1-3 detik untuk contoh rear `B 1008 PDK`
- inspeksi visual menemukan setidaknya satu kandidat `found` yang masih ambigu/salah prefix (`E 1416 TKA` terbaca dari plat yang tampak seperti `B 1416 TKA`), jadi output OCR harus tetap dianggap kandidat produksi, bukan kebenaran absolut.

Catatan arah kiri/kanan:
- `proposed_label` hanya dipakai untuk 3 kelas: `front`, `rear`, `side`.
- Directional class Fort Cyber asli seperti `front_left`, `back_right`, `left`, `right` tetap disimpan sebagai `fort_cyber_angle_class` dan ditampilkan sebagai `Raw direction`.
- Direction detail untuk review disimpan sebagai `fort_cyber_slot_angle_class` dan ditampilkan sebagai `Angle direction`.
- `Angle direction` membalik kiri/kanan dari raw model: `left` menjadi `right`, `front_left` menjadi `front_right`, `back_right` menjadi `back_left`, dan seterusnya.
- Pembalikan direction ini tidak mengubah kategori utama `front`, `rear`, `side`.

Catatan confidence:
- `fort_cyber_class_confidence` adalah probabilitas softmax tertinggi dari model Fort Cyber untuk class mentahnya, misalnya `front_left` atau `right`.
- Nilai tinggi berarti model sangat yakin pada class mentah tersebut, bukan jaminan bahwa mapping bisnis `front/rear/side` pasti benar.
- Karena kategori utama masih memakai rule angle 3-class, confidence sebaiknya dipakai sebagai sinyal audit atau threshold review manual, bukan sebagai satu-satunya keputusan produksi.

Shortcut UI:
- `1` = front
- `2` = rear
- `3` = side
- `4` = invalid
- panah kiri/kanan = previous/next
- `f` = run Fort Cyber untuk foto aktif
