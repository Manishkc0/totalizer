import { NextResponse } from "next/server";
import { Prisma, PlantType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const validPlantTypes = new Set(Object.values(PlantType));

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value: string) {
  return /^\+?[0-9 ()-]{7,20}$/.test(value);
}

export async function POST(request: Request) {
  const actor = await getCurrentUser();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const contactMobile = String(body.contactMobile ?? "").trim();
    const companyEmail = String(body.companyEmail ?? "").trim().toLowerCase();
    const clientCode = String(body.clientCode ?? "").trim().toUpperCase();
    const plantTypes = Array.isArray(body.plantTypes)
      ? [...new Set(body.plantTypes.map((value: unknown) => String(value).toUpperCase()))]
      : [];

    if (!name || name.length > 150) {
      return NextResponse.json({ error: "Industry name is required and must be 150 characters or fewer." }, { status: 400 });
    }
    if (!isPhone(contactMobile)) {
      return NextResponse.json({ error: "Enter a valid contact mobile number." }, { status: 400 });
    }
    if (!isEmail(companyEmail) || companyEmail.length > 254) {
      return NextResponse.json({ error: "Enter a valid company email address." }, { status: 400 });
    }
    if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(clientCode)) {
      return NextResponse.json({ error: "Client code must be 3–32 characters using letters, numbers, hyphens or underscores." }, { status: 400 });
    }
    if (plantTypes.length === 0 || plantTypes.some((type) => !validPlantTypes.has(type as PlantType))) {
      return NextResponse.json({ error: "Select at least one valid plant type." }, { status: 400 });
    }

    const industry = await prisma.$transaction(async (tx) => {
      const created = await tx.industry.create({
        data: {
          name,
          contactMobile,
          companyEmail,
          clientCode,
          plants: {
            create: plantTypes.map((type) => ({
              type: type as PlantType,
              name: `${type} Plant`,
            })),
          },
        },
        select: { id: true, name: true, clientCode: true, plants: { select: { type: true } } },
      });
      return created;
    });

    return NextResponse.json({ ok: true, industry }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "That client code is already registered." }, { status: 409 });
    }
    return NextResponse.json({ error: "Industry registration failed. Check the server configuration." }, { status: 500 });
  }
}
