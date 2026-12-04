from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import get_settings
from app.core.security import encrypt_token, verify_api_key
from app.database.session import get_db
from app.integrations import google_gsc
from app.models.google_connection import GoogleConnection

router = APIRouter(prefix="/google", tags=["Google Search Console"])
settings = get_settings()


@router.get("/auth-url")
async def get_google_auth_url():
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=400,
            detail="GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured on the backend.",
        )
    return {"url": google_gsc.build_auth_url()}


@router.get("/callback")
async def google_oauth_callback(
    code: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    tokens = await google_gsc.exchange_code_for_tokens(code)
    access_token = tokens["access_token"]
    refresh_token = tokens.get("refresh_token", "")
    expires_in = int(tokens.get("expires_in", 3600))
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)

    email = await google_gsc.fetch_user_email(access_token)
    properties = await google_gsc.fetch_gsc_properties(access_token)

    conn = (
        await db.execute(
            select(GoogleConnection).where(GoogleConnection.account_email == email)
        )
    ).scalar_one_or_none()

    if conn:
        conn.encrypted_access_token = encrypt_token(access_token)
        if refresh_token:
            conn.encrypted_refresh_token = encrypt_token(refresh_token)
        conn.token_expires_at = expires_at
        conn.properties = properties
    else:
        conn = GoogleConnection(
            account_email=email,
            encrypted_access_token=encrypt_token(access_token),
            encrypted_refresh_token=encrypt_token(refresh_token),
            token_expires_at=expires_at,
            scopes=" ".join(google_gsc.SCOPES),
            properties=properties,
        )
        db.add(conn)

    await db.commit()
    return RedirectResponse(url=f"{settings.FRONTEND_URL}/integrations?gsc=connected")


@router.get("/status")
async def get_google_status(db: AsyncSession = Depends(get_db)):
    conn = await google_gsc.get_active_connection(db)
    if not conn:
        return {"connected": False, "account_email": None, "properties": []}
    return {
        "connected": True,
        "account_email": conn.account_email,
        "properties": conn.properties or [],
    }


@router.get("/properties")
async def list_google_properties(db: AsyncSession = Depends(get_db)):
    conn = await google_gsc.get_active_connection(db)
    if not conn:
        raise HTTPException(status_code=404, detail="No Google account connected")
    token = await google_gsc.get_valid_access_token(db, conn)
    props = await google_gsc.fetch_gsc_properties(token)
    conn.properties = props
    await db.commit()
    return {"properties": props}


@router.delete("/disconnect")
async def disconnect_google(
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    conn = await google_gsc.get_active_connection(db)
    if conn:
        await db.delete(conn)
        await db.commit()
    return {"connected": False}
