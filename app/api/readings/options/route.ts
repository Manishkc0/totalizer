import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const industries = await prisma.industry.findMany({
    where: user.role === "SUPER_ADMIN" ? { isActive: true } : { id: user.industryId ?? "", isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, clientCode: true, plants: { where: { isEnabled: true }, orderBy: { type: "asc" }, select: { id: true, name: true, type: true, meters: { where: { isEnabled: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, key: true, unit: true } } } } },
  });
  return NextResponse.json({ industries });
}
