import "server-only";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "@/lib/prisma";

const COOKIE = "totalizer_session";
const TTL = 60 * 60 * 8;
function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(secret);
}
export async function createSession(user: {id:string; email:string; role:string}) {
  const token = await new SignJWT({email:user.email,role:user.role}).setProtectedHeader({alg:"HS256"})
    .setSubject(user.id).setIssuedAt().setExpirationTime(`${TTL}s`).sign(key());
  (await cookies()).set(COOKIE, token, {httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:TTL});
}
export async function clearSession() {
  (await cookies()).set(COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
}
export async function getCurrentUser() {
  try {
    const token=(await cookies()).get(COOKIE)?.value;
    if(!token) return null;
    const {payload}=await jwtVerify(token,key());
    if(!payload.sub) return null;
    const user=await prisma.user.findUnique({where:{id:payload.sub},select:{id:true,name:true,email:true,role:true,isActive:true,industryId:true}});
    return user?.isActive ? user : null;
  } catch { return null; }
}
