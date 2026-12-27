"""Grant a role to an account that has already signed up.

python scripts/grant_role.py --email a@b.com --role officer --department 1 --code MUN-001
python scripts/grant_role.py --email a@b.com --role admin
python scripts/grant_role.py --email a@b.com --role citizen      # revoke

Sign-up emails are not verified, so confirm the person really owns the account
(check the user id and creation time printed below) before granting a role.
"""
import argparse
import os
import sys

import psycopg

from _env import load_env


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--email", required=True)
    parser.add_argument("--role", required=True, choices=["citizen", "officer", "admin"])
    parser.add_argument("--department", type=int, help="department id (required for officers)")
    parser.add_argument("--code", help="officer code shown in the portal")
    args = parser.parse_args()
    if args.role == "officer" and args.department is None:
        parser.error("--department is required for officers")
    officer = args.role == "officer"

    load_env()
    url = os.environ.get("DATABASE_URL_UNPOOLED") or os.environ.get("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL_UNPOOLED or DATABASE_URL is not set")

    with psycopg.connect(url) as conn:
        user = conn.execute(
            'SELECT id, name, "createdAt" FROM neon_auth."user" WHERE lower(email) = lower(%s)',
            (args.email,),
        ).fetchone()
        if not user:
            sys.exit("No account with that email. Ask them to sign up first.")
        user_id, name, created = user
        conn.execute(
            "INSERT INTO profiles (user_id, role, full_name, department_id, officer_code) "
            "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (user_id) DO UPDATE SET "
            "role = EXCLUDED.role, department_id = EXCLUDED.department_id, officer_code = EXCLUDED.officer_code",
            (user_id, args.role, (name or "User")[:120],
             args.department if officer else None, args.code if officer else None),
        )
    print(f"{args.role} granted to user {user_id} (account created {created:%Y-%m-%d %H:%M} UTC)")


if __name__ == "__main__":
    main()
