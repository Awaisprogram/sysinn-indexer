"use client";

import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { fmtDate, num } from "@/lib/format";

export function UrlTable() {
  const { state, filteredUrls: list, filters, setFilters, selected, setSelected, clearSelected } = useApp();
  const { openDrawer } = useUi();
  const { bulkInspect, lastChecked } = useActions();

  const size = +state.settings.pageSize;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(filters.page, pages);
  const rows = list.slice((page - 1) * size, page * size);
  const allOnPage = rows.length > 0 && rows.every((u) => selected.has(u.path));

  return (
    <>
      {selected.size > 0 && (
        <div className="toolbar">
          <b>{selected.size} selected</b>
          <Button size="sm" variant="primary" icon="search-check" onClick={bulkInspect}>Bulk inspect</Button>
          <Button size="sm" icon="list-checks" onClick={() => setSelected(list.map((u) => u.path), true)}>
            Select all {list.length} results
          </Button>
          <Button size="sm" icon="x" onClick={clearSelected}>Clear</Button>
        </div>
      )}

      <DataTable
        columns={[
          <input
            key="all"
            type="checkbox"
            checked={allOnPage}
            aria-label="Select page"
            onChange={(e) => setSelected(rows.map((u) => u.path), e.target.checked)}
          />,
          "URL", "Page Type", "Indexing Status", "Last Crawled", "Last Checked", "Priority", "Actions",
        ]}
        isEmpty={!rows.length}
        empty="No URLs match. Adjust the filters or import a sitemap."
      >
        {rows.map((u) => (
          <tr key={u.path}>
            <td>
              <input
                type="checkbox"
                checked={selected.has(u.path)}
                aria-label={`Select ${u.path}`}
                onChange={(e) => setSelected([u.path], e.target.checked)}
              />
            </td>
            <td>
              <button type="button" className="link" onClick={() => openDrawer(u.path)}>{u.path}</button>
            </td>
            <td>{u.type}</td>
            <td><StatusBadge status={u.status} /></td>
            <td>{fmtDate(u.crawled)}</td>
            <td>{fmtDate(lastChecked(u))}</td>
            <td><Badge tone={u.priority === "High" ? "red" : u.priority === "Medium" ? "orange" : ""}>{u.priority}</Badge></td>
            <td><Button size="sm" icon="eye" onClick={() => openDrawer(u.path)}>Details</Button></td>
          </tr>
        ))}
      </DataTable>

      <div className="pager">
        <span className="muted">
          {list.length ? num((page - 1) * size + 1) : 0}–{num(Math.min(page * size, list.length))} of {num(list.length)} URLs
        </span>
        <div className="row">
          <Button size="sm" icon="chevron-left" onClick={() => setFilters({ page: Math.max(1, page - 1) })}>Previous</Button>
          <span className="small">Page {page} of {pages}</span>
          <Button size="sm" icon="chevron-right" onClick={() => setFilters({ page: page + 1 })}>Next</Button>
        </div>
      </div>
    </>
  );
}
