import type { IconName } from "@/components/ui/Icon";
import { CITIES, DAY, KINDS, STATUS, STATUS_KEYS, STORE } from "./constants";
import type {
  Activity,
  AppState,
  Counts,
  Priority,
  Scan,
  Site,
  Sitemap,
  StatusKey,
  Tone,
  UrlRecord,
} from "./types";

export const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();

/* ---------- Default (mock) state ---------- */
export function defaultState(): AppState {
  const site = (
    id: string,
    name: string,
    domain: string,
    platform: string,
    counts: Counts,
    scan: string,
    connected: boolean,
  ): Site => ({
    id,
    name,
    domain,
    platform,
    counts,
    lastScan: scan,
    connected,
    property: connected ? "sc-domain:" + domain : "",
  });

  const sites = [
    site("psi", "Psychiatrist Website", "psychiater-psi.no", "WordPress",
      { indexed: 840, notIndexed: 26, crawled: 164, discovered: 108, error: 100, unknown: 12 }, ago(0.2), true),
    site("clinic", "Clinic Booking", "booking.example.com", "Next.js",
      { indexed: 214, notIndexed: 8, crawled: 21, discovered: 17, error: 6, unknown: 4 }, ago(1), true),
    site("docs", "Help Center", "help.example.org", "Static HTML",
      { indexed: 96, notIndexed: 3, crawled: 7, discovered: 5, error: 2, unknown: 1 }, ago(6), false),
  ];

  const sitemaps: Sitemap[] = [
    { id: 1, site: "psi", url: "https://psychiater-psi.no/sitemap_index.xml", type: "Sitemap index", count: 1250, submitted: ago(2), status: "Success" },
    { id: 2, site: "psi", url: "https://psychiater-psi.no/page-sitemap.xml", type: "XML (pages)", count: 910, submitted: ago(2), status: "Success" },
    { id: 3, site: "psi", url: "https://psychiater-psi.no/post-sitemap.xml", type: "XML (posts)", count: 340, submitted: ago(9), status: "Warnings" },
    { id: 4, site: "clinic", url: "https://booking.example.com/sitemap.xml", type: "XML", count: 270, submitted: ago(4), status: "Success" },
    { id: 5, site: "docs", url: "https://help.example.org/sitemap.xml", type: "XML", count: 114, submitted: null, status: "Not submitted" },
  ];

  const scan = (id: string, siteId: string, type: string, total: number, issues: number, d: number): Scan => ({
    id, site: siteId, type, total, processed: total, issues, started: ago(d), status: "Completed",
  });
  const act = (icon: IconName, color: Tone, text: string, d: number): Activity => ({
    site: "psi", icon, color, text, at: ago(d),
  });

  return {
    sites,
    sitemaps,
    current: "psi",
    theme: "light",
    checks: {},
    scans: [
      scan("SC-1048", "psi", "Full scan", 1250, 100, 0.2),
      scan("SC-1047", "clinic", "Sitemap fetch", 270, 6, 1),
      scan("SC-1046", "psi", "URL inspection", 12, 4, 2),
      scan("SC-1045", "docs", "Full scan", 114, 2, 6),
    ],
    activity: [
      act("file-check", "green", "Sitemap successfully fetched", 0.01),
      act("link", "blue", "25 new URLs discovered", 0.1),
      act("search-check", "blue", "12 URLs inspected", 0.2),
      act("triangle-alert", "orange", "4 technical issues detected", 0.3),
    ],
    unread: 3,
    wpUrl: "",
    settings: {
      workspace: "IndexPilot Team",
      timezone: "Europe/Oslo",
      language: "English",
      pageSize: "10",
      defaultPriority: "Medium",
      frequency: "Daily",
      scanTime: "02:00",
      emailErrors: true,
      emailWeekly: true,
      inApp: true,
      name: "Demo User",
      email: "demo@example.com",
    },
  };
}

/* ---------- Persistence (localStorage) ---------- */
export function loadState(): AppState {
  const base = defaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (!saved) return base;
    return { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
  } catch {
    return base;
  }
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* storage unavailable: ignore */
  }
}

/** Mutates a draft: adds an activity entry and bumps the unread counter. */
export function pushActivity(
  d: AppState,
  text: string,
  icon: IconName = "activity",
  color: Tone = "blue",
  siteId: string = d.current,
) {
  d.activity.unshift({ site: siteId, icon, color, text, at: new Date().toISOString() });
  d.activity.length = Math.min(d.activity.length, 30);
  d.unread++;
}

/* ---------- Mock URL generation ---------- */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

const errorKind = (e: number): [number, string] =>
  e < 24 ? [404, "404"] : e < 31 ? [500, "500"] : e < 42 ? [301, "redirect"] : [200, "robots"];

export function generateUrls(s: Site): UrlRecord[] {
  const statuses: StatusKey[] = [];
  STATUS_KEYS.forEach((k) => {
    for (let i = 0; i < (s.counts[k] || 0); i++) statuses.push(k);
  });

  const n = statuses.length;
  const mixed = new Array<StatusKey>(n);
  let step = 733;
  while (n && gcd(step, n) !== 1) step++;
  statuses.forEach((st, i) => {
    mixed[(i * step + 7) % n] = st; // spread statuses evenly
  });

  let errorNo = 0;
  let excludedNo = 0;
  const priorities: Priority[] = ["High", "Medium", "Low"];

  return mixed.map((status, i) => {
    const [type, base] = KINDS[Math.floor(i / CITIES.length) % KINDS.length];
    const round = Math.floor(i / (CITIES.length * KINDS.length));
    const path = base + CITIES[i % CITIES.length] + (round ? "-" + (round + 1) : "");

    let code = 200;
    let issue = "";
    if (status === "error") [code, issue] = errorKind(errorNo++ % 50);
    if (status === "notIndexed") issue = excludedNo++ % 2 ? "canonical" : "noindex";

    const crawled = status === "discovered" || status === "unknown" ? null : ago((i % 27) + 0.3);
    return {
      path,
      full: "https://" + s.domain + path,
      type,
      status,
      code,
      issue,
      crawled,
      checked: ago((i % 9) + 0.1),
      priority: priorities[(i + Math.floor(i / 7)) % 3],
    };
  });
}

export const statusLabel = (k: StatusKey) => STATUS[k][0];
