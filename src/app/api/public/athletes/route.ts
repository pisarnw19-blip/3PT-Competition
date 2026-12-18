import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
export async function GET(){const {data,error}=await db().from("athletes").select("*").order("seed");if(error)return NextResponse.json({error:error.message},{status:400});return NextResponse.json({athletes:data});}