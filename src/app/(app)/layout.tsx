import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { isServerAuthenticated } from "@/lib/session";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authenticated = await isServerAuthenticated();
  if (!authenticated) {
    redirect("/login");
  }

  return <AppShell>{children}</AppShell>;
}
