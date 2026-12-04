from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class ScanCreate(BaseModel):
    website_id: str = Field(..., min_length=1, max_length=64)
    scan_type: str = Field(default="Full scan", max_length=64)


class ScanOut(BaseModel):
    """Frontend-compatible Scan schema matching src/lib/types.ts Scan."""
    id: str
    site: str
    type: str
    total: int
    processed: int
    issues: int
    progress: int
    started: datetime
    completed_at: Optional[datetime] = None
    status: str
    error_message: Optional[str] = None

    model_config = {"from_attributes": True}


class AuditRowOut(BaseModel):
    i: int
    name: str
    sev: str
    severity: str
    fix: str
    hit_count: int
    hit_urls: List[str] = []


class DashboardOut(BaseModel):
    sites: List[dict]
    sitemaps: List[dict]
    scans: List[dict]
    activity: List[dict]
    settings: dict
