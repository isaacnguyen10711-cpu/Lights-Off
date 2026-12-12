# Lights Off

A sleep tracker. Each morning users log last night (bedtime, wake time, sleep quality, plus optional caffeine after 3pm, exercise, stress, screen time before bed and afternoon nap). They see the month on a calendar coloured by quality, and get AI feedback from Claude on each night plus a review of each finished month. Built for people with irregular sleep, mainly shift workers and uni students.

Monorepo:

- `lo-backend/`: ASP.NET Core 10 API. Rules in `lo-backend/CLAUDE.md`.
- `lo-frontend/`: Next.js 16, TypeScript, Tailwind v4. Rules in `lo-frontend/CLAUDE.md`.
- `lo-backend.Tests/`: xUnit tests.

Start Claude Code from this root folder, even for backend-only or frontend-only work, so the memory and chat history stay in one place.

## Workflow

- Don't commit anything in `lo-backend.Tests/` unless Isaac names those files. "Commit all" still leaves them out.
- Update the README (features list, screenshots, Future section) when a feature changes. Screenshots live in `lo-frontend/public/images/` at 1440x900.
- Before pushing, run `npx tsc --noEmit` and `npx eslint app components` in `lo-frontend`, and `dotnet build lo-backend -c Release` (Release so the running dev server doesn't lock the files).

## Where it's up to

Done: email/Google login (Google works on the live site too), email confirmation, forgot/reset password, logging and editing nights (from the calendar, this month only), locked past months (from the 2nd of the new month, so monthly reviews never go stale), home page, dashboard calendar with month review, profile with sleep goals, AI coach, RAG for the monthly review (tested on a real finished month), GSAP animations, deployment (live at https://lights-off-lac.vercel.app). In progress: moving the backend from Azure App Service to a Vercel container and the database from Azure SQL to Neon Postgres.

## Deployment

- Frontend on Vercel (`lights-off-lac.vercel.app`). Backend moving to its own Vercel project as a Docker container (`lo-backend/Dockerfile`), database on Neon Postgres. Vercel deploys both on every push; there is no GitHub Actions workflow. Details in each folder's CLAUDE.md.
- The browser only talks to Vercel: `next.config.ts` rewrites `/api/*` and `/signin-google` to the backend project, so cookies are same-site and CORS isn't needed.
- Isaac runs all Vercel, Neon and Azure portal steps himself. Give him the clicks or commands; don't run infra changes for him.
- Never delete a whole resource group. Delete resources one at a time from their own page (a resource group delete once took the database with it).

Next, in order:

1. Finish the move: test the container locally, set up the backend Vercel project (Container framework, env vars), switch `BACKEND_URL` on the frontend project, retest Google login, then stop the Azure App Service.
2. Send emails from Isaac's own domain instead of Gmail SMTP, which caps daily sends.
3. Backend tests. `GetSleepLogs_ReturnsOk` fails with 401, most likely because the test user never confirms their email.
