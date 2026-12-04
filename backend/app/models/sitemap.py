from datetime import datetime
from typing import Optional
from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base, TimestampMixin


class Sitemap(Base, TimestampMixin):
    __tablename__ = "sitemaps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    website_id: Mapped[str] = mapped_column(
        ForeignKey("websites.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sitemap_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    sitemap_type: Mapped[str] = mapped_column(String(64), default="XML", nullable=False)
    discovered_urls: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_fetched_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(64), default="Pending", nullable=False)
    error_message: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)

    website: Mapped["Website"] = relationship(back_populates="sitemaps")

    __table_args__ = (
        UniqueConstraint("website_id", "sitemap_url", name="uq_sitemaps_website_url"),
        Index("ix_sitemaps_website_status", "website_id", "status"),
    )
