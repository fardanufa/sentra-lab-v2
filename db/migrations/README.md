# Konvensi Migrasi Database SENTRA LAB

Folder ini menyimpan perubahan skema bertahap setelah baseline `db/schema.sql` dan `db/seed.sql` agar anggota tim tidak perlu menghapus volume PostgreSQL (`docker compose down -v`) saat menambah tabel atau kolom baru.

## Aturan Penamaan dan Alokasi Nomor

Setiap fitur memakai rentang nomor sendiri supaya Pull Request paralel tidak saling bertabrakan:

| Nomor Awal | Pemilik | Fitur |
|---|---|---|
| `002_*.sql` | Syauqi | Atribut profil aset (`assets`: kategori, tahap, tipe unit, teknologi, recon) |
| `003_*.sql` | Naufal | Penyempurnaan tata kelola domain dan relasi keputusan kepemilikan |
| `004_*.sql` | Colin | Kode laporan kerentanan, kategori, SLA, lampiran, dan tabel pemetaan CVE sintetis |
| `005_*.sql` | Mikail | Tabel `social_accounts` dan indeks/agregasi tambahan uptime dan SSL |
| `006_*.sql` | Danu | Tabel percakapan Asisten AI (`ai_conversations`, `ai_messages`) jika riwayat disimpan |

Gunakan `BEGIN;` dan `COMMIT;` di setiap file migrasi, serta tulis klausa idempoten (`IF NOT EXISTS` atau `IF EXISTS`) bila memungkinkan.

## Menjalankan Migrasi di Lab

1. Buat backup sebelum menjalankan migrasi:
   ```bash
   docker compose exec db pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > backup.sql
   ```
2. Jalankan file migrasi secara berurutan:
   ```bash
   docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" < db/migrations/002_nama_migrasi.sql
   ```
3. Perbarui juga `db/schema.sql` dan `db/seed.sql` pada PR yang sama agar instalasi database kosong tetap cocok dengan hasil migrasi terbaru.

## Larangan

Jangan pernah menaruh password asli, token agen asli, data pribadi nyata, atau hasil dump database ke dalam folder ini.
