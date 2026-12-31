import { DATA_ORIGINS, ROLES } from '../utils/constants';

/**
 * Data mock laboratorium untuk pengembangan Tahap 4 (T4-01).
 * Angka mengacu pada wireframe dokumen Perancangan Aplikasi SENTRA LAB v1.0 hal. 7.
 * Bukan data produksi dan bukan hasil pengukuran aktual.
 */
export const MOCK_USERS = [
  {
    id: 1,
    name: 'Admin SENTRA',
    email: 'admin@sentra.lab.test',
    role: ROLES.ADMIN,
    unit_id: 3,
    unit_code: 'TI',
    unit_name: 'Unit Teknologi Informasi',
  },
  {
    id: 3,
    name: 'PIC Akademik',
    email: 'pic.akademik@sentra.lab.test',
    role: ROLES.PIC,
    unit_id: 1,
    unit_code: 'AKAD',
    unit_name: 'Unit Akademik',
  },
  {
    id: 8,
    name: 'Viewer Akademik',
    email: 'viewer.akademik@sentra.lab.test',
    role: ROLES.VIEWER,
    unit_id: 1,
    unit_code: 'AKAD',
    unit_name: 'Unit Akademik',
  },
];

export const MOCK_DEMO_HINT_EMAIL = 'admin@sentra.lab.test';
// Password seed dummy sesuai docs/RENCANA.md untuk lingkungan lab terisolasi.
export const MOCK_DEMO_PASSWORD = 'password123';

export const MOCK_DASHBOARD_SUMMARY = {
  data_origin: DATA_ORIGINS.DERIVED_LAB,
  updated_at: '2026-12-29T02:45:00Z',
  monitored_services: 5,
  source_label: 'laboratorium',
  kpis: {
    total_assets: { value: 30, data_origin: DATA_ORIGINS.SYNTHETIC },
    online_services: { value: 4, total: 5, data_origin: DATA_ORIGINS.SYNTHETIC },
    high_or_critical_risk: { value: 2, data_origin: DATA_ORIGINS.DERIVED_LAB },
  },
  hourly_traffic: {
    data_origin: DATA_ORIGINS.SYNTHETIC,
    series: [
      { hour: '00:00', requests: 24 },
      { hour: '02:00', requests: 42 },
      { hour: '04:00', requests: 38 },
      { hour: '06:00', requests: 86 },
      { hour: '08:00', requests: 61 },
      { hour: '10:00', requests: 112 },
      { hour: '12:00', requests: 74 },
      { hour: '14:00', requests: 103 },
      { hour: '16:00', requests: 81 },
      { hour: '18:00', requests: 94 },
      { hour: '20:00', requests: 68 },
      { hour: '23:00', requests: 52 },
    ],
  },
  risk_distribution: {
    data_origin: DATA_ORIGINS.DERIVED_LAB,
    items: [
      { level: 'kritis', count: 1 },
      { level: 'tinggi', count: 1 },
      { level: 'sedang', count: 1 },
      { level: 'rendah', count: 2 },
    ],
  },
  services: {
    data_origin: DATA_ORIGINS.SYNTHETIC,
    items: [
      {
        id: 'AST-001',
        hostname: 'akademik.lab.test',
        unit_name: 'Unit Akademik',
        agent_name: 'VM-T01',
        status: 'online',
        response_ms: 18,
      },
      {
        id: 'AST-002',
        hostname: 'layanan.lab.test',
        unit_name: 'Unit Layanan',
        agent_name: 'VM-T02',
        status: 'online',
        response_ms: 25,
      },
      {
        id: 'AST-003',
        hostname: 'portal.lab.test',
        unit_name: 'Unit Teknologi Informasi',
        agent_name: 'VM-T01',
        status: 'offline',
        response_ms: null,
      },
      {
        id: 'AST-004',
        hostname: 'elearning.lab.test',
        unit_name: 'Unit Akademik',
        agent_name: 'VM-T01',
        status: 'online',
        response_ms: 31,
      },
      {
        id: 'AST-005',
        hostname: 'perpustakaan.lab.test',
        unit_name: 'Unit Akademik',
        agent_name: 'VM-T02',
        status: 'online',
        response_ms: 22,
      },
    ],
  },
};
