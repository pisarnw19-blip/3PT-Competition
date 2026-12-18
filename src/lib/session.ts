import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const COOKIE = "ds32_session";
function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(value);
}
export type UserSession = { lineUserId: string; displayName: string; pictureUrl?: string; isAdmin: boolean };
export async function setSession(user: UserSession) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function getSession(): Promise<UserSession | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try { return (await jwtVerify(token, secret())).payload as unknown as UserSession; } catch { return null; }
}
export async function clearSession() { (await cookies()).delete(COOKIE); }