import base64
import hashlib
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken
from fastapi import Header, HTTPException, status
from app.core.config import get_settings


def _get_fernet() -> Fernet:
    settings = get_settings()
    key = settings.TOKEN_ENCRYPTION_KEY
    if key and key != "change-me-fernet-key":
        return Fernet(key.encode())
    # Derive a deterministic Fernet key from SECRET_KEY in dev if TOKEN_ENCRYPTION_KEY is unset
    digest = hashlib.sha256(settings.SECRET_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_token(plain_text: str) -> str:
    if not plain_text:
        return ""
    return _get_fernet().encrypt(plain_text.encode()).decode()


def decrypt_token(cipher_text: str) -> str:
    if not cipher_text:
        return ""
    try:
        return _get_fernet().decrypt(cipher_text.encode()).decode()
    except InvalidToken:
        return ""


async def verify_api_key(x_api_key: Optional[str] = Header(default=None)) -> None:
    """Optional API key guard for sensitive endpoints when API_AUTH_KEY is configured."""
    settings = get_settings()
    if settings.API_AUTH_KEY and x_api_key != settings.API_AUTH_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )
