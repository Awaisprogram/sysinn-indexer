"use client";

import type { ReactNode } from "react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Note } from "@/components/ui/Note";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { STATUS } from "@/lib/constants";
import { cn, fmtTime } from "@/lib/format";

export function UrlDrawer({ path }: { path: string }) {
  const { state, site, urls } = useApp();
  const { closeAll } = useUi();
  const { inspectNow, copyText } = useActions();

  const u = urls.find((x) => x.path === path);
  if (!u) return null;

  const unseen = u.status === "unknown" || u.status === "discovered";
  const blocked = u.issue === "robots";
  const history = [...(state.checks[u.full] ?? []), u.checked].slice(0, 5);
  const [statusLabel, statusTone] = STATUS[u.status];

  const fetchStatus = unseen
    ? "Not fetched yet"
    : blocked
      ? "Blocked by robots.txt"
      : u.code === 404
        ? "Not found (404)"
        : u.code === 500
          ? "Server error (5xx)"
          : u.issue === "redirect"
            ? "Redirect error"
            : "Successful";

  const rows: [string, ReactNode][] = [
    ["Google Indexing Status", <StatusBadge key="s" status={u.status} />],
    ["Page Fetch Status", fetchStatus],
    ["Robots.txt Status", blocked ? <Badge tone="red">Blocked</Badge> : unseen ? "Unknown" : <Badge tone="green">Allowed</Badge>],
    ["Indexing Allowed", unseen || blocked ? "Unknown" : u.issue === "noindex" ? "No: noindex detected" : "Yes"],
    ["User Declared Canonical", unseen || u.status === "error" ? "—" : u.issue === "canonical" ? `https://${site.domain}/en/` : u.full],
    ["Google Selected Canonical", u.status === "indexed" ? u.full : "—"],
    ["Last Crawl Date", fmtTime(u.crawled)],
    ["Referring Sitemap", state.sitemaps.find((m) => m.site === site.id)?.url ?? "None detected"],
    ["HTTP Response Code", unseen ? "—" : u.code],
  ];

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="URL inspection">
      <div className="row between">
        <h2>URL inspection</h2>
        <Button size="icon" icon="x" aria-label="Close" onClick={closeAll} />
      </div>
      <p className="break-all my-2.5">{u.full}</p>
      <Note>Mock results, not real Google API responses. Inspecting reads status only. It does not submit the URL or request indexing.</Note>

      <div className="row mb-3.5">
        <span className={cn("ico", statusTone)}>
          <Icon name={u.status === "indexed" ? "circle-check" : u.status === "error" ? "circle-x" : "clock"} />
        </span>
        <b>{statusLabel}</b>
      </div>

      {rows.map(([k, v]) => (
        <div className="kv" key={k}>
          <span>{k}</span>
          <span>{v}</span>
        </div>
      ))}

      <div className="row my-4">
        <Button variant="primary" icon="search-check" onClick={() => inspectNow([u.path])}>
          Inspect URL
        </Button>
        <Button icon="copy" onClick={() => copyText(u.full)}>
          Copy URL
        </Button>
      </div>

      <h2>Inspection history</h2>
      <div className="list">
        {history.map((d, i) => (
          <div key={i}>
            <Icon name="history" />
            <span>{fmtTime(d)}</span>
            <span className="spacer" />
            <StatusBadge status={u.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
