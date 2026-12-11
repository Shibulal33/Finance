import { connection } from "next/server";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { getCurrentUser } from "@/lib/auth";
import { getDashboard } from "@/services/dashboardService";

export const metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const user = await getCurrentUser();
  const params = await searchParams;
  const month = typeof params.month === "string" ? params.month : undefined;
  const data = await getDashboard(user.id, month);
  return <DashboardView data={data} />;
}
