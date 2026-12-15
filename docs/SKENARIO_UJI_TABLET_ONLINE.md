# Skenario Uji Tablet — Online Order + Backoffice Baru

Tablet: Samsung SM-T295 (2 GB), printer Bluetooth. Lakukan saat kedai TUTUP.

## Cara menjalankan (otomatis)

Prasyarat: build baru sudah ter-deploy dan server jalan, kedai TUTUP, backup sudah dibuat (`npm run backup-db`). Skrip e2e memakai platform uji `e2e-xxxx` dan memulihkan `prisma/dev.db` dari snapshot setelah selesai (`--keep-data` untuk menahan data).

- Server (HTTP): `npm run test:online-e2e`. Mencakup tag **[AUTO e2e]**. Opsional `TEST_BASE_URL=http://host:3000`.
- Tablet (adb, USB debugging aktif, baca-saja): `npm run test:tablet -- --minutes 15`. Mencakup **[AUTO tablet]** dan **[SEMI]** (C3 meminta kamu mengetuk kolom order ID; `--skip-c3` untuk melewati; `ADB_SERIAL` bila lebih dari satu perangkat). Pakai POS di tablet selama sampling berjalan.
- Tag **[MANUAL]**: tampilan, kertas struk, logo, laci fisik, dialog, layout. Tetap dicek dengan mata.

Bagian 0 (persiapan) hanya perlu untuk uji manual; skrip e2e menyiapkan data sendiri.

## 0. Persiapan (wajib, urut)

1. Backup DB: `npm run backup-db`. Catat nama file backup-nya (misalnya `tehpoci_backup_2026-12-14_16-36-05.sqlite`).
2. Deploy: `STOP-SERVER.bat` → `npx next build` → `START-SERVER.bat`.
3. Di tablet, buka POS dan tekan refresh supaya build baru termuat.
4. Di backoffice (laptop/HP): Kedai > Platform online → klik tombol cepat **GoFood** → isi potongan (mis. 20 % + Rp 0) → Simpan.
5. Menu > Harga online → isi harga GoFood untuk 2–3 produk saja. Biarkan minimal 1 produk TANPA harga online (untuk uji D3).
6. Menu > Kemasan online → tambah 1 kemasan (mis. plastik, per order, biaya Rp 500). Pastikan bahan itu punya stok di kedai.

Semua transaksi uji akan masuk DB asli. Setelah selesai, pulihkan backup dari langkah 1 (lihat bagian 9), atau batalkan order uji lewat backoffice.

Catat hasil tiap baris: ✅ lolos / ❌ gagal + foto layar.

## 1. POS — tampilan dasar

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| A1 [MANUAL] | Buka POS | Tampil normal, tidak lambat dibanding sebelumnya |
| A2 [MANUAL] | Lihat tombol bawah | Ada **ONLINE ORDER** dan **BAYAR DI KEDAI** |
| A3 [AUTO e2e] sisi server, [MANUAL] tampilan popup | Tambah 1 produk, tekan BAYAR DI KEDAI | Popup Tunai/QRIS lama muncul, sama seperti dulu |
| A4 [MANUAL] | Tutup popup tanpa bayar | Keranjang masih utuh |

## 2. Transaksi offline (regresi — tidak boleh berubah)

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| B1 [AUTO e2e] byte struk, [MANUAL] laci fisik | Bayar Tunai 1 produk | Laci terbuka, struk ada DITERIMA/KEMBALI seperti biasa |
| B2 [AUTO e2e] | Bayar QRIS 1 produk | Struk QRIS normal, laci tidak terbuka |
| B3 [AUTO e2e] | Voucher promo walk-in | Masih tercetak di struk offline seperti biasa |

## 3. Alur ONLINE ORDER

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| C1 [MANUAL] | Tambah produk ber-harga online, tekan ONLINE ORDER | Muncul pemilih platform, ada GoFood + logo |
| C2 [MANUAL] | Pilih GoFood | Muncul input order ID dengan keypad angka di dalam popup |
| C3 [SEMI] tablet-check | Ketuk area order ID | **Keyboard Android TIDAK muncul** |
| C4 [AUTO e2e] server | Ketik 2 digit (mis. `12`) | Tidak bisa lanjut (minimal 3 digit) |
| C5 [AUTO e2e] server | Ketik 7 digit | Berhenti di 6 digit |
| C6 [AUTO e2e] server | Hapus, ketik `123` | Bisa lanjut ke review |
| C7 [AUTO e2e] harga, [MANUAL] tampilan review | Lihat review | Harga = harga online GoFood (bukan harga kedai). Potongan platform TIDAK ditampilkan ke karyawan* |
| C8 [AUTO e2e] simpan + snapshot | Simpan | Transaksi tersimpan, struk online tercetak |

\*Kalau review menampilkan potongan/net, catat sebagai temuan.

## 4. Struk online (printer asli)

| No | Cek di kertas | Hasil yang diharapkan |
|---|---|---|
| S1 [AUTO e2e] byte | Baris paling atas | Order ID **besar** (`#123`) di atas semua logo |
| S2 [MANUAL] kualitas logo di kertas | Logo | Logo Ya! Teh Poci + logo GoFood terbaca, tidak blok hitam penuh |
| S3 [AUTO e2e] | Judul | "PESANAN ONLINE" + "GoFood" |
| S4 [AUTO e2e] | Harga item | Harga online |
| S5 [AUTO e2e] | Bawah | "DIBAYAR VIA GOFOOD" |
| S6 [AUTO e2e] | Yang TIDAK boleh ada | DITERIMA, KEMBALI, voucher promo, potongan platform, nilai net |
| S7 [AUTO e2e] byte, [MANUAL] laci fisik | Laci | **Tidak terbuka** |

## 5. Kasus khusus

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| D1 [AUTO e2e] server 409, [MANUAL] dialog | Order online lagi, order ID sama `123`, GoFood | Muncul peringatan duplikat "Tetap simpan?" |
| D2 [MANUAL] | Pilih batal di peringatan | Tidak tersimpan |
| D3 [AUTO e2e] server, [MANUAL] tombol nonaktif | Keranjang berisi produk TANPA harga online → ONLINE ORDER | Produk ditandai, tombol Simpan nonaktif |
| D4 [AUTO e2e] replay antrean, [MANUAL] Wi-Fi asli | Matikan Wi-Fi tablet, buat order online `456`, nyalakan lagi | Order masuk antrean, lalu tersinkron; di backoffice muncul dengan platform + order ID benar |
| D5 [MANUAL] | Riwayat lokal (LocalHistoryModal) | Order online tampil berlabel Online/GoFood, bukan Tunai |
| D6 [MANUAL] | Riwayat lokal | **Tidak ada tombol batal** |

## 6. Tutup Shift

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| E1 [AUTO e2e] data, [MANUAL] tampilan | Buka Tutup Shift | Ada bagian jumlah order per platform (GoFood) |
| E2 [AUTO e2e] | Isi GoFood = jumlah order uji yang benar | Selisih 0, hijau "OK" |
| E3 [AUTO e2e] | Ubah angka +1 | Selisih +1 tampil jelas |
| E4 [AUTO e2e] | Cek kas yang diharapkan | Hanya Tunai; order online TIDAK menambah kas laci |
| E5 [AUTO e2e] | Simpan closing | Catatan closing berisi baris "[Online] GoFood x/y" |

## 7. Backoffice (laptop/HP)

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| F1 [MANUAL] | Header | Logo, titik "Tersinkron", tombol Restock, menu ⋯ |
| F2 [MANUAL] | Menu ⋯ | Backup, Terminal POS, Unduh APK, Ganti PIN, Pengaturan, Keluar — semua berfungsi |
| F3 [MANUAL] | Kedai > Pengaturan > Zona bahaya | Reset butuh ketik "RESET" + PIN. **Jangan eksekusi.** |
| F4 [MANUAL] | 5 tab + sub-menu kiri | Semua halaman lama terbuka, isi sama seperti dulu |
| F5 [AUTO e2e] data, [MANUAL] grafik | Keuangan > Ringkasan | 4 KPI, kalimat "Rugi/Untung Rp X…", grafik harian, hari tutup diarsir |
| F6 [AUTO e2e] | Keuangan > Penjualan online | GoFood: cup, omzet kotor, net, rata-rata order sesuai order uji |
| F7 [AUTO e2e] | Kas tersedia | Bank QRIS sudah termasuk uang online (net) |
| F8 [AUTO e2e] | Kedai > Cabang kedai | Target omzet harian bisa diubah, Ringkasan ikut berubah |
| F9 [AUTO e2e] | Batalkan pesanan online → batalkan order `456` + alasan | Status batal; omzet turun; muncul di "Waste Online Batal"; stok TIDAK kembali |
| F10 [AUTO e2e] | Batalkan order yang sama lagi | Tidak error, tidak dobel |

## 8. Performa tablet 2 GB

| No | Langkah | Hasil yang diharapkan |
|---|---|---|
| P1 [SEMI] tablet-check | Buka/tutup popup online 10× | Tidak patah-patah, tidak reload |
| P2 [AUTO tablet] --minutes 15 | Pakai POS 15 menit | Browser tidak menutup sendiri |

P1/P2: jalankan `npm run test:tablet` saat menguji (lihat Cara menjalankan).

## 9. Selesai uji

Pilih satu:
- **Pulihkan backup** (bersih, semua transaksi uji hilang): `STOP-SERVER.bat` → `npm run restore-db -- <nama file dari langkah 0.1>` (tanpa nama file, script memakai `latest.sqlite`, yang mungkin sudah tertimpa backup otomatis) → `START-SERVER.bat`. Platform/harga/kemasan yang dibuat saat uji juga hilang, jadi isi ulang.
- **Biarkan data**: batalkan semua order uji lewat backoffice. Catatan: order batal tetap tercatat sebagai waste di laporan.
