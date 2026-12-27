CREATE TABLE IF NOT EXISTS departments (
  id   integer PRIMARY KEY,
  name text NOT NULL UNIQUE
);

-- The ids match the department list used by the complaint form.
INSERT INTO departments (id, name) VALUES
  (1, 'Municipal Corporation (Sanitation & Roads)'),
  (2, 'Electricity Board (Power & Utilities)'),
  (3, 'Water Supply & Sewerage Board'),
  (4, 'Traffic Police & Transport'),
  (5, 'Public Works Department (PWD)')
ON CONFLICT (id) DO NOTHING;

-- user_id is the Neon Auth user id. No foreign key into the managed neon_auth schema.
CREATE TABLE IF NOT EXISTS profiles (
  user_id       uuid PRIMARY KEY,
  role          text NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'officer', 'admin')),
  full_name     text NOT NULL CHECK (char_length(full_name) <= 120),
  phone         text CHECK (char_length(phone) <= 20),
  officer_code  text UNIQUE CHECK (char_length(officer_code) <= 40),
  department_id integer REFERENCES departments (id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (role <> 'officer' OR department_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS complaints (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  citizen_id      uuid NOT NULL REFERENCES profiles (user_id),
  department_id   integer NOT NULL REFERENCES departments (id),
  category        text NOT NULL DEFAULT 'General Grievance',
  location        text NOT NULL CHECK (char_length(location) BETWEEN 1 AND 300),
  description     text NOT NULL CHECK (char_length(description) BETWEEN 15 AND 5000),
  priority        text NOT NULL CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  priority_score  integer NOT NULL,
  priority_reason text NOT NULL,
  status          text NOT NULL DEFAULT 'Submitted'
                  CHECK (status IN ('Submitted', 'In Progress', 'Resolved', 'Rejected')),
  submitted_at    timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS complaints_citizen_idx ON complaints (citizen_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS complaints_department_idx ON complaints (department_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS complaints_submitted_idx ON complaints (submitted_at DESC);

-- Kept apart from complaints so list queries never read image bytes.
CREATE TABLE IF NOT EXISTS complaint_photos (
  complaint_id bigint PRIMARY KEY REFERENCES complaints (id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  data         bytea NOT NULL CHECK (octet_length(data) <= 2097152),
  created_at   timestamptz NOT NULL DEFAULT now()
);
