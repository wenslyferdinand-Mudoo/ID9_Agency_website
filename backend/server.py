from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import re
import asyncio
import uuid
import logging
import hashlib
from urllib.parse import urlsplit
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ReturnDocument
from pydantic import BaseModel, Field, EmailStr, ConfigDict, field_validator


# ---------- MongoDB ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
db = client[os.environ['DB_NAME']]


# ---------- App ----------
app = FastAPI(title="ID9_AGENCY API")
api_router = APIRouter(prefix="/api")


# ---------- Auth utils ----------
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRES_MIN = 15
REFRESH_TOKEN_EXPIRES_DAYS = 30
SESSION_MAX_DAYS = 90
AUTH_COOKIE_NAME = "id9_refresh"
security = HTTPBearer(auto_error=False)


def _jwt_secret() -> str:
    secret = os.environ.get("JWT_SECRET", "")
    if len(secret.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET must contain at least 32 bytes.")
    return secret


def _token_hash(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except Exception:
        return False


def _as_utc(value: Optional[datetime]) -> Optional[datetime]:
    """Return a timezone-aware UTC datetime.

    Motor/PyMongo return naive datetimes (already in UTC) unless the client is created
    with tz_aware=True, so values read back from MongoDB must be normalised before they
    are compared with timezone-aware values.
    """
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _issue_session_tokens(
    user: dict, session_id: str, absolute_expiry: Optional[datetime] = None
) -> tuple[str, str, str, datetime]:
    now = datetime.now(timezone.utc)
    refresh_jti = str(uuid.uuid4())
    refresh_exp = now + timedelta(days=REFRESH_TOKEN_EXPIRES_DAYS)
    absolute_expiry = _as_utc(absolute_expiry)
    if absolute_expiry is not None:
        refresh_exp = min(refresh_exp, absolute_expiry)
    common = {"sub": user["id"], "email": user["email"], "sid": session_id}
    access = jwt.encode(
        {**common, "jti": str(uuid.uuid4()), "type": "access",
         "iat": now, "exp": now + timedelta(minutes=ACCESS_TOKEN_EXPIRES_MIN)},
        _jwt_secret(), algorithm=JWT_ALGORITHM,
    )
    refresh = jwt.encode(
        {**common, "jti": refresh_jti, "type": "refresh", "iat": now, "exp": refresh_exp},
        _jwt_secret(), algorithm=JWT_ALGORITHM,
    )
    return access, refresh, _token_hash(refresh_jti), refresh_exp


def _set_refresh_cookie(response: Response, token: str) -> None:
    production = os.environ.get("APP_ENV", "production").strip().lower() != "development"
    response.set_cookie(
        key=AUTH_COOKIE_NAME, value=token, httponly=True, secure=production,
        samesite="none" if production else "lax", path="/api/auth",
        max_age=REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60,
    )


def _clear_refresh_cookie(response: Response) -> None:
    production = os.environ.get("APP_ENV", "production").strip().lower() != "development"
    response.delete_cookie(
        key=AUTH_COOKIE_NAME, path="/api/auth", secure=production,
        httponly=True, samesite="none" if production else "lax",
    )


async def get_current_admin(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if creds is None or not creds.credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(
            creds.credentials, _jwt_secret(), algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub", "type", "sid", "jti"]},
        )
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

    now = datetime.now(timezone.utc)
    session = await db.auth_sessions.find_one({
        "id": payload["sid"], "user_id": payload["sub"], "revoked": False,
        "expires_at": {"$gt": now}, "absolute_expires_at": {"$gt": now},
    })
    if not session:
        raise HTTPException(status_code=401, detail="Session expired or revoked")
    user = await db.users.find_one(
        {"id": payload["sub"]}, {"_id": 0, "password_hash": 0}
    )
    if not user:
        raise HTTPException(status_code=401, detail="Account unavailable")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required")
    return user


async def _revoke_session(session_id: str) -> None:
    await db.auth_sessions.update_one(
        {"id": session_id, "revoked": False},
        {"$set": {"revoked": True, "revoked_at": datetime.now(timezone.utc)}},
    )

def require_trusted_origin(request: Request) -> None:
    """Reject cross-site requests to endpoints that create or use auth cookies."""
    origin = request.headers.get("origin", "").strip().rstrip("/")
    if not origin:
        referer = request.headers.get("referer", "").strip()
        if referer:
            parsed = urlsplit(referer)
            if parsed.scheme and parsed.netloc:
                origin = f"{parsed.scheme}://{parsed.netloc}"
    if not origin or origin not in get_allowed_origins():
        raise HTTPException(status_code=403, detail="Untrusted request origin")


# ---------- Helpers ----------
def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9\s-]", "", text).strip().lower()
    return re.sub(r"[\s_-]+", "-", s)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- Models ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class ContactCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    whatsapp: Optional[str] = Field(default=None, max_length=40)
    budget: Optional[str] = Field(default=None, max_length=80)
    service: Optional[str] = Field(default=None, max_length=120)
    deadline: Optional[str] = Field(default=None, max_length=80)
    message: str = Field(min_length=10, max_length=5000)

    @field_validator("name", "message", mode="before")
    @classmethod
    def strip_required_text(cls, value):
        if isinstance(value, str):
            value = value.strip()
            if not value:
                raise ValueError("Field must not contain only whitespace.")
        return value

    @field_validator("whatsapp", "budget", "service", "deadline", mode="before")
    @classmethod
    def normalize_optional_text(cls, value):
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value


class Contact(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    whatsapp: Optional[str] = None
    budget: Optional[str] = None
    service: Optional[str] = None
    deadline: Optional[str] = None
    message: str
    created_at: str
    read: bool = False
    email_status: str = "pending"
    lead_status: Literal["new", "qualified", "proposal", "won", "lost"] = "new"


class PortfolioCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=40)
    client: Optional[str] = Field(default=None, max_length=160)
    year: Optional[str] = Field(default=None, max_length=12)
    sector: Optional[str] = Field(default=None, max_length=120)
    summary: str = Field(min_length=5, max_length=2000)
    description: Optional[str] = Field(default=None, max_length=12000)
    cover_image: str = Field(min_length=1, max_length=2048)
    gallery: List[str] = Field(default_factory=list, max_length=40)
    services: List[str] = Field(default_factory=list, max_length=30)
    tools: List[str] = Field(default_factory=list, max_length=30)
    challenge: Optional[str] = Field(default=None, max_length=5000)
    approach: Optional[str] = Field(default=None, max_length=5000)
    strategy: Optional[str] = Field(default=None, max_length=5000)
    solution: Optional[str] = Field(default=None, max_length=5000)
    outcome: Optional[str] = Field(default=None, max_length=5000)
    kpis: List[dict] = Field(default_factory=list, max_length=30)
    testimonial: Optional[str] = Field(default=None, max_length=3000)
    featured: bool = False


class PortfolioItem(PortfolioCreate):
    id: str
    slug: str
    created_at: str


class BlogCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    category: str = Field(min_length=2, max_length=80)
    excerpt: str = Field(min_length=5, max_length=1200)
    content: str = Field(min_length=1, max_length=30000)
    cover_image: str = Field(min_length=1, max_length=2048)
    author: str = Field(default="ID9 Editorial", max_length=120)
    read_time: str = Field(default="5 min read", max_length=40)
    published: bool = False
    featured: bool = False


class BlogPost(BlogCreate):
    id: str
    slug: str
    created_at: str


# ---------- Abuse protection ----------
async def enforce_rate_limit(request: Request, action: str, limit: int, window_seconds: int):
    # MongoDB-backed fixed windows work across multiple Render instances and restarts.
    client_host = request.client.host if request.client else "unknown"
    now = datetime.now(timezone.utc)
    bucket = int(now.timestamp()) // window_seconds
    key = f"{action}:{client_host}:{bucket}"
    expires_at = datetime.fromtimestamp((bucket + 2) * window_seconds, timezone.utc)
    record = await db.rate_limits.find_one_and_update(
        {"_id": key},
        {"$inc": {"count": 1}, "$setOnInsert": {"expires_at": expires_at}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    if record and record.get("count", 0) > limit:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": str(window_seconds)},
        )


# ---------- Public endpoints ----------
@api_router.get("/")
async def root():
    return {"message": "ID9_AGENCY API", "status": "ok"}


@api_router.post("/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest, request: Request, response: Response):
    require_trusted_origin(request)
    await enforce_rate_limit(request, "login", limit=10, window_seconds=300)
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required")

    session_id = str(uuid.uuid4())
    absolute_expiry = datetime.now(timezone.utc) + timedelta(days=SESSION_MAX_DAYS)
    access, refresh, refresh_hash, refresh_exp = _issue_session_tokens(
        user, session_id, absolute_expiry
    )
    await db.auth_sessions.insert_one({
        "id": session_id, "user_id": user["id"], "refresh_jti_hash": refresh_hash,
        "revoked": False, "created_at": datetime.now(timezone.utc),
        "last_used_at": datetime.now(timezone.utc), "expires_at": refresh_exp,
        "absolute_expires_at": absolute_expiry,
    })
    _set_refresh_cookie(response, refresh)
    safe_user = {"id": user["id"], "email": user["email"], "name": user.get("name"), "role": user.get("role")}
    return LoginResponse(access_token=access, user=safe_user)


@api_router.post("/auth/refresh", response_model=LoginResponse)
async def refresh_session(request: Request, response: Response):
    require_trusted_origin(request)
    refresh_token = request.cookies.get(AUTH_COOKIE_NAME)
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh session missing")
    try:
        payload = jwt.decode(
            refresh_token, _jwt_secret(), algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub", "type", "sid", "jti"]},
        )
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    now = datetime.now(timezone.utc)
    current = await db.auth_sessions.find_one({
        "id": payload["sid"], "user_id": payload["sub"], "revoked": False,
        "expires_at": {"$gt": now}, "absolute_expires_at": {"$gt": now},
    })
    if not current:
        raise HTTPException(status_code=401, detail="Session expired or revoked")

    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user or user.get("role") != "admin":
        await _revoke_session(payload["sid"])
        raise HTTPException(status_code=401, detail="Account unavailable")

    access, rotated_refresh, next_hash, next_exp = _issue_session_tokens(
        user, payload["sid"], current.get("absolute_expires_at")
    )
    rotated = await db.auth_sessions.find_one_and_update(
        {"id": payload["sid"], "user_id": payload["sub"], "revoked": False,
         "refresh_jti_hash": _token_hash(payload["jti"]), "expires_at": {"$gt": now},
         "absolute_expires_at": {"$gt": now}},
        {"$set": {"refresh_jti_hash": next_hash, "last_used_at": now, "expires_at": next_exp}},
        return_document=ReturnDocument.AFTER,
    )
    if not rotated:
        # A previously rotated refresh token was replayed. Revoke the whole session.
        await _revoke_session(payload["sid"])
        raise HTTPException(status_code=401, detail="Refresh token reuse detected; session revoked")

    _set_refresh_cookie(response, rotated_refresh)
    safe_user = {"id": user["id"], "email": user["email"], "name": user.get("name"), "role": user.get("role")}
    return LoginResponse(access_token=access, user=safe_user)


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    require_trusted_origin(request)
    token = request.cookies.get(AUTH_COOKIE_NAME)
    if not token:
        authorization = request.headers.get("authorization", "")
        if authorization.lower().startswith("bearer "):
            token = authorization[7:].strip()
    if token:
        try:
            payload = jwt.decode(
                token, _jwt_secret(), algorithms=[JWT_ALGORITHM],
                options={"verify_exp": False, "require": ["sub", "type", "sid", "jti"]},
            )
            if payload.get("type") in {"refresh", "access"}:
                await _revoke_session(payload["sid"])
        except jwt.InvalidTokenError:
            pass
    _clear_refresh_cookie(response)
    return {"ok": True}


@api_router.get("/auth/me")
async def me(current=Depends(get_current_admin)):
    return current


def format_contact_email_text(fields: List[tuple]) -> str:
    """Render contact fields as readable plain text with real line separators."""
    return "\n".join(f"{label}: {value}" for label, value in fields)


def send_contact_email(contact: dict) -> None:
    """Send a persisted contact brief through Resend using server-side credentials."""
    import html
    import requests

    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    recipient = os.environ.get("CONTACT_TO_EMAIL", "contact.id9agency@gmail.com").strip()
    sender = os.environ.get("CONTACT_FROM_EMAIL", "").strip()
    if not api_key or not sender:
        raise RuntimeError("Email delivery is not configured.")

    fields = [
        ("Name", contact["name"]),
        ("Email", contact["email"]),
        ("WhatsApp", contact.get("whatsapp") or "Not provided"),
        ("Service", contact.get("service") or "Not provided"),
        ("Budget", contact.get("budget") or "Not provided"),
        ("Deadline", contact.get("deadline") or "Not provided"),
        ("Message", contact["message"]),
        ("Received (UTC)", contact["created_at"]),
        ("Reference", contact["id"]),
    ]
    text_body = format_contact_email_text(fields)
    html_rows = "".join(
        "<tr><th style='text-align:left;padding:8px;border-bottom:1px solid #eee'>"
        + html.escape(label)
        + "</th><td style='padding:8px;border-bottom:1px solid #eee;white-space:pre-wrap'>"
        + html.escape(str(value))
        + "</td></tr>"
        for label, value in fields
    )
    response = requests.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={
            "from": sender,
            "to": [recipient],
            "reply_to": [contact["email"]],
            "subject": f"New ID9 brief — {contact['name']}",
            "text": text_body,
            "html": (
                "<div style='font-family:Arial,sans-serif;color:#171717'>"
                "<h2>New brief received from ID9 Agency website</h2>"
                "<table style='border-collapse:collapse;width:100%'>"
                + html_rows
                + "</table></div>"
            ),
        },
        timeout=15,
    )
    if not response.ok:
        logging.error("[contact-email] Resend rejected delivery: status=%s", response.status_code)
        raise RuntimeError("The email provider rejected the message.")
    logging.info("[contact-email] Brief notification accepted; contact_id=%s", contact["id"])


@api_router.post("/contact", response_model=Contact, status_code=status.HTTP_201_CREATED)
async def submit_contact(data: ContactCreate, request: Request, response: Response):
    await enforce_rate_limit(request, "contact", limit=5, window_seconds=600)
    response.status_code = status.HTTP_201_CREATED
    doc = {
        "id": str(uuid.uuid4()),
        **data.model_dump(),
        "created_at": utc_now_iso(),
        "read": False,
        "email_status": "pending",
    }
    # Persist first: a mail-provider outage must never destroy a submitted brief.
    await db.contacts.insert_one(doc.copy())

    try:
        await asyncio.to_thread(send_contact_email, doc)
    except Exception:
        logging.exception(
            "[contact-email] Notification failed after the brief was saved; contact_id=%s",
            doc["id"],
        )
        doc["email_status"] = "failed"
        response.status_code = status.HTTP_202_ACCEPTED
        try:
            await db.contacts.update_one(
                {"id": doc["id"]},
                {"$set": {"email_status": "failed", "email_error": "notification_delivery_failed"}},
            )
        except Exception:
            logging.exception(
                "[contact-email] Could not persist notification failure state; contact_id=%s",
                doc["id"],
            )
        return Contact(**doc)

    doc["email_status"] = "sent"
    try:
        await db.contacts.update_one(
            {"id": doc["id"]},
            {"$set": {"email_status": "sent", "email_sent_at": utc_now_iso()}},
        )
    except Exception:
        # Delivery succeeded; do not tell the visitor to resubmit a saved brief.
        logging.exception(
            "[contact-email] Notification sent but delivery state could not be persisted; contact_id=%s",
            doc["id"],
        )
    return Contact(**doc)


@api_router.get("/contact", response_model=List[Contact])
async def list_contacts(current=Depends(get_current_admin)):
    items = await db.contacts.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


async def record_admin_activity(actor: dict, action: str, entity_type: str, entity_id: str, details: Optional[dict] = None) -> None:
    """Persist a privacy-minimised administrative audit event."""
    event = {
        "id": str(uuid.uuid4()),
        "actor_id": str(actor.get("id", "unknown")),
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "details": details or {},
        "occurred_at": utc_now_iso(),
    }
    try:
        await db.admin_activity.insert_one(event)
    except Exception as exc:
        logging.exception("[admin-activity] Audit event persistence failed; action=%s entity=%s", action, entity_type)
        raise HTTPException(
            status_code=503,
            detail="The action could not be confirmed because its audit event was not persisted. Contact support before retrying.",
        ) from exc


@api_router.patch("/contact/{contact_id}/read")
async def mark_read(contact_id: str, current=Depends(get_current_admin)):
    existing = await db.contacts.find_one({"id": contact_id}, {"_id": 0, "read": 1})
    if not existing:
        raise HTTPException(status_code=404, detail="Contact not found")
    if existing.get("read") is True:
        return {"ok": True, "already_read": True}

    changed_at = utc_now_iso()
    result = await db.contacts.update_one(
        {"id": contact_id, "$or": [{"read": False}, {"read": {"$exists": False}}]},
        {"$set": {"read": True, "read_updated_at": changed_at}},
    )
    if result.matched_count == 0:
        latest = await db.contacts.find_one({"id": contact_id}, {"_id": 0, "read": 1})
        if not latest:
            raise HTTPException(status_code=404, detail="Contact not found")
        if latest.get("read") is True:
            return {"ok": True, "already_read": True}
        raise HTTPException(status_code=409, detail="Submission state changed. Refresh and retry.")

    try:
        await record_admin_activity(current, "contact.mark_read", "submission", contact_id)
    except HTTPException as audit_error:
        rollback = await db.contacts.update_one(
            {"id": contact_id, "read": True, "read_updated_at": changed_at},
            {"$set": {"read": False}, "$unset": {"read_updated_at": ""}},
        )
        if rollback.matched_count:
            raise HTTPException(
                status_code=503,
                detail="The read-state change was rolled back because its audit event could not be recorded. Refresh before retrying.",
            ) from audit_error
        raise HTTPException(
            status_code=503,
            detail="The audit event could not be recorded and a concurrent update prevented automatic rollback. Refresh the submission before taking further action.",
        ) from audit_error
    return {"ok": True}


@api_router.patch("/contact/{contact_id}/lead-status")
async def update_lead_status(
    contact_id: str,
    lead_status: Literal["new", "qualified", "proposal", "won", "lost"],
    current=Depends(get_current_admin),
):
    """Update the CRM stage with optimistic concurrency and audit-failure rollback."""
    existing = await db.contacts.find_one({"id": contact_id}, {"_id": 0, "lead_status": 1})
    if not existing:
        raise HTTPException(status_code=404, detail="Lead not found")
    previous_status = existing.get("lead_status", "new")
    if previous_status == lead_status:
        return {"ok": True, "id": contact_id, "lead_status": lead_status, "unchanged": True}

    changed_at = utc_now_iso()
    stage_filter = (
        {"id": contact_id, "lead_status": previous_status}
        if "lead_status" in existing
        else {"id": contact_id, "$or": [{"lead_status": "new"}, {"lead_status": {"$exists": False}}]}
    )
    result = await db.contacts.update_one(
        stage_filter,
        {"$set": {"lead_status": lead_status, "lead_status_updated_at": changed_at}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=409, detail="Lead stage changed concurrently. Refresh and retry.")

    try:
        await record_admin_activity(
            current, "crm.stage_changed", "lead", contact_id,
            {"from": previous_status, "to": lead_status},
        )
    except HTTPException as audit_error:
        rollback = await db.contacts.update_one(
            {"id": contact_id, "lead_status": lead_status, "lead_status_updated_at": changed_at},
            {"$set": {"lead_status": previous_status}, "$unset": {"lead_status_updated_at": ""}},
        )
        if rollback.matched_count:
            raise HTTPException(
                status_code=503,
                detail="The stage change was rolled back because its audit event could not be recorded. Refresh before retrying.",
            ) from audit_error
        raise HTTPException(
            status_code=503,
            detail="The audit event could not be recorded and a concurrent update prevented automatic rollback. Refresh the lead before taking further action.",
        ) from audit_error
    return {"ok": True, "id": contact_id, "lead_status": lead_status}


@api_router.delete("/contact/{contact_id}")
async def delete_contact(contact_id: str, current=Depends(get_current_admin)):
    res = await db.contacts.delete_one({"id": contact_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    return {"ok": True}


# ---------- Admin activity log ----------
@api_router.get("/admin/activity")
async def list_admin_activity(
    limit: int = 50,
    offset: int = 0,
    action: Optional[str] = None,
    current=Depends(get_current_admin),
):
    """Return a bounded, privacy-minimised page of administrative audit events."""
    safe_limit = min(max(limit, 1), 100)
    safe_offset = max(offset, 0)
    query = {"action": action} if action else {}
    cursor = db.admin_activity.find(query, {"_id": 0}).sort("occurred_at", -1).skip(safe_offset).limit(safe_limit)
    items = await cursor.to_list(safe_limit)
    total = await db.admin_activity.count_documents(query)
    return {
        "items": items,
        "total": total,
        "limit": safe_limit,
        "offset": safe_offset,
        "generated_at": utc_now_iso(),
    }


# ---------- Admin dashboard ----------
@api_router.get("/admin/overview")
async def admin_overview(current=Depends(get_current_admin)):
    """Return aggregate-only admin metrics without loading or exposing records."""
    (
        portfolio_count,
        journal_published,
        journal_drafts,
        submissions_total,
        submissions_read,
        email_notifications_failed,
    ) = await asyncio.gather(
        db.portfolio.count_documents({}),
        db.blog.count_documents({"published": True}),
        db.blog.count_documents({"published": False}),
        db.contacts.count_documents({}),
        db.contacts.count_documents({"read": True}),
        db.contacts.count_documents({"email_status": "failed"}),
    )
    return {
        "portfolio_api_records": portfolio_count,
        "journal_published": journal_published,
        "journal_drafts": journal_drafts,
        "submissions_total": submissions_total,
        "submissions_unread": max(0, submissions_total - submissions_read),
        "email_notifications_failed": email_notifications_failed,
        "generated_at": utc_now_iso(),
    }


# ---------- Portfolio ----------
@api_router.get("/portfolio", response_model=List[PortfolioItem])
async def list_portfolio(category: Optional[str] = None, featured: Optional[bool] = None):
    q: dict = {}
    if category and category != "all":
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    items = await db.portfolio.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/portfolio/{slug}", response_model=PortfolioItem)
async def get_portfolio(slug: str):
    item = await db.portfolio.find_one({"slug": slug}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Portfolio item not found")
    return item


@api_router.post("/portfolio", response_model=PortfolioItem)
async def create_portfolio(data: PortfolioCreate, current=Depends(get_current_admin)):
    doc = {
        "id": str(uuid.uuid4()),
        "slug": slugify(data.title) + "-" + uuid.uuid4().hex[:6],
        **data.model_dump(),
        "created_at": utc_now_iso(),
    }
    await db.portfolio.insert_one(doc.copy())
    return doc


@api_router.put("/portfolio/{item_id}", response_model=PortfolioItem)
async def update_portfolio(item_id: str, data: PortfolioCreate, current=Depends(get_current_admin)):
    existing = await db.portfolio.find_one({"id": item_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Not found")
    update = data.model_dump()
    await db.portfolio.update_one({"id": item_id}, {"$set": update})
    existing.update(update)
    return existing


@api_router.delete("/portfolio/{item_id}")
async def delete_portfolio(item_id: str, current=Depends(get_current_admin)):
    res = await db.portfolio.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# ---------- Blog ----------
@api_router.get("/admin/blog")
async def list_admin_blog(
    category: Optional[str] = None,
    published: Optional[bool] = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current=Depends(get_current_admin),
):
    """Authenticated editorial listing; unlike public routes, includes drafts."""
    query: dict = {}
    if category and category != "all":
        query["category"] = category
    if published is not None:
        query["published"] = published

    total = await db.blog.count_documents(query)
    items = await (
        db.blog.find(query, {"_id": 0})
        .sort([("created_at", -1), ("id", 1)])
        .skip(offset)
        .limit(limit)
        .to_list(length=limit)
    )
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@api_router.get("/blog", response_model=List[BlogPost])
async def list_blog(category: Optional[str] = None):
    q: dict = {"published": True}
    if category and category != "all":
        q["category"] = category
    items = await db.blog.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/blog/{slug}", response_model=BlogPost)
async def get_blog(slug: str):
    item = await db.blog.find_one({"slug": slug, "published": True}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Blog post not found")
    return item


@api_router.post("/blog", response_model=BlogPost)
async def create_blog(data: BlogCreate, current=Depends(get_current_admin)):
    doc = {
        "id": str(uuid.uuid4()),
        "slug": slugify(data.title) + "-" + uuid.uuid4().hex[:6],
        **data.model_dump(),
        "created_at": utc_now_iso(),
    }
    await db.blog.insert_one(doc.copy())
    return doc


@api_router.put("/blog/{item_id}", response_model=BlogPost)
async def update_blog(item_id: str, data: BlogCreate, current=Depends(get_current_admin)):
    existing = await db.blog.find_one({"id": item_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Not found")
    update = data.model_dump()
    await db.blog.update_one({"id": item_id}, {"$set": update})
    existing.update(update)
    return existing


@api_router.delete("/blog/{item_id}")
async def delete_blog(item_id: str, current=Depends(get_current_admin)):
    res = await db.blog.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# ---------- Services (static) ----------
SERVICES = [
    {"slug": "branding", "title": "Branding & Identity", "title_fr": "Branding & Identité", "icon": "Sparkles", "desc": "Memorable logos, identity systems and brand guidelines that command authority.", "desc_fr": "Logos mémorables, systèmes d'identité et chartes graphiques qui imposent l'autorité.", "deliverables": ["Logo system", "Brand guidelines", "Visual identity", "Brand strategy"], "deliverables_fr": ["Système de logo", "Charte graphique", "Identité visuelle", "Stratégie de marque"]},
    {"slug": "web", "title": "Web Development", "title_fr": "Développement Web", "icon": "Globe", "desc": "Premium, cinematic, conversion-driven websites built on modern stacks.", "desc_fr": "Sites web premium, cinématiques et orientés conversion, bâtis sur des stacks modernes.", "deliverables": ["Marketing site", "E-commerce", "Web app", "Performance audit"], "deliverables_fr": ["Site vitrine", "E-commerce", "Application web", "Audit de performance"]},
    {"slug": "app", "title": "App Development", "title_fr": "Développement d'Applications", "icon": "Smartphone", "desc": "Native-grade mobile and web apps with sharp UX and motion.", "desc_fr": "Applications mobiles et web de qualité native avec UX et animations soignées.", "deliverables": ["iOS / Android", "PWA", "Backend API", "Launch support"], "deliverables_fr": ["iOS / Android", "PWA", "API backend", "Accompagnement au lancement"]},
    {"slug": "uiux", "title": "UI / UX Design", "title_fr": "Design UI / UX", "icon": "Layers", "desc": "Interfaces that feel inevitable. Research, wireframes, prototypes, design systems.", "desc_fr": "Des interfaces qui semblent évidentes. Recherche, wireframes, prototypes, design systems.", "deliverables": ["Wireframes", "Hi-fi UI", "Design system", "Usability testing"], "deliverables_fr": ["Wireframes", "UI haute fidélité", "Design system", "Tests d'utilisabilité"]},
    {"slug": "marketing", "title": "Digital Marketing", "title_fr": "Marketing Digital", "icon": "Target", "desc": "Performance marketing that turns ambition into measurable growth.", "desc_fr": "Marketing de performance qui transforme l'ambition en croissance mesurable.", "deliverables": ["Paid media", "Content strategy", "Funnels", "Analytics"], "deliverables_fr": ["Media payants", "Stratégie de contenu", "Tunnels de conversion", "Analytics"]},
    {"slug": "seo", "title": "SEO", "title_fr": "Référencement (SEO)", "icon": "Search", "desc": "Technical, on-page and off-page SEO frameworks for compound visibility.", "desc_fr": "Frameworks SEO technique, on-page et off-page pour une visibilité qui se cumule.", "deliverables": ["Audit", "Keyword strategy", "On-page", "Link building"], "deliverables_fr": ["Audit", "Stratégie de mots-clés", "Optimisation on-page", "Netlinking"]},
    {"slug": "motion", "title": "Motion Design", "title_fr": "Motion Design", "icon": "Zap", "desc": "Cinematic motion that elevates brands and storytelling.", "desc_fr": "Animations cinématiques qui subliment marques et storytelling.", "deliverables": ["Logo animation", "Explainer", "UI motion", "Social loops"], "deliverables_fr": ["Animation de logo", "Vidéo explicative", "Animations UI", "Loops sociaux"]},
    {"slug": "video", "title": "Video Production", "title_fr": "Production Vidéo", "icon": "Video", "desc": "Concept, direction, shoot, edit. Stories that move people.", "desc_fr": "Concept, réalisation, tournage, montage. Des histoires qui émeuvent.", "deliverables": ["Brand film", "Commercial", "Documentary", "Reels"], "deliverables_fr": ["Film de marque", "Publicité", "Documentaire", "Reels"]},
    {"slug": "photography", "title": "Photography", "title_fr": "Photographie", "icon": "Camera", "desc": "Editorial photography for products, fashion, lifestyle and corporate.", "desc_fr": "Photographie éditoriale pour produits, mode, lifestyle et corporate.", "deliverables": ["Product", "Editorial", "Lookbook", "Headshots"], "deliverables_fr": ["Produit", "Éditorial", "Lookbook", "Portraits pro"]},
    {"slug": "artist-management", "title": "Artist Management", "title_fr": "Gestion d'Artistes", "icon": "Music", "desc": "Strategic management for artists and creators ready to scale.", "desc_fr": "Management stratégique pour artistes et créateurs prêts à passer à l'échelle.", "deliverables": ["Brand positioning", "Release strategy", "Press", "Tour ops"], "deliverables_fr": ["Positionnement de marque", "Stratégie de sortie", "Presse", "Organisation de tournée"]},
    {"slug": "funnels", "title": "Funnels & CRO", "title_fr": "Tunnels & CRO", "icon": "GitBranch", "desc": "Conversion funnels engineered to compound revenue.", "desc_fr": "Tunnels de conversion conçus pour faire grandir le chiffre d'affaires.", "deliverables": ["Funnel mapping", "Landing pages", "A/B testing", "Email"], "deliverables_fr": ["Cartographie de tunnel", "Landing pages", "Tests A/B", "Emailing"]},
    {"slug": "ai", "title": "AI Solutions", "title_fr": "Solutions IA", "icon": "Brain", "desc": "Custom AI agents, automations and integrations for ambitious teams.", "desc_fr": "Agents IA sur mesure, automatisations et intégrations pour équipes ambitieuses.", "deliverables": ["Chat agents", "Automations", "Custom GPTs", "RAG systems"], "deliverables_fr": ["Agents conversationnels", "Automatisations", "GPTs personnalisés", "Systèmes RAG"]},
]


@api_router.get("/services")
async def list_services():
    return SERVICES


@api_router.get("/services/{slug}")
async def get_service(slug: str):
    for s in SERVICES:
        if s["slug"] == slug:
            return s
    raise HTTPException(status_code=404, detail="Service not found")


# ---------- Seed data ----------
PORTFOLIO_SEED = [
    {
        "title": "Akya Dance Company — Cultural Identity Reborn",
        "category": "branding",
        "client": "Akya Dance Company",
        "sector": "Culture · Dance",
        "year": "2022",
        "summary": "Branding complet pour une compagnie de danse haïtienne — identité visuelle, cartes de visite, flyers, program cards.",
        "description": "Akya Dance Company, dirigée par Markenley Georges (CDMG — Centre de Danse Markenley Georges), avait besoin d'une identité visuelle capable de porter sa vision artistique au-delà de Pétion-Ville. Nous avons construit un système complet — du logo aux supports événementiels — pour transformer chaque représentation en moment de marque mémorable.",
        "cover_image": "/projects/akya/flyer-janvier-2023.jpg",
        "gallery": [
            "/projects/akya/business-card-flat.jpg",
            "/projects/akya/business-card-mockup.jpg",
            "/projects/akya/program-card.jpg",
            "/projects/akya/flyer-juin-2022.jpg",
            "/projects/akya/flyer-janvier-2023.jpg",
        ],
        "services": ["Branding", "Business Card Design", "Flyer Design", "Program Card"],
        "tools": ["Adobe Photoshop", "Adobe Illustrator"],
        "challenge": "Akya Dance était reconnue localement pour la qualité artistique de ses spectacles, mais souffrait d'une identité visuelle dispersée. Chaque flyer, chaque carte, chaque support utilisait des styles différents — affaiblissant la perception de marque et compliquant la promotion des événements en folklore haïtien.",
        "approach": "Nous avons abordé Akya comme une marque culturelle premium : ancrée dans la tradition haïtienne (couleurs terre, bordeaux, ocre) mais portée par un langage moderne. Sessions stratégiques avec Markenley Georges pour comprendre l'âme de la compagnie, puis création d'un système graphique cohérent déclinable sur tous les supports.",
        "strategy": "Une identité double : élégante en B2B (cartes de visite, communication officielle) et expressive en B2C (flyers, program cards) — toujours reconnaissable au premier coup d'œil. Photographie chorégraphique mise en valeur, typographie scriptée pour l'émotion, blocs solides pour l'information.",
        "solution": "Logo Markenley Georges + monogramme CDMG, charte chromatique signature (jaune solaire / vert profond / bordeaux), business cards recto-verso, flyers événementiels (audition juin 2022, spectacle Cri de la Liberté janvier 2023), program cards et tickets numérotés.",
        "outcome": "Akya Dance dispose désormais d'une identité cohérente qui amplifie chaque communication et renforce le positionnement de Markenley Georges comme figure de la danse contemporaine haïtienne.",
        "kpis": [
            {"label": "Supports créés", "value": "12+"},
            {"label": "Événements promus", "value": "4"},
            {"label": "Cohérence visuelle", "value": "100%"},
            {"label": "Année de partenariat", "value": "2022"},
        ],
        "testimonial": "ID9 a compris notre âme artistique et l'a traduite en une identité visuelle dont nous sommes fiers à chaque représentation.",
        "featured": True,
    },
]


BLOG_SEED = [
    {
        "title": "Why Premium Brands Win in Saturated Markets",
        "category": "Branding",
        "excerpt": "Cheap competes on price. Premium competes on meaning. Here is the playbook we use with every ID9 client.",
        "content": "## The premium gap\n\nIn every category, the middle is collapsing. Customers either trade down to commodity prices or trade up to brands that feel undeniable.\n\nAt ID9 we help ambitious founders build the second kind.\n\n## Three principles\n\n1. **Clarity beats cleverness.** A premium brand says one thing and says it sharp.\n2. **Story beats specs.** People buy futures, not features.\n3. **Craft beats quantity.** One unforgettable touchpoint > ten forgettable ones.\n\n## How we apply this\n\nEvery branding engagement at ID9 starts with a positioning sprint — 5 days, founder + strategist + designer in the same room (digital or physical). By day five you have a sharpened narrative, a moodboard direction, and three brand concepts.\n\nThen we build.",
        "cover_image": "https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1600&q=80",
        "author": "Wensly Ferdinand",
        "read_time": "6 min read",
        "published": True,
        "featured": True,
    },
    {
        "title": "The Anatomy of a Cinematic Hero Section",
        "category": "Web Design",
        "excerpt": "Eight design moves we use to make a homepage feel like a film opening — and convert at the same time.",
        "content": "## Why hero sections matter\n\nFirst three seconds = entire impression.\n\n## Eight moves\n\n1. **Asymmetric layout.** Centered = forgettable.\n2. **One sharp promise.** Not three.\n3. **Subtle motion.** A floating orb, a parallax shift.\n4. **Editorial typography.** Tight tracking. Heavy weight.\n5. **Real CTA, not 'Learn More'.**\n6. **Trust strip below the fold.**\n7. **No carousel. Ever.**\n8. **Performance budget.** Cinematic must not equal slow.",
        "cover_image": "https://images.unsplash.com/photo-1467232004584-a241de8bcf5d?auto=format&fit=crop&w=1600&q=80",
        "author": "ID9 Studio",
        "read_time": "8 min read",
        "published": True,
        "featured": False,
    },
    {
        "title": "SEO for Creative Agencies in 2025",
        "category": "SEO",
        "excerpt": "How we rank ID9 and our clients in competitive creative markets using a content-and-craft approach.",
        "content": "## The shift\n\nGoogle rewards depth, originality and brand signals more than ever.\n\n## What works\n\n- Deep, opinionated long-form\n- Case studies with real numbers\n- Programmatic SEO done right (not spam)\n- E-E-A-T: experience, expertise, authority, trust\n\n## What we do at ID9\n\nWe combine technical SEO, editorial content and brand work into one motion. Most agencies still treat them as separate disciplines.",
        "cover_image": "https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?auto=format&fit=crop&w=1600&q=80",
        "author": "ID9 Editorial",
        "read_time": "5 min read",
        "published": True,
        "featured": False,
    },
    {
        "title": "Building a Lead Magnet That Actually Converts",
        "category": "Marketing",
        "excerpt": "The exact framework we use to turn cold traffic into qualified strategy calls — without a single discount.",
        "content": "## The myth\n\nLead magnets fail when they are generic. 'Download our free guide' is not an offer — it is noise.\n\n## The framework\n\n1. **Specificity** — name the exact outcome.\n2. **Urgency** — make it feel time-bound.\n3. **Credibility** — proof, names, numbers.\n4. **Frictionless** — one field max.\n5. **Sharp follow-up** — automation that feels human.\n\n## Example\n\nFor a SaaS client we replaced 'Free demo' with '15-min growth audit — booked in under 60 seconds'. Conversion went from 1.1% to 4.7%.",
        "cover_image": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80",
        "author": "Wensly Ferdinand",
        "read_time": "7 min read",
        "published": True,
        "featured": False,
    },
]


async def seed_admin():
    # Provisioning is explicit: never create a default administrator or rotate
    # an existing password as a side effect of application startup.
    email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    password = os.environ.get("ADMIN_PASSWORD", "")

    if not email or not password:
        logger.warning(
            "[security] ADMIN_EMAIL / ADMIN_PASSWORD are not both configured; "
            "automatic admin provisioning skipped."
        )
        return

    existing = await db.users.find_one({"email": email})
    if existing is not None:
        logger.info("[security] configured admin account already exists; credentials unchanged.")
        return

    await db.users.insert_one({
        "id": str(uuid.uuid4()),
        "email": email,
        "password_hash": hash_password(password),
        "name": "ID9 Admin",
        "role": "admin",
        "created_at": utc_now_iso(),
    })
    logger.info("[security] initial admin account provisioned from environment configuration.")


async def seed_content():
    # Portfolio
    for item in PORTFOLIO_SEED:
        existing = await db.portfolio.find_one({"title": item["title"]})
        if existing is None:
            doc = {
                "id": str(uuid.uuid4()),
                "slug": slugify(item["title"]),
                **item,
                "created_at": utc_now_iso(),
            }
            await db.portfolio.insert_one(doc)
    # Blog
    for post in BLOG_SEED:
        existing = await db.blog.find_one({"title": post["title"]})
        if existing is None:
            doc = {
                "id": str(uuid.uuid4()),
                "slug": slugify(post["title"]),
                **post,
                "created_at": utc_now_iso(),
            }
            await db.blog.insert_one(doc)


# ---------- App setup ----------
app.include_router(api_router)

def get_allowed_origins() -> list[str]:
    raw_origins = os.environ.get(
        "CORS_ORIGINS",
        "https://id9-agency-website.vercel.app",
    )
    origins = [origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()]
    if not origins or "*" in origins:
        raise RuntimeError("CORS_ORIGINS must contain explicit trusted origins; wildcard CORS is disabled.")
    return origins


def should_seed_demo_content() -> bool:
    app_env = os.environ.get("APP_ENV", "production").strip().lower()
    seed_flag = os.environ.get("SEED_DEMO_CONTENT", "").strip().lower()
    return app_env != "production" and seed_flag in {"1", "true", "yes"}


app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=get_allowed_origins(),
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.get("/health/live", include_in_schema=False)
async def health_live():
    """Process liveness; does not depend on external services."""
    return {"status": "ok"}


@app.get("/health/ready", include_in_schema=False)
async def health_ready():
    """Readiness probe; returns 503 when the required database is unavailable."""
    try:
        await db.command("ping")
    except Exception:
        logger.warning("[health] readiness check failed: database ping unavailable")
        raise HTTPException(status_code=503, detail="Service not ready")
    return {"status": "ready"}


@app.on_event("startup")
async def on_startup():
    # Fail fast in staging/production if MongoDB is unavailable or required indexes
    # cannot be established. No collections or existing documents are dropped.
    await db.command("ping")
    await db.users.create_index("email", unique=True)
    await db.portfolio.create_index("slug", unique=True)
    await db.blog.create_index("slug", unique=True)
    await db.rate_limits.create_index("expires_at", expireAfterSeconds=0)
    await db.auth_sessions.create_index("id", unique=True)
    await db.auth_sessions.create_index("expires_at", expireAfterSeconds=0)
    await seed_admin()
    if should_seed_demo_content():
        await seed_content()
        logger.warning("[startup] demo content seed explicitly enabled outside production.")
    else:
        logger.info("[startup] demo content seeding skipped; existing records are preserved.")
    logger.info("ID9 backend ready.")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()