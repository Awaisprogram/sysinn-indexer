from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


def test_openapi_routes_registered():
    resp = client.get("/openapi.json")
    assert resp.status_code == 200
    paths = resp.json()["paths"]
    for prefix in (
        "/api/websites",
        "/api/pages",
        "/api/sitemaps",
        "/api/scans",
        "/api/indexing/inspect",
        "/api/seo-audit",
        "/api/google/status",
        "/api/dashboard",
    ):
        assert prefix in paths, f"Missing route {prefix}"
