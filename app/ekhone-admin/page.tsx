import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { auth } from "@/lib/auth";
import { readContent } from "@/lib/content";
import { listLeads } from "@/lib/leads";
import { settingsView } from "@/lib/settings";
import { Dashboard } from "./dashboard";
import { Login } from "./login";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  await connection();
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return <Login />;
  const [leads, content, settings] = await Promise.all([listLeads("", 1), readContent(), settingsView()]);
  return (
    <Dashboard leads={leads} content={content.content} version={content.version} settings={settings}
      email={session.user.email} twoFactor={!!session.user.twoFactorEnabled} />
  );
}
