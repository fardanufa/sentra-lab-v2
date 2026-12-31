# Catatan Deploy Lab SENTRA LAB

Panduan ini hanya untuk lingkungan lab terisolasi. Jangan menjalankan langkah
VM-APP/T01/T02 tanpa persetujuan pemilik lab dan tanpa backup terbaru.

## 1. Prasyarat VM-APP

- Docker Compose, Node.js 20+ hanya bila build frontend dilakukan di host.
- Salin `.env.example` ke `.env` lalu isi password DB, `JWT_SECRET` (min 32
  karakter acak), dan token agen acak. Perbarui `agents.token_hash` di database
  dengan `SHA-256` token tersebut.
- Siapkan tunnel health check VM-APP ke `127.0.0.1:8081` (VM-T01) dan
  `127.0.0.1:8082` (VM-T02) sesuai `docs/ARSITEKTUR.md`, lalu sesuaikan
  `SCHEDULER_TUNNEL_T01` / `SCHEDULER_TUNNEL_T02` di `.env`.
- Scheduler hanya memeriksa aset yang dipetakan ke agen di `asset_agents`
  (tiga aset dummy). Aset terdaftar tanpa agen tidak di-probe. Untuk aset
  terpantau ber-endpoint HTTPS dengan CA lokal, pasang CA di container
  scheduler dan set `NODE_EXTRA_CA_CERTS`.

## 2. Jalankan backend, database, scheduler

```bash
docker compose up -d --build db api scheduler
docker compose ps
curl -s http://127.0.0.1:5000/api/health
```

`GET /api/health` tidak membutuhkan database. Login dan endpoint data memakai
PostgreSQL yang dijalankan Compose.

## 3. Build dan publikasikan frontend

Di mesin build (bukan wajib di VM-APP):

```bash
cd frontend
npm ci
VITE_USE_MOCK=false VITE_API_BASE_URL=/api npm run build
```

Salin isi `frontend/dist/` ke `/usr/share/nginx/html/` di VM-APP. Pasang
`nginx/sentra-lab.conf` ke `/etc/nginx/sites-available/`, sesuaikan path
sertifikat CA lokal, aktifkan symlink, lalu `nginx -t && systemctl reload nginx`.
Jangan menaruh file sertifikat/privat ke repositori.

## 4. Collector VM-T01 / VM-T02

1. Salin `collector/collector.py` ke `/opt/sentra-lab/collector/collector.py`.
2. Buat user sistem `sentra-collector` dengan akses baca log Nginx (grup `adm`).
3. Salin `deploy/collector.env.example` menjadi `/etc/sentra-collector/VM-T01.env`
   (dan `VM-T02.env`), isi token asli, atur mode `600`.
4. Pasang `deploy/systemd/sentra-collector@.service` ke
   `/etc/systemd/system/`, lalu:

```bash
systemctl daemon-reload
systemctl enable --now sentra-collector@VM-T01 sentra-collector@VM-T02
systemctl status sentra-collector@VM-T01
```

Hanya baca log Nginx; collector tidak mengubah konfigurasi layanan target.
Checkpoint disimpan di `/var/lib/sentra-collector/<agent>/state.json` dan hanya
maju setelah batch diterima API.

## 5. Verifikasi cepat

- `docker compose logs -f api scheduler`
- `journalctl -u sentra-collector@VM-T01 -f`
- Kirim request ber-header `X-Test-Id` ke layanan dummy, lalu cek menu Log &
  Uptime di SPA.
- Uji tanpa token ke `/api/ingest/logs` harus menghasilkan HTTP 401 (termasuk
  body tidak valid).
- Pastikan `agents.token_hash` dan password akun seed (`password123`) sudah
  diganti sebelum stack dipakai di luar sesi uji lab.

## 6. Backup dan rollback

- Backup database sebelum perubahan: `docker compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup.sql`.
- Rollback aplikasi: hentikan `api`/`scheduler`/collector, deploy image/kode
  sebelumnya, lalu restore dump bila schema berubah.
- Rollback frontend: simpan salinan `/usr/share/nginx/html` sebelumnya.
- Jangan menjalankan `docker compose down -v` karena menghapus volume data.
