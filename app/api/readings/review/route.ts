import { NextResponse } from "next/server";
import { AppRole, Prisma, ReadingStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function reviewer() {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (user.role !== AppRole.SUPER_ADMIN && user.role !== AppRole.INDUSTRY_ADMIN) return { error: NextResponse.json({ error: "Verification access required." }, { status: 403 }) };
  return { user };
}

export async function GET() {
  const auth = await reviewer();
  if (auth.error) return auth.error;
  const readings = await prisma.reading.findMany({
    where: { status: { in: [ReadingStatus.SUBMITTED, ReadingStatus.NEEDS_REVIEW] }, ...(auth.user.role === AppRole.INDUSTRY_ADMIN ? { industryId: auth.user.industryId ?? "" } : {}) },
    orderBy: { capturedAt: "desc" },
    take: 100,
    select: { id: true, capturedAt: true, initialValue: true, finalValue: true, consumption: true, latitude: true, longitude: true, photoPath: true, status: true, industry: { select: { name: true, clientCode: true } }, plant: { select: { type: true, name: true } }, meter: { select: { name: true, unit: true } }, operator: { select: { name: true, email: true } }, auditLogs: { orderBy: { createdAt: "desc" }, take: 1, select: { reason: true, createdAt: true } } },
  });
  return NextResponse.json({ readings: readings.map((reading) => ({ ...reading, initialValue: reading.initialValue.toString(), finalValue: reading.finalValue.toString(), consumption: reading.consumption.toString() })) });
}

export async function POST(request: Request) {
  const auth = await reviewer();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const readingId = String(body.readingId ?? "");
    const status = String(body.status ?? "").toUpperCase();
    const reason = String(body.reason ?? "").trim();
    if (!readingId || (status !== ReadingStatus.VERIFIED && status !== ReadingStatus.NEEDS_REVIEW)) return NextResponse.json({ error: "Choose a valid verification action." }, { status: 400 });
    if (status === ReadingStatus.NEEDS_REVIEW && (!reason || reason.length > 500)) return NextResponse.json({ error: "A review reason of up to 500 characters is required." }, { status: 400 });
    const reading = await prisma.reading.findFirst({ where: { id: readingId, status: { in: [ReadingStatus.SUBMITTED, ReadingStatus.NEEDS_REVIEW] }, ...(auth.user.role === AppRole.INDUSTRY_ADMIN ? { industryId: auth.user.industryId ?? "" } : {}) }, select: { id: true, industryId: true, status: true } });
    if (!reading) return NextResponse.json({ error: "Reading is unavailable or already processed." }, { status: 404 });
    await prisma.$transaction([
      prisma.reading.update({ where: { id: reading.id }, data: { status: status as ReadingStatus } }),
      prisma.auditLog.create({ data: { industryId: reading.industryId, readingId: reading.id, actorId: auth.user.id, action: status === ReadingStatus.VERIFIED ? "VERIFY_READING" : "REQUEST_REVIEW", fieldName: "status", oldValue: reading.status, newValue: status, reason: reason || null } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) return NextResponse.json({ error: "The reading could not be updated." }, { status: 400 });
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
