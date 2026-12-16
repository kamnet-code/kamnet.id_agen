# Salfanet Agen (Web)

Portal web agen voucher hotspot Salfanet (dimigrasi dari aplikasi Flutter `kamnet-code/agent_app` ke React + Vite + TypeScript + Tailwind CSS).

## Fitur
- **Masuk & Pengaturan Server**: Login dengan nomor HP (dengan simulasi langkah OTP untuk nomor `081200000000`) dan pengaturan antara Mode Demo Lokal atau Server Salfanet Radius langsung.
- **Beranda**: Ringkasan saldo agen, stok/dibuat/terpakai voucher, statistik penjualan & komisi (`Hari ini` / `Bulan ini` / `Semua`), banner promo, akses cepat, voucher terbaru, dan riwayat deposit.
- **Voucher**: Daftar voucher dengan filter status (`Semua`, `Menunggu`, `Terjual`, `Aktif`, `Expired`), pencarian kode, filter paket, detail voucher, salin/bagikan/kirim WhatsApp, buat voucher baru (7 jenis kode, panjang kode, awalan, username=password atau berbeda), dan pratinjau cetak A4 / Thermal 58 mm / 80 mm / PDF.
- **Transaksi & Sesi Aktif**: Pintasan riwayat penjualan dan pemantauan sesi hotspot online (kode, IP, MAC, durasi, download/upload).
- **Saldo & Isi Saldo**: Top up saldo lewat payment gateway (QRIS / Virtual Account) atau transfer manual dengan unggah bukti transfer, serta riwayat deposit.
- **Akun, Notifikasi & Tiket Bantuan**: Kelola notifikasi, buat & balas tiket bantuan ke admin dengan kategori, prioritas, dan lokasi GPS, serta pengaturan tema (`Ikuti sistem`, `Terang`, `Gelap`).

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Server berjalan di `http://0.0.0.0:3000`.