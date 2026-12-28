import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AppRole, Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== AppRole.SUPER_ADMIN) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  const [users, industries] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, role: true, isActive: true, mustChangePassword: true, createdAt: true, industry: { select: { name: true, clientCode: true } } } }),
    prisma.industry.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, clientCode: true } }),
  ]);
  return NextResponse.json({ users, industries });
}

export async function POST(request: Request) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = String(body.role ?? "").toUpperCase();
    const industryId = String(body.industryId ?? "");
    if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return NextResponse.json({ error: "Enter a valid name and email." }, { status: 400 });
    if (!Object.values(AppRole).includes(role as AppRole) || role === AppRole.SUPER_ADMIN) return NextResponse.json({ error: "Only Industry Admin and Operator accounts can be created here." }, { status: 400 });
    if (password.length < 12 || password.length > 200) return NextResponse.json({ error: "Password must contain at least 12 characters." }, { status: 400 });
    if (!industryId) return NextResponse.json({ error: "Industry assignment is required." }, { status: 400 });
    const industry = await prisma.industry.findFirst({ where: { id: industryId, isActive: true }, select: { id: true } });
    if (!industry) return NextResponse.json({ error: "Selected industry is unavailable." }, { status: 400 });
    const user = await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12), role: role as AppRole, industryId, mustChangePassword: true }, select: { id: true, name: true, email: true, role: true } });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "That email address is already registered." }, { status: 409 });
    return NextResponse.json({ error: "Account creation failed." }, { status: 500 });
  }
}
