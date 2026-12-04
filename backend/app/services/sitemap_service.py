from datetime import datetime, timezone
from typing import Dict, List, Optional, Set, Tuple
from urllib.parse import urlparse
import xml.etree.ElementTree as ET
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import get_settings
from app.models.page import Page
from app.models.settings import ActivityLog
from app.models.sitemap import Sitemap
from app.schemas.sitemap import SitemapFetchResult, SitemapOut

settings = get_settings()


def _parse_lastmod(raw: Optional[str]) -> Optional[datetime]:
    if not raw:
        return None
    try:
        cleaned = raw.strip().replace("Z", "+00:00")
        return datetime.fromisoformat(cleaned)
    except ValueError:
        return None


def _strip_ns(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


async def _fetch_xml(client: httpx.AsyncClient, url: str) -> ET.Element:
    resp = await client.get(url, follow_redirects=True)
    resp.raise_for_status()
    return ET.fromstring(resp.content)


async def _collect_sitemap_urls(
    client: httpx.AsyncClient,
    sitemap_url: str,
    visited: Set[str],
    depth: int = 0,
) -> Tuple[List[Tuple[str, Optional[datetime]]], List[str], bool]:
    """Recursively parse sitemap or sitemapindex. Returns (urls, nested_sitemaps, is_index)."""
    if sitemap_url in visited or depth > 3:
        return [], [], False
    visited.add(sitemap_url)

    root = await _fetch_xml(client, sitemap_url)
    root_name = _strip_ns(root.tag).lower()

    discovered: List[Tuple[str, Optional[datetime]]] = []
    nested: List[str] = []

    if root_name == "sitemapindex":
        for child in root:
            if _strip_ns(child.tag).lower() == "sitemap":
                loc = None
                for sub in child:
                    if _strip_ns(sub.tag).lower() == "loc" and sub.text:
                        loc = sub.text.strip()
                if loc:
                    nested.append(loc)
                    sub_urls, sub_nested, _ = await _collect_sitemap_urls(
                        client, loc, visited, depth + 1
                    )
                    discovered.extend(sub_urls)
                    nested.extend(sub_nested)
        return discovered, nested, True

    if root_name == "urlset":
        for child in root:
            if _strip_ns(child.tag).lower() == "url":
                loc = None
                lastmod = None
                for sub in child:
                    name = _strip_ns(sub.tag).lower()
                    if name == "loc" and sub.text:
                        loc = sub.text.strip()
                    elif name == "lastmod" and sub.text:
                        lastmod = _parse_lastmod(sub.text)
                if loc:
                    discovered.append((loc, lastmod))
        return discovered, nested, False

    return [], [], False


def to_sitemap_out(s: Sitemap) -> SitemapOut:
    return SitemapOut(
        id=s.id,
        site=s.website_id,
        url=s.sitemap_url,
        type=s.sitemap_type,
        count=s.discovered_urls,
        submitted=s.last_fetched_at,
        status=s.status,
        error_message=s.error_message,
    )


async def fetch_and_process_sitemap(
    db: AsyncSession, sitemap: Sitemap
) -> SitemapFetchResult:
    now = datetime.now(timezone.utc)
    visited: Set[str] = set()
    headers = {"User-Agent": settings.USER_AGENT}

    try:
        async with httpx.AsyncClient(
            timeout=settings.CRAWL_TIMEOUT_SECONDS, headers=headers
        ) as client:
            urls, nested, is_index = await _collect_sitemap_urls(
                client, sitemap.sitemap_url, visited
            )

        if is_index and sitemap.sitemap_type == "XML":
            sitemap.sitemap_type = "Sitemap index"

        # Deduplicate URLs in memory
        unique_urls: Dict[str, Optional[datetime]] = {}
        for u, lm in urls:
            if u not in unique_urls:
                unique_urls[u] = lm

        existing_res = await db.execute(
            select(Page.url).where(Page.website_id == sitemap.website_id)
        )
        existing_urls = set(existing_res.scalars().all())

        new_pages: List[Page] = []
        for url, lastmod in unique_urls.items():
            if url in existing_urls:
                continue
            parsed = urlparse(url)
            path = parsed.path or "/"
            if parsed.query:
                path = f"{path}?{parsed.query}"
            new_pages.append(
                Page(
                    website_id=sitemap.website_id,
                    url=url,
                    path=path,
                    page_type="Page",
                    priority="Medium",
                    indexing_status="discovered",
                    in_sitemap=True,
                    sitemap_lastmod=lastmod,
                )
            )

        if new_pages:
            db.add_all(new_pages)

        sitemap.discovered_urls = len(unique_urls)
        sitemap.last_fetched_at = now
        sitemap.status = "Success"
        sitemap.error_message = None

        db.add(
            ActivityLog(
                website_id=sitemap.website_id,
                icon="file-check",
                color="green",
                text=f"Sitemap fetched: {len(unique_urls)} URLs ({len(new_pages)} new)",
            )
        )
        await db.commit()
        await db.refresh(sitemap)

        return SitemapFetchResult(
            sitemap=to_sitemap_out(sitemap),
            discovered_urls=len(unique_urls),
            new_urls_saved=len(new_pages),
            nested_sitemaps=nested,
        )
    except Exception as exc:
        sitemap.last_fetched_at = now
        sitemap.status = "Error"
        sitemap.error_message = str(exc)[:1000]
        await db.commit()
        await db.refresh(sitemap)
        return SitemapFetchResult(
            sitemap=to_sitemap_out(sitemap),
            discovered_urls=0,
            new_urls_saved=0,
            nested_sitemaps=[],
        )
