"use client";

import type { FormEvent, ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Fields";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useActions } from "@/hooks/useActions";
import type { FormValues } from "@/lib/types";

interface IntegrationCardProps {
  icon: IconName;
  status: ReactNode;
  title: string;
  description: string;
  onSubmit: (values: FormValues, form: HTMLFormElement) => void;
  children: ReactNode;
}

function IntegrationCard({ icon, status, title, description, onSubmit, children }: IntegrationCardProps) {
  const handle = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    onSubmit(Object.fromEntries(new FormData(form)) as FormValues, form);
  };
  return (
    <form className="card" onSubmit={handle}>
      <div className="row between">
        <span className="ico"><Icon name={icon} /></span>
        {status}
      </div>
      <h2 className="mt-3 mb-1">{title}</h2>
      <p className="muted small mb-3">{description}</p>
      {children}
    </form>
  );
}

export function IntegrationsView() {
  const { state, site: s } = useApp();
  const { submitGsc, submitWordPress, submitXml, disconnectGoogle } = useActions();
  const maps = state.sitemaps.filter((m) => m.site === s.id);

  return (
    <>
      <PageHeader title="Integrations" subtitle={`Mock connections for ${s.domain}. Nothing is sent anywhere.`} />

      <div className="grid g3">
        <IntegrationCard
          key={`gsc-${s.id}-${s.property}-${s.connected}`}
          icon="search"
          status={s.connected ? <Badge tone="green">Connected (mock)</Badge> : <Badge tone="orange">Not connected</Badge>}
          title="Google Search Console"
          description="Read index status and manage sitemaps."
          onSubmit={submitGsc}
        >
          <Field label="Selected property" name="property" type="text" required defaultValue={s.property || "sc-domain:" + s.domain} />
          {s.connected ? (
            <Button icon="unplug" onClick={disconnectGoogle}>Disconnect</Button>
          ) : (
            <Button type="submit" variant="primary" icon="log-in">Connect Google Account</Button>
          )}
        </IntegrationCard>

        <IntegrationCard
          key={`wp-${s.id}-${s.wpUrl}`}
          icon="blocks"
          status={s.wp ? <Badge tone="green">Connected (mock)</Badge> : <Badge>Optional</Badge>}
          title="WordPress"
          description="Optional REST API connection. Other platforms work through sitemaps."
          onSubmit={(v, form) => {
            submitWordPress(v);
            form.reset();
          }}
        >
          <Field label="Website URL" name="url" type="url" required defaultValue={s.wpUrl || "https://" + s.domain} />
          <Field label="Application Password" name="password" type="password" required autoComplete="off" placeholder="Demo only, never saved" />
          <Button type="submit" icon="plug">Test connection</Button>
        </IntegrationCard>

        <IntegrationCard
          key={`xml-${s.id}-${maps[0]?.url}`}
          icon="map"
          status={maps.some((m) => m.count) ? <Badge tone="green">Fetched</Badge> : <Badge tone="orange">Not fetched</Badge>}
          title="Sitemap Integration"
          description="Works with any technology that publishes XML sitemaps."
          onSubmit={submitXml}
        >
          <Field label="XML Sitemap URL" name="url" type="url" required defaultValue={maps[0]?.url ?? "https://" + s.domain + "/sitemap.xml"} />
          <Button type="submit" icon="download">Fetch sitemap</Button>
        </IntegrationCard>
      </div>
    </>
  );
}
