import asyncio
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security import verify_api_key
from app.database.session import get_db
from app.integrations import google_gsc
from app.models.indexing_log import IndexingLog
from app.models.page import Page
from app.models.settings import ActivityLog
from app.models.website import Website

router = APIRouter(prefix="/indexing", tags=["Indexing"])


class InspectRequest(BaseModel):
    website_id: str
    urls: List[str] = Field(..., min_length=1, max_length=25)


@router.post("/inspect")
async def inspect_urls(
    payload: InspectRequest,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """
    Inspects URLs using Google Search Console URL Inspection API.
    Note: Google does not provide a general Request Indexing endpoint.
    """
    site = (
        await db.execute(select(Website).where(Website.id == payload.website_id))
    ).scalar_one_or_none()
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")
    if not site.gsc_property:
        raise HTTPException(
            status_code=400,
            detail="Website is not associated with a Google Search Console property.",
        )

    conn = await google_gsc.get_active_connection(db)
    if not conn:
        raise HTTPException(
            status_code=400,
            detail="Google Search Console is not connected. Connect in Integrations first.",
        )

    access_token = await google_gsc.get_valid_access_token(db, conn)
    results = []
    now = datetime.now(timezone.utc)

    for url in payload.urls:
        page = (
            await db.execute(
                select(Page).where(
                    Page.website_id == site.id,
                    Page.url == url,
                )
            )
        ).scalar_one_or_none()

        try:
            new_status, details = await google_gsc.inspect_url_in_gsc(
                access_token, url, site.gsc_property
            )
            if page:
                prev = page.indexing_status
                page.indexing_status = new_status
                page.last_checked_at = now
                db.add(
                    IndexingLog(
                        page_id=page.id,
                        previous_status=prev,
                        current_status=new_status,
                        source="gsc_inspection",
                        inspection_details=details,
                        checked_at=now,
                    )
                )
            results.append({"url": url, "status": new_status, "error": None})
        except Exception as exc:
            results.append({"url": url, "status": "unavailable", "error": str(exc)})

        # Respect Google URL Inspection API rate limits
        await asyncio.sleep(0.25)

    db.add(
        ActivityLog(
            website_id=site.id,
            icon="search-check",
            color="blue",
            text=f"{len(payload.urls)} URL(s) inspected via Google Search Console",
        )
    )
    await db.commit()
    return {"results": results}


@router.get("/logs")
async def list_indexing_logs(
    website_id: str = Query(...),
    limit: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(IndexingLog, Page.url, Page.path)
        .join(Page, IndexingLog.page_id == Page.id)
        .where(Page.website_id == website_id)
        .order_by(IndexingLog.checked_at.desc())
        .limit(limit)
    )
    rows = (await db.execute(stmt)).all()
    return [
        {
            "id": log.id,
            "page_id": log.page_id,
            "url": url,
            "path": path,
            "previous_status": log.previous_status,
            "current_status": log.current_status,
            "source": log.source,
            "checked_at": log.checked_at,
        }
        for log, url, path in rows
    ]
