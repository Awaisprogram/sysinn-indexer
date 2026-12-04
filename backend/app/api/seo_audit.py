from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.page import Page
from app.schemas.scan import AuditRowOut

router = APIRouter(prefix="/seo-audit", tags=["SEO Audit"])


@router.get("", response_model=List[AuditRowOut])
async def get_seo_audit(
    website_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    pages = (
        await db.execute(select(Page).where(Page.website_id == website_id))
    ).scalars().all()

    checks = [
        ("HTTP status codes", "Critical", "Restore removed pages or 301-redirect them. Fix 5xx errors.", lambda p: p.http_status >= 400),
        ("Robots.txt restrictions", "Critical", "Remove Disallow rules that block important pages.", lambda p: p.issue == "robots"),
        ("Noindex tags", "Warning", "Remove noindex meta/X-Robots-Tag if the page should be indexed.", lambda p: p.issue == "noindex"),
        ("Canonical URLs", "Warning", "Point canonical tags to the preferred URL.", lambda p: p.issue == "canonical"),
        ("Missing title tags", "Passed", "Keep a unique, descriptive title on every page.", lambda p: p.last_crawled_at is not None and not p.title),
        ("Missing meta descriptions", "Warning", "Write a unique meta description for each important page.", lambda p: p.last_crawled_at is not None and not p.meta_description),
        ("Duplicate URLs", "Warning", "Consolidate parameter and trailing-slash variants.", lambda p: False),
        ("Broken links", "Critical", "Update or remove internal links pointing to missing pages.", lambda p: p.broken_links_count > 0),
        ("Sitemap coverage", "Passed", "Keep only canonical, indexable URLs in the sitemap.", lambda p: not p.in_sitemap),
        ("Redirect issues", "Critical", "Remove redirect loops/chains and link directly to final URLs.", lambda p: bool(p.redirect_url)),
    ]

    rows: List[AuditRowOut] = []
    for idx, (name, sev, fix, pred) in enumerate(checks):
        hits = [p.url for p in pages if pred(p)]
        severity = "Not scanned" if not pages else (sev if hits else "Passed")
        rows.append(
            AuditRowOut(
                i=idx,
                name=name,
                sev=sev,
                severity=severity,
                fix=fix,
                hit_count=len(hits),
                hit_urls=hits[:25],
            )
        )
    return rows
