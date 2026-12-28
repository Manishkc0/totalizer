import {NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {prisma} from "@/lib/prisma";
import {createSession} from "@/lib/auth";
import {checkRateLimit,getRequestIdentifier,rateLimitResponse} from "@/lib/rate-limit";
export const runtime="nodejs";
export async function POST(req:Request) {
 try {
  const limit=checkRateLimit(`login:${getRequestIdentifier(req)}`,5,15*60*1000);
  if(!limit.allowed)return rateLimitResponse(limit.retryAfter);
  const b=await req.json(); const email=String(b.email??"").trim().toLowerCase(); const password=String(b.password??"");
  if(!email||!password||email.length>254||password.length>200) return NextResponse.json({error:"Enter a valid email and password."},{status:400});
  const user=await prisma.user.findUnique({where:{email}});
  if(!user||!user.isActive||!await bcrypt.compare(password,user.passwordHash)) return NextResponse.json({error:"Incorrect email or password."},{status:401});
  await createSession(user); return NextResponse.json({ok:true});
 } catch { return NextResponse.json({error:"Login unavailable. Check server configuration."},{status:500}); }
}
