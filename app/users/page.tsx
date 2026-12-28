import { redirect } from "next/navigation";
import UsersManagement from "@/components/UsersManagement";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");
  return <UsersManagement />;
}
