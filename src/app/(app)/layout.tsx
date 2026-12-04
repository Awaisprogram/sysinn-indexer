import { AppShell } from "@/components/layout/AppShell";
import { AppProvider } from "@/context/AppContext";
import { UiProvider } from "@/context/UiContext";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UiProvider>
      <AppProvider>
        <AppShell>{children}</AppShell>
      </AppProvider>
    </UiProvider>
  );
}
