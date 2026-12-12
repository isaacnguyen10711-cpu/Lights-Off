# Backend (lo-backend)

ASP.NET Core 10 API with EF Core on Postgres (Neon), ASP.NET Identity with cookies, Google login, a Claude sleep coach and a MailKit mailer. Tests live in `../lo-backend.Tests/` (xUnit).

## Rules

- Every sleep log query is filtered by the logged-in user's id.
- Never print or commit secrets. They live in `.env` (gitignored, loaded by DotNetEnv at the top of `Program.cs`). Keys use `__` instead of `:`, e.g. `OpenAI__Api__Key`. `.env.example` lists the names.
- Keep the code junior-readable, with short comments that say what the code does.

## Endpoints

- `/api/identity/*`: `MapIdentityApi<User>()` (register, login, confirmEmail, resendConfirmationEmail, forgotPassword, resetPassword).
- `/api/authentication`: `login` and `callback` (Google), `GET/PUT/DELETE me`, `logout`.
- `/api/sleeplogs`: `GET ?year=&month=` (logs plus month averages), `GET {id}`, `GET latest-log`, `POST` (409 if that day is already logged), `PUT {id}` (only the times and habits change, never the date).

## Locked months

- Past months can't be logged or edited, so a saved monthly review never goes stale.
- `GetOldestNightAllowedToLog()` in `SleepLogsController` returns the 1st of the month of (UTC today - 1 day). That gives a 1 day grace period: last month stays open on the 1st and locks on the 2nd.
- `POST` and `PUT` return 400 with a plain text message for a locked night. `PUT` also returns 400 if the date is changed. The frontend shows the text in a popup.
- It's UTC, so in Adelaide the lock starts about 10.5 hours late at the change of month. Fine for now.
- `/api/sleepcoach`: `latest-night` and `monthly?year=&month=`. Both use the `AIFeedbackRequest` rate limit policy.

## Identity

- `RequireConfirmedEmail` is on. Google accounts are set to `EmailConfirmed = true`. Facebook login was removed on purpose (Meta only lets other people use it once the app is published, which needs a privacy policy and data deletion page).
- `/login` returns 401 with `detail` set to `Failed`, `NotAllowed` (email not confirmed) or `LockedOut`. The frontend shows a different message for each.
- `/register` returns a 400 ValidationProblem. The keys of its `errors` dictionary are Identity error codes (`DuplicateUserName`, `PasswordTooShort` and so on).
- `forgotPassword` always returns 200 and only emails confirmed users.

## Email (`Services/EmailService/Mailer.cs`)

- Implements `IEmailSender<User>`. Only `SendConfirmationLinkAsync` and `SendPasswordResetCodeAsync` are called by `MapIdentityApi`.
- Links point at the frontend (`/confirm-email`, `/reset-password`) using `Frontend:Url` from config. The confirm link keeps the query string from Identity's link (HTML-decoded).
- SMTP settings come from `.env`.

## Sleep coach (`Services/SleepCoachService/ClaudeSleepCoach.cs`)

- Nightly feedback compares last night with the week before and mentions the user's sleep goals. It's saved on `SleepLog.LastNightFeedback`, so it only costs one call per night.
- The monthly review only works once the month is finished (400 with a message before that). It's saved in `MonthlyReviews`.
- `DescribeNight()` turns a log into the text sent to Claude.

## Knowledge base (RAG) for the monthly review

A knowledge base of trusted sleep articles, searched using the month's results, so Claude's tips are based on real sources.

- **Articles**: 11 `.md` files in `SleepDocuments/` (copied to the build output). Layout: `# Title`, a blank line, `Source: <url>`, then paragraphs with blank lines between them. Bullet lists stay stuck to their intro line so they end up in the same chunk. Copyrighted sources (Sleep Foundation, Woolcock, Sleep Health Foundation) are summaries in our own words; NHLBI ones are public domain and copied in full. Never paste copyrighted article text in word for word.
- **Model**: `KnowledgeChunk` (`SourceTitle`, `RetrievedInformation`, `List<float> Embeddings`). No `SourceUrl`.
- **Embedding + search** (`Services/OpenAIEmbeddingService/Knowledge.cs`, `IKnowledge`): `GetEmbeddingAsync` uses OpenAI `text-embedding-3-small` (key in `.env` as `OpenAI__Api__Key`). `SearchKnowledgeAsync(query, topK = 5)` embeds the query, loads every chunk, ranks them with `CosineSimilarity` in C# and returns the top K. Fine for ~42 chunks; a vector database would only be worth it with thousands.
- **Ingestion** (`DocumentLoader.cs`): runs at startup in `Program.cs`. Splits each file into paragraph-based chunks of up to ~1000 characters (never splits a paragraph), embeds them and saves them. Skips a file if its `SourceTitle` is already stored.
- **Monthly review**: `GetMonthSummary` asks Claude for an under-70-word summary of the month's problems, habits, goals and any standout nights (query rewriting). If that gets refused or comes back empty, it searches with the whole month's message instead. The top chunks go after the nights under a "Sleep info to base your tips on:" header. `MonthlyPrompt` tells Claude to base its tips on them but **not** to mention or name the sources.
- Migrations aren't applied at startup. Isaac runs `dotnet ef database update` himself.
- Tested on a real finished month (2026-12-09) and working. A saved review skips all of this, so to test again, delete that month's row from `MonthlyReviews` first.

## Deployment (Vercel Services, live since 2026-12-12)

- **Backend**: the `backend` service in the root `vercel.json` (Vercel Services, `runtime: "container"`), in the same Vercel project as the frontend. Vercel builds `Dockerfile` on every push, so there's no GitHub Actions workflow any more (the Azure one was deleted). `/api/*` and `/signin-google` are rewritten to it, and the service gets the original path.
- Because frontend and backend share one address, the `ForwardedHeaders` setup isn't strictly needed any more; it's kept as a harmless safety net.
- **Dockerfile**: multi-stage. The SDK image restores (csproj copied first for layer caching) and publishes; the `aspnet` runtime image runs `dotnet "Lights Off.dll"` on port 80, which Vercel uses by default. `.dockerignore` keeps `.env`, `bin/` and `obj/` out of the image.
- **Local Docker**: `docker-compose.yml` in the repo root runs only `backend` (`8080:80`, `lo-backend/.env` as `env_file`). Run `docker compose up --build` from the root; the API is on `localhost:8080`. To point `npm run dev` at it, set `NEXT_PUBLIC_API_URL=http://localhost:8080` in `lo-frontend/.env.local`. It's local only; Vercel doesn't use compose. Google sign-in doesn't work against it (`http://localhost:8080/signin-google` isn't registered with Google). The frontend Dockerfile was removed on 2026-12-12 because Vercel builds the frontend as plain Next.js.
- The Npgsql log line `libgssapi_krb5.so.2: cannot open shared object file` in the container is harmless (it's for Kerberos login, which we don't use).
- **Env vars** in the Vercel project mirror `.env` (same `__` names), plus `Frontend__Url` = the frontend address with no trailing slash. They override `appsettings.json`, which keeps the localhost values for local dev.
- Vercel runs the container as Functions, so it sleeps when idle and cold starts on the next request (.NET start plus the document check).
- **Login cookie keys** are stored in the database (`AddDataProtection().PersistKeysToDbContext<LightsOffDbContext>()`, `DataProtectionKeys` table), because the container's filesystem is thrown away when it sleeps. Without this, every cold start would log everyone out and break email links.
- **Database**: Postgres on **Neon** (`UseNpgsql` with `EnableRetryOnFailure`, since Neon also sleeps when idle). The SQL Server migrations were replaced by one Postgres migration. Neon accepts connections from any IP with the password over SSL, so there's no firewall to manage.
- `GET /` returns "Lights Off is running", for a quick health check.
- Startup document loading is wrapped in try/catch and logs on failure, so a database or OpenAI problem can't stop the API from starting.
- CORS only allows `http://localhost:3000` (local dev). That's fine live, because there the frontend and backend share one address through `vercel.json`.
- **Old Azure setup** (App Service `LightsOff` in `LightsOff_group`, Azure SQL `chef-minh/LightsOffDatabase` and identity `lightsoff-github` in `LightsOff`): no longer used. Stop the App Service and delete the resources one at a time (never the whole resource group). The old Azure SQL data was not moved to Neon.

## Google sign-in on the live site (works)

Behind the Vercel rewrite the backend used to build the callback with its own (then Azure) host, while the correlation and login cookies live on the Vercel domain, so Google said `redirect_uri_mismatch`. The fix:

1. `/signin-google` is rewritten to the backend (now in `vercel.json`; it was in `next.config.ts` before Services).
2. `Program.cs` has `ForwardedHeadersOptions` with `XForwardedHost | XForwardedProto`, `AllowedHosts` = the Vercel host, KnownIPNetworks/KnownProxies cleared, and `app.UseForwardedHeaders()` right after `Build()`. Locally there's no forwarded header, so nothing changes.
3. Google Cloud Console must list `https://lights-off-five.vercel.app/signin-google` as a redirect URI and `https://lights-off-five.vercel.app` as a JS origin (the live address since 2026-12-12; the old `lights-off-lac` ones can go), keeping the localhost ones.

Tested on 2026-12-09 (with the Azure backend): through Vercel the login redirects with `redirect_uri=https://lights-off-lac.vercel.app/signin-google` and Google sign-in works on the live site. The Google consent screen must stay "In production" ("Testing" only lets listed test users in).

Retested on 2026-12-12 after the move to Vercel Services (new address `lights-off-five.vercel.app`): the site and API respond, and the Google login sends `redirect_uri=https://lights-off-five.vercel.app/signin-google`. Frontend and backend share the address now, so the forwarding setup is only a safety net.
