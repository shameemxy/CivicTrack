"""API checks that need no database: token verification, input rules and photo types."""
import os
import time
import unittest
from datetime import datetime
from unittest import mock
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient

from api._lib import auth
from api.index import ComplaintIn, ProfileIn, StatusIn, app, image_type, scope, shown_status

ORIGIN = "https://auth.example.test"
KEY = Ed25519PrivateKey.generate()


class FakeJwks:
    def get_signing_key_from_jwt(self, token):
        jwt.get_unverified_header(token)
        return mock.Mock(key=KEY.public_key())


def token(key=KEY, algorithm="EdDSA", **changes):
    claims = {"sub": str(uuid4()), "iss": ORIGIN, "aud": ORIGIN, "exp": int(time.time()) + 60, **changes}
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, algorithm=algorithm)


class ApiTests(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.object(auth, "_settings", lambda: (ORIGIN, FakeJwks()))
        patcher.start()
        self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def preview(self, value, body=None):
        return self.client.post(
            "/api/priority/preview",
            headers={"Authorization": f"Bearer {value}"},
            json=body or {"description": "A live wire on the road"},
        )

    def test_every_data_route_needs_a_token(self):
        for method, path in (
            ("GET", "/api/me"), ("PUT", "/api/me"), ("POST", "/api/priority/preview"),
            ("GET", "/api/complaints"), ("POST", "/api/complaints"), ("PATCH", "/api/complaints/1"),
            ("DELETE", "/api/complaints/1"), ("GET", "/api/complaints/1/photo"), ("PUT", "/api/complaints/1/photo"),
        ):
            with self.subTest(route=f"{method} {path}"):
                self.assertEqual(self.client.request(method, path, json={}).status_code, 401)

    def test_valid_token(self):
        response = self.preview(token())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["priority"], "Critical")

    def test_assigned_is_a_submitted_complaint_the_department_accepted(self):
        filed, later = datetime(2026, 1, 1), datetime(2026, 1, 2)
        self.assertEqual(shown_status("Submitted", filed, filed), "Submitted")
        self.assertEqual(shown_status("Submitted", filed, later), "Assigned")
        self.assertEqual(shown_status("Resolved", filed, later), "Resolved")
        self.assertEqual(StatusIn(status="Assigned").status, "Assigned")

    def test_small_clock_drift_is_tolerated(self):
        self.assertEqual(self.preview(token(iat=int(time.time()) + 180)).status_code, 200)

    def test_bad_tokens(self):
        bad = {
            "expired": token(exp=int(time.time()) - 120),
            "wrong issuer": token(iss="https://evil.example.test"),
            "wrong audience": token(aud="https://evil.example.test"),
            "no expiry": token(exp=None),
            "no subject": token(sub=None),
            "other key": token(key=Ed25519PrivateKey.generate()),
            "shared secret": token(key="x" * 64, algorithm="HS256"),
            "unsigned": token(key=None, algorithm="none"),
            "garbage": "not-a-token",
        }
        for name, value in bad.items():
            with self.subTest(name):
                self.assertEqual(self.preview(value).status_code, 401)

    def test_oversized_input_is_refused_without_echoing_it(self):
        response = self.preview(token(), {"description": "secret " * 1000})
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("secret", response.text)

    def test_forged_fields_are_dropped(self):
        complaint = ComplaintIn(department_id=1, location="x", description="d" * 20,
                                priority="Critical", role="admin", citizen_id=str(uuid4()))
        self.assertEqual(set(complaint.model_dump()), {"department_id", "location", "description"})
        profile = ProfileIn(full_name="A", phone="9999999999", role="admin")
        self.assertEqual(set(profile.model_dump()), {"full_name", "phone"})

    def test_scope(self):
        uid = uuid4()
        self.assertEqual(scope({"role": "admin"}), ("TRUE", ()))
        self.assertEqual(scope({"role": "officer", "department_id": 2}), ("c.department_id = %s", (2,)))
        self.assertEqual(scope({"role": "citizen", "user_id": uid}), ("c.citizen_id = %s", (uid,)))

    def test_image_signatures(self):
        self.assertEqual(image_type(b"\xff\xd8\xff\xe0rest"), "image/jpeg")
        self.assertEqual(image_type(b"\x89PNG\r\n\x1a\nrest"), "image/png")
        self.assertEqual(image_type(b"RIFF\x00\x00\x00\x00WEBPrest"), "image/webp")
        for data in (b"<svg xmlns=", b"GIF89a", b"RIFF\x00\x00\x00\x00WAVE", b""):
            self.assertIsNone(image_type(data))


if __name__ == "__main__":
    unittest.main()
