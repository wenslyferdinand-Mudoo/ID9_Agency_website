"""Focused unit coverage for MongoDB datetime normalization and refresh expiry."""
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "id9_datetime_unit_test")
os.environ.setdefault("JWT_SECRET", "unit-test-only-secret-with-more-than-32-bytes")

import pytest
import server


@pytest.mark.parametrize(
    ("offset", "expected_hour", "expected_minute"),
    [
        (timedelta(hours=5, minutes=30), 6, 30),
        (timedelta(hours=-4), 16, 0),
    ],
)
def test_as_utc_converts_aware_datetimes_to_utc(offset, expected_hour, expected_minute):
    value = datetime(
        2026, 12, 2, 12, 0, tzinfo=timezone(offset)
    )

    result = server._as_utc(value)

    assert result == datetime(
        2026, 12, 2, expected_hour, expected_minute, tzinfo=timezone.utc
    )
    assert result.tzinfo == timezone.utc


def test_as_utc_preserves_utc_datetime():
    value = datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc)

    result = server._as_utc(value)

    assert result == value
    assert result.tzinfo == timezone.utc


def test_as_utc_interprets_naive_mongodb_datetime_as_utc():
    value = datetime(2026, 12, 2, 12, 0)

    result = server._as_utc(value)

    assert result == datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc)


def test_as_utc_returns_none():
    assert server._as_utc(None) is None


def test_issue_session_tokens_without_absolute_expiry_uses_default_lifetime():
    user = {"id": "user-1", "email": "admin@example.com"}
    before = datetime.now(timezone.utc)

    _, refresh_token, _, refresh_exp = server._issue_session_tokens(
        user, "sid-no-absolute-expiry", None
    )

    after = datetime.now(timezone.utc)
    expected_min = before + timedelta(days=server.REFRESH_TOKEN_EXPIRES_DAYS)
    expected_max = after + timedelta(days=server.REFRESH_TOKEN_EXPIRES_DAYS)

    assert expected_min <= refresh_exp <= expected_max
    assert refresh_token


def test_issue_session_tokens_never_extends_expired_absolute_expiry():
    user = {"id": "user-1", "email": "admin@example.com"}
    expired = datetime.now(timezone.utc) - timedelta(days=1)

    _, _, _, refresh_exp = server._issue_session_tokens(
        user, "sid-expired", expired
    )

    assert refresh_exp == expired
    assert refresh_exp < datetime.now(timezone.utc)


def test_issue_session_tokens_caps_refresh_expiry_to_absolute_expiry():
    user = {"id": "user-1", "email": "admin@example.com"}
    absolute_expiry = datetime.now(timezone.utc) + timedelta(days=2)

    _, _, _, refresh_exp = server._issue_session_tokens(
        user, "sid-capped", absolute_expiry
    )

    assert refresh_exp <= absolute_expiry
    assert abs((refresh_exp - absolute_expiry).total_seconds()) < 1
