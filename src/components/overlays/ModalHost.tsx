"use client";

import { Badge } from "@/components/ui/Badge";
import { Field, SelectField } from "@/components/ui/Fields";
import { useApp } from "@/context/AppContext";
import { useUi, type ModalState } from "@/context/UiContext";
import { useActions } from "@/hooks/useActions";
import { buildAuditRows } from "@/lib/audit";
import { PLATFORMS, SEVERITY_TONE } from "@/lib/constants";
import { num } from "@/lib/format";
import { Modal, ModalForm } from "./Modal";

/** Renders whichever modal is currently open. */
export function ModalHost({ modal }: { modal: ModalState }) {
  switch (modal.kind) {
    case "scan":
      return <ScanModal />;
    case "addSite":
      return <AddSiteModal />;
    case "sitemap":
      return <ImportSitemapModal />;
    case "inspect":
      return <InspectModal />;
    case "help":
      return <HelpModal />;
    case "issue":
      return <IssueModal index={modal.index} />;
  }
}

function ScanModal() {
  const { state } = useApp();
  const { submitNewScan } = useActions();
  return (
    <Modal title="Run New Scan">
      <ModalForm submitLabel="Start scan" onSubmit={submitNewScan}>
        <SelectField label="Website" name="site" defaultValue={state.current} options={state.sites.map((s) => [s.id, s.domain])} />
        <SelectField label="Scan Type" name="type" defaultValue="Full scan" options={["Full scan", "URL inspection", "SEO audit", "Sitemap fetch"]} />
      </ModalForm>
    </Modal>
  );
}

function AddSiteModal() {
  const { submitAddSite } = useActions();
  return (
    <Modal title="Add Website">
      <ModalForm submitLabel="Add website" onSubmit={submitAddSite}>
        <Field label="Website Name" name="name" required />
        <Field label="Website URL" name="url" type="url" required placeholder="https://example.com" />
        <Field label="Sitemap URL" name="sitemap" type="url" placeholder="https://example.com/sitemap.xml" />
        <SelectField label="Platform" name="platform" defaultValue="WordPress" options={PLATFORMS} />
        <Field label="Google Search Console Property" name="property" placeholder="sc-domain:example.com" />
      </ModalForm>
    </Modal>
  );
}

function ImportSitemapModal() {
  const { site } = useApp();
  const { submitImportSitemap } = useActions();
  return (
    <Modal title="Import Sitemap">
      <ModalForm submitLabel="Import sitemap" onSubmit={submitImportSitemap}>
        <Field label="Sitemap URL" name="url" type="url" required defaultValue={`https://${site.domain}/`} />
        <SelectField
          label="Sitemap Type"
          name="type"
          defaultValue="XML"
          options={["XML", "Sitemap index", "Image sitemap", "Video sitemap", "News sitemap"]}
        />
        <p className="muted small mb-3.5">Import is simulated. Newly found URLs start as “Unknown”.</p>
      </ModalForm>
    </Modal>
  );
}

function InspectModal() {
  const { submitInspect } = useActions();
  return (
    <Modal title="Inspect URL">
      <ModalForm submitLabel="Open inspection" onSubmit={submitInspect}>
        <Field label="URL or path" name="url" required defaultValue="/en/psykiater/oslo" />
      </ModalForm>
    </Modal>
  );
}

function HelpModal() {
  return (
    <Modal title="Help & indexing facts">
      <div className="list">
        <div>The URL Inspection API reports index information. It has no general Request Indexing endpoint.</div>
        <div>Google’s Indexing API is only for eligible JobPosting and livestream pages.</div>
        <div>Sitemaps help discovery but do not guarantee indexing.</div>
        <div>IndexPilot cannot force Google to index pages.</div>
      </div>
    </Modal>
  );
}

function IssueModal({ index }: { index: number }) {
  const { state, urls } = useApp();
  const { openDrawer } = useUi();
  const row = buildAuditRows(urls, state.current)[index];
  if (!row) return null;

  return (
    <Modal title={row.name}>
      <p>
        <Badge tone={SEVERITY_TONE[row.severity]}>{row.severity}</Badge>{" "}
        <span className="muted">{num(row.hit.length)} affected URL(s)</span>
      </p>
      <h2 className="mt-4 mb-1.5">Recommended fix</h2>
      <p>{row.fix}</p>
      {row.hit.length > 0 && (
        <>
          <h2 className="mt-4 mb-1.5">Example URLs</h2>
          <div className="list">
            {row.hit.slice(0, 5).map((u) => (
              <div key={u.path}>
                <button type="button" className="link" onClick={() => openDrawer(u.path)}>
                  {u.path}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
