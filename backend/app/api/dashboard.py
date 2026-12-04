from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.scan import Scan
from app.models.settings import ActivityLog, WorkspaceSetting
from app.models.sitemap import Sitemap
from app.services.sitemap_service import to_sitemap_out
from app.services.website_service import list_websites

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


class SettingsUpdate(BaseModel):
    workspace: str | None = None
    timezone: str | None = None
    language: str | None = None
    pageSize: str | None = None
    defaultPriority: str | None = None
    frequency: str | None = None
    scanTime: str | None = None
    emailErrors: bool | None = None
    emailWeekly: bool | None = None
    inApp: bool | None = None
    name: str | None = None
    email: str | None = None


@router.get("")
async def get_dashboard(db: AsyncSession = Depends(get_db)):
    sites = await list_websites(db)
    sitemaps = (
        await db.execute(select(Sitemap).order_by(Sitemap.id.desc()))
    ).scalars().all()
    scans = (
        await db.execute(select(Scan).order_by(Scan.started_at.desc()).limit(30))
    ).scalars().all()
    activities = (
        await db.execute(
            select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(30)
        )
    ).scalars().all()
    ws = (
        await db.execute(select(WorkspaceSetting).where(WorkspaceSetting.id == 1))
    ).scalar_one_or_none()

    settings_dict = {
        "workspace": ws.workspace if ws else "IndexPilot Team",
        "timezone": ws.timezone if ws else "Europe/Oslo",
        "language": ws.language if ws else "English",
        "pageSize": ws.page_size if ws else "10",
        "defaultPriority": ws.default_priority if ws else "Medium",
        "frequency": ws.frequency if ws else "Daily",
        "scanTime": ws.scan_time if ws else "02:00",
        "emailErrors": ws.email_errors if ws else True,
        "emailWeekly": ws.email_weekly if ws else True,
        "inApp": ws.in_app if ws else True,
        "name": ws.name if ws else "Demo User",
        "email": ws.email if ws else "demo@example.com",
    }

    return {
        "sites": [s.model_dump() for s in sites],
        "sitemaps": [to_sitemap_out(m).model_dump() for m in sitemaps],
        "scans": [
            {
                "id": sc.id,
                "site": sc.website_id,
                "type": sc.scan_type,
                "total": sc.total_urls,
                "processed": sc.processed_urls,
                "issues": sc.issues_found,
                "progress": sc.progress,
                "started": sc.started_at,
                "status": sc.status,
            }
            for sc in scans
        ],
        "activity": [
            {
                "site": a.website_id,
                "icon": a.icon,
                "color": a.color,
                "text": a.text,
                "at": a.created_at,
            }
            for a in activities
        ],
        "settings": settings_dict,
    }


@router.put("/settings")
async def update_settings(
    payload: SettingsUpdate, db: AsyncSession = Depends(get_db)
):
    ws = (
        await db.execute(select(WorkspaceSetting).where(WorkspaceSetting.id == 1))
    ).scalar_one_or_none()
    if not ws:
        ws = WorkspaceSetting(id=1)
        db.add(ws)

    mapping = {
        "workspace": "workspace",
        "timezone": "timezone",
        "language": "language",
        "pageSize": "page_size",
        "defaultPriority": "default_priority",
        "frequency": "frequency",
        "scanTime": "scan_time",
        "emailErrors": "email_errors",
        "emailWeekly": "email_weekly",
        "inApp": "in_app",
        "name": "name",
        "email": "email",
    }
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(ws, mapping[k], v)
    await db.commit()
    return {"status": "ok"}
