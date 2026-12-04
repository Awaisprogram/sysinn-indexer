from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base, TimestampMixin


class GoogleConnection(Base, TimestampMixin):
    __tablename__ = "google_connections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    account_email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    encrypted_access_token: Mapped[str] = mapped_column(Text, nullable=False)
    encrypted_refresh_token: Mapped[str] = mapped_column(Text, default="", nullable=False)
    token_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    scopes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    properties: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)

    websites: Mapped[List["Website"]] = relationship(back_populates="google_connection")
