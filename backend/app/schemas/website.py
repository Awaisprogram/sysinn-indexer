from datetime import datetime
from typing import Dict, Optional
from pydantic import BaseModel, Field


class WebsiteBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    domain: str = Field(..., min_length=1, max_length=255)
    platform: str = Field(default="Custom", max_length=64)
    sitemap_url: Optional[str] = Field(default=None, max_length=1024)
    gsc_property: str = Field(default="", max_length=512)
    wp_enabled: bool = False
    wp_url: Optional[str] = Field(default=None, max_length=1024)


class WebsiteCreate(WebsiteBase):
    id: Optional[str] = Field(default=None, max_length=64)


class WebsiteUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    domain: Optional[str] = Field(default=None, min_length=1, max_length=255)
    platform: Optional[str] = Field(default=None, max_length=64)
    sitemap_url: Optional[str] = Field(default=None, max_length=1024)
    gsc_property: Optional[str] = Field(default=None, max_length=512)
    connected: Optional[bool] = None
    wp_enabled: Optional[bool] = None
    wp_url: Optional[str] = Field(default=None, max_length=1024)


class WebsiteOut(BaseModel):
    """Frontend-compatible Website schema matching src/lib/types.ts Site."""
    id: str
    name: str
    domain: str
    platform: str
    counts: Dict[str, int]
    lastScan: Optional[datetime] = None
    connected: bool
    property: str
    sitemap_url: Optional[str] = None
    wp: bool = False
    wpUrl: Optional[str] = None

    model_config = {"from_attributes": True}
