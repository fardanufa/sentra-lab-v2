# Arsitektur SENTRA LAB v2

Dokumen ini adalah versi publik dari arsitektur lingkungan SENTRA LAB. Kredensial, password, private key, dan detail akses SSH tidak disimpan di repositori ini; dokumen operasional sensitif disimpan terpisah di luar repo.

## 1. Topologi Virtual Machine

Tiga VM dummy berjalan dalam jaringan privat laboratorium. Seluruh alamat IP di bawah adalah alamat privat lab.

| VM | Alamat lab | Alamat host-only | Peran | vCPU | RAM | Disk |
|---|---|---|---|---|---|---|
| VM-T01 | NAT `10.0.2.15` | `192.168.56.11` | Nginx + website dummy akademik dan portal, `/health`, collector Python | 2 | 2 GB | 20 GB |
| VM-T02 | NAT `10.0.2.15` | `192.168.56.12` | Nginx + website dummy layanan, `/health`, collector Python | 1 | 2 GB | 20 GB |
| VM-APP | `10.69.15.121` | `192.168.56.10` | Nginx reverse proxy 443, React SPA, Express API internal 5000, PostgreSQL internal 5432, scheduler, Docker Compose | 4 | 8 GB | 80 GB |

Catatan implementasi:

- VM-T01 dan VM-T02 berjalan di VirtualBox host lab dengan jaringan host-only `192.168.56.0/24`.
- Catatan lab (28 Des 2026): VM-T01 dijalankan dengan 1 vCPU dan VM-T01/T02 memakai `clocksource=kvm-clock tsc=unstable` karena host VirtualBox jatuh ke mode NEM (software) akibat Hyper-V/VBS aktif. Target desain tetap 2 vCPU setelah AMD-V aktif.
- VM-APP berada di lingkungan terpisah dan diakses lewat alamat lab `10.69.15.121`. VM target mengakses VM-APP lewat alamat itu (terverifikasi untuk HTTPS `/healthz`).
- VM-APP tidak dapat menjangkau IP host-only `192.168.56.11/12`. Health check scheduler ke VM target memakai reverse SSH tunnel: `127.0.0.1:8081` ke `VM-T01:80` (header `Host: akademik.lab.test` atau `portal.lab.test`) dan `127.0.0.1:8082` ke `VM-T02:80` (header `Host: layanan.lab.test`). Port 8081/8082 di VM-APP hanya dibuka untuk jaringan Docker (`172.16.0.0/12`).
- Pemetaan `/etc/hosts` untuk domain `.test`:
  - `akademik.lab.test` ke `192.168.56.11`
  - `portal.lab.test` ke `192.168.56.11`
  - `layanan.lab.test` ke `192.168.56.12`
  - `sentra.lab.test` ke `10.69.15.121` (di VM target) atau `192.168.56.10` (di VM-APP)

## 2. Diagram Komponen

```text
                        +-------------------------------------------------+
                        |                    VM-APP                       |
                        |                                                 |
  Browser pengguna ----HTTPS 443---> Nginx reverse proxy                  |
                        |              |-- /            -> React SPA      |
                        |              |-- /api/        -> 127.0.0.1:5000 |
                        |              |-- /healthz     -> 200 JSON       |
                        |              |                                  |
                        |         Express API :5000 (Docker Compose)      |
                        |              |-- auth/RBAC/audit                |
                        |              |-- assets/logs/uptime/vulns/risks |
                        |              |-- ownership/dashboard            |
                        |              |-- /api/ingest/logs (token agen)  |
                        |              |-- (rencana) social/ai            |
                        |              |                                  |
                        |         PostgreSQL 16 :5432 (internal)          |
                        |                                                 |
                        |         Scheduler (health check 30 dtk)         |
                        +--------^--------------------------^-------------+
                                 |                          |
                         HTTPS batch log         health check HTTP (tunnel 8081/8082)
                                 |                          |
                 +---------------+--------+     +-----------+-------------+
                 |        VM-T01          |     |          VM-T02         |
                 |  Nginx :80             |     |  Nginx :80              |
                 |  akademik.lab.test     |     |  layanan.lab.test       |
                 |  portal.lab.test       |     |   /health               |
                 |  /health               |     |   JSON access log       |
                 |  JSON access log       |     |   Collector Python      |
                 |  Collector Python      |     +-------------------------+
                 +------------------------+
```

## 3. Website Dummy dan Endpoint Lab

| Aset contoh | Hostname | Unit dummy | VM target |
|---|---|---|---|
| AST-001 | `akademik.lab.test` | Unit Akademik | VM-T01 |
| AST-002 | `layanan.lab.test` | Unit Layanan | VM-T02 |
| AST-003 | `portal.lab.test` | Unit TI | VM-T01 |

Setiap situs Nginx menyediakan `GET /` (halaman statis), `GET /health` (`200 {"status":"ok","host":"<hostname>"}`), dan access log JSON dengan field `timestamp`, `hostname`, `method`, `path`, `status`, `request_time`, serta `test_id` (header `X-Test-Id`). VM-APP menyediakan `GET /healthz`, `/` (React SPA), dan `/api/*` (Express API via reverse proxy).

## 4. Alur Data

1. Generator trafik mengirim request HTTP terjadwal ke website dummy.
2. Nginx menulis access/error log aktual di VM-T01 dan VM-T02.
3. Collector Python (`collector/collector.py`) membaca baris baru log dengan checkpoint offset, mengumpulkan metrik CPU/RAM tiap 60 detik, lalu mengirim batch (tiap 10 detik atau maksimal 100 event) melalui HTTPS dengan retry backoff.
4. Endpoint ingest memvalidasi token agen sebelum mem-parse body, memvalidasi skema dan ukuran batch, serta melakukan deduplikasi `event_id`.
5. PostgreSQL menyimpan event, hasil health check, dan agregasi yang ditampilkan pada dashboard.
6. Scheduler (`backend/scheduler.js`) melakukan health check tiap 30 detik (timeout 5 detik) hanya untuk aset yang dipetakan di `asset_agents` lewat health tunnel VM-APP, lalu menghitung ulang skor risiko.

## 5. Sumber Data dan Label Asal

| Data | Sumber | Label |
|---|---|---|
| Access log | Nginx VM-T01/T02 dari request nyata/generator | `OBSERVED_LAB` |
| Error log | Nginx; kesalahan layanan/upstream yang diuji | `OBSERVED_LAB` |
| Status HTTP dan latency | Scheduler `GET /health` dan endpoint terpantau | `OBSERVED_LAB` |
| Header HTTP dan masa berlaku SSL lab | Pemeriksaan langsung layanan VM dummy (bila diaktifkan) | `OBSERVED_LAB` |
| CPU/RAM dan hostname | Collector membaca statistik OS tiap 60 detik | `OBSERVED_LAB` |
| Log login | Log autentikasi terpilih tanpa password/secret | `OBSERVED_LAB` |
| Unit, aset, pemilik, kategori, teknologi non-VM | Seed dan input PIC/admin, domain `.test` | `SYNTHETIC` |
| Kerentanan, laporan SLA, CVSS/EPSS/KEV demo | Skenario fiktif (`SIM-VULN-001`, dll.), skor asumsi | `SYNTHETIC` |
| Pentest dan akun media sosial | Dokumen, akun, pengikut, dan status demo | `SYNTHETIC` |
| Availability, trafik, risk score | Agregasi log, health check, temuan sintetis | `DERIVED_LAB` |

Label asal data wajib tampil di UI. Respons Asisten AI juga wajib disertai keterangan bahwa isi merupakan hasil rangkuman otomatis yang perlu diverifikasi.

## 6. Model Data PostgreSQL (Baseline 11 Tabel)

Skema saat ini ada di `db/schema.sql` dan data awal di `db/seed.sql`.

| Tabel | Atribut utama | Kegunaan |
|---|---|---|
| `units` | `id`, `name`, `code` | 5 unit dummy |
| `users` | `id`, `unit_id`, `role`, `email`, `password_hash`, `is_active` | 10 akun pengguna (N:1 unit) |
| `agents` | `id`, `vm_name`, `ip`, `token_hash`, `last_seen` | 2 identitas VM/collector (`VM-T01`, `VM-T02`) |
| `assets` | `id`, `unit_id`, `pic_user_id`, `name`, `hostname`, `ip`, `endpoint`, `criticality`, `data_origin` | 30 aset inventaris (hostname unik) |
| `asset_agents` | `asset_id`, `agent_id` | Pemetaan N:M (3 aset terpantau) |
| `log_events` | `id`, `event_id`, `asset_id`, `agent_id`, `event_at`, `source`, `payload`, `data_origin` | Event log (unique `event_id`) |
| `uptime_checks` | `id`, `asset_id`, `checked_at`, `status`, `response_ms`, `http_status`, `data_origin` | Hasil health check |
| `vulnerabilities` | `id`, `sim_code`, `asset_id`, `score`, `status`, `assigned_to`, `remediation_evidence`, `verified_by` | 8 temuan sintetis |
| `risk_assessments` | `id`, `asset_id`, `scored_at`, `risk_score`, `risk_level`, `v_value`, `k_value`, `u_value`, `formula_version` | Skor risiko per aset |
| `ownership_requests` | `id`, `asset_id`, `requester_id`, `action`, `reason`, `status`, `reviewer_id`, `review_note` | Klaim/pelepasan aset |
| `audit_logs` | `id`, `actor_id`, `action`, `entity`, `entity_id`, `detail`, `created_at` | Histori aktivitas dan penolakan akses |

Perluasan skema untuk 5 fitur RADAR Unair dilakukan bertahap melalui `db/migrations/` (lihat `db/migrations/README.md`).

Catatan implementasi baseline:
- ID aset dan agen berupa teks (`AST-001`, `VM-T01`); `users`, `units`, dan `vulnerabilities` memakai ID numerik.
- Password seed di-hash bcrypt (`pgcrypto`); `agents.token_hash` memakai SHA-256. Ganti saat deploy.
- Jaringan Docker Compose `internal` memakai subnet `172.28.0.0/24` agar scheduler menjangkau health tunnel VM-APP via `host.docker.internal`.
- Port API di Compose dipublikasikan hanya ke `127.0.0.1:5000:5000`; akses eksternal wajib melewati Nginx HTTPS 443.

## 7. Kontrak API Baseline Saat Ini

Sesuai implementasi aktual pada `backend/routes/*.js`:

| Metode dan Endpoint | Fungsi | Akses |
|---|---|---|
| `GET /api/health` | Status hidup API (tanpa DB) | Publik |
| `POST /api/auth/login` | Login JWT (HS256, rate limit) | Publik terbatas |
| `GET /api/auth/me` | Profil pengguna aktif (validasi ulang DB) | Pengguna |
| `GET /api/dashboard` | Ringkasan aset, layanan terpantau, risiko, trafik | Pengguna |
| `GET /api/assets`, `GET /api/assets/:id` | Daftar dan detail aset plus histori audit | Pengguna (filter unit) |
| `POST /api/assets`, `DELETE /api/assets/:id` | Tambah atau hapus aset | `admin` |
| `PATCH /api/assets/:id` | Perbarui aset (PIC dibatasi kolom non tata kelola) | `admin` / `pic` |
| `POST /api/ingest/logs` | Terima batch event dari collector | Token agen |
| `GET /api/logs` | Filter event log per aset dan waktu | Pengguna |
| `GET /api/uptime` | Status dan tren health check | Pengguna |
| `GET /api/vulnerabilities` | Daftar temuan sintetis | Pengguna |
| `POST /api/vulnerabilities` | Tambah temuan sintetis | `admin` |
| `PATCH /api/vulnerabilities/:id` | Ubah status/bukti (`ditutup` khusus admin) | `admin` / `pic` |
| `GET /api/risks` | Skor dan distribusi risiko terbaru | Pengguna |
| `POST /api/risks/recompute` | Hitung ulang skor risiko seluruh aset | `admin` |
| `GET /api/ownership-requests` | Riwayat pengajuan klaim/pelepasan | Pengguna |
| `POST /api/ownership-requests` | Ajukan klaim/pelepasan aset | `admin` / `pic` |
| `PATCH /api/ownership-requests/:id` | Setujui atau tolak pengajuan | `admin` |
| `GET /api/audit-logs` | Riwayat aktivitas dan penolakan akses | `admin` |

Peran: `admin` (Admin/CSIRT), `pic` (PIC Unit), dan `viewer`. Penegakan hak akses diterapkan di backend berdasarkan `role` dan `unit_id`, disertai pencatatan penolakan di `audit_logs`.

### Rencana Modul API Baru (Adaptasi RADAR Unair)

| Modul | Pemilik | Rencana Endpoint Utama |
|---|---|---|
| Pencatatan Aset | Syauqi | `GET /api/assets/:id/profile`, `GET /api/assets/summary` (komposisi kategori, tahap, tipe unit, teknologi) |
| Tata Kelola Domain | Naufal | `GET /api/users`, `POST/PATCH /api/users` (kelola PIC per unit), filter lanjutan `GET /api/ownership-requests`, endpoint aset tanpa unit |
| Manajemen Kerentanan | Colin | `GET /api/vulnerabilities/summary` (KPI dan SLA), `GET/POST/PATCH /api/cve-mappings` (data sintetis CVSS/EPSS/KEV) |
| Media Sosial dan Monitoring | Mikail | `GET/POST/PATCH/DELETE /api/social-accounts`, `GET /api/social-accounts/summary`, perluasan `GET /api/uptime` (30 hari, 1 tahun, status SSL) |
| Asisten AI | Danu | `POST /api/ai/chat`, `GET /api/ai/conversations` (dengan filter RBAC server dan adapter penyedia model generik; penyedia menunggu keputusan mentor) |

## 8. Model Risiko

Formula: `R = 100 × (0.50 × V + 0.30 × K + 0.20 × U)`

- `V`: skor temuan sintetis terbuka tertinggi dibagi 10 (0 jika tidak ada temuan terbuka).
- `K`: kritikalitas aset (`rendah` 0.25, `sedang` 0.50, `tinggi` 0.75, `sangat_tinggi` 1.00).
- `U`: proporsi health check gagal dalam 24 jam (gagal dibagi total check; jika belum ada check, skor bernilai `null` / belum tersedia).

Klasifikasi: **Rendah** 0 sampai 24.99, **Sedang** 25 sampai 49.99, **Tinggi** 50 sampai 74.99, **Kritis** 75 sampai 100. Skor dibulatkan 2 desimal.

Alur penanganan temuan: `terbuka` -> `ditangani` -> `menunggu_verifikasi` -> `ditutup` (penutupan khusus `admin`).

## 9. Kontrol Keamanan Minimum

- HTTPS dengan CA lokal laboratorium; API hanya diakses lewat reverse proxy; port PostgreSQL tidak diekspos keluar jaringan Compose.
- Hash password memakai bcrypt; autentikasi pengguna (JWT) terpisah dari token agen (SHA-256); rate limiting pada login dan ingest.
- Validasi token agen dilakukan sebelum parsing body ingest; `requireAuth` memverifikasi ulang status aktif dan peran pengguna ke database.
- Validasi skema dan ukuran batch, parameterized query, otorisasi per objek dan unit, audit perubahan serta penolakan akses, dan redaksi field sensitif (`password`, `token`, `secret`, `authorization`, `cookie`, `hash`).
- Untuk Asisten AI, pengambilan konteks database wajib disaring berdasarkan `role` dan `unit_id` pengguna yang sedang login agar tidak membocorkan data lintas unit.
- Secret deployment (`.env`, private key, sertifikat privat) tidak pernah masuk repositori publik.
