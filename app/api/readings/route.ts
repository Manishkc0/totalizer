import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import path from "node:path";
import { unlink } from "node:fs/promises";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveMeterPhoto } from "@/lib/local-photo-storage";
import { checkRateLimit, getRequestIdentifier, rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

const text = (value: FormDataEntryValue | null) => typeof value === "string" ? value.trim() : "";

export async function POST(request: Request) {
  const limit = checkRateLimit(`reading:${getRequestIdentifier(request)}`, 30, 60 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfter);
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!user.isActive) return NextResponse.json({ error: "This account is inactive." }, { status: 403 });
  try {
    const form = await request.formData();
    const industryId = text(form.get("industryId"));
    const plantId = text(form.get("plantId"));
    const meterId = text(form.get("meterId"));
    const capturedAt = new Date(text(form.get("capturedAt")));
    const initialValue = Number(text(form.get("initialValue")));
    const finalValue = Number(text(form.get("finalValue")));
    const latitude = Number(text(form.get("latitude")));
    const longitude = Number(text(form.get("longitude")));
    const photo = form.get("photo");

    if (!industryId || !plantId || !meterId || Number.isNaN(capturedAt.getTime())) return NextResponse.json({ error: "Industry, plant, meter and capture time are required." }, { status: 400 });
    if (!Number.isFinite(initialValue) || !Number.isFinite(finalValue) || initialValue < 0 || finalValue < initialValue) return NextResponse.json({ error: "Final reading must be greater than or equal to the initial reading." }, { status: 400 });
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return NextResponse.json({ error: "A valid GPS latitude and longitude are required." }, { status: 400 });
    if (!(photo instanceof File) || photo.size === 0) return NextResponse.json({ error: "A meter photo is required." }, { status: 400 });
    if (user.role !== "SUPER_ADMIN" && user.industryId !== industryId) return NextResponse.json({ error: "You can only submit readings for your assigned industry." }, { status: 403 });

    const plant = await prisma.plant.findFirst({ where: { id: plantId, industryId, isEnabled: true }, select: { id: true, meters: { where: { id: meterId, isEnabled: true }, select: { id: true } } } });
    if (!plant || plant.meters.length === 0) return NextResponse.json({ error: "The selected plant or meter is unavailable." }, { status: 400 });

    const photoPath = await saveMeterPhoto({ industryId, file: photo });
    try {
      const reading = await prisma.reading.create({ data: { industryId, plantId, meterId, operatorId: user.id, capturedAt, initialValue: new Prisma.Decimal(initialValue), finalValue: new Prisma.Decimal(finalValue), consumption: new Prisma.Decimal(finalValue - initialValue), latitude, longitude, photoPath }, select: { id: true, status: true } });
      return NextResponse.json({ ok: true, reading }, { status: 201 });
    } catch (error) {
      await unlink(path.join(process.cwd(), "data", "uploads", photoPath)).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) return NextResponse.json({ error: "Reading could not be saved. Verify the selected plant and meter." }, { status: 400 });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Reading submission failed." }, { status: 500 });
  }
}
