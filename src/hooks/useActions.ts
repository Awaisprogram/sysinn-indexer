"use client";

import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { buildCsv, downloadFile } from "@/lib/csv";
import { defaultState, pushActivity } from "@/lib/data";
import { num, total } from "@/lib/format";
import type { AppState, FormValues, Sitemap } from "@/lib/types";

/** Adds/refreshes a sitemap on a draft. Returns how many URLs it lists. */
function fetchSitemapDraft(d: AppState, m: Sitemap): number {
  if (!m.count) {
    // First sitemap on an empty site discovers mock URLs; extra sitemaps overlap existing ones
    const s = d.sites.find((x) => x.id === d.current);
    if (s) {
      if (!total(s)) s.counts.unknown = 48;
      m.count = Math.min(48, total(s));
    }
  }
  m.status = "Success";
  pushActivity(d, "Sitemap successfully fetched", "file-check", "green");
  return m.count;
}

/** All user-triggered operations (scans, sitemaps, inspections, forms, export …). */
export function useActions() {
  const { state, site, urls, filteredUrls, update, replaceState, selected, clearSelected, resetExplorer, setFilters } = useApp();
  const { toast, closeAll, openDrawer } = useUi();
  const router = useRouter();
  const pathname = usePathname();

  const lastChecked = (u: { full: string; checked: string }) => state.checks[u.full]?.[0] || u.checked;

  /* ----- Navigation / site ----- */
  const switchSite = (id: string) => {
    update((d) => {
      d.current = id;
    });
    resetExplorer();
    closeAll();
  };
  const openSite = (id: string) => {
    switchSite(id);
    router.push("/overview");
  };
  const toggleTheme = () =>
    update((d) => {
      d.theme = d.theme === "light" ? "dark" : "light";
    });

  /* ----- Scans ----- */
  const startScan = (type = "Full scan", id = state.current) => {
    const s = state.sites.find((x) => x.id === id);
    if (!s || !total(s)) return toast("No URLs yet. Import a sitemap first.");
    if (state.scans.some((x) => x.site === id && x.status === "Running"))
      return toast("A scan is already running for this website.");
    update((d) => {
      const next = 1 + Math.max(1000, ...d.scans.map((x) => +x.id.slice(3)));
      d.scans.unshift({
        id: "SC-" + next, site: id, type, total: total(s), processed: 0, issues: 0,
        started: new Date().toISOString(), status: "Running",
      });
    });
    toast(`${type} started (simulated). See Scan History for progress.`);
  };

  /* ----- URL inspection ----- */
  const inspectNow = (paths: string[]) => {
    const now = new Date().toISOString();
    update((d) => {
      urls
        .filter((u) => paths.includes(u.path))
        .forEach((u) => {
          d.checks[u.full] = [now, ...(d.checks[u.full] || [u.checked])].slice(0, 5);
        });
      pushActivity(d, `${paths.length} URL${paths.length > 1 ? "s" : ""} inspected`, "search-check");
    });
    toast(`Inspected ${paths.length} URL(s). Mock check only; nothing was submitted to Google.`);
  };
  const bulkInspect = () => {
    inspectNow([...selected]);
    clearSelected();
  };
  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => toast("URL copied"),
      () => toast("Copy is blocked by this browser"),
    );
  };

  /* ----- Export ----- */
  const exportCsv = () => {
    const list = selected.size
      ? urls.filter((u) => selected.has(u.path))
      : pathname === "/urls"
        ? filteredUrls
        : urls;
    downloadFile(`indexpilot-${site.domain}.csv`, buildCsv(list, lastChecked), "text/csv;charset=utf-8");
    toast(`Exported ${num(list.length)} URLs to CSV`);
  };

  /* ----- Sitemaps ----- */
  const fetchSitemap = (id: number) => {
    let count = 0;
    update((d) => {
      const m = d.sitemaps.find((x) => x.id === id);
      if (m) count = fetchSitemapDraft(d, m);
    });
    toast(`Sitemap fetched: ${num(count)} URLs listed (simulated)`);
  };
  const markSitemapSubmitted = (id: number) => {
    const m = state.sitemaps.find((x) => x.id === id);
    if (!m?.count) return toast("Fetch the sitemap first.");
    update((d) => {
      const target = d.sitemaps.find((x) => x.id === id);
      if (target) target.submitted = new Date().toISOString();
      pushActivity(d, "Sitemap submission simulated", "send");
    });
    toast("Submission simulated. This does not guarantee indexing.");
  };
  /** Adds a sitemap to the current site and fetches it. Returns false if it already exists. */
  const addAndFetchSitemap = (url: string, type: string) => {
    if (state.sitemaps.some((m) => m.site === state.current && m.url === url)) {
      toast("That sitemap is already listed.");
      return false;
    }
    let count = 0;
    update((d) => {
      const m: Sitemap = { id: Date.now(), site: d.current, url, type, count: 0, submitted: null, status: "Not fetched" };
      d.sitemaps.push(m);
      count = fetchSitemapDraft(d, m);
    });
    toast(`Sitemap fetched: ${num(count)} URLs listed (simulated)`);
    return true;
  };

  /* ----- Websites ----- */
  const removeSite = (id: string) => {
    if (!confirm("Remove this website from the demo?")) return;
    update((d) => {
      d.sites = d.sites.filter((s) => s.id !== id);
      d.sitemaps = d.sitemaps.filter((m) => m.site !== id);
      if (d.current === id) d.current = "psi";
    });
    clearSelected();
    toast("Website removed");
  };
  const disconnectGoogle = () => {
    update((d) => {
      const s = d.sites.find((x) => x.id === d.current);
      if (s) s.connected = false;
    });
    toast("Google account disconnected (mock)");
  };
  const resetDemo = () => {
    if (!confirm("Reset all demo data?")) return;
    replaceState(defaultState());
    clearSelected();
    toast("Demo data restored");
  };

  /* ----- Form submissions ----- */
  const submitAddSite = (v: FormValues) => {
    let domain: string;
    try {
      domain = new URL(v.url).host;
    } catch {
      return toast("Enter a valid website URL.");
    }
    if (state.sites.some((s) => s.domain === domain)) return toast("That website is already added.");
    const id = "s" + Date.now();
    update((d) => {
      d.sites.push({
        id, name: v.name.trim(), domain, platform: v.platform,
        counts: { indexed: 0, notIndexed: 0, crawled: 0, discovered: 0, error: 0, unknown: 0 },
        lastScan: null, connected: false, property: v.property.trim(),
      });
      if (v.sitemap)
        d.sitemaps.push({ id: Date.now(), site: id, url: v.sitemap, type: "XML", count: 0, submitted: null, status: "Not fetched" });
    });
    closeAll();
    router.push("/websites");
    toast("Website added. Fetch its sitemap to discover URLs.");
  };
  const submitImportSitemap = (v: FormValues) => {
    if (!addAndFetchSitemap(v.url, v.type)) return;
    closeAll();
    router.push("/sitemaps");
  };
  const submitNewScan = (v: FormValues) => {
    closeAll();
    startScan(v.type, v.site);
    router.push("/history");
  };
  const submitInspect = (v: FormValues) => {
    const q = v.url.trim().replace("https://" + site.domain, "");
    if (urls.some((u) => u.path === q)) openDrawer(q);
    else toast("URL not found in this website’s mock data.");
  };
  const submitGsc = (v: FormValues) => {
    update((d) => {
      const s = d.sites.find((x) => x.id === d.current);
      if (s) Object.assign(s, { connected: true, property: v.property });
    });
    toast("Connected (mock). No Google account was accessed.");
  };
  const submitWordPress = (v: FormValues) => {
    update((d) => {
      const s = d.sites.find((x) => x.id === d.current);
      if (s) Object.assign(s, { wp: true, wpUrl: v.url });
    });
    toast("WordPress connection simulated. Password was not stored.");
  };
  const submitXml = (v: FormValues) => {
    const existing = state.sitemaps.find((m) => m.site === state.current && m.url === v.url);
    if (existing) fetchSitemap(existing.id);
    else addAndFetchSitemap(v.url, "XML");
  };
  const submitSettings = (v: FormValues, flags: { emailErrors: boolean; emailWeekly: boolean; inApp: boolean }) => {
    update((d) => {
      Object.assign(d.settings, v, flags);
    });
    setFilters({ page: 1 });
    toast("Settings saved");
  };

  return {
    lastChecked, switchSite, openSite, toggleTheme, startScan, inspectNow, bulkInspect, copyText,
    exportCsv, fetchSitemap, markSitemapSubmitted, removeSite, disconnectGoogle, resetDemo,
    submitAddSite, submitImportSitemap, submitNewScan, submitInspect,
    submitGsc, submitWordPress, submitXml, submitSettings,
  };
}
