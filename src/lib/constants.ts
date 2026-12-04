import type { IconName } from "@/components/ui/Icon";
import type { StatusKey, Tone } from "./types";

export const STORE = "indexpilot.v1";
export const DAY = 864e5;

/** Status key -> [label, colour] */
export const STATUS: Record<StatusKey, [string, Tone]> = {
  indexed: ["Indexed", "green"],
  notIndexed: ["Not Indexed", "orange"],
  crawled: ["Crawled – Currently Not Indexed", "orange"],
  discovered: ["Discovered – Currently Not Indexed", "blue"],
  error: ["Error", "red"],
  unknown: ["Unknown", ""],
};
export const STATUS_KEYS = Object.keys(STATUS) as StatusKey[];

export const PLATFORMS = [
  "WordPress",
  "Next.js",
  "React",
  "Laravel",
  "Static HTML",
  "Other",
];

export const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/overview", label: "Overview", icon: "layout-dashboard" },
  { href: "/websites", label: "Websites", icon: "globe" },
  { href: "/urls", label: "URL Explorer", icon: "link" },
  { href: "/monitor", label: "Indexing Monitor", icon: "activity" },
  { href: "/sitemaps", label: "Sitemap Manager", icon: "map" },
  { href: "/audit", label: "SEO Audit", icon: "shield-check" },
  { href: "/history", label: "Scan History", icon: "history" },
  { href: "/integrations", label: "Integrations", icon: "plug" },
  { href: "/settings", label: "Settings", icon: "settings" },
];
/** Index in NAV where the "Management" group starts. */
export const MANAGEMENT_START = 7;

// Mock URLs are generated deterministically from each site's status counts
export const CITIES = [
  "oslo", "bergen", "trondheim", "stavanger", "tromso", "drammen", "fredrikstad",
  "kristiansand", "sandnes", "bodo", "alesund", "tonsberg", "moss", "skien",
  "arendal", "hamar", "larvik", "halden", "molde", "harstad",
];
export const KINDS: [type: string, base: string][] = [
  ["Location", "/en/psykiater/"],
  ["Service", "/en/services/adhd-assessment/"],
  ["Article", "/en/blog/anxiety-guide/"],
  ["Profile", "/en/specialists/"],
  ["Landing", "/en/online-consultation/"],
];

export const SEVERITY_TONE: Record<string, Tone> = {
  Critical: "red",
  Warning: "orange",
  Passed: "green",
  "Not scanned": "",
};
