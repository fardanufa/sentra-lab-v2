# SENTRA LAB v2 (Sentra-Lab-DSTI)

Sistem Manajemen Aset Digital dan Risiko Keamanan Siber berbasis laboratorium virtual terisolasi. Repo ini merupakan konsolidasi bersih dari pengembangan awal (backend Express, scheduler health check, collector Python, konfigurasi Nginx/systemd, dan SPA React berstruktur *atomic design*) untuk melanjutkan pekerjaan bersama 5 anggota dengan target akhir **28 Februari 2027**.

Acuan perancangan:
- *Perancangan Aplikasi SENTRA LAB v1.0* (22 Desember 2026, 12 halaman) sebagai batasan teknis dan keamanan lab terisolasi.
- *RADAR Universitas Airlangga* sebagai inspirasi fitur yang diadaptasi untuk skala laboratorium.

## Tim dan Fokus Fitur

| Anggota | Fitur Utama | Kode Branch |
|---|---|---|
| Fardanu Fibri Alfarizi (Danu) | Asisten AI dan koordinasi baseline repo/lab | `feat/ai-assistant` |
| Mikail | Media Sosial dan Monitoring (uptime, SSL, log) | `feat/social-monitoring` |
| Muhammad Naufal Adinata (Naufal) | Tata Kelola Domain (klaim, pelepasan, PIC, RBAC, audit) | `feat/domain-governance` |
| Syauqi | Pencatatan Aset (inventaris, profil domain, recon lab) | `feat/asset-profile` |
| Colin Madani Suprayogo (Colin) | Manajemen Kerentanan (laporan, SLA, pemetaan CVE sintetis) | `feat/vuln-sla-cve` |

Pembagian peran rinci, jadwal mingguan, dan daftar keputusan terbuka ada di [`docs/RENCANA.md`](docs/RENCANA.md).

## Status Saat Repo Dibuat (31 Desember 2026)

| Tahap | Aktivitas | Status |
|---|---|---|
| 1 | Lab 3 VM, jaringan privat, domain `.test`, Nginx, `/health`, TLS/CA lokal, snapshot baseline | Selesai |
| 2 | Backend API, DB PostgreSQL 16 (11 tabel), auth/RBAC, audit, ingest, scheduler | Selesai lokal; deploy VM-APP belum |
| 3 | Collector Python (tail JSON log, metrik CPU/RAM, checkpoint, retry) dan unit systemd | Selesai lokal; deploy T01/T02 belum |
| 4 | Frontend React SPA *atomic design* terhubung ke API nyata | Selesai lokal; deploy dan perluasan 5 fitur belum |
| 5 | Adaptasi 5 fitur RADAR Unair (Asisten AI, Media Sosial/SSL, Tata Kelola, Profil Aset, SLA/CVE) | Belum mulai (dijadwalkan Januari sampai Februari 2027) |
| 6 | Validasi lab (`F01` sampai `P01` dan uji fitur baru) | Belum dijalankan di VM/DB |

## Stack Teknologi

| Lapisan | Teknologi | Fungsi |
|---|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS v4, Recharts 2, React Router 6 | Antarmuka SPA *atomic design* |
| Backend | Node.js (>= 20), Express 4 (CommonJS), `jsonwebtoken`, `bcryptjs`, `pg` | REST API, autentikasi JWT, RBAC, audit |
| Database | PostgreSQL 16 (`pgcrypto`) | Inventaris, log, uptime, kerentanan, risiko, tata kelola |
| Collector | Python 3 (pustaka standar) | Tail JSON log Nginx, metrik OS, batch HTTPS, retry |
| Scheduler | Worker Node.js (`backend/scheduler.js`) | Health check tiap 30 detik (timeout 5 detik) dan hitung ulang risiko |
| Infrastruktur | Ubuntu Server, Docker Compose, Nginx, systemd | Reverse proxy HTTPS 443, isolasi jaringan, service collector |

## Struktur Repositori

```text
sentra-lab-v2/
├── backend/            # Express API, auth/RBAC, scheduler, unit test
├── frontend/           # React + Tailwind v4 + Recharts (atomic design)
├── collector/          # Collector Python + unit test
├── db/
│   ├── schema.sql      # Skema baseline 11 tabel
│   ├── seed.sql        # Data dummy lab (5 unit, 10 user, 2 agen, 30 aset, 8 temuan)
│   └── migrations/     # Konvensi migrasi SQL berurutan (002 sampai 006)
├── nginx/              # Konfigurasi reverse proxy HTTPS 443 dan SPA
├── deploy/             # Panduan deploy VM-APP/T01/T02, contoh env, systemd unit
├── docs/
│   ├── ARSITEKTUR.md   # Topologi VM, alur data, kontrak API, model risiko
│   ├── RENCANA.md      # Perencanaan lengkap 5 fitur, PIC, dan timeline sampai 28 Feb 2027
│   ├── KONVENSI_KODE.md# Atomic design dan batas 1000 baris per file kode
│   └── HASIL_UJI.md    # Skenario uji F01 sampai P01 dan verifikasi lokal
├── scripts/            # Pemeriksa batas baris kode (check-line-limit.js)
├── .github/workflows/  # CI pemeriksa batas baris (quality.yml)
├── AGENTS.md           # Panduan kerja repo dan aturan keamanan
├── DESIGN.md           # Token dan pedoman desain UI
├── docker-compose.yml  # Stack db, api, dan scheduler
└── .env.example        # Template variabel environment tanpa secret asli
```

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env`, lalu isi minimal `POSTGRES_PASSWORD`, `JWT_SECRET` (minimal 32 karakter acak), `AGENT_TOKEN_VM_T01`, dan `AGENT_TOKEN_VM_T02`.
2. Jalankan database, API, dan scheduler:
   ```bash
   docker compose up -d --build db api scheduler
   ```
3. Jalankan frontend untuk pengembangan (pakai `.env.local` dari `frontend/.env.example`):
   ```bash
   cd frontend && npm ci && npm run dev
   ```
4. Pemeriksaan lokal sebelum membuka Pull Request:
   ```bash
   cd backend && npm test
   python -m unittest discover -s collector -p "test_*.py" -v
   cd frontend && npm run lint && npm run build
   node scripts/check-line-limit.js
   ```

Panduan deploy di VM-APP dan VM-T01/T02 tersedia di [`deploy/README.md`](deploy/README.md).

## Keamanan Repositori

Repositori ini **publik**. Aturan wajib:

- Jangan pernah commit `.env`, private key (`*.key`, `*.pem`), password SSH/sudo, token agen asli, JWT secret, password database, dump/backup database, atau sertifikat private CA.
- Gunakan `.env.example`, `frontend/.env.example`, dan `deploy/collector.env.example` dengan nilai placeholder.
- Password demo akun seed (`password123`) dan hash token contoh di `db/seed.sql` hanya untuk lab dummy; ganti saat deploy.
- Dokumen operasional VM yang memuat kredensial disimpan di luar repositori.
- Dilarang memindai domain publik atau memanggil API eksternal media sosial dari lingkungan lab.

## Alur Kontribusi

1. Pastikan `main` lokal terbaru (`git pull origin main`).
2. Buat branch sesuai fitur: `feat/<nama-fitur>`, `fix/<nama-bug>`, atau `docs/<topik>`.
3. Ikuti konvensi *atomic design*, batas 1000 baris per file kode, dan penomoran `db/migrations/`.
4. Jalankan perintah pemeriksaan lokal di atas sebelum push.
5. Buka Pull Request ke `main`, minta minimal 1 anggota lain meninjau, lalu merge setelah disetujui.
