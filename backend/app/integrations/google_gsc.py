from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlencode
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import get_settings
from app.core.security import decrypt_token, encrypt_token
from app.models.google_connection import GoogleConnection

settings = get_settings()

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"
GSC_SITES_URL = "https://www.googleapis.com/webmasters/v3/sites"
GSC_INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"

SCOPES = [
    "https://www.googleapis.com/auth/webmasters.readonly",
    "https://www.googleapis.com/auth/userinfo.email",
]


def build_auth_url(state: str = "indexpilot") -> str:
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


async def exchange_code_for_tokens(code: str) -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        resp.raise_for_status()
        return resp.json()


async def refresh_access_token(
    db: AsyncSession, conn: GoogleConnection
) -> str:
    refresh_token = decrypt_token(conn.encrypted_refresh_token)
    if not refresh_token:
        raise ValueError("No refresh token available. Please reconnect Google.")

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
        )
        resp.raise_for_status()
        data = resp.json()

    access_token = data["access_token"]
    expires_in = int(data.get("expires_in", 3600))
    conn.encrypted_access_token = encrypt_token(access_token)
    conn.token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)
    await db.commit()
    return access_token


async def get_valid_access_token(
    db: AsyncSession, conn: GoogleConnection
) -> str:
    now = datetime.now(timezone.utc)
    if conn.token_expires_at and conn.token_expires_at > now + timedelta(minutes=2):
        token = decrypt_token(conn.encrypted_access_token)
        if token:
            return token
    return await refresh_access_token(db, conn)


async def fetch_user_email(access_token: str) -> str:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        resp.raise_for_status()
        return resp.json().get("email", "unknown@google.com")


async def fetch_gsc_properties(access_token: str) -> List[Dict[str, Any]]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            GSC_SITES_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        resp.raise_for_status()
        return resp.json().get("siteEntry", [])


async def inspect_url_in_gsc(
    access_token: str, inspection_url: str, site_url: str
) -> Tuple[str, Dict[str, Any]]:
    """
    Calls Google URL Inspection API.
    Returns (normalized_status, raw_inspection_result).
    """
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            GSC_INSPECT_URL,
            headers={"Authorization": f"Bearer {access_token}"},
            json={"inspectionUrl": inspection_url, "siteUrl": site_url},
        )
        resp.raise_for_status()
        data = resp.json()

    result = data.get("inspectionResult", {})
    index_status = result.get("indexStatusResult", {})
    verdict = index_status.get("verdict", "VERDICT_UNSPECIFIED")
    coverage = (index_status.get("coverageState") or "").lower()

    if verdict == "PASS":
        normalized = "indexed"
    elif "crawled" in coverage:
        normalized = "crawled"
    elif "discovered" in coverage:
        normalized = "discovered"
    elif verdict in ("FAIL", "NEUTRAL"):
        normalized = "notIndexed"
    else:
        normalized = "unknown"

    return normalized, result


async def get_active_connection(db: AsyncSession) -> Optional[GoogleConnection]:
    res = await db.execute(
        select(GoogleConnection).order_by(GoogleConnection.updated_at.desc()).limit(1)
    )
    return res.scalar_one_or_none()
