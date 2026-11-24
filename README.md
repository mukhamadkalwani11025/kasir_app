## Deployment

Aplikasi berjalan di Vercel dengan database PostgreSQL (Neon).

1. Buat database produksi yang terpisah dari database pengembangan.
2. Impor repositori ke Vercel, lalu isi variabel lingkungan `DATABASE_URL` dan `SESSION_SECRET` (nilai baru khusus produksi).
3. Atur Function Region ke Singapore agar dekat dengan database.

### Variabel lingkungan

| Nama | Fungsi |
|---|---|
| `DATABASE_URL` | Connection string PostgreSQL |
| `SESSION_SECRET` | Kunci penandatangan sesi login (minimal 32 karakter acak) |

### Menerapkan perubahan struktur database ke produksi

Terapkan ke produksi sebelum kode barunya dirilis:

```powershell
npx prisma migration check
$env:PROD_DATABASE_URL = "connection-string-produksi"
npx prisma db migrate --show --db $env:PROD_DATABASE_URL
npx prisma db migrate --db $env:PROD_DATABASE_URL
Remove-Item Env:PROD_DATABASE_URL
```