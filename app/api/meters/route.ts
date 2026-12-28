import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  try {
    const body = await request.json();
    const plantId = String(body.plantId ?? "");
    const key = String(body.key ?? "").trim().toLowerCase();
    const name = String(body.name ?? "").trim();
    const unit = String(body.unit ?? "KL").trim().toUpperCase();
    const sortOrder = Number(body.sortOrder ?? 0);
    if (!plantId || !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(key)) return NextResponse.json({ error: "Meter key must use 2–40 lowercase letters, numbers, hyphens or underscores." }, { status: 400 });
    if (!name || name.length > 120 || !unit || unit.length > 12) return NextResponse.json({ error: "Meter name and unit are required." }, { status: 400 });
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 999) return NextResponse.json({ error: "Sort order must be a whole number from 0 to 999." }, { status: 400 });
    const meter = await prisma.meter.create({ data: { plantId, key, name, unit, sortOrder }, select: { id: true, key: true, name: true, unit: true } });
    return NextResponse.json({ ok: true, meter }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "That meter key already exists on this plant." }, { status: 409 });
    return NextResponse.json({ error: "Meter creation failed." }, { status: 500 });
  }
}
