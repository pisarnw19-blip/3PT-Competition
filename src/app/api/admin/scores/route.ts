import { NextRequest,NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
export async function POST(req:NextRequest){
 const user=await getSession();if(!user?.isAdmin)return NextResponse.json({error:"ไม่มีสิทธิ์ผู้ดูแล"},{status:403});
 const {round,scores}=await req.json();if(![1,2,3].includes(round)||!Array.isArray(scores))return NextResponse.json({error:"ข้อมูลคะแนนไม่ถูกต้อง"},{status:400});
 const client=db();const rows=scores.map(s=>({athlete_id:s.athleteId,round,score:Number(s.score),updated_at:new Date().toISOString()}));
 if(rows.some(r=>!Number.isFinite(r.score)||r.score<0))return NextResponse.json({error:"คะแนนต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป"},{status:400});
 const {data,error}=await client.from("round_scores").upsert(rows,{onConflict:"athlete_id,round"}).select();
 if(error)return NextResponse.json({error:error.message},{status:400});return NextResponse.json({scores:data});
}