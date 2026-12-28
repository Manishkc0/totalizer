import { redirect } from "next/navigation";
import IndustryRegistrationForm from "@/components/IndustryRegistrationForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewIndustryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");
  return <IndustryRegistrationForm />;
}
