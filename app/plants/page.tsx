import { redirect } from "next/navigation";
import PlantConfiguration from "@/components/PlantConfiguration";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PlantsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");
  return <PlantConfiguration />;
}
