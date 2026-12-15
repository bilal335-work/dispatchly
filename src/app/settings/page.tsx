import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  return (
    <AppShell company={user.company} userName={user.name}>
      <SettingsClient initialCompany={user.company} />
    </AppShell>
  );
}
