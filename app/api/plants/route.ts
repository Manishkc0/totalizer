import { NextResponse } from "next/server";
import { Prisma, PlantType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (user.role !== "SUPER_ADMIN") return { response: NextResponse.json({ error: "Super Admin access required." }, { status: 403 }) };
  return { user };
}

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.response) return auth.response;
  const industries = await prisma.industry.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      clientCode: true,
      plants: {
        orderBy: { type: "asc" },
        select: { id: true, name: true, type: true, isEnabled: true, meters: { orderBy: { sortOrder: "asc" }, select: { id: true, key: true, name: true, unit: true, sortOrder: true, isEnabled: true } } },
      },
    },
  });
  return NextResponse.json({ industries });
}

export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const industryId = String(body.industryId ?? "");
    const type = String(body.type ?? "").toUpperCase();
    const name = String(body.name ?? "").trim();
    if (!industryId || !Object.values(PlantType).includes(type as PlantType)) return NextResponse.json({ error: "Select a valid industry and plant type." }, { status: 400 });
    if (!name || name.length > 120) return NextResponse.json({ error: "Plant name is required and must be 120 characters or fewer." }, { status: 400 });
    const plant = await prisma.plant.create({ data: { industryId, type: type as PlantType, name }, select: { id: true, name: true, type: true } });
    return NextResponse.json({ ok: true, plant }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "This industry already has a plant of that type." }, { status: 409 });
    return NextResponse.json({ error: "Plant creation failed." }, { status: 500 });
  }
}
