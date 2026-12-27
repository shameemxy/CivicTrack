"""Create the demo accounts and sample complaints. Safe to run again: it only adds what is missing.

python scripts/seed_roles.py

Passwords are generated on the first run and kept in seed-credentials.local.json, which git ignores.
Neon Auth stores them hashed; nothing here writes a password to the database.
"""
import json
import os
import secrets
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

import psycopg

from _env import ROOT, load_env

sys.path.insert(0, str(ROOT))
from api._lib.priority import classify  # noqa: E402

CREDENTIALS = ROOT / "seed-credentials.local.json"

# email, name, role, department, officer code
ACCOUNTS = [
    ("admin@civictrack.local", "City Admin", "admin", None, None),
    ("roads.officer@civictrack.local", "Ravi Kumar", "officer", "Roads & Infrastructure", "ROADS-01"),
    ("electricity.officer@civictrack.local", "Anita Rao", "officer", "Electricity & Streetlights", "ELEC-01"),
    ("water.officer@civictrack.local", "Imran Sheikh", "officer", "Water Supply & Drainage", "WATER-01"),
    ("sanitation.officer@civictrack.local", "Deepa Shetty", "officer", "Sanitation & Waste", "SANI-01"),
    ("safety.officer@civictrack.local", "Joseph Dsouza", "officer", "Public Safety & General", "SAFE-01"),
    ("citizen@civictrack.local", "Priya Nair", "citizen", None, None),
]

# department, location, description, status, days ago
COMPLAINTS = [
    ("Electricity & Streetlights", "Kankanady Market Road, near the bus shelter",
     "A live wire has fallen on the footpath and it is sparking. People are walking around it.", "In Progress", 0),
    ("Water Supply & Drainage", "Bejai Church Road, 2nd Cross",
     "Sewage is overflowing from the manhole and flowing into the houses on this lane.", "Submitted", 1),
    ("Roads & Infrastructure", "Pumpwell Circle, service road",
     "There is a large pothole in the middle of the road. Two-wheelers swerve to avoid it.", "In Progress", 3),
    ("Sanitation & Waste", "Urwa Store, behind the vegetable market",
     "Garbage has not been collected for five days and it smells very bad.", "Submitted", 2),
    ("Public Safety & General", "Kadri Park, east gate",
     "The paint on the park bench is peeling and the bench needs a fresh coat.", "Resolved", 9),
    ("Electricity & Streetlights", "Falnir Road, opposite the pharmacy",
     "The streetlight has not been working for a week and the road is dark at night.", "Resolved", 12),
]


def auth(path, body):
    """Call Neon Auth. Returns (status, json)."""
    request = urllib.request.Request(
        os.environ["NEON_AUTH_BASE_URL"].rstrip("/") + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Origin": "http://localhost:3014"},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as error:
        try:
            return error.code, json.loads(error.read())
        except ValueError:
            return error.code, {}


def main():
    load_env()
    url = os.environ.get("DATABASE_URL_UNPOOLED") or os.environ.get("DATABASE_URL")
    if not url or not os.environ.get("NEON_AUTH_BASE_URL"):
        sys.exit("DATABASE_URL and NEON_AUTH_BASE_URL must be set")

    passwords = json.loads(CREDENTIALS.read_text("utf-8")) if CREDENTIALS.exists() else {}
    failed = False

    with psycopg.connect(url, autocommit=True) as conn:
        departments = {name: id for id, name in conn.execute("SELECT id, name FROM departments")}
        find = 'SELECT id FROM neon_auth."user" WHERE lower(email) = %s'

        for email, name, role, department, code in ACCOUNTS:
            user = conn.execute(find, (email,)).fetchone()
            created = user is None
            if created:
                # Saved before the account exists, so a crash cannot leave an account with a lost password.
                passwords[email] = f"Civic-{secrets.token_urlsafe(9)}"
                CREDENTIALS.write_text(json.dumps(passwords, indent=2), "utf-8")
                status, body = auth("/sign-up/email", {"email": email, "password": passwords[email], "name": name})
                user = conn.execute(find, (email,)).fetchone()
                if user is None:
                    sys.exit(f"Could not create {email}: {status} {body.get('message') or body.get('code')}")

            conn.execute(
                "INSERT INTO profiles (user_id, role, full_name, department_id, officer_code) "
                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, "
                "department_id = EXCLUDED.department_id, officer_code = EXCLUDED.officer_code",
                (user[0], role, name, departments[department] if department else None, code),
            )
            status, _ = auth("/sign-in/email", {"email": email, "password": passwords.get(email, "unknown")})
            failed |= status != 200
            print(f"{'created' if created else 'exists '} {role:8} {email:40} sign-in {status}")

        citizen = conn.execute(find, ("citizen@civictrack.local",)).fetchone()[0]
        for department, location, description, state, days in COMPLAINTS:
            result = classify(description, location=location)
            when = datetime.now(timezone.utc) - timedelta(days=days, hours=2)
            added = conn.execute(
                "INSERT INTO complaints (citizen_id, department_id, location, description, priority, "
                "priority_score, priority_reason, status, submitted_at, updated_at) "
                "SELECT %s, %s, %s, %s, %s, %s, %s, %s, %s, %s WHERE NOT EXISTS "
                "(SELECT 1 FROM complaints WHERE citizen_id = %s AND description = %s)",
                (citizen, departments[department], location, description, *result, state, when, when, citizen, description),
            ).rowcount
            print(f"{'created' if added else 'exists '} {result.priority:8} {department}")

    if failed:
        sys.exit("Some accounts could not sign in with the saved password (see above).")


if __name__ == "__main__":
    main()
