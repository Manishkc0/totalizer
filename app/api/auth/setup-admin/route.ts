import {NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import bcrypt from "bcryptjs";
import {AppRole} from "@prisma/client";
import {prisma} from "@/lib/prisma";
import {createSession} from "@/lib/auth";
import {checkRateLimit,getRequestIdentifier,rateLimitResponse} from "@/lib/rate-limit";
export const runtime="nodejs";
function equalSecret(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export async function POST(req:Request){
 try{
  const limit=checkRateLimit(`setup:${getRequestIdentifier(req)}`,5,60*60*1000);
  if(!limit.allowed)return rateLimitResponse(limit.retryAfter);
  const configured=process.env.ADMIN_SETUP_KEY;
  if(!configured||configured.length<24)return NextResponse.json({error:"Set ADMIN_SETUP_KEY in .env.local first."},{status:503});
  const b=await req.json();const setupKey=String(b.setupKey??"");const name=String(b.name??"").trim();
  const email=String(b.email??"").trim().toLowerCase();const password=String(b.password??"");
  if(!equalSecret(setupKey,configured))return NextResponse.json({error:"Setup key is incorrect."},{status:403});
 if (
  !name ||
  name.length > 100 ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  email.length > 254
) {
  return NextResponse.json(
    { error: "Enter a valid name and email." },
    { status: 400 }
  );
}
  if(password.length<12||password.length>200)return NextResponse.json({error:"Password must contain at least 12 characters."},{status:400});
  if(await prisma.user.count({where:{role:AppRole.SUPER_ADMIN}})>0)return NextResponse.json({error:"Initial admin setup has already been completed."},{status:409});
  const passwordHash=await bcrypt.hash(password,12);
  const user=await prisma.user.create({data:{name,email,passwordHash,role:AppRole.SUPER_ADMIN,mustChangePassword:false}});
  await createSession(user);return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Admin setup failed. Check server terminal."},{status:500});}
}
