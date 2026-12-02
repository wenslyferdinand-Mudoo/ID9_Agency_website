"""Real MongoDB/Motor + FastAPI integration coverage for refresh-token rotation.

This suite is deliberately restricted to a local disposable MongoDB service.
It never connects to Atlas, Render, or production.
"""
import asyncio
import os
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "id9_auth_refresh_integration")
os.environ.setdefault("JWT_SECRET", "local-mongodb-integration-test-secret-32-bytes-min")
os.environ.setdefault("APP_ENV", "development")

import httpx
import jwt
import pytest
from motor.motor_asyncio import AsyncIOMotorClient

import server


MONGO_TEST_URI = os.environ.get(
    "ID9_MONGO_TEST_URI", "mongodb://127.0.0.1:27017"
).strip()
MONGO_TEST_HOST = urlsplit(MONGO_TEST_URI).hostname
if MONGO_TEST_HOST not in {"localhost", "127.0.0.1", "::1"}:
    raise RuntimeError(
        "Refusing auth-refresh integration tests: ID9_MONGO_TEST_URI must point "
        "to a local disposable MongoDB instance."
    )

TEST_DB_NAME = "id9_auth_refresh_integration"
TRUSTED_ORIGIN = "https://id9-agency-website.vercel.app"


def test_refresh_route_rotates_session_against_real_mongodb_motor(monkeypatch):
    """Exercise BSON datetime decoding, HTTP refresh rotation, and absolute expiry."""

    monkeypatch.setenv(
        "JWT_SECRET", "local-mongodb-integration-test-secret-32-bytes-min"
    )
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("CORS_ORIGINS", TRUSTED_ORIGIN)

    async def run():
        mongo_client = AsyncIOMotorClient(
            MONGO_TEST_URI, serverSelectionTimeoutMS=5000
        )
        database = mongo_client[TEST_DB_NAME]
        suffix = uuid.uuid4().hex
        user_id = f"auth-refresh-user-{suffix}"
        session_id = f"auth-refresh-session-{suffix}"
        expired_session_id = f"auth-refresh-expired-session-{suffix}"

        try:
            await database.command("ping")
            monkeypatch.setattr(server, "db", database)

            user = {
                "id": user_id,
                "email": f"{suffix}@example.test",
                "name": "MongoDB Integration Test",
                "role": "admin",
            }
            await database.users.insert_one(user)

            now = datetime.now(timezone.utc)
            absolute_expiry = now + timedelta(days=20)
            initial_session_expiry = now + timedelta(days=2)
            _, refresh_token, refresh_hash, token_expiry = (
                server._issue_session_tokens(user, session_id, absolute_expiry)
            )
            assert token_expiry <= absolute_expiry

            old_payload = jwt.decode(
                refresh_token,
                server._jwt_secret(),
                algorithms=[server.JWT_ALGORITHM],
            )
            await database.auth_sessions.insert_one(
                {
                    "id": session_id,
                    "user_id": user_id,
                    "refresh_jti_hash": refresh_hash,
                    "revoked": False,
                    "created_at": now,
                    "last_used_at": now,
                    "expires_at": initial_session_expiry,
                    "absolute_expires_at": absolute_expiry,
                }
            )

            # Default Motor/PyMongo codec options return BSON datetimes as naive UTC.
            stored_before = await database.auth_sessions.find_one({"id": session_id})
            assert stored_before is not None
            assert stored_before["absolute_expires_at"].tzinfo is None
            assert stored_before["expires_at"].tzinfo is None

            transport = httpx.ASGITransport(app=server.app)
            async with httpx.AsyncClient(
                transport=transport, base_url="http://testserver"
            ) as http:
                response = await http.post(
                    "/api/auth/refresh",
                    headers={"Origin": TRUSTED_ORIGIN},
                    cookies={server.AUTH_COOKIE_NAME: refresh_token},
                )

                assert response.status_code == 200, response.text
                assert response.json()["access_token"]
                rotated_refresh = response.cookies.get(server.AUTH_COOKIE_NAME)
                assert rotated_refresh
                assert rotated_refresh != refresh_token

                new_payload = jwt.decode(
                    rotated_refresh,
                    server._jwt_secret(),
                    algorithms=[server.JWT_ALGORITHM],
                )
                assert new_payload["type"] == "refresh"
                assert new_payload["sid"] == session_id
                assert new_payload["jti"] != old_payload["jti"]

            stored_after = await database.auth_sessions.find_one({"id": session_id})
            assert stored_after is not None
            assert stored_after["refresh_jti_hash"] == server._token_hash(
                new_payload["jti"]
            )
            assert stored_after["expires_at"].replace(
                tzinfo=timezone.utc
            ) > initial_session_expiry
            assert stored_after["expires_at"].replace(
                tzinfo=timezone.utc
            ) <= absolute_expiry
            assert stored_after["absolute_expires_at"] == (
                stored_before["absolute_expires_at"]
            )

            # A still-valid JWT must not renew a session whose absolute DB expiry passed.
            expired_jti = f"expired-{suffix}"
            expired_token = jwt.encode(
                {
                    "sub": user_id,
                    "email": user["email"],
                    "sid": expired_session_id,
                    "jti": expired_jti,
                    "type": "refresh",
                    "iat": now,
                    "exp": now + timedelta(hours=1),
                },
                server._jwt_secret(),
                algorithm=server.JWT_ALGORITHM,
            )
            await database.auth_sessions.insert_one(
                {
                    "id": expired_session_id,
                    "user_id": user_id,
                    "refresh_jti_hash": server._token_hash(expired_jti),
                    "revoked": False,
                    "created_at": now - timedelta(days=30),
                    "last_used_at": now - timedelta(days=30),
                    "expires_at": now + timedelta(days=1),
                    "absolute_expires_at": now - timedelta(days=1),
                }
            )

            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=server.app),
                base_url="http://testserver",
            ) as http:
                expired_response = await http.post(
                    "/api/auth/refresh",
                    headers={"Origin": TRUSTED_ORIGIN},
                    cookies={server.AUTH_COOKIE_NAME: expired_token},
                )

            assert expired_response.status_code == 401
            expired_record = await database.auth_sessions.find_one(
                {"id": expired_session_id}
            )
            assert expired_record is not None
            assert expired_record["refresh_jti_hash"] == server._token_hash(
                expired_jti
            )
            assert expired_record["revoked"] is False
        finally:
            await database.auth_sessions.delete_many(
                {"id": {"$in": [session_id, expired_session_id]}}
            )
            await database.users.delete_one({"id": user_id})
            mongo_client.close()

    asyncio.run(run())
