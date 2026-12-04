const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  const apiKey = process.env.NEXT_PUBLIC_API_AUTH_KEY;
  if (apiKey) {
    headers["X-API-Key"] = apiKey;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `API error ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  dashboard: () => request<any>("/dashboard"),
  updateSettings: (data: Record<string, unknown>) =>
    request("/dashboard/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  listWebsites: () => request<any[]>("/websites"),
  createWebsite: (data: Record<string, unknown>) =>
    request<any>("/websites", { method: "POST", body: JSON.stringify(data) }),
  updateWebsite: (id: string, data: Record<string, unknown>) =>
    request<any>(`/websites/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteWebsite: (id: string) =>
    request<void>(`/websites/${id}`, { method: "DELETE" }),

  addSitemap: (websiteId: string, url: string, sitemapType = "XML") =>
    request<any>("/sitemaps", {
      method: "POST",
      body: JSON.stringify({
        website_id: websiteId,
        url,
        sitemap_type: sitemapType,
      }),
    }),
  fetchSitemap: (sitemapId: number) =>
    request<any>(`/sitemaps/${sitemapId}/fetch`, { method: "POST" }),

  listPages: (websiteId: string, params?: Record<string, string>) => {
    const qs = new URLSearchParams({ website_id: websiteId, ...params });
    return request<any>(`/pages?${qs.toString()}`);
  },

  startScan: (websiteId: string, scanType = "Full scan") =>
    request<any>("/scans", {
      method: "POST",
      body: JSON.stringify({ website_id: websiteId, scan_type: scanType }),
    }),
  cancelScan: (scanId: string) =>
    request<any>(`/scans/${scanId}/cancel`, { method: "POST" }),

  inspectUrls: (websiteId: string, urls: string[]) =>
    request<any>("/indexing/inspect", {
      method: "POST",
      body: JSON.stringify({ website_id: websiteId, urls }),
    }),

  seoAudit: (websiteId: string) =>
    request<any[]>(`/seo-audit?website_id=${encodeURIComponent(websiteId)}`),

  googleAuthUrl: () => request<{ url: string }>("/google/auth-url"),
  googleStatus: () => request<any>("/google/status"),
  googleDisconnect: () =>
    request<any>("/google/disconnect", { method: "DELETE" }),
};
