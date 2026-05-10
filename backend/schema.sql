-- ============================================================
-- Flight Dashboard — PostgreSQL Schema
-- Run this file to create your database tables
-- ============================================================

-- Create the database (run this separately as superuser if needed):
-- CREATE DATABASE flightdb;

-- ─── Users Table ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(50) UNIQUE NOT NULL,
    email       VARCHAR(255) UNIQUE NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Flights Table ────────────────────────────────────────────
-- Stores historical flight snapshots (inserted every 30 seconds by the backend)
CREATE TABLE IF NOT EXISTS flight_snapshots (
    id              SERIAL PRIMARY KEY,
    flight_id       VARCHAR(10) NOT NULL,
    airline         VARCHAR(50) NOT NULL,
    origin          CHAR(3) NOT NULL,
    destination     CHAR(3) NOT NULL,
    altitude        INTEGER,
    speed           INTEGER,
    heading         NUMERIC(5,1),
    latitude        NUMERIC(8,4),
    longitude       NUMERIC(8,4),
    status          VARCHAR(20) CHECK (status IN ('on_time', 'delayed', 'landed', 'boarding')),
    delay_minutes   INTEGER DEFAULT 0,
    captured_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast flight_id lookups and time-range queries
CREATE INDEX IF NOT EXISTS idx_snapshots_flight_id ON flight_snapshots(flight_id);
CREATE INDEX IF NOT EXISTS idx_snapshots_captured_at ON flight_snapshots(captured_at DESC);

-- ─── Hourly Aggregates View ───────────────────────────────────
-- Pre-computes per-hour stats for the historical chart
CREATE MATERIALIZED VIEW IF NOT EXISTS hourly_stats AS
SELECT
    DATE_TRUNC('hour', captured_at)    AS hour,
    COUNT(DISTINCT flight_id)          AS total_flights,
    ROUND(AVG(delay_minutes), 1)       AS avg_delay,
    ROUND(AVG(altitude))               AS avg_altitude,
    COUNT(*) FILTER (WHERE status = 'on_time')  AS on_time_count,
    COUNT(*) FILTER (WHERE status = 'delayed')  AS delayed_count
FROM flight_snapshots
GROUP BY 1
ORDER BY 1 DESC;

-- Refresh this view with: REFRESH MATERIALIZED VIEW hourly_stats;

-- ─── User Saved Flights ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_flights (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    flight_id   VARCHAR(10) NOT NULL,
    saved_at    TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, flight_id)
);

-- ─── Seed Data (for testing) ──────────────────────────────────
INSERT INTO users (username, email) VALUES
    ('demo_user', 'demo@flightdash.com')
ON CONFLICT DO NOTHING;
