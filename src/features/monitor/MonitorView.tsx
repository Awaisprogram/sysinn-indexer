"use client";

import { useRouter } from "next/navigation";
import { TrendChart } from "@/components/charts/TrendChart";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Note } from "@/components/ui/Note";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { STATUS } from "@/lib/constants";
import { cn, fmtDate, notIndexed, num, pct, total } from "@/lib/format";
import type { StatusKey, Tone } from "@/lib/types";

const TIPS: [title: string, body: string][] = [
  ["Crawled – currently not indexed", "Google fetched the page but has not indexed it. Improve unique content and internal links, and check for near-duplicates."],
  ["Discovered – currently not indexed", "Google knows the URL but has not crawled it. Strengthen internal linking, keep the sitemap clean and check server performance."],
  ["Not indexed (excluded)", "Check for noindex directives and canonical tags pointing elsewhere."],
  ["Technical errors", "Fix 4xx/5xx responses, redirect loops and robots.txt blocks first."],
];

export function MonitorView() {
  const router = useRouter();
  const { site, urls, filters, resetExplorer } = useApp();
  const { openDrawer } = useUi();
  const { startScan } = useActions();

  const c = site.counts;
  const t = total(site);
  const cards: [string, number, IconName, Tone][] = [
    ["Indexed URLs", c.indexed, "circle-check", "green"],
    ["Not Indexed URLs", notIndexed(site), "clock", "orange"],
    ["Crawled, not indexed", c.crawled, "scan-eye", "orange"],
    ["Discovered, not indexed", c.discovered, "compass", ""],
    ["URLs with errors", c.error, "circle-x", "red"],
  ];
  const chips: [string, string][] = [["all", "All"], ...Object.entries(STATUS).map(([k, v]): [string, string] => [k, v[0]])];
  const list = urls.filter((u) => filters.status === "all" || u.status === filters.status);

  return (
    <>
      <PageHeader title="Indexing Monitor" subtitle="Index status as last observed (mock data)">
        <Button variant="primary" icon="play" onClick={() => startScan()}>Run Full Scan</Button>
      </PageHeader>

      <Note>
        <b>Status is not submission.</b> Index status describes what Google reports for a URL. Submitting a sitemap helps Google discover URLs, but does not guarantee crawling or indexing. The URL Inspection API only reads information and has no general “Request Indexing” endpoint. The Indexing API is limited to eligible JobPosting and livestream pages. IndexPilot cannot force Google to index a page.
      </Note>

      <div className="grid g5">
        {cards.map(([label, n, icon, color]) => (
          <div className="card stat" key={label}>
            <span className={cn("ico", color)}>
              <Icon name={icon} />
            </span>
            <b>{num(n)}</b>
            <div className="small muted">{label} · {pct(n, t)}</div>
          </div>
        ))}
      </div>

      <div className="grid g21">
        <div className="card">
          <h2>Indexing performance · 30 days</h2>
          <TrendChart />
        </div>
        <div className="card">
          <h2>How to resolve problems</h2>
          <div className="list">
            {TIPS.map(([title, body]) => (
              <div key={title}>
                <div>
                  <b>{title}</b>
                  <div className="small muted">{body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card flush">
        <div className="toolbar chips">
          {chips.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={cn("chip", filters.status === key && "on")}
              onClick={() => resetExplorer({ ...filters, status: key as "all" | StatusKey, page: 1 })}
            >
              {label}
            </button>
          ))}
        </div>
        <DataTable columns={["URL", "Status", "Last Crawled", "Actions"]} isEmpty={!list.length} empty="No URLs with this status.">
          {list.slice(0, 8).map((u) => (
            <tr key={u.path}>
              <td><button type="button" className="link" onClick={() => openDrawer(u.path)}>{u.path}</button></td>
              <td><StatusBadge status={u.status} /></td>
              <td>{fmtDate(u.crawled)}</td>
              <td><Button size="sm" icon="eye" onClick={() => openDrawer(u.path)}>Details</Button></td>
            </tr>
          ))}
        </DataTable>
        <div className="pager">
          <span className="muted">Showing {Math.min(8, list.length)} of {num(list.length)}</span>
          <Button size="sm" icon="arrow-right" onClick={() => router.push("/urls")}>View all in URL Explorer</Button>
        </div>
      </div>
    </>
  );
}
