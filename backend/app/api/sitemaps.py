from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security import verify_api_key
from app.database.session import get_db
from app.models.sitemap import Sitemap
from app.models.website import Website
from app.schemas.sitemap import SitemapCreate, SitemapFetchResult, SitemapOut
from app.services.sitemap_service import fetch_and_process_sitemap, to_sitemap_out

router = APIRouter(prefix="/sitemaps", tags=["Sitemaps"])


@router.get("", response_model=List[SitemapOut])
async def list_sitemaps(
    website_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Sitemap).order_by(Sitemap.id.desc())
    if website_id:
        stmt = stmt.where(Sitemap.website_id == website_id)
    rows = (await db.execute(stmt)).scalars().all()
    return [to_sitemap_out(s) for s in rows]


@router.post("", response_model=SitemapFetchResult, status_code=status.HTTP_201_CREATED)
async def add_and_fetch_sitemap(
    payload: SitemapCreate,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    site = (
        await db.execute(select(Website).where(Website.id == payload.website_id))
    ).scalar_one_or_none()
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")

    existing = (
        await db.execute(
            select(Sitemap).where(
                Sitemap.website_id == payload.website_id,
                Sitemap.sitemap_url == payload.url,
            )
        )
    ).scalar_one_or_none()

    if existing:
        return await fetch_and_process_sitemap(db, existing)

    sitemap = Sitemap(
        website_id=payload.website_id,
        sitemap_url=payload.url,
        sitemap_type=payload.sitemap_type,
        status="Pending",
    )
    db.add(sitemap)
    await db.commit()
    await db.refresh(sitemap)
    return await fetch_and_process_sitemap(db, sitemap)


@router.post("/{sitemap_id}/fetch", response_model=SitemapFetchResult)
async def refresh_sitemap(
    sitemap_id: int,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    sitemap = (
        await db.execute(select(Sitemap).where(Sitemap.id == sitemap_id))
    ).scalar_one_or_none()
    if not sitemap:
        raise HTTPException(status_code=404, detail="Sitemap not found")
    return await fetch_and_process_sitemap(db, sitemap)


@router.delete("/{sitemap_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sitemap(
    sitemap_id: int,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    sitemap = (
        await db.execute(select(Sitemap).where(Sitemap.id == sitemap_id))
    ).scalar_one_or_none()
    if not sitemap:
        raise HTTPException(status_code=404, detail="Sitemap not found")
    await db.delete(sitemap)
    await db.commit()
