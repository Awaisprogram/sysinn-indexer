import re
from typing import Dict, List, Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.page import Page
from app.models.website import Website
from app.schemas.website import WebsiteCreate, WebsiteOut, WebsiteUpdate

STATUS_KEYS = ("indexed", "notIndexed", "crawled", "discovered", "error", "unknown")


def slugify_id(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug[:32] or "site"


async def get_status_counts(db: AsyncSession, website_id: str) -> Dict[str, int]:
    counts = {k: 0 for k in STATUS_KEYS}
    stmt = (
        select(Page.indexing_status, func.count(Page.id))
        .where(Page.website_id == website_id)
        .group_by(Page.indexing_status)
    )
    rows = (await db.execute(stmt)).all()
    for status_key, cnt in rows:
        if status_key in counts:
            counts[status_key] = cnt
        else:
            counts["unknown"] += cnt
    return counts


async def to_website_out(db: AsyncSession, site: Website) -> WebsiteOut:
    counts = await get_status_counts(db, site.id)
    return WebsiteOut(
        id=site.id,
        name=site.name,
        domain=site.domain,
        platform=site.platform,
        counts=counts,
        lastScan=site.last_scan_at,
        connected=site.connected,
        property=site.gsc_property,
        sitemap_url=site.sitemap_url,
        wp=site.wp_enabled,
        wpUrl=site.wp_url,
    )


async def list_websites(db: AsyncSession) -> List[WebsiteOut]:
    res = await db.execute(select(Website).order_by(Website.created_at.asc()))
    sites = res.scalars().all()
    return [await to_website_out(db, s) for s in sites]


async def get_website(db: AsyncSession, website_id: str) -> Optional[Website]:
    res = await db.execute(select(Website).where(Website.id == website_id))
    return res.scalar_one_or_none()


async def create_website(db: AsyncSession, payload: WebsiteCreate) -> WebsiteOut:
    site_id = payload.id or slugify_id(payload.name)
    existing = await get_website(db, site_id)
    if existing:
        site_id = f"{site_id[:24]}-{abs(hash(payload.domain)) % 10000}"

    site = Website(
        id=site_id,
        name=payload.name,
        domain=payload.domain.lower().strip(),
        platform=payload.platform,
        sitemap_url=payload.sitemap_url,
        gsc_property=payload.gsc_property,
        connected=bool(payload.gsc_property),
        wp_enabled=payload.wp_enabled,
        wp_url=payload.wp_url,
    )
    db.add(site)
    await db.commit()
    await db.refresh(site)
    return await to_website_out(db, site)


async def update_website(
    db: AsyncSession, site: Website, payload: WebsiteUpdate
) -> WebsiteOut:
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(site, field, value)
    if "gsc_property" in data and data["gsc_property"] is not None:
        site.connected = bool(data["gsc_property"])
    await db.commit()
    await db.refresh(site)
    return await to_website_out(db, site)


async def delete_website(db: AsyncSession, site: Website) -> None:
    await db.delete(site)
    await db.commit()
