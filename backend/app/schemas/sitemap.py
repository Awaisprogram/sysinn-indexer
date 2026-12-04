from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class SitemapCreate(BaseModel):
    website_id: str = Field(..., min_length=1, max_length=64)
    url: str = Field(..., min_length=1, max_length=2048)
    sitemap_type: str = Field(default="XML", max_length=64)


class SitemapOut(BaseModel):
    """Frontend-compatible Sitemap schema matching src/lib/types.ts Sitemap."""
    id: int
    site: str
    url: str
    type: str
    count: int
    submitted: Optional[datetime] = None
    status: str
    error_message: Optional[str] = None

    model_config = {"from_attributes": True}


class SitemapFetchResult(BaseModel):
    sitemap: SitemapOut
    discovered_urls: int
    new_urls_saved: int
    nested_sitemaps: List[str] = []
