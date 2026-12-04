from datetime import datetime
from typing import List, Optional
from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base, TimestampMixin


class Website(Base, TimestampMixin):
    __tablename__ = "websites"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    domain: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    sitemap_url: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    platform: Mapped[str] = mapped_column(String(64), default="Custom", nullable=False)
    gsc_property: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    connected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    wp_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    wp_url: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    last_scan_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    google_connection_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("google_connections.id", ondelete="SET NULL"), nullable=True
    )

    pages: Mapped[List["Page"]] = relationship(
        back_populates="website", cascade="all, delete-orphan"
    )
    sitemaps: Mapped[List["Sitemap"]] = relationship(
        back_populates="website", cascade="all, delete-orphan"
    )
    scans: Mapped[List["Scan"]] = relationship(
        back_populates="website", cascade="all, delete-orphan"
    )
    google_connection: Mapped[Optional["GoogleConnection"]] = relationship(
        back_populates="websites"
    )

    __table_args__ = (Index("ix_websites_domain_platform", "domain", "platform"),)
