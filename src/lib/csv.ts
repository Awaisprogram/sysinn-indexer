import { STATUS } from "./constants";
import { fmtDate } from "./format";
import type { UrlRecord } from "./types";

const cell = (v: unknown) =>
  `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;

export function buildCsv(list: UrlRecord[], lastChecked: (u: UrlRecord) => string) {
  const rows = [
    ["URL", "Page Type", "Indexing Status", "Last Crawled", "Last Checked", "Priority"],
    ...list.map((u) => [
      u.full,
      u.type,
      STATUS[u.status][0],
      fmtDate(u.crawled),
      fmtDate(lastChecked(u)),
      u.priority,
    ]),
  ];
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export function downloadFile(filename: string, content: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
