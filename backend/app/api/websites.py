from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security import verify_api_key
from app.database.session import get_db
from app.schemas.website import WebsiteCreate, WebsiteOut, WebsiteUpdate
from app.services import website_service

router = APIRouter(prefix="/websites", tags=["Websites"])


@router.get("", response_model=List[WebsiteOut])
async def list_websites(db: AsyncSession = Depends(get_db)):
    return await website_service.list_websites(db)


@router.post("", response_model=WebsiteOut, status_code=status.HTTP_201_CREATED)
async def create_website(
    payload: WebsiteCreate,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    return await website_service.create_website(db, payload)


@router.get("/{website_id}", response_model=WebsiteOut)
async def get_website(website_id: str, db: AsyncSession = Depends(get_db)):
    site = await website_service.get_website(db, website_id)
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")
    return await website_service.to_website_out(db, site)


@router.patch("/{website_id}", response_model=WebsiteOut)
async def update_website(
    website_id: str,
    payload: WebsiteUpdate,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    site = await website_service.get_website(db, website_id)
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")
    return await website_service.update_website(db, site, payload)


@router.delete("/{website_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_website(
    website_id: str,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    site = await website_service.get_website(db, website_id)
    if not site:
        raise HTTPException(status_code=404, detail="Website not found")
    await website_service.delete_website(db, site)
