import { NextRequest,NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export async function POST(req:NextRequest){
  const user=await getSession();
  if(!user) return NextResponse.json({error:"กรุณาเข้าสู่ระบบ LINE"}, {status:401});

  const {athleteIds}=await req.json();
  const round=3; // One event-wide champion prediction, stored under final round.
  if(!Array.isArray(athleteIds)||athleteIds.length!==1||new Set(athleteIds).size!==1)
    return NextResponse.json({error:"กรุณาเลือกผู้เข้าแข่งขัน 1 คน"}, {status:400});

  const client=db();
  const {data:existing}=await client.from("predictions").select("id").eq("line_user_id",user.lineUserId).maybeSingle();
  if(existing) return NextResponse.json({error:"บัญชี LINE นี้ส่งคำทายไปแล้ว"}, {status:409});

  const {data:athletes}=await client.from("athletes").select("id").in("id",athleteIds).eq("active",true);
  if((athletes||[]).length!==1) return NextResponse.json({error:"รายชื่อผู้แข่งขันไม่ถูกต้อง"},{status:400});

  const {error}=await client.from("predictions").insert({line_user_id:user.lineUserId,display_name:user.displayName,round,athlete_ids:athleteIds});
  if(error) return NextResponse.json({error:error.code==="23505"?"บัญชี LINE นี้ส่งคำทายไปแล้ว":error.message},{status:409});
  return NextResponse.json({ok:true});
}
