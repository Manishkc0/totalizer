import { redirect } from "next/navigation";
import ReadingSubmission from "@/components/ReadingSubmission";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewReadingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <ReadingSubmission />;
}
