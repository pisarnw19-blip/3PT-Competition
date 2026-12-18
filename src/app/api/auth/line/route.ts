import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
export async function GET() {
  const state = randomBytes(24).toString("hex");
  (await cookies()).set("line_oauth_state", state, { httpOnly:true, secure:process.env.NODE_ENV==="production", sameSite:"lax", path:"/", maxAge:600 });
  const params = new URLSearchParams({ response_type:"code", client_id:process.env.LINE_CHANNEL_ID||"", redirect_uri:process.env.LINE_CALLBACK_URL||"", state, scope:"profile openid" });
  return NextResponse.redirect("https://access.line.me/oauth2/v2.1/authorize?"+params.toString());
}