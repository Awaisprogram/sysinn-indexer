from datetime import datetime
from typing import List, Optional
from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base, TimestampMixin


class Page(Base, TimestampMixin):
    __tablename__ = "pages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    website_id: Mapped[str] = mapped_column(
        ForeignKey("websites.id", ondelete="CASCADE"), nullable=False, index=True
    )
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    path: Mapped[str] = mapped_column(String(1024), nullable=False)
    page_type: Mapped[str] = mapped_column(String(64), default="Page", nullable=False)
    priority: Mapped[str] = mapped_column(String(16), default="Medium", nullable=False)

    # Crawler / Technical SEO fields
    http_status: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    meta_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    canonical_url: Mapped[Optional[str]] = mapped_column(String(2048), nullable=True)
    robots_meta: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    x_robots_tag: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    robots_status: Mapped[str] = mapped_column(String(64), default="unknown", nullable=False)
    redirect_url: Mapped[Optional[str]] = mapped_column(String(2048), nullable=True)
    broken_links_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    in_sitemap: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    issue: Mapped[str] = mapped_column(String(128), default="", nullable=False)

    # Google Search Console / Indexing status
    indexing_status: Mapped[str] = mapped_column(String(32), default="unknown", nullable=False, index=True)
    last_crawled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_checked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sitemap_lastmod: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    website: Mapped["Website"] = relationship(back_populates="pages")
    indexing_logs: Mapped[List["IndexingLog"]] = relationship(
        back_populates="page", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("website_id", "url", name="uq_pages_website_url"),
        Index("ix_pages_website_status", "website_id", "indexing_status"),
        Index("ix_pages_website_issue", "website_id", "issue"),
    )
