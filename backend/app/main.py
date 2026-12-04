from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import (
    dashboard,
    google,
    indexing,
    pages,
    scans,
    seo_audit,
    sitemaps,
    websites,
)
from app.core.config import get_settings
from app.tasks.scanner import start_scheduler, stop_scheduler

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (
    websites.router,
    pages.router,
    sitemaps.router,
    scans.router,
    indexing.router,
    seo_audit.router,
    google.router,
    dashboard.router,
):
    app.include_router(router, prefix=settings.API_PREFIX)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": settings.APP_NAME}
