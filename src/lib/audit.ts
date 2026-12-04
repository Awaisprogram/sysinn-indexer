import type { UrlRecord } from "./types";

type Severity = "Critical" | "Warning" | "Passed";

interface AuditCheck {
  name: string;
  sev: Severity;
  fix: string;
  /** Derive affected URLs from the URL records… */
  match?: (u: UrlRecord) => boolean;
  /** …or use a fixed sample size (demo site only). */
  sample?: number;
}

export const AUDIT: AuditCheck[] = [
  { name: "HTTP status codes", match: (u) => u.issue === "404" || u.issue === "500", sev: "Critical", fix: "Restore removed pages or 301-redirect them to a close equivalent. Check server logs for 5xx responses. Remove dead URLs from the sitemap." },
  { name: "Robots.txt restrictions", match: (u) => u.issue === "robots", sev: "Critical", fix: "Remove Disallow rules that block pages you want crawled, then re-check them in Search Console." },
  { name: "Noindex tags", match: (u) => u.issue === "noindex", sev: "Warning", fix: "If the page should appear in search, remove the noindex meta tag or X-Robots-Tag header. Otherwise remove it from the sitemap." },
  { name: "Canonical URLs", match: (u) => u.issue === "canonical", sev: "Warning", fix: "Point the canonical tag at the preferred URL and keep internal links and sitemap entries consistent with it." },
  { name: "Missing title tags", sample: 0, sev: "Passed", fix: "Keep a unique, descriptive title on every page." },
  { name: "Missing meta descriptions", sample: 37, sev: "Warning", fix: "Write a unique summary for each important page. Google may still choose its own snippet." },
  { name: "Duplicate URLs", sample: 14, sev: "Warning", fix: "Consolidate parameter and trailing-slash variants with redirects or canonical tags." },
  { name: "Broken links", sample: 9, sev: "Critical", fix: "Update or remove internal links that point to missing pages." },
  { name: "Sitemap coverage", sample: 0, sev: "Passed", fix: "Keep only canonical, indexable URLs in the sitemap and update lastmod when content changes." },
  { name: "Redirect issues", match: (u) => u.issue === "redirect", sev: "Critical", fix: "Remove loops and chains, link directly to the final URL, and list only final URLs in sitemaps." },
];

export interface AuditRow extends AuditCheck {
  i: number;
  hit: UrlRecord[];
  severity: Severity | "Not scanned";
}

/** Sample-only checks (not derived from URL records) apply to the demo site only. */
export function buildAuditRows(urls: UrlRecord[], siteId: string): AuditRow[] {
  return AUDIT.map((a, i) => {
    const hit = a.match ? urls.filter(a.match) : urls.slice(0, siteId === "psi" ? a.sample : 0);
    return {
      ...a,
      i,
      hit,
      severity: !urls.length ? "Not scanned" : hit.length ? a.sev : "Passed",
    };
  });
}
