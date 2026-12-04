import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.indexing_log import IndexingLog
from app.models.page import Page
from app.schemas.page import InspectionLogOut, PageOut, PaginatedPagesOut

router = APIRouter(prefix="/pages", tags=["Pages"])


def to_page_out(p: Page) -> PageOut:
    return PageOut(
        id=p.id,
        path=p.path,
        full=p.url,
        type=p.page_type,
        status=p.indexing_status,
        code=p.http_status,
        issue=p.issue,
        crawled=p.last_crawled_at,
        checked=p.last_checked_at,
        priority=p.priority,
        title=p.title,
        meta_description=p.meta_description,
        canonical_url=p.canonical_url,
        robots_meta=p.robots_meta,
        x_robots_tag=p.x_robots_tag,
        in_sitemap=p.in_sitemap,
    )


@router.get("", response_model=PaginatedPagesOut)
async def list_pages(
    website_id: str = Query(...),
    q: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    filters = [Page.website_id == website_id]
    if q:
        like = f"%{q}%"
        filters.append(or_(Page.path.ilike(like), Page.url.ilike(like), Page.issue.ilike(like)))
    if status:
        filters.append(Page.indexing_status == status)
    if page_type:
        filters.append(Page.page_type == page_type)
    if priority:
        filters.append(Page.priority == priority)

    total = (
        await db.execute(select(func.count(Page.id)).where(*filters))
    ).scalar_one()

    offset = (page - 1) * page_size
    rows = (
        await db.execute(
            select(Page)
            .where(*filters)
            .order_by(Page.id.asc())
            .offset(offset)
            .limit(page_size)
        )
    ).scalars().all()

    total_pages = max(1, math.ceil(total / page_size))
    return PaginatedPagesOut(
        items=[to_page_out(p) for p in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{page_id}/logs", response_model=List[InspectionLogOut])
async def get_page_logs(page_id: int, db: AsyncSession = Depends(get_db)):
    page = (await db.execute(select(Page).where(Page.id == page_id))).scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    logs = (
        await db.execute(
            select(IndexingLog)
            .where(IndexingLog.page_id == page_id)
            .order_by(IndexingLog.checked_at.desc())
            .limit(20)
        )
    ).scalars().all()
    return logs
