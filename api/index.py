"""CivicTrack API. Local: uvicorn api.index:app. On Vercel this file is the function."""
import logging
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from api._lib.auth import current_user
from api._lib.db import connection
from api._lib.priority import classify

MAX_PHOTO_BYTES = 2 * 1024 * 1024
LIST_LIMIT = 500

log = logging.getLogger("civictrack")
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    fields = sorted({str(error["loc"][-1]) for error in exc.errors()})
    return JSONResponse({"detail": f"Invalid value for: {', '.join(fields)}"}, status_code=422)


@app.middleware("http")
async def hide_internal_errors(request, call_next):
    try:
        response = await call_next(request)
    except Exception:
        log.exception("request failed: %s %s", request.method, request.url.path)
        response = JSONResponse({"detail": "Something went wrong. Please try again."}, status_code=500)
    response.headers.setdefault("Cache-Control", "no-store")
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


# Request bodies ignore unknown fields, so a forged role or priority has no effect.
class Body(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="ignore")


class ProfileIn(Body):
    full_name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=7, max_length=20, pattern=r"^\+?[0-9 \-]+$")


class PreviewIn(Body):
    description: str = Field(max_length=5000)
    location: str = Field(default="", max_length=300)


class ComplaintIn(Body):
    department_id: int = Field(ge=1, le=1000)
    location: str = Field(min_length=1, max_length=300)
    description: str = Field(min_length=15, max_length=5000)


class StatusIn(Body):
    status: Literal["Assigned", "In Progress", "Resolved", "Rejected"]


def profile(user=Depends(current_user)):
    """The caller's profile. Roles come from our table only; new accounts are citizens."""
    with connection() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE user_id = %s", (user["id"],)).fetchone()
        if not row:
            conn.execute(
                "INSERT INTO profiles (user_id, full_name) VALUES (%s, %s) ON CONFLICT (user_id) DO NOTHING",
                (user["id"], user["name"]),
            )
            row = conn.execute("SELECT * FROM profiles WHERE user_id = %s", (user["id"],)).fetchone()
    return row


def require(*roles):
    def check(me=Depends(profile)):
        if me["role"] not in roles:
            raise HTTPException(403, "You do not have access to this")
        return me

    return check


def scope(me):
    """SQL condition limiting complaints to the ones this person may see."""
    if me["role"] == "admin":
        return "TRUE", ()
    if me["role"] == "officer":
        return "c.department_id = %s", (me["department_id"],)
    return "c.citizen_id = %s", (me["user_id"],)


def shown_status(status, submitted_at, updated_at):
    """A submitted complaint that its department has since accepted reads as Assigned."""
    return "Assigned" if status == "Submitted" and updated_at > submitted_at else status


def public_profile(me):
    return {
        "id": str(me["user_id"]),
        "role": me["role"],
        "name": me["full_name"],
        "departmentId": me["department_id"],
        "officerCode": me["officer_code"],
    }


@app.get("/api/me")
def get_me(me=Depends(profile)):
    return public_profile(me)


@app.put("/api/me")
def update_me(body: ProfileIn, me=Depends(profile)):
    with connection() as conn:
        row = conn.execute(
            "UPDATE profiles SET full_name = %s, phone = %s WHERE user_id = %s RETURNING *",
            (body.full_name, body.phone, me["user_id"]),
        ).fetchone()
    return public_profile(row)


@app.post("/api/priority/preview")
def preview_priority(body: PreviewIn, user=Depends(current_user)):
    return classify(body.description, location=body.location)._asdict()


@app.get("/api/complaints")
def list_complaints(me=Depends(profile)):
    where, params = scope(me)
    order = "c.submitted_at DESC"
    if me["role"] == "officer":
        order = "array_position(ARRAY['Critical','High','Medium','Low'], c.priority), c.submitted_at DESC"
    with connection() as conn:
        rows = conn.execute(
            f"""SELECT c.*, d.name AS department_name, p.full_name, p.phone,
                       EXISTS (SELECT 1 FROM complaint_photos f WHERE f.complaint_id = c.id) AS has_photo
                FROM complaints c
                JOIN departments d ON d.id = c.department_id
                JOIN profiles p ON p.user_id = c.citizen_id
                WHERE {where}
                ORDER BY {order}
                LIMIT {LIST_LIMIT}""",
            params,
        ).fetchall()
    return [
        {
            "ComplaintID": row["id"],
            "DepartmentID": row["department_id"],
            "Category": row["category"],
            "IncidentLocation": row["location"],
            "Description": row["description"],
            "UrgencyLevel": row["priority"],
            "PriorityReason": row["priority_reason"],
            "Status": shown_status(row["status"], row["submitted_at"], row["updated_at"]),
            "SubmissionDate": row["submitted_at"],
            "UpdatedAt": row["updated_at"],
            "HasPhoto": row["has_photo"],
            "Departments": {"DepartmentName": row["department_name"]},
            "Citizens": {"FullName": row["full_name"], "PhoneNumber": row["phone"]},
        }
        for row in rows
    ]


@app.post("/api/complaints", status_code=201)
def create_complaint(body: ComplaintIn, me=Depends(require("citizen"))):
    result = classify(body.description, location=body.location)
    with connection() as conn:
        if not conn.execute("SELECT 1 FROM departments WHERE id = %s", (body.department_id,)).fetchone():
            raise HTTPException(422, "Unknown department")
        row = conn.execute(
            """INSERT INTO complaints
                 (citizen_id, department_id, location, description, priority, priority_score, priority_reason)
               VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id""",
            (me["user_id"], body.department_id, body.location, body.description, *result),
        ).fetchone()
    return {"id": row["id"], "priority": result.priority, "reason": result.reason}


def image_type(data):
    """Decide the type from the file signature, never from what the client claims."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def save_photo(complaint_id, me, content_type, data):
    with connection() as conn:
        owned = conn.execute(
            "SELECT 1 FROM complaints WHERE id = %s AND citizen_id = %s", (complaint_id, me["user_id"])
        ).fetchone()
        if not owned:
            raise HTTPException(404, "Complaint not found")
        saved = conn.execute(
            "INSERT INTO complaint_photos (complaint_id, content_type, data) VALUES (%s, %s, %s) "
            "ON CONFLICT (complaint_id) DO NOTHING RETURNING complaint_id",
            (complaint_id, content_type, data),
        ).fetchone()
        if not saved:
            raise HTTPException(409, "A photo is already attached")


@app.put("/api/complaints/{complaint_id}/photo", status_code=204)
async def upload_photo(complaint_id: int, request: Request, me=Depends(require("citizen"))):
    data = bytearray()
    async for chunk in request.stream():
        data += chunk
        if len(data) > MAX_PHOTO_BYTES:
            raise HTTPException(413, "Photo must be 2 MB or smaller")
    content_type = image_type(bytes(data[:12]))
    if not content_type:
        raise HTTPException(415, "Only JPEG, PNG or WebP images are accepted")
    await run_in_threadpool(save_photo, complaint_id, me, content_type, bytes(data))


@app.get("/api/complaints/{complaint_id}/photo")
def get_photo(complaint_id: int, me=Depends(profile)):
    where, params = scope(me)
    with connection() as conn:
        row = conn.execute(
            f"SELECT f.content_type, f.data FROM complaint_photos f JOIN complaints c ON c.id = f.complaint_id "
            f"WHERE c.id = %s AND {where}",
            (complaint_id, *params),
        ).fetchone()
    if not row:
        raise HTTPException(404, "Photo not found")
    return Response(bytes(row["data"]), media_type=row["content_type"])


@app.patch("/api/complaints/{complaint_id}")
def update_status(complaint_id: int, body: StatusIn, me=Depends(require("officer", "admin"))):
    where, params = scope(me)
    # Accepting a complaint only moves its update time, so it applies to new ones alone.
    accepting = body.status == "Assigned"
    guard = " AND c.status = 'Submitted'" if accepting else ""
    with connection() as conn:
        row = conn.execute(
            f"UPDATE complaints c SET status = %s, updated_at = now() WHERE c.id = %s AND {where}{guard} RETURNING c.id",
            ("Submitted" if accepting else body.status, complaint_id, *params),
        ).fetchone()
    if not row:
        raise HTTPException(404, "Complaint not found")
    return {"id": row["id"], "status": body.status}


@app.delete("/api/complaints/{complaint_id}", status_code=204)
def delete_complaint(complaint_id: int, me=Depends(require("officer", "admin"))):
    where, params = scope(me)
    with connection() as conn:
        row = conn.execute(
            f"DELETE FROM complaints c WHERE c.id = %s AND {where} RETURNING c.id", (complaint_id, *params)
        ).fetchone()
    if not row:
        raise HTTPException(404, "Complaint not found")
