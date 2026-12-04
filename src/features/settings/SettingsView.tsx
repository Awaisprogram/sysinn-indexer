"use client";

import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CheckField, Field, SelectField } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { useApp } from "@/context/AppContext";
import { useActions } from "@/hooks/useActions";
import type { FormValues } from "@/lib/types";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card">
      <h2 className="mb-3.5">{title}</h2>
      {children}
    </div>
  );
}

const FLAGS = ["emailErrors", "emailWeekly", "inApp"] as const;

export function SettingsView() {
  const { state } = useApp();
  const { submitSettings, resetDemo } = useActions();
  const v = state.settings;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(
      [...data.entries()].filter(([k]) => !(FLAGS as readonly string[]).includes(k)),
    ) as FormValues;
    const flags = { emailErrors: data.has("emailErrors"), emailWeekly: data.has("emailWeekly"), inApp: data.has("inApp") };
    submitSettings(values, flags);
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Preferences are stored in this browser only" />

      {/* Re-keyed so the form always reflects the saved settings (e.g. after "Reset demo"). */}
      <form key={JSON.stringify(v)} onSubmit={onSubmit}>
        <div className="grid g2">
          <Section title="General Settings">
            <Field label="Workspace name" name="workspace" defaultValue={v.workspace} />
            <SelectField label="Timezone" name="timezone" defaultValue={v.timezone} options={["Europe/Oslo", "UTC", "Asia/Karachi"]} />
            <SelectField label="Language" name="language" defaultValue={v.language} options={["English", "Norwegian"]} />
          </Section>
          <Section title="Website Preferences">
            <SelectField label="URLs per page" name="pageSize" defaultValue={v.pageSize} options={["10", "25", "50"]} />
            <SelectField label="Default URL priority" name="defaultPriority" defaultValue={v.defaultPriority} options={["High", "Medium", "Low"]} />
          </Section>
          <Section title="Scan Frequency">
            <SelectField label="Run scans" name="frequency" defaultValue={v.frequency} options={["Manual only", "Daily", "Weekly", "Monthly"]} />
            <Field label="Preferred time" name="scanTime" type="time" defaultValue={v.scanTime} />
          </Section>
          <Section title="Notification Preferences">
            <CheckField label="Email me about new indexing errors" name="emailErrors" defaultChecked={v.emailErrors} />
            <CheckField label="Weekly summary email" name="emailWeekly" defaultChecked={v.emailWeekly} />
            <CheckField label="In-app notifications" name="inApp" defaultChecked={v.inApp} />
          </Section>
          <Section title="Account Settings">
            <Field label="Full name" name="name" type="text" required defaultValue={v.name} />
            <Field label="Email" name="email" type="email" required defaultValue={v.email} />
          </Section>
          <Section title="Demo data">
            <p className="muted mb-3">Restore the original mock data.</p>
            <Button icon="rotate-ccw" onClick={resetDemo}>Reset demo</Button>
          </Section>
        </div>
        <Button type="submit" variant="primary" icon="save">Save settings</Button>
      </form>
    </>
  );
}
