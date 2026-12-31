# Rencana Kerja SENTRA LAB v2

Acuan:
- *Perancangan Aplikasi SENTRA LAB v1.0* (22 Desember 2026) untuk batasan lab terisolasi dan skenario uji.
- *RADAR Universitas Airlangga* untuk 5 fitur prioritas yang diadaptasi.

Periode kerja: **1 Januari 2027 sampai 28 Februari 2027** (8 minggu kerja; 1 Januari hari libur nasional, 21 Februari *code freeze*).

## 1. Tim dan Kepemilikan

| Anggota | Fitur Fokus | Kepemilikan Folder / Area | Migrasi DB | Branch Utama | PIC Pengujian |
|---|---|---|---|---|---|
| Danu (Fardanu Fibri Alfarizi) | Asisten AI dan koordinator repo/lab | `backend/` (modul AI), `frontend/` (halaman/panel AI), `docker-compose.yml`, `collector/`, `deploy/`, `nginx/`, `.github/` | `006_*` | `feat/ai-assistant` | `AI01`, `I01`, `I02`, `M01`, `P01` |
| Mikail | Media Sosial dan Monitoring | `backend/` (social, perluasan uptime/SSL), `frontend/` (SocialMediaPage, peningkatan LogsPage/uptime), pendamping operasional collector | `005_*` | `feat/social-monitoring` | `SM01`, bantu `I01`/`M01` |
| Naufal (Muhammad Naufal Adinata) | Tata Kelola Domain | `backend/` (auth, RBAC, ownership, users, audit), `frontend/` (GovernancePage, UsersPage, AuditLogsPage), review keamanan PR | `003_*` | `feat/domain-governance` | `G01`, `S01`, `S02` |
| Syauqi | Pencatatan Aset | `backend/` (assets, profil domain, summary dashboard), `frontend/` (AssetsPage, Profil Domain, widget aset di Dashboard), review migrasi DB | `002_*` | `feat/asset-profile` | `F01`, `A01` |
| Colin (Colin Madani Suprayogo) | Manajemen Kerentanan | `backend/` (vulnerabilities, SLA, CVE sintetis, risks), `frontend/` (VulnerabilitiesPage, RisksPage, Pemetaan CVE), penjaga standar `DESIGN.md` | `004_*` | `feat/vuln-sla-cve` | `V01`, `R01`, respons UI `P01` |

Catatan pembagian beban:
- Danu memegang Asisten AI sekaligus koordinator repo. Supaya beban tidak menumpuk, Mikail mendampingi pemeliharaan collector dan monitoring VM-T01/T02, sedangkan Syauqi ikut meninjau migrasi SQL di `db/migrations/`.
- Setiap PR yang menyentuh auth, RBAC, ingest, atau filter lintas unit wajib ditinjau Naufal. Setiap PR migrasi ditinjau Danu atau Syauqi. Minimal 1 reviewer per PR.
- Keputusan penyedia model LLM untuk Asisten AI menunggu arahan mentor; selama menunggu, Danu menyiapkan desain antarmuka dan adaptor penyedia model generik.

## 2. Rincian Tugas per Fitur

### A. Syauqi: Pencatatan Aset (adaptasi RADAR slide 7 dan 8)
- `AS-01` Buat migrasi `002_asset_profile.sql`: tambah `asset_category` (`website_cms`, `aplikasi`, `panel_admin`, `lms`, `jurnal`, `api`, `vpn`), `stage` (`production`, `development`, `staging`, `uat`), `unit_type`, `hosting_env`, `parent_asset_id` (relasi domain utama dan subdomain), `pic_contact`, `detected_tech` (JSONB), `security_header_score`, `recon_status`, dan `last_recon_at`. Perbarui seed untuk 30 aset (`SYNTHETIC`).
- `AS-02` Sediakan `GET /api/assets/summary` (total aset, domain utama dan subdomain, cakupan recon, aset tanpa unit, sebaran kategori/tahap/tipe unit, teknologi populer) dan `GET /api/assets/:id/profile` (gabungan identitas, status uptime, daftar temuan, tautan akun medsos).
- `AS-03` Tambahkan pembacaan header keamanan HTTP ringan (opsional, khusus 3 situs VM dummy `.test`) dengan label `OBSERVED_LAB`; 27 aset lain tetap `SYNTHETIC`.
- `AS-04` Bangun halaman Profil Domain satu layar dan perbarui kartu/grafik komposisi aset di `DashboardPage.jsx`.

### B. Naufal: Tata Kelola Domain (adaptasi RADAR slide 4, 6, 7, dan 17)
- `GV-01` Buat migrasi `003_governance_enhancements.sql` bila diperlukan untuk mencatat jenis perubahan (klaim, pelepasan, pindah unit, penetapan awal aset tanpa unit) dan indeks histori keputusan.
- `GV-02` Pastikan `PATCH /api/ownership-requests/:id` saat disetujui (`approved`) memperbarui `assets.unit_id` dan `assets.pic_user_id` secara transaksional sekaligus mencatat `audit_logs` beserta catatan peninjau.
- `GV-03` Tambahkan endpoint pengelolaan akun PIC per unit (`GET/POST/PATCH /api/users` untuk admin, tanpa mengembalikan `password_hash`) serta filter status, unit, jenis aksi, dan rentang tanggal pada `/api/ownership-requests`.
- `GV-04` Perbarui `GovernancePage.jsx`, `UsersPage.jsx`, dan `AuditLogsPage.jsx` agar mendukung penugasan aset tanpa unit dan menampilkan alasan penolakan/persetujuan.
- `GV-05` Pastikan seluruh akses lintas unit (`S01`) dan payload ingest tanpa token valid (`S02`) ditolak backend dan tercatat di `audit_logs`. SSO institusi dan 2FA Telegram dicatat sebagai rencana lanjutan di luar cakupan lab.

### C. Colin: Manajemen Kerentanan (adaptasi RADAR slide 7, 9, dan 10)
- `VL-01` Buat migrasi `004_vuln_sla_cve.sql`: tambah `report_code` (contoh `VR-WEB-2026-001`), `category` (`WEB`, `CFG`, `EXP`, `CMP`, `ABU`, `DOS`, `SOC`, `NET`, `ACC`, `OTH`), `source`, `vuln_type`, `sla_due_at`, `closed_at`, `attachment_url`, serta tabel `cve_mappings` (`cve_code`, `asset_id`, `technology`, `cvss`, `epss`, `kev_flag`, `priority_tier`, `review_status`, `data_origin` `SYNTHETIC`).
- `VL-02` Lengkapi seed laporan kerentanan dan pemetaan CVE sintetis (selaras dengan daftar teknologi aset Syauqi).
- `VL-03` Buat `GET /api/vulnerabilities/summary` (Total Laporan, Kasus Aktif, Kasus Ditutup, Rata-rata Selesai, Lewat SLA, sebaran kategori, tren bulanan) serta `GET/POST/PATCH /api/cve-mappings`.
- `VL-04` Perbarui `VulnerabilitiesPage.jsx` (KPI SLA, grafik kategori dan tren bulanan, filter unit/sumber/jenis/keparahan/status/tanggal) dan tambahkan tampilan Pemetaan Kerentanan dan Risiko CVE dengan label `SYNTHETIC`.
- `VL-05` Pertahankan alur status `terbuka -> ditangani -> menunggu_verifikasi -> ditutup` dengan penutupan khusus `admin` serta jaga konsistensi `RisksPage.jsx` terhadap formula `R`.

### D. Mikail: Media Sosial dan Monitoring (adaptasi RADAR slide 7, 8, 11, 12, dan 13)
- `SM-01` Buat migrasi `005_social_accounts.sql`: tabel `social_accounts` (`id`, `unit_id`, `asset_id` opsional sebagai sumber tautan, `platform` Instagram/YouTube/WhatsApp/X/Facebook/TikTok/Telegram, `handle`, `platform_id`, `followers`, `status` `aktif`/`tautan_mati`/`risiko_hijacking`/`belum_dicek`, `follows_csirt`, `first_seen_at`, `last_checked_at`, `data_origin` `SYNTHETIC`) beserta data seed dummy.
- `SM-02` Bangun API CRUD `/api/social-accounts` (RBAC per unit untuk PIC, baca sesuai cakupan, kelola penuh oleh admin) dan `GET /api/social-accounts/summary` (Total Akun, Risiko Hijacking, Tautan Mati, Saling Follow CSIRT, Belum Dicek, Total Pengikut, sebaran platform, pengikut terbanyak).
- `SM-03` Perluas `GET /api/uptime` dan worker scheduler untuk menghitung uptime 24 jam, 30 hari, dan 1 tahun, respons median, kelompok host, serta sebaran SSL (`valid`, `segera_kedaluwarsa` <= 21 hari, `kedaluwarsa`, `tidak_diketahui`). Baca masa berlaku sertifikat TLS lokal untuk endpoint HTTPS lab (`OBSERVED_LAB`); endpoint non-HTTPS ditandai `tidak_diketahui`.
- `SM-04` Bangun `SocialMediaPage.jsx` (6 kartu ringkasan, filter platform/status/follow CSIRT/unit, tabel akun, daftar pengikut terbanyak), lengkapi `LogsPage.jsx` dengan ringkasan uptime dan sebaran SSL, serta tambahkan widget ringkas media sosial di Dashboard.
- `SM-05` Seluruh data media sosial tetap dummy (`SYNTHETIC`) tanpa memanggil API eksternal platform media sosial.

### E. Danu: Asisten AI (adaptasi RADAR slide 6)
- `AI-01` Diskusikan dan kunci bersama mentor pilihan penyedia model (LLM lokal offline di host lab atau API eksternal dengan penyaringan data sintetis/ter-redaksi).
- `AI-02` Siapkan desain adaptor penyedia model (`backend/services/aiProvider.js`) agar implementasi mudah diganti begitu mentor memberi keputusan.
- `AI-03` Bangun tool/query *read-only* terstruktur (`backend/services/aiContextService.js`) yang memfilter hasil berdasarkan `role` dan `unit_id` pengguna login. Cakupan awal: aset berisiko tertinggi, rincian komponen `V`/`K`/`U`, temuan lewat SLA, status layanan dan SSL, ringkasan media sosial berisiko hijacking, serta draf catatan remediasi.
- `AI-04` Buat migrasi `006_ai_assistant.sql` (`ai_conversations` dan `ai_messages` bila riwayat disimpan), endpoint `POST /api/ai/chat` dan `GET /api/ai/conversations`, rate limit, serta pencatatan aktivitas atau penolakan akses di `audit_logs`.
- `AI-05` Bangun `AiAssistantPage.jsx` atau panel chat *atomic* dengan tombol pertanyaan cepat, tautan rujukan ID entitas (`AST-001`, `SIM-VULN-001`), dan peringatan verifikasi manusia.

## 3. Baseline Fondasi yang Sudah Tersedia

| Area | Status di Repo `sentra-lab-v2` | Catatan |
|---|---|---|
| CI batas 1000 baris | Selesai (`scripts/check-line-limit.js`, `.github/workflows/quality.yml`) | Berlaku di setiap push dan PR |
| Database baseline | Selesai (`db/schema.sql`, `db/seed.sql`) | 11 tabel, 5 unit, 10 akun, 2 agen, 30 aset, 8 temuan |
| Backend inti + scheduler | Selesai lokal (`backend/`) | Auth JWT, RBAC, audit, CRUD aset, ingest, logs, uptime, vulns, risks, ownership, dashboard, scheduler 30 detik |
| Collector Python + deploy | Selesai lokal (`collector/`, `nginx/`, `deploy/`) | Belum dipasang di VM-APP dan VM-T01/T02 |
| Frontend baseline | Selesai lokal (`frontend/`) | React 18 *atomic design*, terhubung ke API nyata, default build non-mock |

## 4. Timeline Mingguan (1 Januari sampai 28 Februari 2027)

| Minggu | Tanggal | Fokus Tim | Danu (AI & Ops) | Mikail (Medsos & Monitoring) | Naufal (Tata Kelola) | Syauqi (Aset) | Colin (Kerentanan) |
|---|---|---|---|---|---|---|---|
| M1 | 1 sampai 7 Jan | Setup repo, kolaborator, baseline VM live | Undang tim ke GitHub; deploy `db`/`api`/`scheduler` di VM-APP; tanya mentor soal LLM (`AI-01`) | Pasang collector di VM-T01/T02 bersama Danu; rancang skema `social_accounts` | Finalisasi kesepakatan kontrak API & review keamanan baseline; uji `S01`/`S02` di lab | Review migrasi baseline; rancang atribut profil domain (`AS-01`) | Finalisasi token `DESIGN.md` & daftar kategori insiden/SLA (`VL-01`) |
| M2 | 8 sampai 14 Jan | Migrasi DB `002` sampai `006` | `AI-02` adaptor generik dan kontrak endpoint `/api/ai/*` | `SM-01` migrasi `social_accounts` + seed dummy | `GV-01` dan mulai `GV-02` sinkronisasi otomatis `assets` | `AS-01` migrasi `002_asset_profile.sql` + seed kategori/tahap/teknologi | `VL-01` migrasi `004_vuln_sla_cve.sql` + `VL-02` seed CVE sintetis |
| M3 | 15 sampai 21 Jan | Backend API 5 fitur | `AI-03` query *read-only* terfilter RBAC dan `AI-04` endpoint chat dasar | `SM-02` API `/api/social-accounts` dan summary | `GV-02` selesai; `GV-03` endpoint `/api/users` dan filter ownership | `AS-02` `/summary` dan `/:id/profile`; `AS-03` cek header situs VM dummy | `VL-03` `/summary` SLA dan API `/api/cve-mappings` |
| M4 | 22 sampai 28 Jan | Integrasi UI gelombang 1 | Sambungkan provider AI hasil keputusan mentor; tes RBAC chat | `SM-03` perluasan `/api/uptime` dan status SSL sertifikat TLS lab | `GV-04` `GovernancePage` (filter, aset tanpa unit) dan `UsersPage` | `AS-04` halaman Profil Domain dan filter inventaris lanjutan | `VL-04` `VulnerabilitiesPage` (KPI SLA, grafik kategori dan tren) |
| M5 | 29 Jan sampai 4 Feb | Integrasi UI gelombang 2 dan Dashboard | `AI-05` UI chat *atomic*, pertanyaan cepat, rujukan entitas, label verifikasi | `SM-04` `SocialMediaPage`, SSL di `LogsPage`, widget medsos di Dashboard | Lengkapi tampilan riwayat dan alasan di `AuditLogsPage` dan integrasi Profil Domain | Integrasi widget aset/teknologi di `DashboardPage` | Halaman Pemetaan CVE sintetis dan cek ulang `RisksPage` (`VL-05`) |
| M6 | 5 sampai 11 Feb | Pengujian penuh di lab | Uji `I01`, `I02`, `M01`, `AI01`, dan load test `P01` (10/25/50 VU x 5 menit) | Uji `SM01` dan bantu `I01`/`M01` (deteksi SSL dan offline/online <= 60 detik) | Uji `G01`, `S01`, dan `S02`; bantu cek celah RBAC di modul AI dan medsos | Uji `F01` dan `A01` (profil domain dan agregasi) | Uji `V01`, `R01`, dan respons halaman selama `P01` |
| M7 | 12 sampai 18 Feb | Bugfix dan audit keamanan | Perbaiki bug integrasi/deploy; cek secret repo; uji deploy ulang dari nol | Perbaiki temuan UI/API medsos dan monitoring | Retest keamanan setelah perbaikan bug | Perbaiki temuan aset/profil dan cek batas baris | Evaluasi upgrade/mitigasi *advisory* `react-router` 6.x dan bugfix UI |
| M8 | 19 sampai 28 Feb | *Code freeze*, laporan, demo | *Code freeze* 21 Feb; rapikan repo, dokumentasi deploy, dan pimpin gladi demo | Finalisasi dokumentasi medsos/SSL dan bukti uji di `HASIL_UJI.md` | Finalisasi dokumentasi RBAC, tata kelola, dan audit | Finalisasi dokumentasi inventaris aset dan ERD | Finalisasi dokumentasi SLA/CVE sintetis, `DESIGN.md`, dan slide demo |

## 5. Milestone dan Kriteria Selesai

| Milestone | Tanggal | Kriteria Selesai |
|---|---|---|
| M1: Fondasi Live di Lab | 7 Januari 2027 | 5 anggota punya akses repo; `db`, `api`, `scheduler`, dan `collector` berjalan di VM-APP dan VM-T01/T02; keputusan penyedia AI terkonfirmasi |
| M2: API 5 Fitur | 21 Januari 2027 | Migrasi `002` sampai `006` masuk `main`; seluruh endpoint baru lulus tes unit/manual dasar dan review RBAC |
| M3: Integrasi Frontend | 4 Februari 2027 | Seluruh halaman baru terhubung ke API nyata dengan label asal data lengkap; Dashboard merangkum 5 fitur |
| M4: Validasi dan Audit | 18 Februari 2027 | Skenario `F01` sampai `P01`, `A01`, `G01`, `V01`, `SM01`, dan `AI01` terdokumentasi di `docs/HASIL_UJI.md`; bug kritis selesai |
| M5: Penutupan KP | 28 Februari 2027 | *Code freeze* sudah dilakukan 21 Feb; dokumentasi final, laporan KP, dan demo siap |

## 6. Keputusan Terbuka Bersama Mentor

- Penyedia model LLM untuk Asisten AI (Danu): LLM lokal di host lab (sepenuhnya terisolasi) atau API eksternal dengan penyaringan agar data sensitif tidak keluar.
- Kedalaman fitur *recon* pada Pencatatan Aset (Syauqi): cukup pembacaan header HTTP lokal dari 3 situs VM dummy plus atribut sintetis, atau perlu mekanisme impor file CSV/JSON hasil uji manual.
- Format lampiran bukti remediasi pada Manajemen Kerentanan (Colin): cukup tautan/catatan teks, atau unggah berkas lokal dengan batas ukuran dan whitelist ekstensi.

## 7. Ritual Tim dan Alur Git

- Standup singkat dua sampai tiga kali seminggu (15 menit): selesai kemarin, target berikutnya, hambatan.
- Demo progres internal setiap Jumat (mulai 8 Januari sampai 26 Februari 2027).
- Satu issue = satu branch = satu Pull Request; cantumkan ID tugas (misalnya `AS-01`, `SM-02`) di deskripsi PR.
- Sebelum membuka PR, jalankan: tes backend, tes collector, lint dan build frontend, serta `node scripts/check-line-limit.js`.
- Perbarui `docs/HASIL_UJI.md` segera setelah sebuah skenario uji selesai dijalankan.
