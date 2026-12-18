import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import ContestApp from "./ui";
export const dynamic = "force-dynamic";
export default async function Home() {
  let athletes: any[] = [], scores: any[] = [], predictionsCount = 0;
  let setupError = "";
  try {
    const client = db();
    const [a, s, p] = await Promise.all([
      client.from("athletes").select("*").order("seed", { ascending: true }),
      client.from("round_scores").select("*").order("round"),
      client.from("predictions").select("id", { count: "exact", head: true })
    ]);
    if (a.error || s.error || p.error) throw new Error(a.error?.message || s.error?.message || p.error?.message);
    athletes = a.data || []; scores = s.data || []; predictionsCount = p.count || 0;
  } catch (e) { setupError = e instanceof Error ? e.message : "Database is not configured"; }
  return <ContestApp initialAthletes={athletes} initialScores={scores} predictionsCount={predictionsCount} setupError={setupError} user={await getSession()} />;
}