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

Done: email/Google login, email confirmation, forgot/reset password, logging and editing nights (from the calendar, this month only), locked past months (from the 2nd of the new month, so monthly reviews never go stale), home page, dashboard calendar with month review, profile with sleep goals, AI coach, GSAP animations, deployment (live at https://lights-off-lac.vercel.app).

## Deployment

- Frontend on Vercel (`lights-off-lac.vercel.app`). Backend on Azure App Service. CI/CD for the backend through GitHub Actions. Details in each folder's CLAUDE.md.
- The browser only talks to Vercel: `next.config.ts` rewrites `/api/*` to the Azure backend, so cookies are same-site and CORS isn't needed.
- Isaac runs all Azure and Vercel portal steps himself. Give him the clicks or commands; don't run infra changes for him.
- Never delete a whole resource group. Delete resources one at a time from their own page (a resource group delete once took the database with it).

Next, in order:

1. Google sign-in on the live site: code is pushed, still needs testing (see `lo-backend/CLAUDE.md`). Facebook login was removed on purpose (it needed a published Meta app with a privacy policy).
2. Finish RAG for the monthly review. It's built and wired in; it still needs testing on a finished month that hasn't been reviewed yet.
3. Send emails from Isaac's own domain through Azure Communication Services. Gmail SMTP caps daily sends.
4. Backend tests. `GetSleepLogs_ReturnsOk` fails with 401, most likely because the test user never confirms their email.
