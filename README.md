# Aplikasi Kasir (POS) Berbasis Web

Aplikasi kasir untuk toko kecil dengan peran **Admin** dan **Kasir**. Berjalan online di Vercel dan nyaman dipakai dari komputer, tablet, maupun ponsel.

> Status: fitur inti selesai dan berjalan di produksi.

## Tangkapan layar

![Halaman kasir](docs/screenshots/kasir.png)
![Dashboard](docs/screenshots/dashboard.png)

## Fitur

**Kasir (POS)**
- Pencarian produk, filter kategori, keranjang, dan tombol nominal uang cepat
- Diskon dalam rupiah atau persen, dengan batas diskon untuk kasir
- Pajak dengan tarif yang dapat diatur
- Pembayaran tunai, QRIS, dan transfer, dengan perhitungan kembalian
- Cetak struk

**Produk dan stok**
- Kelola produk dan kategori (produk dinonaktifkan, bukan dihapus, agar riwayat tetap utuh)
- Stok masuk, koreksi stok (stock opname), peringatan stok menipis
- Riwayat pergerakan stok yang mencatat siapa, kapan, dan alasannya

**Transaksi dan laporan**
- Riwayat transaksi dengan filter tanggal dan pagination, struk ulang
- Pembatalan transaksi (void) dengan pengembalian stok otomatis dan alasan wajib
- Dashboard: omzet, produk terlaris, stok menipis
- Laporan laba kotor dan rekap per hari, produk, kasir, dan metode bayar, dengan ekspor CSV

**Pengguna dan pengaturan**
- Login dengan peran Admin dan Kasir, kelola akun, reset password, ganti password sendiri
- Nama dan alamat toko dapat diubah langsung dari aplikasi
- Mode gelap, tampilan responsif, dan ikon aplikasi sendiri

## Teknologi

- **Next.js 16** (App Router) dan **TypeScript**
- **Tailwind CSS** dan **shadcn/ui**
- **PostgreSQL** (Neon) dengan **Prisma ORM 8**
- **Zod** untuk validasi, **bcryptjs** dan **jose** untuk login dan sesi
- Hosting di **Vercel**, dengan database uji dan produksi yang terpisah

## Keputusan teknis penting

- **Server tidak mempercayai browser.** Harga, diskon, pajak, total, dan stok dihitung ulang di server pada setiap penjualan.
- **Penjualan, pembatalan, dan perubahan stok berjalan dalam satu transaksi database.** Jika satu langkah gagal, semuanya dibatalkan. Pemeriksaan stok mencegah stok salah hitung saat dua kasir menjual barang yang sama.
- **Harga jual dan harga beli disalin ke item penjualan.** Riwayat dan laporan laba tidak berubah ketika harga produk diubah.
- **Pemeriksaan peran di setiap halaman dan setiap Server Action**, bukan hanya di menu.
- **Keamanan akun:** password di-hash, cookie `httpOnly` dan `Secure`, akun terkunci sementara setelah 5 kali salah password, ganti password butuh password lama, dan header keamanan HTTP.
- **Perubahan struktur database lewat migrasi**, diuji di database uji dulu baru diterapkan ke produksi.

## Menjalankan secara lokal

Prasyarat: Node.js (versi yang didukung Prisma 8) dan database PostgreSQL.

1. Pasang dependensi:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` (gunakan database **uji**) dan `SESSION_SECRET`.

3. Siapkan database (database kosong):

   ```bash
   npx prisma contract emit
   npx prisma db init
   ```

4. Buat akun admin pertama:

   ```bash
   npx tsx scripts/create-user.ts "Nama Admin" admin@contoh.com PasswordKuat123 admin
   ```

5. (Opsional) Isi data contoh, lalu jalankan:

   ```bash
   npx tsx scripts/seed.ts
   npm run dev
   ```

   Buka http://localhost:3000 dan login.

## Perintah berguna

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run lint` | Pemeriksaan gaya kode |
| `npx tsx scripts/create-user.ts "Nama" email password role` | Buat akun (role: `admin` atau `cashier`) |
| `npx tsx scripts/reset-password.ts email passwordBaru` | Reset password dan buka kunci akun |

## Pengaturan toko

- **Nama dan alamat toko:** diubah admin di menu **Pengaturan** (disimpan di database).
- **Tarif pajak dan batas diskon kasir:** diatur di `lib/config.ts`, lalu commit dan deploy ulang.

## Struktur singkat

- `app/` halaman dan Server Action per fitur (`pos`, `products`, `categories`, `stock`, `transactions`, `reports`, `users`, `settings`, `account`, `receipt`)
- `lib/` sesi login, pemeriksaan peran, pengaturan, helper tanggal dan laporan
- `src/prisma/` skema (`contract.prisma`) dan klien database
- `migrations/` riwayat perubahan struktur database

## Deployment

Aplikasi berjalan di Vercel dengan database PostgreSQL (Neon).

1. Buat database produksi yang **terpisah** dari database pengembangan.
2. Untuk database kosong, terapkan struktur tabel dan buat admin (variabel hanya dipasang di sesi terminal yang sedang dipakai):

   ```powershell
   $env:DATABASE_URL = 'connection-string-produksi'
   npx prisma db init
   npx tsx scripts/create-user.ts "Nama Admin" email@contoh.com PasswordSementara123 admin
   Remove-Item Env:DATABASE_URL
   ```

3. Impor repositori ke Vercel, lalu isi variabel lingkungan `DATABASE_URL` dan `SESSION_SECRET` (nilai baru, khusus produksi).
4. Atur **Function Region** ke Singapore agar dekat dengan database.

### Menerapkan perubahan struktur database ke produksi

Terapkan ke produksi **sebelum** kode barunya dirilis:

```powershell
npx prisma migration check
$env:PROD_DATABASE_URL = 'connection-string-produksi'
npx prisma db migrate --show --db $env:PROD_DATABASE_URL
npx prisma db migrate --db $env:PROD_DATABASE_URL
Remove-Item Env:PROD_DATABASE_URL
```

`--show` hanya menampilkan migrasi yang akan berjalan tanpa mengubah apa pun.

### Variabel lingkungan

| Nama | Fungsi |
|---|---|
| `DATABASE_URL` | Connection string PostgreSQL |
| `SESSION_SECRET` | Kunci penandatangan sesi login (minimal 32 karakter acak) |

## Rencana pengembangan

- Pemindai barcode
- Tutup kasir (shift) dan laporan harian yang dapat dicetak
- Retur sebagian dan jejak aktivitas (audit log)
- Uji otomatis untuk logika diskon, pajak, dan stok
- PWA agar dapat dipasang di tablet

## Catatan

Proyek ini memakai Prisma ORM 8 yang saat pengembangan masih berstatus release candidate, sehingga sintaks dan perintahnya dapat berubah.