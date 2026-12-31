# Konvensi Kode SENTRA LAB

Aturan ini berasal dari arahan mentor kerja praktik dan berlaku wajib untuk seluruh kode aplikasi (frontend, backend, collector, database, dan tooling).

## 1. Atomic Design (Frontend)

Struktur folder `frontend/src/`:

```text
frontend/src/
├── components/
│   ├── atoms/       # Button, Input, Badge, Spinner, RiskBadge, DataOriginBadge, Icon
│   ├── molecules/   # FormField, StatCard, SearchBar, FilterBar, Pagination, TableCell
│   ├── organisms/   # Sidebar, Navbar, AssetTable, RiskChart, LoginForm, Modal, GovernanceForm
│   ├── templates/   # DashboardLayout, AuthLayout (hanya tata letak, tanpa data fetching)
│   └── pages/       # DashboardPage, AssetsPage, LogsPage, VulnsPage, RisksPage, GovernancePage, UsersPage, AuditPage, LoginPage
├── hooks/           # useAuth, useAssets, useDashboard, dll.
├── services/        # api.js per modul (assets, logs, risks, ...)
├── utils/           # format tanggal, label risiko, konstanta
└── styles/
```

Tanggung jawab tiap level:

| Level | Boleh berisi | Tidak boleh berisi |
|---|---|---|
| Atom | Elemen UI paling kecil, props sederhana | Business logic, API call, state global |
| Molecule | Gabungan atom, props-driven | API call langsung |
| Organism | Gabungan molecule + state lokal terbatas, data lewat hooks | Query database langsung |
| Template | Layout/grid/sidebar/header | Data fetching, business logic |
| Page | Menyusun template + organism, ambil data via hooks, tangani loading/error | Duplikasi logika yang sudah ada di organism |

Aturan tambahan:

- Satu komponen = satu file; tidak ada file komponen raksasa.
- Halaman baru harus memakai komponen dari `atoms/`–`organisms/` sebelum membuat komponen baru.
- Komponen yang dipakai lebih dari satu halaman wajib dipindahkan ke level yang sesuai, bukan disalin.

## 2. Batas 1000 Baris per File Kode

- Berlaku untuk semua file kode: `.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.sql`, `.css`.
- **Batas keras: 1000 baris per file. File > 1000 baris dinyatakan gagal.**
- Target gaya penulisan (pedoman, bukan batas keras):
  - Atom < 150 baris.
  - Organism / page < 300 baris.
  - File route / service backend < 400 baris.
  - File collector dipecah per tanggung jawab (tail, metrics, batching, state) < 400 baris.
  - File SQL seed dipecah per bagian (unit, user, aset, agen, temuan).
- Jika sebuah file mendekati batas, pecah berdasarkan tanggung jawab (bukan sekadar memotong di tengah fungsi).
- Dokumen Markdown tidak dihitung dalam batas ini.

## 3. Struktur Backend dan Collector

```text
backend/
├── routes/          # Definisi endpoint
├── controllers/     # Terima request, panggil service, kirim respons
├── services/        # Business logic (risiko, RBAC, audit, ingest)
├── repositories/    # Query database
├── middleware/      # Auth, RBAC, validasi, error handler
├── validators/      # Validasi input
└── utils/           # Helper umum

collector/
├── collector.py     # Tail log JSON Nginx, metrik OS, batch HTTPS, checkpoint, retry
└── test_collector.py

db/
├── schema.sql       # Skema baseline 11 tabel
├── seed.sql         # Data awal lab dummy
└── migrations/      # Perubahan skema berurutan (lihat db/migrations/README.md)
```

## 4. Pemeriksaan Otomatis

- Skrip lokal `scripts/check-line-limit.js` menghitung baris file kode dan gagal jika ada file > 1000 baris (peringatan di atas 700 baris).
- GitHub Actions `.github/workflows/quality.yml` menjalankan `node scripts/check-line-limit.js` pada setiap push dan Pull Request.
- ESLint flat config di root (`eslint.config.mjs`) dan di `frontend/eslint.config.js` menegakkan aturan kualitas dan batas baris.

## 5. Checklist Review PR

- [ ] File kode baru/berubah tidak melebihi 1000 baris.
- [ ] Komponen frontend ditempatkan di level atomic yang benar.
- [ ] Tidak ada business logic atau API call di atom/molecule/template.
- [ ] Tidak ada duplikasi komponen yang sudah ada di level lebih rendah.
- [ ] Tidak ada `.env`, key, token, atau password yang ikut ter-commit.
- [ ] Perubahan non-trivial memiliki pengujian atau pemeriksaan yang sesuai.
