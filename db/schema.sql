-- Schema PostgreSQL SENTRA LAB (Tahap 2 / T2-02)
-- Acuan: Perancangan Aplikasi SENTRA LAB v1.0 halaman 8.
-- Jalankan pada database kosong; seluruh timestamp memakai TIMESTAMPTZ (UTC).

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE units (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('admin', 'pic', 'viewer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_unit_id ON users(unit_id);

CREATE TABLE agents (
  id VARCHAR(20) PRIMARY KEY,
  vm_name VARCHAR(80) NOT NULL,
  ip INET,
  token_hash TEXT NOT NULL,
  last_seen TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE assets (
  id VARCHAR(20) PRIMARY KEY,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE RESTRICT,
  pic_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(120) NOT NULL,
  hostname VARCHAR(255) NOT NULL UNIQUE,
  ip INET,
  endpoint TEXT NOT NULL,
  criticality VARCHAR(20) NOT NULL
    CHECK (criticality IN ('rendah', 'sedang', 'tinggi', 'sangat_tinggi')),
  data_origin VARCHAR(20) NOT NULL DEFAULT 'SYNTHETIC'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assets_unit_id ON assets(unit_id);
CREATE INDEX idx_assets_pic_user_id ON assets(pic_user_id);

CREATE TABLE asset_agents (
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  agent_id VARCHAR(20) NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (asset_id, agent_id)
);
CREATE INDEX idx_asset_agents_agent_id ON asset_agents(agent_id);

CREATE TABLE log_events (
  id BIGSERIAL PRIMARY KEY,
  event_id VARCHAR(128) NOT NULL UNIQUE,
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  agent_id VARCHAR(20) NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  event_at TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source VARCHAR(40) NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  data_origin VARCHAR(20) NOT NULL DEFAULT 'OBSERVED_LAB'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB'))
);
CREATE INDEX idx_log_events_asset_event_at ON log_events(asset_id, event_at DESC);
CREATE INDEX idx_log_events_event_at ON log_events(event_at DESC);
CREATE INDEX idx_log_events_agent_id ON log_events(agent_id);

CREATE TABLE uptime_checks (
  id BIGSERIAL PRIMARY KEY,
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status VARCHAR(10) NOT NULL CHECK (status IN ('online', 'offline')),
  response_ms INTEGER CHECK (response_ms IS NULL OR response_ms >= 0),
  http_status SMALLINT CHECK (http_status IS NULL OR http_status BETWEEN 100 AND 599),
  data_origin VARCHAR(20) NOT NULL DEFAULT 'OBSERVED_LAB'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB'))
);
CREATE INDEX idx_uptime_checks_asset_checked_at ON uptime_checks(asset_id, checked_at DESC);
CREATE INDEX idx_uptime_checks_checked_at ON uptime_checks(checked_at DESC);

CREATE TABLE vulnerabilities (
  id SERIAL PRIMARY KEY,
  sim_code VARCHAR(30) NOT NULL UNIQUE,
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  score NUMERIC(3, 1) NOT NULL CHECK (score >= 0 AND score <= 10),
  status VARCHAR(24) NOT NULL DEFAULT 'terbuka'
    CHECK (status IN ('terbuka', 'ditangani', 'menunggu_verifikasi', 'ditutup')),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  remediation_evidence TEXT,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  data_origin VARCHAR(20) NOT NULL DEFAULT 'SYNTHETIC'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vulnerabilities_asset_id ON vulnerabilities(asset_id);
CREATE INDEX idx_vulnerabilities_status ON vulnerabilities(status);
CREATE INDEX idx_vulnerabilities_assigned_to ON vulnerabilities(assigned_to);

CREATE TABLE risk_assessments (
  id BIGSERIAL PRIMARY KEY,
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  scored_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  risk_score NUMERIC(5, 2) CHECK (risk_score IS NULL OR (risk_score >= 0 AND risk_score <= 100)),
  risk_level VARCHAR(10)
    CHECK (risk_level IS NULL OR risk_level IN ('rendah', 'sedang', 'tinggi', 'kritis')),
  v_value NUMERIC(4, 3) CHECK (v_value IS NULL OR (v_value >= 0 AND v_value <= 1)),
  k_value NUMERIC(4, 3) CHECK (k_value IS NULL OR (k_value >= 0 AND k_value <= 1)),
  u_value NUMERIC(4, 3) CHECK (u_value IS NULL OR (u_value >= 0 AND u_value <= 1)),
  formula_version VARCHAR(10) NOT NULL DEFAULT 'v1',
  data_origin VARCHAR(20) NOT NULL DEFAULT 'DERIVED_LAB'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB'))
);
CREATE INDEX idx_risk_assessments_asset_scored_at ON risk_assessments(asset_id, scored_at DESC);

CREATE TABLE ownership_requests (
  id BIGSERIAL PRIMARY KEY,
  asset_id VARCHAR(20) NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action VARCHAR(10) NOT NULL CHECK (action IN ('claim', 'release')),
  reason TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  review_note TEXT,
  data_origin VARCHAR(20) NOT NULL DEFAULT 'SYNTHETIC'
    CHECK (data_origin IN ('OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX idx_ownership_requests_asset_id ON ownership_requests(asset_id);
CREATE INDEX idx_ownership_requests_requester_id ON ownership_requests(requester_id);
CREATE INDEX idx_ownership_requests_status ON ownership_requests(status);

CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  entity VARCHAR(60) NOT NULL,
  entity_id VARCHAR(64),
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity, entity_id);

COMMIT;
