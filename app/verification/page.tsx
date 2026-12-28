import { redirect } from "next/navigation";
import VerificationQueue from "@/components/VerificationQueue";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function VerificationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "OPERATOR") redirect("/");
  return <VerificationQueue />;
}
