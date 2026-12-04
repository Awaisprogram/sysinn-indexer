from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base, TimestampMixin


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    website_id: Mapped[str] = mapped_column(
        ForeignKey("websites.id", ondelete="CASCADE"), nullable=False, index=True
    )
    icon: Mapped[str] = mapped_column(String(64), default="info", nullable=False)
    color: Mapped[str] = mapped_column(String(16), default="blue", nullable=False)
    text: Mapped[str] = mapped_column(String(512), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )


class WorkspaceSetting(Base, TimestampMixin):
    __tablename__ = "workspace_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    workspace: Mapped[str] = mapped_column(String(255), default="IndexPilot Team", nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="Europe/Oslo", nullable=False)
    language: Mapped[str] = mapped_column(String(32), default="English", nullable=False)
    page_size: Mapped[str] = mapped_column(String(16), default="10", nullable=False)
    default_priority: Mapped[str] = mapped_column(String(16), default="Medium", nullable=False)
    frequency: Mapped[str] = mapped_column(String(32), default="Daily", nullable=False)
    scan_time: Mapped[str] = mapped_column(String(16), default="02:00", nullable=False)
    email_errors: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    email_weekly: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    in_app: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), default="Demo User", nullable=False)
    email: Mapped[str] = mapped_column(String(255), default="demo@example.com", nullable=False)
