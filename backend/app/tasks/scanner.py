import asyncio
from datetime import datetime, timedelta, timezone
import httpx
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select
from app.core.config import get_settings
from app.database.session import AsyncSessionLocal
from app.models.page import Page
from app.models.scan import Scan
from app.models.settings import ActivityLog
from app.models.website import Website
from app.services.crawler_service import crawl_page

settings = get_settings()
scheduler = AsyncIOScheduler()
_running_tasks: dict[str, asyncio.Task] = {}


async def run_scan_job(scan_id: str) -> None:
    async with AsyncSessionLocal() as db:
        scan = (
            await db.execute(select(Scan).where(Scan.id == scan_id))
        ).scalar_one_or_none()
        if not scan:
            return

        site = (
            await db.execute(select(Website).where(Website.id == scan.website_id))
        ).scalar_one_or_none()
        if not site:
            scan.status = "Cancelled"
            await db.commit()
            return

        # Skip URLs crawled within the last 6 hours unless none are stale
        cutoff = datetime.now(timezone.utc) - timedelta(hours=6)
        pages = (
            await db.execute(
                select(Page)
                .where(Page.website_id == site.id)
                .order_by(Page.last_crawled_at.asc().nullsfirst())
            )
        ).scalars().all()

        stale_pages = [p for p in pages if not p.last_crawled_at or p.last_crawled_at < cutoff]
        target_pages = stale_pages if stale_pages else pages

        scan.total_urls = len(target_pages)
        scan.processed_urls = 0
        scan.issues_found = 0
        await db.commit()

        headers = {"User-Agent": settings.USER_AGENT}
        async with httpx.AsyncClient(
            timeout=settings.CRAWL_TIMEOUT_SECONDS, headers=headers
        ) as client:
            for idx, page in enumerate(target_pages, start=1):
                # Check if cancelled
                await db.refresh(scan)
                if scan.status == "Cancelled":
                    break

                has_issue = await crawl_page(client, page)
                if has_issue:
                    scan.issues_found += 1
                scan.processed_urls = idx
                scan.progress = int((idx / max(1, len(target_pages))) * 100)

                if idx % settings.CRAWL_BATCH_SIZE == 0:
                    await db.commit()

                await asyncio.sleep(settings.CRAWL_DELAY_SECONDS)

        if scan.status != "Cancelled":
            scan.status = "Completed"
            scan.progress = 100
        scan.completed_at = datetime.now(timezone.utc)
        site.last_scan_at = scan.completed_at

        db.add(
            ActivityLog(
                website_id=site.id,
                icon="triangle-alert" if scan.issues_found else "file-check",
                color="orange" if scan.issues_found else "green",
                text=f"{scan.scan_type} finished: {scan.processed_urls} URLs, {scan.issues_found} issues",
            )
        )
        await db.commit()


def launch_scan_background(scan_id: str) -> None:
    task = asyncio.create_task(run_scan_job(scan_id))
    _running_tasks[scan_id] = task
    task.add_done_callback(lambda _: _running_tasks.pop(scan_id, None))


async def scheduled_daily_scans() -> None:
    async with AsyncSessionLocal() as db:
        sites = (await db.execute(select(Website))).scalars().all()
        for site in sites:
            scan_id = f"SC-{int(datetime.now(timezone.utc).timestamp())}"
            scan = Scan(
                id=scan_id,
                website_id=site.id,
                scan_type="Scheduled scan",
                status="Running",
                started_at=datetime.now(timezone.utc),
            )
            db.add(scan)
            await db.commit()
            launch_scan_background(scan_id)


def start_scheduler() -> None:
    if not scheduler.running:
        scheduler.add_job(
            scheduled_daily_scans,
            "interval",
            hours=24,
            id="daily_website_scans",
            replace_existing=True,
        )
        scheduler.start()


def stop_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
