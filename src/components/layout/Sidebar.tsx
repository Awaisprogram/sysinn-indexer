"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { MANAGEMENT_START, NAV } from "@/lib/constants";
import { cn } from "@/lib/format";

export function Sidebar() {
  const pathname = usePathname();
  const { state } = useApp();

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">
          <Icon name="compass" />
        </span>
        Sysinn Indexers
      </div>

      <nav className="nav">
        <div className="nav-label">Main</div>
        {NAV.map((item, i) => (
          <Fragment key={item.href}>
            {i === MANAGEMENT_START && <div className="nav-label">Management</div>}
            <Link href={item.href} className={cn(pathname === item.href && "active")}>
              <Icon name={item.icon} />
              {item.label}
            </Link>
          </Fragment>
        ))}
      </nav>

      <div className="side-foot">
        <div className="user">
          <span className="avatar">{initials(state.settings.name)}</span>
          <div>
            <b>{state.settings.name}</b>
            <div className="small muted">Workspace admin</div>
          </div>
        </div>
        <div className="nav">
          <Link href="/settings">
            <Icon name="user-cog" />
            Account settings
          </Link>
        </div>
        <div className="small muted px-2 py-1.5">Version 1.0 · Demo data</div>
      </div>
    </aside>
  );
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
