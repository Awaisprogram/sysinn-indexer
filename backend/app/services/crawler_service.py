import asyncio
from datetime import datetime, timezone
from typing import Optional
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
import httpx
from app.core.config import get_settings
from app.models.page import Page

settings = get_settings()


async def crawl_page(client: httpx.AsyncClient, page: Page) -> bool:
    """
    Crawls a single Page URL and updates its technical SEO fields in-place.
    Returns True if an issue was detected, False otherwise.
    """
    now = datetime.now(timezone.utc)
    last_exc: Optional[Exception] = None

    for attempt in range(settings.CRAWL_MAX_RETRIES + 1):
        try:
            resp = await client.get(page.url, follow_redirects=True)
            page.http_status = resp.status_code
            page.x_robots_tag = resp.headers.get("X-Robots-Tag")
            page.redirect_url = str(resp.url) if str(resp.url) != page.url else None
            page.last_crawled_at = now

            content_type = resp.headers.get("content-type", "")
            if "text/html" in content_type and resp.text:
                soup = BeautifulSoup(resp.text, "lxml")
                title_tag = soup.find("title")
                page.title = title_tag.get_text(strip=True)[:512] if title_tag else None

                desc_tag = soup.find("meta", attrs={"name": lambda v: v and v.lower() == "description"})
                page.meta_description = (
                    desc_tag.get("content", "").strip() if desc_tag else None
                )

                canon_tag = soup.find("link", attrs={"rel": lambda v: v and "canonical" in v})
                page.canonical_url = (
                    canon_tag.get("href", "").strip()[:2048] if canon_tag else None
                )

                robots_tag = soup.find("meta", attrs={"name": lambda v: v and v.lower() == "robots"})
                page.robots_meta = (
                    robots_tag.get("content", "").strip()[:255] if robots_tag else None
                )

                # Sample up to 5 internal links to detect broken links
                broken = 0
                base_host = urlparse(page.url).netloc
                checked_links = 0
                for a in soup.find_all("a", href=True):
                    if checked_links >= 5:
                        break
                    href = urljoin(page.url, a["href"])
                    if urlparse(href).netloc == base_host and href.startswith("http"):
                        checked_links += 1
                        try:
                            head_resp = await client.head(href, follow_redirects=True)
                            if head_resp.status_code >= 400:
                                broken += 1
                        except Exception:
                            broken += 1
                page.broken_links_count = broken

            # Determine technical issue & robots status
            robots_combined = f"{page.robots_meta or ''} {page.x_robots_tag or ''}".lower()
            if "noindex" in robots_combined:
                page.robots_status = "noindex"
                page.issue = "noindex"
            elif page.http_status >= 500:
                page.robots_status = "error"
                page.issue = "500"
            elif page.http_status == 404:
                page.robots_status = "error"
                page.issue = "404"
            elif page.redirect_url:
                page.robots_status = "redirect"
                page.issue = "redirect"
            elif page.canonical_url and page.canonical_url != page.url:
                page.robots_status = "canonical"
                page.issue = "canonical"
            else:
                page.robots_status = "indexable"
                page.issue = ""

            if page.indexing_status == "unknown" or page.indexing_status == "discovered":
                page.indexing_status = "error" if page.http_status >= 400 else "crawled"

            return bool(page.issue) or page.broken_links_count > 0
        except Exception as exc:
            last_exc = exc
            if attempt < settings.CRAWL_MAX_RETRIES:
                await asyncio.sleep(0.5 * (attempt + 1))

    page.http_status = 0
    page.issue = "500"
    page.robots_status = "error"
    page.indexing_status = "error"
    page.last_crawled_at = now
    _ = last_exc
    return True
