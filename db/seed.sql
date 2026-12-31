-- Seed SENTRA LAB (Tahap 2 / T2-03)
-- Data dummy laboratorium: 5 unit, 10 user, 2 agen, 30 aset, 8 temuan sintetis.
-- Semua akun demo memakai password: password123 (hash bcrypt via pgcrypto).
-- token_hash agen = SHA-256 dari token contoh di .env.example; ganti saat deploy.

BEGIN;

INSERT INTO units (id, code, name) VALUES
  (1, 'AKAD', 'Unit Akademik'),
  (2, 'LAYAN', 'Unit Layanan'),
  (3, 'TI', 'Unit Teknologi Informasi'),
  (4, 'KEU', 'Unit Keuangan'),
  (5, 'MAWA', 'Unit Kemahasiswaan');

INSERT INTO users (id, unit_id, name, email, password_hash, role) VALUES
  (1, 3, 'Admin SENTRA', 'admin@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'admin'),
  (2, 3, 'CSIRT SENTRA', 'csirt@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'admin'),
  (3, 1, 'PIC Akademik', 'pic.akademik@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'pic'),
  (4, 2, 'PIC Layanan', 'pic.layanan@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'pic'),
  (5, 3, 'PIC Teknologi Informasi', 'pic.ti@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'pic'),
  (6, 4, 'PIC Keuangan', 'pic.keuangan@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'pic'),
  (7, 5, 'PIC Kemahasiswaan', 'pic.kemahasiswaan@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'pic'),
  (8, 1, 'Viewer Akademik', 'viewer.akademik@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'viewer'),
  (9, 2, 'Viewer Layanan', 'viewer.layanan@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'viewer'),
  (10, 3, 'Viewer Teknologi Informasi', 'viewer.ti@sentra.lab.test', crypt('password123', gen_salt('bf', 10)), 'viewer');

SELECT setval(pg_get_serial_sequence('units', 'id'), (SELECT max(id) FROM units));
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT max(id) FROM users));

INSERT INTO agents (id, vm_name, ip, token_hash) VALUES
  ('VM-T01', 'VM-T01', '192.168.56.11',
    encode(digest('change-me-agent-token-t01', 'sha256'), 'hex')),
  ('VM-T02', 'VM-T02', '192.168.56.12',
    encode(digest('change-me-agent-token-t02', 'sha256'), 'hex'));

INSERT INTO assets (id, unit_id, pic_user_id, name, hostname, ip, endpoint, criticality) VALUES
  ('AST-001', 1, 3, 'Website Akademik', 'akademik.lab.test', '192.168.56.11', 'http://akademik.lab.test/health', 'tinggi'),
  ('AST-002', 2, 4, 'Website Layanan', 'layanan.lab.test', '192.168.56.12', 'http://layanan.lab.test/health', 'sangat_tinggi'),
  ('AST-003', 3, 5, 'Portal Mahasiswa', 'portal.lab.test', '192.168.56.11', 'http://portal.lab.test/health', 'tinggi'),
  ('AST-004', 1, 3, 'E-Learning', 'elearning.lab.test', '192.168.56.31', 'https://elearning.lab.test', 'tinggi'),
  ('AST-005', 1, 3, 'Perpustakaan Digital', 'perpustakaan.lab.test', '192.168.56.32', 'https://perpustakaan.lab.test', 'sedang'),
  ('AST-006', 1, 3, 'Penerimaan Mahasiswa Baru', 'pmb.lab.test', '192.168.56.33', 'https://pmb.lab.test', 'tinggi'),
  ('AST-007', 1, 3, 'Jurnal Akademik', 'jurnal.lab.test', '192.168.56.34', 'https://jurnal.lab.test', 'sedang'),
  ('AST-008', 1, 3, 'Portal Alumni', 'alumni.lab.test', '192.168.56.35', 'https://alumni.lab.test', 'rendah'),
  ('AST-009', 2, 4, 'Helpdesk Layanan', 'helpdesk.lab.test', '192.168.56.36', 'https://helpdesk.lab.test', 'sedang'),
  ('AST-010', 2, 4, 'Layanan Surat', 'surat.lab.test', '192.168.56.37', 'https://surat.lab.test', 'sedang'),
  ('AST-011', 2, 4, 'Pengaduan Masyarakat', 'pengaduan.lab.test', '192.168.56.38', 'https://pengaduan.lab.test', 'tinggi'),
  ('AST-012', 2, 4, 'Antrean Layanan', 'antrean.lab.test', '192.168.56.39', 'https://antrean.lab.test', 'rendah'),
  ('AST-013', 2, 4, 'Arsip Layanan', 'arsip.lab.test', '192.168.56.40', 'https://arsip.lab.test', 'rendah'),
  ('AST-014', 3, 5, 'Monitoring Infrastruktur', 'monitoring.lab.test', '192.168.56.41', 'https://monitoring.lab.test', 'sangat_tinggi'),
  ('AST-015', 3, 5, 'Portal Backup', 'backup.lab.test', '192.168.56.42', 'https://backup.lab.test', 'tinggi'),
  ('AST-016', 3, 5, 'Remote Access VPN', 'vpn.lab.test', '192.168.56.43', 'https://vpn.lab.test', 'sangat_tinggi'),
  ('AST-017', 3, 5, 'Status Layanan TI', 'status.lab.test', '192.168.56.44', 'https://status.lab.test', 'sedang'),
  ('AST-018', 3, 5, 'Repositori Kode Internal', 'git.lab.test', '192.168.56.45', 'https://git.lab.test', 'tinggi'),
  ('AST-019', 4, 6, 'Sistem Keuangan', 'keuangan.lab.test', '192.168.56.46', 'https://keuangan.lab.test', 'sangat_tinggi'),
  ('AST-020', 4, 6, 'Perencanaan Anggaran', 'anggaran.lab.test', '192.168.56.47', 'https://anggaran.lab.test', 'tinggi'),
  ('AST-021', 4, 6, 'Pengadaan Barang', 'pengadaan.lab.test', '192.168.56.48', 'https://pengadaan.lab.test', 'sedang'),
  ('AST-022', 4, 6, 'Penggajian', 'gaji.lab.test', '192.168.56.49', 'https://gaji.lab.test', 'sangat_tinggi'),
  ('AST-023', 4, 6, 'Inventaris Aset', 'inventaris.lab.test', '192.168.56.50', 'https://inventaris.lab.test', 'sedang'),
  ('AST-024', 4, 6, 'Pelaporan Pajak', 'pajak.lab.test', '192.168.56.51', 'https://pajak.lab.test', 'tinggi'),
  ('AST-025', 5, 7, 'Portal Kemahasiswaan', 'kemahasiswaan.lab.test', '192.168.56.52', 'https://kemahasiswaan.lab.test', 'sedang'),
  ('AST-026', 5, 7, 'Beasiswa', 'beasiswa.lab.test', '192.168.56.53', 'https://beasiswa.lab.test', 'tinggi'),
  ('AST-027', 5, 7, 'Organisasi Mahasiswa', 'ormawa.lab.test', '192.168.56.54', 'https://ormawa.lab.test', 'rendah'),
  ('AST-028', 5, 7, 'Tracer Study', 'tracer.lab.test', '192.168.56.55', 'https://tracer.lab.test', 'sedang'),
  ('AST-029', 5, 7, 'Kegiatan Mahasiswa', 'kegiatan.lab.test', '192.168.56.56', 'https://kegiatan.lab.test', 'rendah'),
  ('AST-030', 5, 7, 'Layanan Konseling', 'konseling.lab.test', '192.168.56.57', 'https://konseling.lab.test', 'sedang');

INSERT INTO asset_agents (asset_id, agent_id) VALUES
  ('AST-001', 'VM-T01'),
  ('AST-003', 'VM-T01'),
  ('AST-002', 'VM-T02');

INSERT INTO vulnerabilities
  (id, sim_code, asset_id, title, description, score, status, assigned_to, remediation_evidence, verified_by, verified_at)
VALUES
  (1, 'SIM-VULN-001', 'AST-001', 'Header keamanan belum lengkap',
    'Skenario sintetis: konfigurasi respons belum memuat CSP dan HSTS.', 8.0,
    'terbuka', 3, NULL, NULL, NULL),
  (2, 'SIM-VULN-002', 'AST-001', 'Banner versi Nginx terbuka',
    'Skenario sintetis: header Server menampilkan versi perangkat lunak.', 5.0,
    'ditangani', 3, NULL, NULL, NULL),
  (3, 'SIM-VULN-003', 'AST-002', 'Batas percobaan login belum ada',
    'Skenario sintetis: endpoint login belum membatasi percobaan berulang.', 9.0,
    'terbuka', 4, NULL, NULL, NULL),
  (4, 'SIM-VULN-004', 'AST-003', 'Cookie sesi tanpa atribut Secure',
    'Skenario sintetis: cookie sesi belum sepenuhnya memakai atribut pengaman.', 6.5,
    'menunggu_verifikasi', 5, 'Atribut Secure dan HttpOnly sudah diaktifkan pada konfigurasi lab.', 2, now()),
  (5, 'SIM-VULN-005', 'AST-016', 'TLS versi lama masih diizinkan',
    'Skenario sintetis: endpoint VPN menerima negosiasi TLS 1.0.', 4.0,
    'ditutup', 5, 'TLS 1.0/1.1 dinonaktifkan; hanya TLS 1.2 dan 1.3 diizinkan.', 2, now()),
  (6, 'SIM-VULN-006', 'AST-019', 'Direktori unggahan dapat diakses langsung',
    'Skenario sintetis: daftar berkas unggahan dapat dibaca tanpa autentikasi.', 7.5,
    'terbuka', 6, NULL, NULL, NULL),
  (7, 'SIM-VULN-007', 'AST-025', 'Pesan galat membocorkan stack trace',
    'Skenario sintetis: respons galat menampilkan detail internal aplikasi.', 3.0,
    'ditangani', 7, NULL, NULL, NULL),
  (8, 'SIM-VULN-008', 'AST-010', 'Validasi formulir hanya di sisi klien',
    'Skenario sintetis: batas panjang isian belum divalidasi di server.', 5.5,
    'terbuka', 4, NULL, NULL, NULL);

SELECT setval(pg_get_serial_sequence('vulnerabilities', 'id'), (SELECT max(id) FROM vulnerabilities));

COMMIT;
