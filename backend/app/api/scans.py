from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security import verify_api_key
from app.database.session import get_db
from app.models.scan import Scan
from app.models.website import Website
from app.schemas.scan import ScanCreate, ScanOut
from app.tasks.scanner import launch_scan_background

router = APIRouter(prefix="/scans", tags=["Scans"])


def to_scan_out(sc: Scan) -> ScanOut:
    return ScanOut(
        id=sc.id,
        site=sc.website_id,
        type=sc.scan_type,
        total=sc.total_urls,
        processed=sc.processed_urls,
        issues=sc.issues_found,
        progress=sc.progress,
        started=sc.started_at,
        completed_at=sc.completed_at,
        status=sc.status,
        error_message=sc.error_message,
    )


@router.get("", response_model=List[ScanOut])
async def list_scans(
    website_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Scan).order_by(Scan.started_at.desc()).limit(50)
    if website_id:
        stmt = stmt.where(Scan.website_id == website_id)
    rows = (await db.execute(stmt)).scalars().all()
    return [to_scan_out(sc) for sc in rows]


@router.post("", response_model=ScanOut, status_code=status.HTTP_201_CREATED)
async def start_scan(
    payload: ScanCreate,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    site = (
        await db.execute(select(Website).where(Website.id == payload.website_id))
    ).scalar_one_or_none()
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")

    running = (
        await db.execute(
            select(Scan).where(
                Scan.website_id == payload.website_id,
                Scan.status == "Running",
            )
        )
    ).scalar_one_or_none()
    if running:
        raise HTTPException(
            status_code=409, detail="A scan is already running for this website."
        )

    scan_id = f"SC-{int(datetime.now(timezone.utc).timestamp())}"
    scan = Scan(
        id=scan_id,
        website_id=payload.website_id,
        scan_type=payload.scan_type,
        status="Running",
        started_at=datetime.now(timezone.utc),
    )
    db.add(scan)
    await db.commit()
    await db.refresh(scan)

    launch_scan_background(scan_id)
    return to_scan_out(scan)


@router.post("/{scan_id}/cancel", response_model=ScanOut)
async def cancel_scan(
    scan_id: str,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    scan = (await db.execute(select(Scan).where(Scan.id == scan_id))).scalar_one_or_none()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    scan.status = "Cancelled"
    scan.completed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(scan)
    return to_scan_out(scan)
