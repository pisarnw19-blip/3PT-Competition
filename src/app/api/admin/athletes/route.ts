import { NextRequest,NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
export async function POST(req:NextRequest){
 const user=await getSession();if(!user?.isAdmin)return NextResponse.json({error:"ไม่มีสิทธิ์ผู้ดูแล"},{status:403});
 const {name,photoUrl}=await req.json();if(!name?.trim())return NextResponse.json({error:"กรุณาระบุชื่อ"},{status:400});
 const client=db();const {data,error}=await client.from("athletes").insert({name:name.trim(),photo_url:photoUrl||null}).select().single();
 if(error)return NextResponse.json({error:error.message},{status:400});return NextResponse.json({athlete:data});
}