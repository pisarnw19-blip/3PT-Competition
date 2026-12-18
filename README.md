# Basketball Dansamrong 32 – 3PT Challenge

Mobile-first Next.js starter for the club's 3-point contest.

## Tournament rules implemented in this starter
- Members sign in with LINE and choose exactly one champion from the full 24-athlete field.
- Each LINE identity can submit only one prediction for the entire event. The server validates the athlete and the database unique index prevents duplicate submissions.
- The actual contest runs Round 1 (24 → 6), Round 2 (6 → 3), and Final (3 → champion).
- Admin updates scores; the public leaderboard receives Supabase Realtime changes.
- After the final, Admin draws one winner from members who predicted the actual champion. A tied first-place score blocks the draw until the organizer resolves the tie.
- Each draw is saved in `winner_draws` with the eligible count and admin identity.

## Setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in Supabase SQL Editor.
3. In Supabase Dashboard → Database → Replication, ensure `athletes` and `round_scores` are enabled for Realtime (the SQL also adds them to the publication).
4. Create a LINE Login channel in LINE Developers. Set the callback URL exactly to `https://YOUR_DOMAIN/api/auth/line/callback` (and localhost callback for local testing).
5. Copy `.env.example` to `.env.local` and fill in Supabase URL, service role key, anon key, LINE channel ID/secret, callback URL, and a long session secret.
6. To obtain an admin LINE User ID: temporarily leave `ADMIN_LINE_USER_IDS` blank, start the site, sign in with the LINE account that should be an administrator, then copy the displayed LINE User ID from the top-right account area. Add that exact value to `ADMIN_LINE_USER_IDS` in `.env.local`. For multiple admins, separate IDs with commas. Restart the app after changing environment variables.
7. Install and run:
   ```bash
   npm install
   npm run dev
   ```
7. Add the 24 competitors from the Admin panel. Any LINE account listed in `ADMIN_LINE_USER_IDS` becomes an admin.

## Deployment
Deploy the Next.js app to Vercel or another Node.js host. Add the same environment variables in the hosting dashboard. Set `LINE_CALLBACK_URL` to the production URL.

## Important production checklist
- Set `SESSION_SECRET` to a unique random value with at least 32 characters.
- Never expose the Supabase service role key in browser variables.
- Restrict Admin LINE IDs to trusted organizers.
- Add a closing time / lock predictions before each round begins.
- Have an organizer verify score entry and tie-break rules before drawing.
- For a high-stakes prize draw, use a server-side cryptographic random source and publish the eligible count and draw audit record. The draw route uses Node.js `crypto.randomInt()` to select one eligible participant.
- The UI displays a live scoreboard and supports LINE login, but does not yet include athlete editing/deletion, direct photo uploads (only image URLs), prediction history, or a full animated segmented wheel. The draw endpoint selects and reveals one eligible winner.
- Confirm local legal and event rules for any prize or entry arrangement.

## Notes
This is a deployable starter source project, not a hosted live website. LINE channel credentials and Supabase project credentials are private setup items and are intentionally not included.


### Lucky wheel animation
The admin draw now loads the eligible correct predictors from the server, animates a green/black segmented wheel for 5.2 seconds, aligns the server-selected winner segment with the pointer, and then reveals the winner. The server remains authoritative for the random selection.
