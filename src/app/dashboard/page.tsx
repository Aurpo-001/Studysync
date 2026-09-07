import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import WorkspaceApp from "@/components/WorkspaceApp";

export const metadata: Metadata = { title: "Workspace" };

export default async function DashboardPage() {
  if (!(await getCurrentUser())) redirect("/sign-in");
  return <WorkspaceApp />;
}
