# Office Crush Cup

Mobile-friendly office-vibe game with a shared, live leaderboard.

- **Frontend:** static `index.html` (no build step).
- **Database:** Supabase Postgres (free tier). Realtime pushes changes to every open browser.
- **API:** Vercel serverless functions in `api/` handle all writes using a server-only key.

## Security model
- Browsers get only the public read-only key (via `/api/config`). Row Level Security allows `SELECT` only.
- Adding / re-rating a company goes through `POST /api/scores` (validated: name 1–100 chars, score integer 1–10).
- Deleting a company or resetting requires `ADMIN_PASSCODE`, checked server-side.
- Company names are unique case-insensitively; re-entering a company updates its score.

## Setup
1. Create a free Supabase project. In **SQL Editor**, run `supabase/schema.sql` (safe to re-run; it includes the table GRANTs newer projects need).
2. In Vercel → Project → Settings → Environment Variables, add the four variables listed in `.env.example`.
3. Redeploy. Vercel settings: Framework Preset *Other*, no build command, repository root as output.

Keep it light-hearted: no individual employee names, photos or profiles.
