import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SetupForm from "@/components/SetupForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const superAdminExists = await prisma.user.count({ where: { role: "SUPER_ADMIN" } }) > 0;
  if (superAdminExists) redirect("/login");
  return <SetupForm />;
}
