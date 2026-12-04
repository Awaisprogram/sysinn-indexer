import type { IconName } from "@/components/ui/Icon";

export type StatusKey =
  | "indexed"
  | "notIndexed"
  | "crawled"
  | "discovered"
  | "error"
  | "unknown";

export type Tone = "" | "green" | "orange" | "red" | "blue";
export type Priority = "High" | "Medium" | "Low";
export type Counts = Record<StatusKey, number>;

export interface Site {
  id: string;
  name: string;
  domain: string;
  platform: string;
  counts: Counts;
  lastScan: string | null;
  connected: boolean;
  property: string;
  wp?: boolean;
  wpUrl?: string;
}

export interface Sitemap {
  id: number;
  site: string;
  url: string;
  type: string;
  count: number;
  submitted: string | null;
  status: string;
}

export type ScanStatus = "Completed" | "Running" | "Cancelled";

export interface Scan {
  id: string;
  site: string;
  type: string;
  total: number;
  processed: number;
  issues: number;
  started: string;
  status: ScanStatus;
}

export interface Activity {
  site: string;
  icon: IconName;
  color: Tone;
  text: string;
  at: string;
}

export interface Settings {
  workspace: string;
  timezone: string;
  language: string;
  pageSize: string;
  defaultPriority: string;
  frequency: string;
  scanTime: string;
  emailErrors: boolean;
  emailWeekly: boolean;
  inApp: boolean;
  name: string;
  email: string;
}

export interface AppState {
  sites: Site[];
  sitemaps: Sitemap[];
  current: string;
  theme: "light" | "dark";
  /** url -> history of mock inspections (ISO timestamps, newest first) */
  checks: Record<string, string[]>;
  scans: Scan[];
  activity: Activity[];
  unread: number;
  wpUrl: string;
  settings: Settings;
}

export interface UrlRecord {
  path: string;
  full: string;
  type: string;
  status: StatusKey;
  code: number;
  issue: string;
  crawled: string | null;
  checked: string;
  priority: Priority;
}

export type FormValues = Record<string, string>;
