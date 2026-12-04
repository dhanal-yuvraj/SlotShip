# SlotShip

A directory where hackathon teams and side projects post **open slots**, and students, developers and designers post **live availability**. Apply to a slot with a pinned project, or invite a builder straight into one. Accepting fills the slot, adds them to the roster and opens the team room. Once the team ships, teammates vouch for each other.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind · Prisma + PostgreSQL · Auth.js v5 (GitHub OAuth + email/password) · GA4 + PostHog + Microsoft Clarity · Recharts · `next/og` share cards.

## Local setup

```bash
cp .env.example .env          # set DATABASE_URL and DIRECT_URL (same value for local Postgres)
npm install                   # also runs `prisma generate`
npx prisma migrate dev --name init
npx prisma db seed            # prints the admin password + a shared demo-builder password
npm run dev                   # http://localhost:3000
npm run typecheck             # tsc --noEmit
npm test                      # focused unit tests
```

Everything except `DATABASE_URL` / `DIRECT_URL` can stay blank in local dev:

| Left blank | What happens |
|---|---|
| `NEXTAUTH_SECRET` | A temporary per-process secret is used in dev (sessions reset on restart). Required in production. |
| `GITHUB_CLIENT_ID/SECRET` | The GitHub button is hidden; email/password still works. |
| `ADMIN_EMAIL/PASSWORD` | Seed creates `admin@slotship.local` with a random password printed to the console. |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_CLARITY_ID` | That tool doesn't load; `trackEvent` becomes a no-op for it; `/admin` shows it as NOT CONFIGURED. |

GitHub OAuth callback URL: `http://localhost:3000/api/auth/callback/github`.

## Production deployment (Vercel)

Use Node.js 22. In Vercel's Production environment, configure `DATABASE_URL` (pooled PostgreSQL URL), `DIRECT_URL` (direct connection for migrations), `NEXTAUTH_SECRET` or `AUTH_SECRET`, `NEXTAUTH_URL`, and `NEXT_PUBLIC_APP_URL`. Set the two public URLs to the deployed HTTPS origin and set GitHub OAuth callback URLs and analytics keys for that domain as needed. Do not commit `.env` files; add values through Vercel's environment settings. The app fails fast if its production URLs or authentication secret are missing or insecure.

Vercel runs `npm run verify && npm run build`; `verify` runs ESLint, TypeScript, and unit tests. Apply committed schema migrations to the Production database with `npm run db:deploy` as a separate release step before serving code that depends on the migration. Keep Preview and Development database variables separate from Production.

Enable Vercel Firewall rate limits for `/api/auth/*` and write endpoints, and enable automated backups/point-in-time recovery with your PostgreSQL provider. Test a database restore before launch. The database provider is not configured in this repository, so its backup policy, TLS requirements, and connection limits must be confirmed in that provider's console.

## Try the two-way flow

1. Sign in as a seeded builder (e.g. `ananya.iyer@example.com`, demo password from the seed output). She leads **Kisan Kavach** and has two pending applications in `/inbox`. Accept one → the slot flips to FILLED and the team room unlocks.
2. Sign up a new account, set availability, add a project, then apply to an open slot from the homepage board.
3. As a lead, go to `/builders`, filter, and **Invite to slot** — the invite expires in 24h.
4. Mark a team completed from its page → Ship Scores update and the vouch panel appears.
5. Sign in as the admin → `/admin`.

## Folder structure

```
app/
  layout.tsx                 fonts, header, GA4 (conditional), PostHog provider, Clarity
  page.tsx                   editorial header → Open Team Slots / Available Builders tabs
  teams/                     board · new · [id] (slots, roster, share card, vouches) · [id]/edit · [id]/chat
  builders/                  available-builders directory
  u/[username]/              public builder profile
  settings/profile/          availability (14-day expiry), profile, projects + Sync Top Repos
  inbox/                     received · sent · my teams
  lobbies/                   event lobbies + [slug] hub
  login/ signup/             Auth.js credentials + GitHub
  admin/                     RBAC layout · overview (KPIs, charts, analytics strip, feed) · users · teams · lobbies
  api/auth/[...nextauth]/    Auth.js handlers
  api/og/team/[id]/          1200×630 share card (next/og = @vercel/og)
  api/teams/[id]/messages/   team chat (GET poll / POST)
components/
  analytics/                 PostHogProvider, ClarityScript, SignupTracker
  admin/ auth/ board/ builders/ chat/ inbox/ layout/ lobbies/ profile/ teams/ ui/
lib/
  actions/                   server actions: auth, profile, teams, matching, team-room, vouch, lobbies, admin
  analytics.ts               trackEvent → GA4 + PostHog (never throws)
  analytics-config.ts        admin status/quick-launch config
  session.ts                 getCurrentUser / requireUser / requireAdmin / action gates
  queries.ts                 board, directory, viewer context, inbox counts
  admin-metrics.ts           KPIs, 14-day series, activity feed
  prisma.ts github.ts ship-score.ts team-helpers.ts username.ts constants.ts time.ts utils.ts types.ts
prisma/
  schema.prisma              product data only — no click/page-view tables
  seed.ts                    admin + 12 builders + 4 lobbies + 8 teams with requests, chat, vouches
auth.ts                      Auth.js v5 config
types/next-auth.d.ts         session/user type augmentation
```

## Product rules worth knowing

- **Availability** expires 14 days after it's set or refreshed. Expired builders drop out of the directory automatically.
- **Invites** expire after 24h (expired lazily on inbox load and on accept). Applications don't expire but are declined when the slot fills or the team closes.
- **Accepting** uses a conditional update on the slot, so two accepts racing for one slot can't both win.
- **Ship Score** = completed teams the builder was on + their projects with a live URL.
- **Suspended** users can sign in and browse but can't post, apply, invite or chat. **Banned** users can't sign in and their pages 404.
- **Analytics funnel events:** `user_signup`, `availability_updated`, `github_repos_synced`, `team_created`, `slot_applied`, `builder_invited`, `slot_filled`, `share_card_copied`, `directory_filtered`.
