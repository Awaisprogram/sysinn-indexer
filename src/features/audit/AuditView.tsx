"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { buildAuditRows } from "@/lib/audit";
import { SEVERITY_TONE } from "@/lib/constants";
import { cn, num } from "@/lib/format";
import type { Tone } from "@/lib/types";

const SUMMARY: [label: string, icon: IconName, tone: Tone][] = [
  ["Critical", "circle-x", "red"],
  ["Warning", "triangle-alert", "orange"],
  ["Passed", "circle-check", "green"],
];

export function AuditView() {
  const { state, site, urls } = useApp();
  const { openModal } = useUi();
  const { startScan } = useActions();
  const rows = buildAuditRows(urls, state.current);

  return (
    <>
      <PageHeader title="SEO Audit" subtitle={`Technical checks for ${site.domain} · sample results`}>
        <Button variant="primary" icon="play" onClick={() => startScan("SEO audit")}>Run Audit</Button>
      </PageHeader>

      <div className="grid g3">
        {SUMMARY.map(([label, icon, tone]) => (
          <div className="card stat" key={label}>
            <span className={cn("ico", tone)}>
              <Icon name={icon} />
            </span>
            <b>{rows.filter((r) => r.severity === label).length}</b>
            <div className="muted">{label} checks</div>
          </div>
        ))}
      </div>

      <div className="card flush">
        <DataTable columns={["Check", "Severity", "Affected URLs", "Actions"]} isEmpty={false}>
          {rows.map((r) => (
            <tr key={r.name}>
              <td><b>{r.name}</b></td>
              <td><Badge tone={SEVERITY_TONE[r.severity]}>{r.severity}</Badge></td>
              <td>{num(r.hit.length)}</td>
              <td>
                <Button size="sm" icon="arrow-right" onClick={() => openModal({ kind: "issue", index: r.i })}>View details</Button>
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
    </>
  );
}
