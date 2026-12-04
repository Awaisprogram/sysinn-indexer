# IndexPilot – Google Indexing & SEO Monitor

Next.js (App Router, `src/` layout) + Tailwind CSS v4 + TypeScript port of the original single-file `index.html` prototype.
All data is mock data kept in `localStorage` (`indexpilot.v1`, same key as the original); there are no network/API calls.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000  (redirects to /overview)
npm run build && npm start
npm run typecheck
```

Requires Node 20.9+.

## Structure

```
src/
  app/
    layout.tsx, globals.css       Root layout, design tokens + component classes
    page.tsx                      Redirects "/" -> "/overview"
    (app)/layout.tsx              Providers + AppShell for every dashboard page
    (app)/<route>/page.tsx        overview, websites, urls, monitor, sitemaps, audit,
                                  history, integrations, settings (thin server components)
  features/<route>/*View.tsx      One client view per page (+ UrlTable)
  components/
    layout/                       AppShell, Sidebar, Topbar, NotificationsPopover
    overlays/                     Overlay, Modal/ModalForm, ModalHost, UrlDrawer
    charts/                       DonutChart, TrendChart (Chart.js)
    ui/                           Button, Badge, DataTable, Fields, Note, PageHeader, Icon
  context/
    AppContext.tsx                Persisted state, scan simulation, URL filters/selection
    UiContext.tsx                 Toasts, modal, drawer, popover, mobile nav
  hooks/
    useActions.ts                 Every user action (scans, sitemaps, inspect, export, forms)
    useChart.ts                   Chart.js lifecycle + theme colours
  lib/                            types, constants, data (defaults + mock URL generator),
                                  audit checks, csv, formatters
```

## Notes

- **Routing:** the original hash routes (`#urls`) are now real routes (`/urls`).
- **Theming:** design tokens are CSS variables in `globals.css` (light + `[data-theme="dark"]`), also exposed
  to Tailwind via `@theme` (`bg-card`, `text-muted`, `border-line`, `text-brand`, …). A tiny inline script applies
  the saved theme before first paint.
- **Styling:** the original component classes (`.card`, `.btn`, `.badge`, `.table-wrap`, …) live in
  `@layer components`, so Tailwind utilities can still override them; one-off spacing uses utilities.
- **State:** components mutate state through `update(draft => …)`, which clones, persists and re-renders.
  State is loaded after mount, so the app renders client-side only (no SSR/hydration mismatch with date-based mock data).
