"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";
import { generateUrls, loadState, pushActivity, saveState } from "@/lib/data";
import type { AppState, Site, StatusKey, UrlRecord } from "@/lib/types";
import { useUi } from "./UiContext";

export interface Filters {
  q: string;
  status: "all" | StatusKey;
  type: string;
  priority: string;
  page: number;
}
const EMPTY_FILTERS: Filters = { q: "", status: "all", type: "all", priority: "all", page: 1 };

interface AppContextValue {
  state: AppState;
  site: Site;
  /** Mock URL records for the current website. */
  urls: UrlRecord[];
  /** URL Explorer results (after search + filters). */
  filteredUrls: UrlRecord[];
  /** Mutate a draft copy of the state; the result is committed and persisted. */
  update: (mutator: (draft: AppState) => void) => void;
  replaceState: (next: AppState) => void;
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  selected: Set<string>;
  setSelected: (paths: string[], on: boolean) => void;
  clearSelected: () => void;
  /** Reset URL Explorer filters and selection (optionally keeping nothing). */
  resetExplorer: (patch?: Partial<Filters>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { toast } = useUi();
  const [state, setState] = useState<AppState | null>(null);
  const latest = useRef<AppState | null>(null);
  const [filters, setFiltersState] = useState<Filters>(EMPTY_FILTERS);
  const [selected, setSelectedState] = useState<Set<string>>(new Set());

  // Load persisted state on the client, then sync with FastAPI backend if available.
  useEffect(() => {
    const initial = loadState();
    latest.current = initial;
    setState(initial);

    api
      .dashboard()
      .then((data) => {
        if (!data || !Array.isArray(data.sites)) return;
        const merged: AppState = {
          ...initial,
          sites: data.sites,
          sitemaps: data.sitemaps ?? [],
          scans: data.scans ?? [],
          activity: data.activity ?? [],
          settings: data.settings ?? initial.settings,
          current: data.sites.some((s: Site) => s.id === initial.current)
            ? initial.current
            : (data.sites[0]?.id ?? ""),
        };
        latest.current = merged;
        saveState(merged);
        setState(merged);
      })
      .catch(() => {
        // Backend offline or not yet seeded; keep local state
      });
  }, []);

  const commit = useCallback((next: AppState) => {
    latest.current = next;
    saveState(next);
    setState(next);
  }, []);

  const update = useCallback(
    (mutator: (draft: AppState) => void) => {
      if (!latest.current) return;
      const draft = structuredClone(latest.current);
      mutator(draft);
      commit(draft);
    },
    [commit],
  );

  // Apply theme before child effects (e.g. charts) read CSS variables.
  const theme = state?.theme;
  useLayoutEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Simulated scan progress.
  const hasState = state !== null;
  useEffect(() => {
    if (!hasState) return;
    const id = setInterval(() => {
      const cur = latest.current;
      if (!cur || !cur.scans.some((x) => x.status === "Running")) return;
      const completed: string[] = [];
      update((d) => {
        d.scans
          .filter((x) => x.status === "Running")
          .forEach((x) => {
            const s = d.sites.find((s) => s.id === x.site);
            if (!s) {
              x.status = "Cancelled";
              return;
            }
            x.processed = Math.min(x.total, x.processed + Math.ceil(x.total / 14));
            x.issues = Math.round((s.counts.error * x.processed) / x.total);
            if (x.processed === x.total) {
              x.status = "Completed";
              s.lastScan = new Date().toISOString();
              pushActivity(d, `${x.type} completed: ${x.issues} errors found`, "circle-check", "green", x.site);
              completed.push(x.id);
            }
          });
      });
      completed.forEach((scanId) => toast(`${scanId} completed`));
    }, 700);
    return () => clearInterval(id);
  }, [hasState, update, toast]);

  const site = state ? (state.sites.find((s) => s.id === state.current) ?? state.sites[0]) : null;
  const countsKey = site ? site.id + JSON.stringify(site.counts) : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const urls = useMemo(() => (site ? generateUrls(site) : []), [countsKey]);

  const filteredUrls = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return urls.filter(
      (u) =>
        (!q || u.full.toLowerCase().includes(q)) &&
        (filters.status === "all" || u.status === filters.status) &&
        (filters.type === "all" || u.type === filters.type) &&
        (filters.priority === "all" || u.priority === filters.priority),
    );
  }, [urls, filters]);

  const setFilters = useCallback((patch: Partial<Filters>) => {
    setFiltersState((f) => ({ ...f, ...patch }));
  }, []);

  const setSelected = useCallback((paths: string[], on: boolean) => {
    setSelectedState((prev) => {
      const next = new Set(prev);
      paths.forEach((p) => (on ? next.add(p) : next.delete(p)));
      return next;
    });
  }, []);
  const clearSelected = useCallback(() => setSelectedState(new Set()), []);

  const resetExplorer = useCallback((patch: Partial<Filters> = {}) => {
    setFiltersState({ ...EMPTY_FILTERS, ...patch });
    setSelectedState(new Set());
  }, []);

  const replaceState = useCallback((next: AppState) => commit(next), [commit]);

  const value = useMemo(
    () =>
      state && site
        ? {
            state, site, urls, filteredUrls, update, replaceState,
            filters, setFilters, selected, setSelected, clearSelected, resetExplorer,
          }
        : null,
    [state, site, urls, filteredUrls, update, replaceState, filters, setFilters, selected, setSelected, clearSelected, resetExplorer],
  );

  if (!value) return null;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
