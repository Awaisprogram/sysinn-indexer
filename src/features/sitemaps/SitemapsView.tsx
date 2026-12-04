"use client";

import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Note } from "@/components/ui/Note";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useUi } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { fmtDate, num } from "@/lib/format";

export function SitemapsView() {
  const router = useRouter();
  const { state, site } = useApp();
  const { openModal } = useUi();
  const { fetchSitemap, markSitemapSubmitted } = useActions();
  const list = state.sitemaps.filter((m) => m.site === state.current);

  return (
    <>
      <PageHeader title="Sitemap Manager" subtitle={`Sitemaps for ${site.domain}`}>
        <Button variant="primary" icon="plus" onClick={() => openModal({ kind: "sitemap" })}>Add Sitemap</Button>
      </PageHeader>

      <Note>
        Submitting a sitemap helps Google discover URLs. It does <b>not</b> guarantee that any URL will be indexed. “Last Submitted” is simulated.
      </Note>

      <div className="card flush">
        <DataTable
          columns={["Sitemap URL", "Sitemap Type", "Discovered URLs", "Last Submitted", "Status", "Actions"]}
          isEmpty={!list.length}
          empty="No sitemaps yet. Add one to start discovering URLs."
        >
          {list.map((m) => (
            <tr key={m.id}>
              <td>{m.url}</td>
              <td>{m.type}</td>
              <td>{num(m.count)}</td>
              <td>{fmtDate(m.submitted)}</td>
              <td><Badge tone={m.status === "Success" ? "green" : "orange"}>{m.status}</Badge></td>
              <td>
                <Button size="sm" icon={m.count ? "refresh-cw" : "download"} onClick={() => fetchSitemap(m.id)}>
                  {m.count ? "Refresh" : "Fetch"}
                </Button>{" "}
                <Button size="sm" icon="send" onClick={() => markSitemapSubmitted(m.id)}>Submit</Button>{" "}
                <Button size="sm" icon="eye" onClick={() => router.push("/urls")}>View URLs</Button>
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
    </>
  );
}
