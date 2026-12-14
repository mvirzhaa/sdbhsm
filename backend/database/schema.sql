-- =====================================================================
--  SDBHSM - Bimbingan dan Konseling Islami
--  Skema basis data PostgreSQL (konversi dari MySQL/MariaDB hwuyroah_sdbhsm)
--  Versi 2.0 - Node.js + PostgreSQL
-- =====================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------
-- Tipe enumerasi
-- ---------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('konseli', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gender_type AS ENUM ('L', 'P');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE media_type AS ENUM ('image', 'audio', 'video', 'youtube');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------
-- Fungsi pemutakhir kolom updated_at
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 1. users  (dulu: tbl_users)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  member_id      SERIAL PRIMARY KEY,
  firstname      VARCHAR(200) NOT NULL,
  lastname       VARCHAR(200) NOT NULL DEFAULT '',
  username       CITEXT       NOT NULL UNIQUE,
  email          CITEXT       NOT NULL UNIQUE,
  password_hash  VARCHAR(200) NOT NULL,
  gender         gender_type,
  father         VARCHAR(200),
  mother         VARCHAR(200),
  address        TEXT,
  contact        VARCHAR(50),
  photo          VARCHAR(255),
  role           user_role    NOT NULL DEFAULT 'konseli',
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  reset_token    VARCHAR(200),
  reset_expires  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT users_email_chk CHECK (position('@' in email) > 1)
);
DROP TRIGGER IF EXISTS trg_users_updated ON users;
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ---------------------------------------------------------------------
-- 2. questions  (dulu: tbl_qsdbhsm) - enam slogan kartu SDBHSM
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS questions (
  question_id      VARCHAR(5)   PRIMARY KEY,           -- qu1 .. qu6
  seq              SMALLINT     NOT NULL UNIQUE CHECK (seq BETWEEN 1 AND 6),
  letter           CHAR(1)      NOT NULL,              -- S D B H S M
  question_text    VARCHAR(200) NOT NULL,
  feedback_match   TEXT         NOT NULL,              -- Side B: jawaban sesuai jawaban alternatif
  feedback_reflect TEXT         NOT NULL,              -- Side B: jawaban perlu direnungkan
  reflect_media_type media_type,
  reflect_media_url  VARCHAR(255),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_questions_updated ON questions;
CREATE TRIGGER trg_questions_updated BEFORE UPDATE ON questions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- 3. alternative_answers  (dulu: tbl_asdbhsm) - kunci jawaban "sadar"
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alternative_answers (
  id           SERIAL PRIMARY KEY,
  question_id  VARCHAR(5)   NOT NULL REFERENCES questions(question_id) ON UPDATE CASCADE,
  answer_text  VARCHAR(200) NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_alt_answer
  ON alternative_answers (question_id, lower(btrim(answer_text)));
-- v2.2: satu baris memuat jawaban Indonesia (answer_text) dan Inggris (answer_text_en, opsional)
ALTER TABLE alternative_answers ADD COLUMN IF NOT EXISTS answer_text_en VARCHAR(200);
CREATE UNIQUE INDEX IF NOT EXISTS uq_alt_answer_en
  ON alternative_answers (question_id, lower(btrim(answer_text_en))) WHERE answer_text_en IS NOT NULL;

-- ---------------------------------------------------------------------
-- 4. answers  (dulu: tbl_answer) - jawaban konseli Side A & Side B
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS answers (
  id             SERIAL PRIMARY KEY,
  member_id      INTEGER      NOT NULL REFERENCES users(member_id) ON DELETE CASCADE,
  question_id    VARCHAR(5)   NOT NULL REFERENCES questions(question_id) ON UPDATE CASCADE,
  answer_side_a  VARCHAR(500) NOT NULL,
  date_side_a    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  answer_side_b  VARCHAR(500),
  date_side_b    TIMESTAMPTZ,
  side_b_matched BOOLEAN,
  CONSTRAINT uq_answer_member_question UNIQUE (member_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_answers_member ON answers(member_id);

-- ---------------------------------------------------------------------
-- 5. testimonials  (dulu: tbl_testimonial) - satu testimoni per konseli
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS testimonials (
  id          SERIAL PRIMARY KEY,
  member_id   INTEGER     NOT NULL UNIQUE REFERENCES users(member_id) ON DELETE CASCADE,
  testimoni   TEXT        NOT NULL CHECK (length(btrim(testimoni)) > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_testimonials_updated ON testimonials;
CREATE TRIGGER trg_testimonials_updated BEFORE UPDATE ON testimonials
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- 6. question_media  (dulu: tbl_audio + tbl_video) - audio pertanyaan
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS question_media (
  media_id     SERIAL PRIMARY KEY,
  question_id  VARCHAR(5)   NOT NULL REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE,
  media_type   media_type   NOT NULL,
  file_name    VARCHAR(255) NOT NULL,
  title        VARCHAR(200)
);

-- ---------------------------------------------------------------------
-- 7. session  (sesi login web, dipakai connect-pg-simple)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS session (
  sid     VARCHAR      NOT NULL COLLATE "default" PRIMARY KEY,
  sess    JSON         NOT NULL,
  expire  TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);

-- ---------------------------------------------------------------------
-- 8. activity_log - jejak aktivitas admin (kebutuhan non-fungsional audit)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_log (
  id          BIGSERIAL PRIMARY KEY,
  member_id   INTEGER REFERENCES users(member_id) ON DELETE SET NULL,
  action      VARCHAR(50)  NOT NULL,
  entity      VARCHAR(50)  NOT NULL,
  entity_id   VARCHAR(50),
  detail      TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- VIEW (pengganti v_answers, v_asdbhsm, v_testimonial)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_answers AS
SELECT a.id, u.member_id, u.firstname, u.lastname, u.email, u.role,
       a.question_id, q.seq, q.letter, q.question_text,
       a.answer_side_a, a.date_side_a, a.answer_side_b, a.date_side_b, a.side_b_matched
FROM answers a
JOIN questions q ON q.question_id = a.question_id
JOIN users u     ON u.member_id   = a.member_id;

CREATE OR REPLACE VIEW v_alternative_answers AS
SELECT aa.id, aa.question_id, q.seq, q.question_text, aa.answer_text, aa.answer_text_en
FROM alternative_answers aa
JOIN questions q ON q.question_id = aa.question_id;

CREATE OR REPLACE VIEW v_testimonials AS
SELECT t.id, u.member_id, u.firstname, u.lastname, u.email, u.role,
       t.testimoni, t.created_at, t.updated_at
FROM testimonials t
JOIN users u ON u.member_id = t.member_id;

-- Ringkasan progres konseling per konseli
CREATE OR REPLACE VIEW v_counseling_progress AS
SELECT u.member_id, u.firstname, u.lastname, u.email,
       count(a.id)                                   AS side_a_done,
       count(a.answer_side_b)                        AS side_b_done,
       count(*) FILTER (WHERE a.side_b_matched)      AS side_b_matched,
       min(a.date_side_a)                            AS started_at,
       max(coalesce(a.date_side_b, a.date_side_a))   AS last_activity
FROM users u
LEFT JOIN answers a ON a.member_id = u.member_id
WHERE u.role = 'konseli'
GROUP BY u.member_id;

-- ---------------------------------------------------------------------
-- 9. Lokasi peserta (fitur peta sebaran) - hanya dengan persetujuan
-- ---------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS location_consent    BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS location_consent_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS user_locations (
  id           BIGSERIAL PRIMARY KEY,
  member_id    INTEGER       NOT NULL REFERENCES users(member_id) ON DELETE CASCADE,
  latitude     NUMERIC(8,5)  NOT NULL CHECK (latitude  BETWEEN -90  AND 90),
  longitude    NUMERIC(9,5)  NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_m   INTEGER       CHECK (accuracy_m >= 0),
  source       VARCHAR(10)   NOT NULL CHECK (source IN ('web', 'android', 'ios')),
  city         VARCHAR(100),
  region       VARCHAR(100),
  country      VARCHAR(100),
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_user_locations_member ON user_locations(member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_locations_created ON user_locations(created_at);

-- Lokasi terakhir tiap pengguna yang menyetujui
CREATE OR REPLACE VIEW v_location_latest AS
SELECT DISTINCT ON (l.member_id)
       l.id, l.member_id, u.firstname, u.lastname, u.role,
       l.latitude, l.longitude, l.accuracy_m, l.source, l.city, l.region, l.country, l.created_at
FROM user_locations l
JOIN users u ON u.member_id = l.member_id
WHERE u.location_consent IS TRUE
ORDER BY l.member_id, l.created_at DESC;

-- ---------------------------------------------------------------------
-- 10. Dwibahasa: teks pertanyaan & umpan balik versi Inggris
-- ---------------------------------------------------------------------
ALTER TABLE questions ADD COLUMN IF NOT EXISTS question_text_en    VARCHAR(200);
ALTER TABLE questions ADD COLUMN IF NOT EXISTS feedback_match_en   TEXT;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS feedback_reflect_en TEXT;
ALTER TABLE users     ADD COLUMN IF NOT EXISTS preferred_lang      VARCHAR(2) NOT NULL DEFAULT 'id' CHECK (preferred_lang IN ('id', 'en'));

-- ---------------------------------------------------------------------
-- 11. Konten halaman yang dikelola admin (evaluasi Side A, perbandingan,
--     muhasabah, tentang). Teks memakai penanda **tebal**, *miring*, {a1}..{a6}.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS content_blocks (
  id          SERIAL PRIMARY KEY,
  section     VARCHAR(12) NOT NULL CHECK (section IN ('evaluasi', 'banding', 'muhasabah', 'tentang')),
  position    INTEGER     NOT NULL DEFAULT 0,
  type        VARCHAR(10) NOT NULL CHECK (type IN ('heading', 'text', 'image', 'youtube')),
  seq         SMALLINT    CHECK (seq BETWEEN 1 AND 6),
  letter      VARCHAR(2),
  body_id     TEXT,
  body_en     TEXT,
  url         TEXT,
  caption_id  VARCHAR(255),
  caption_en  VARCHAR(255),
  active      BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_content_blocks_section ON content_blocks (section, position);

CREATE TABLE IF NOT EXISTS content_settings (
  key       VARCHAR(50) PRIMARY KEY,
  value_id  TEXT,
  value_en  TEXT
);

COMMIT;
