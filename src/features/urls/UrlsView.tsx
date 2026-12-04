"use client";

import { Button } from "@/components/ui/Button";
import { Options } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useActions } from "@/hooks/useActions";
import { KINDS, STATUS } from "@/lib/constants";
import type { StatusKey } from "@/lib/types";
import { UrlTable } from "./UrlTable";

export function UrlsView() {
  const { site, filters, resetExplorer } = useApp();
  const { exportCsv } = useActions();

  /** Changing a filter returns to page 1 and clears the selection. */
  const change = (patch: Partial<typeof filters>) => {
    resetExplorer({ ...filters, ...patch, page: 1 });
  };

  return (
    <>
      <PageHeader title="URL Explorer" subtitle={`Discovered URLs on ${site.domain}`}>
        <Button icon="download" onClick={exportCsv}>Export CSV</Button>
      </PageHeader>

      <div className="card flush">
        <div className="toolbar">
          <input
            placeholder="Search by URL"
            className="min-w-[220px]"
            value={filters.q}
            onChange={(e) => change({ q: e.target.value })}
          />
          <select aria-label="Status" value={filters.status} onChange={(e) => change({ status: e.target.value as "all" | StatusKey })}>
            <Options options={[["all", "All statuses"], ...Object.entries(STATUS).map(([k, v]): [string, string] => [k, v[0]])]} />
          </select>
          <select aria-label="Page type" value={filters.type} onChange={(e) => change({ type: e.target.value })}>
            <Options options={[["all", "All page types"], ...KINDS.map(([type]): [string, string] => [type, type])]} />
          </select>
          <select aria-label="Priority" value={filters.priority} onChange={(e) => change({ priority: e.target.value })}>
            <Options options={[["all", "All priorities"], "High", "Medium", "Low"]} />
          </select>
          <Button size="sm" icon="rotate-ccw" onClick={() => resetExplorer()}>Reset</Button>
        </div>
        <UrlTable />
      </div>
    </>
  );
}
