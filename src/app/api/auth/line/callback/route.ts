import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { setSession } from "@/lib/session";
export async function GET(req:NextRequest) {
  const code=req.nextUrl.searchParams.get("code"), state=req.nextUrl.searchParams.get("state");
  const jar=await cookies(), expected=jar.get("line_oauth_state")?.value;
  if(!code||!state||!expected||state!==expected) return NextResponse.redirect(new URL("/?login=failed",req.url));
  try {
    const tokenRes=await fetch("https://api.line.me/oauth2/v2.1/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:process.env.LINE_CALLBACK_URL||"",client_id:process.env.LINE_CHANNEL_ID||"",client_secret:process.env.LINE_CHANNEL_SECRET||""})});
    const token=await tokenRes.json(); if(!token.access_token) throw new Error("LINE token exchange failed");
    const profileRes=await fetch("https://api.line.me/v2/profile",{headers:{Authorization:`Bearer ${token.access_token}`}});
    const profile=await profileRes.json(); if(!profile.userId) throw new Error("LINE profile unavailable");
    const admins=(process.env.ADMIN_LINE_USER_IDS||"").split(",").map(x=>x.trim()).filter(Boolean);
    await setSession({lineUserId:profile.userId,displayName:profile.displayName,pictureUrl:profile.pictureUrl,isAdmin:admins.includes(profile.userId)});
    jar.delete("line_oauth_state");
    return NextResponse.redirect(new URL("/",req.url));
  } catch { return NextResponse.redirect(new URL("/?login=failed",req.url)); }
}