"""Create the demo accounts and sample complaints with photos.

Safe to run again: it adds what is missing, moves the sample dates so they stay recent, and puts
the sample statuses back. It never deletes anything and never touches complaints of other people.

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
from showcase import COMPLAINTS, PHOTOS, classify  # noqa: E402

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
    ("citizen2@civictrack.local", "Nikhil Hegde", "citizen", None, None),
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

        now = datetime.now(timezone.utc)
        for email, department, photo, location, description, state, filed, updated in COMPLAINTS:
            citizen = conn.execute(find, (email,)).fetchone()[0]
            result = classify(description, location=location)
            # Assigned is stored as a submitted complaint that has been updated since.
            stored = "Submitted" if state == "Assigned" else state
            values = (departments[department], location, *result, stored,
                      now - timedelta(days=filed), now - timedelta(days=updated))
            row = conn.execute(
                "UPDATE complaints SET department_id = %s, location = %s, priority = %s, priority_score = %s, "
                "priority_reason = %s, status = %s, submitted_at = %s, updated_at = %s "
                "WHERE citizen_id = %s AND description = %s RETURNING id", (*values, citizen, description),
            ).fetchone()
            action = "updated"
            if row is None:
                action = "created"
                row = conn.execute(
                    "INSERT INTO complaints (department_id, location, priority, priority_score, priority_reason, "
                    "status, submitted_at, updated_at, citizen_id, description) "
                    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id", (*values, citizen, description),
                ).fetchone()
            conn.execute(
                "INSERT INTO complaint_photos (complaint_id, content_type, data) VALUES (%s, 'image/jpeg', %s) "
                "ON CONFLICT (complaint_id) DO NOTHING", (row[0], (PHOTOS / f"{photo}.jpg").read_bytes()),
            )
            print(f"{action} {result.priority:8} {state:11} {department}")

    if failed:
        sys.exit("Some accounts could not sign in with the saved password (see above).")


if __name__ == "__main__":
    main()
