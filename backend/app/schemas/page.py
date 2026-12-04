from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class PageOut(BaseModel):
    """Frontend-compatible UrlRecord schema matching src/lib/types.ts UrlRecord."""
    id: int
    path: str
    full: str
    type: str
    status: str
    code: int
    issue: str
    crawled: Optional[datetime] = None
    checked: Optional[datetime] = None
    priority: str
    title: Optional[str] = None
    meta_description: Optional[str] = None
    canonical_url: Optional[str] = None
    robots_meta: Optional[str] = None
    x_robots_tag: Optional[str] = None
    in_sitemap: bool = True


class PaginatedPagesOut(BaseModel):
    items: List[PageOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class InspectionLogOut(BaseModel):
    id: int
    page_id: int
    previous_status: str
    current_status: str
    source: str
    inspection_details: Optional[Dict[str, Any]] = None
    checked_at: datetime

    model_config = {"from_attributes": True}
