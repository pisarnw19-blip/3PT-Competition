import { NextRequest,NextResponse } from "next/server";
import { randomInt } from "crypto";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export async function POST(_req:NextRequest){
  const user=await getSession();
  if(!user?.isAdmin) return NextResponse.json({error:"ไม่มีสิทธิ์ผู้ดูแล"},{status:403});

  const round=3;
  const client=db();
  const {data:predictions,error:pErr}=await client.from("predictions").select("*").eq("round",round);
  const {data:scores,error:sErr}=await client.from("round_scores").select("athlete_id,score").eq("round",round);
  if(pErr||sErr) return NextResponse.json({error:pErr?.message||sErr?.message},{status:400});

  const ranked=[...(scores||[])].sort((a,b)=>b.score-a.score);
  if(!ranked.length) return NextResponse.json({error:"ยังไม่มีคะแนนรอบชิงชนะเลิศ"},{status:400});
  const topScore=ranked[0].score;
  const topAthletes=ranked.filter(x=>x.score===topScore);
  if(topAthletes.length!==1) return NextResponse.json({error:"คะแนนอันดับ 1 เสมอกัน กรุณาจัดการชู้ตตัดสินและอัปเดตคะแนนรอบชิงก่อนสุ่มวงล้อ"},{status:409});

  const championId=topAthletes[0].athlete_id;
  const eligible=(predictions||[]).filter(p=>Array.isArray(p.athlete_ids)&&p.athlete_ids.length===1&&p.athlete_ids[0]===championId);
  if(!eligible.length) return NextResponse.json({error:"ไม่มีผู้ทายแชมป์ถูกต้อง จึงไม่มีรายชื่อสำหรับวงล้อ"},{status:404});

  const winner=eligible[randomInt(eligible.length)];
  const {data:draw,error:dErr}=await client.from("winner_draws").insert({
    round,winner_line_user_id:winner.line_user_id,winner_display_name:winner.display_name,
    eligible_count:eligible.length,drawn_by:user.lineUserId
  }).select().single();
  if(dErr) return NextResponse.json({error:dErr.message},{status:400});

  return NextResponse.json({
    winner:{display_name:winner.display_name},
    eligibleCount:eligible.length,
    eligibleNames:eligible.map((entry:any)=>entry.display_name),
    winnerIndex:eligible.findIndex((entry:any)=>entry.line_user_id===winner.line_user_id),
    championAthleteId:championId,
    draw
  });
}
