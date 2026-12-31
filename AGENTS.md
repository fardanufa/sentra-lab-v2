# AGENTS.md: Panduan Kerja Repositori SENTRA LAB v2

## Konteks Proyek

- Repositori publik SENTRA LAB v2 (simulasi lab keamanan terisolasi untuk 5 anggota kerja praktik, tenggat 28 Februari 2027). Dokumen dan komentar kode memakai Bahasa Indonesia.
- Acuan utama: `docs/ARSITEKTUR.md`, `docs/RENCANA.md`, `docs/KONVENSI_KODE.md`, `docs/HASIL_UJI.md`, dan `db/migrations/README.md`.
- Lima fitur fokus adaptasi RADAR Unair: Asisten AI (Danu), Media Sosial dan Monitoring (Mikail), Tata Kelola Domain (Naufal), Pencatatan Aset (Syauqi), dan Manajemen Kerentanan (Colin).
- Daftar endpoint di `docs/ARSITEKTUR.md` membedakan endpoint yang sudah tersedia di `backend/routes/index.js` dari endpoint rencana. Selalu periksa file route aktual sebelum berasumsi sebuah fitur sudah aktif.
- Backend Express memakai CommonJS dengan entrypoint `backend/server.js`, aplikasi di `backend/app.js`, dan worker di `backend/scheduler.js`. File `server.js` dan `scheduler.js` memuat `.env` dari root repo.

## Perintah Verifikasi

- Pemeriksaan batas baris (sama dengan CI `.github/workflows/quality.yml`, Node 24): `node scripts/check-line-limit.js`
- Tes backend (tanpa DB): `cd backend && npm test`
- Tes collector Python: `python -m unittest discover -s collector -p "test_*.py" -v`
- Lint dan build frontend: `cd frontend && npm run lint && npm run build`
- Jalankan stack lokal via Compose: salin `.env.example` menjadi `.env`, isi variabel wajib (`POSTGRES_PASSWORD`, `JWT_SECRET` minimal 32 karakter, `AGENT_TOKEN_VM_T01`, `AGENT_TOKEN_VM_T02`), lalu jalankan `docker compose up -d --build db api scheduler`.
- `db/schema.sql` dan `db/seed.sql` hanya berjalan otomatis saat volume `pgdata` pertama kali dibuat. Perubahan skema sesudahnya memakai `db/migrations/`.

## Aturan Wajib

- Batas keras 1000 baris untuk `.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.sql`, dan `.css` (peringatan mulai > 700 baris). File Markdown dikecualikan.
- Frontend mengikuti atomic design (`atoms/`, `molecules/`, `organisms/`, `templates/`, `pages/`): hindari panggilan API atau logika bisnis di atom, molecule, dan template.
- Repositori publik: jangan pernah commit `.env`, private key, sertifikat privat, token agen asli, password asli, dump database, atau dokumen operasional VM sensitif.
- Seluruh UI wajib menampilkan label asal data (`OBSERVED_LAB`, `SYNTHETIC`, `DERIVED_LAB`). Data sintetis dan respons AI wajib diberi label jelas.
- Jangan memindai domain publik atau memanggil API eksternal media sosial dari lingkungan lab.
- Semua perubahan masuk lewat branch fitur dari `main` dan Pull Request dengan minimal 1 reviewer.

## Operasional Lab

- VM-APP (`10.69.15.121`) adalah lingkungan terpisah (bukan VM VirtualBox laptop) dan tidak boleh dimatikan atau di-restart tanpa persetujuan pemilik lab.
- VM lokal di laptop hanya `VM-T01` dan `VM-T02`.
