# Backend (lo-backend)

ASP.NET Core 10 API with EF Core on SQL Server, ASP.NET Identity with cookies, Google and Facebook login, a Claude sleep coach and a MailKit mailer. Tests live in `../lo-backend.Tests/` (xUnit).

## Rules

- Every sleep log query is filtered by the logged-in user's id.
- Never print or commit secrets. They live in User Secrets.
- Keep the code junior-readable, with short comments that say what the code does.

## Endpoints

- `/api/identity/*`: `MapIdentityApi<User>()` (register, login, confirmEmail, resendConfirmationEmail, forgotPassword, resetPassword).
- `/api/authentication`: `login` and `callback` (Google/Facebook), `GET/PUT/DELETE me`, `logout`.
- `/api/sleeplogs`: `GET ?year=&month=` (logs plus month averages), `GET {id}`, `GET latest-log`, `POST` (409 if that day is already logged), `PUT {id}` (only the times and habits change, never the date).

## Locked months

- Past months can't be logged or edited, so a saved monthly review never goes stale.
- `GetOldestNightAllowedToLog()` in `SleepLogsController` returns the 1st of the month of (UTC today - 1 day). That gives a 1 day grace period: last month stays open on the 1st and locks on the 2nd.
- `POST` and `PUT` return 400 with a plain text message for a locked night. `PUT` also returns 400 if the date is changed. The frontend shows the text in a popup.
- It's UTC, so in Adelaide the lock starts about 10.5 hours late at the change of month. Fine for now.
- `/api/sleepcoach`: `latest-night` and `monthly?year=&month=`. Both use the `AIFeedbackRequest` rate limit policy.

## Identity

- `RequireConfirmedEmail` is on. Google and Facebook accounts are set to `EmailConfirmed = true`.
- `/login` returns 401 with `detail` set to `Failed`, `NotAllowed` (email not confirmed) or `LockedOut`. The frontend shows a different message for each.
- `/register` returns a 400 ValidationProblem. The keys of its `errors` dictionary are Identity error codes (`DuplicateUserName`, `PasswordTooShort` and so on).
- `forgotPassword` always returns 200 and only emails confirmed users.

## Email (`Services/EmailService/Mailer.cs`)

- Implements `IEmailSender<User>`. Only `SendConfirmationLinkAsync` and `SendPasswordResetCodeAsync` are called by `MapIdentityApi`.
- Links point at the frontend (`/confirm-email`, `/reset-password`) using `Frontend:Url` from config. The confirm link keeps the query string from Identity's link (HTML-decoded).
- SMTP settings come from User Secrets.

## Sleep coach (`Services/SleepCoachService/ClaudeSleepCoach.cs`)

- Nightly feedback compares last night with the week before and mentions the user's sleep goals. It's saved on `SleepLog.LastNightFeedback`, so it only costs one call per night.
- The monthly review only works once the month is finished (400 with a message before that). It's saved in `MonthlyReviews`.
- `DescribeNight()` turns a log into the text sent to Claude.

## Knowledge base (RAG) for the monthly review

A knowledge base of trusted sleep articles, searched using the month's results, so Claude's tips are based on real sources.

- **Articles**: 11 `.md` files in `SleepDocuments/` (copied to the build output). Layout: `# Title`, a blank line, `Source: <url>`, then paragraphs with blank lines between them. Bullet lists stay stuck to their intro line so they end up in the same chunk. Copyrighted sources (Sleep Foundation, Woolcock, Sleep Health Foundation) are summaries in our own words; NHLBI ones are public domain and copied in full. Never paste copyrighted article text in word for word.
- **Model**: `KnowledgeChunk` (`SourceTitle`, `RetrievedInformation`, `List<float> Embeddings`). No `SourceUrl`.
- **Embedding + search** (`Services/OpenAIEmbeddingService/Knowledge.cs`, `IKnowledge`): `GetEmbeddingAsync` uses OpenAI `text-embedding-3-small` (key in User Secrets as `OpenAI:Api:Key`). `SearchKnowledgeAsync(query, topK = 5)` embeds the query, loads every chunk, ranks them with `CosineSimilarity` in C# and returns the top K. Fine for ~42 chunks; a vector database would only be worth it with thousands.
- **Ingestion** (`DocumentLoader.cs`): runs at startup in `Program.cs`. Splits each file into paragraph-based chunks of up to ~1000 characters (never splits a paragraph), embeds them and saves them. Skips a file if its `SourceTitle` is already stored.
- **Monthly review**: `GetMonthSummary` asks Claude for an under-70-word summary of the month's problems, habits, goals and any standout nights (query rewriting). If that gets refused or comes back empty, it searches with the whole month's message instead. The top chunks go after the nights under a "Sleep info to base your tips on:" header. `MonthlyPrompt` tells Claude to base its tips on them but **not** to mention or name the sources.
- Migrations aren't applied at startup. Isaac runs `dotnet ef database update` himself.
- Still to do: test on a finished month that hasn't been reviewed yet (a saved review skips all of this).

## Before deploying

- CORS only allows `http://localhost:3000` (`Program.cs`).
- `appsettings.json` has a localhost `Frontend:Url`.
- The database is Azure SQL (`chef-minhh` server, `LightsOffDb`, free offer, auto-pauses). The connection string uses `Authentication=Active Directory Default`, so there's no password: locally it logs in as Isaac's `az login` account. The deployed app will need a managed identity added as a database user. Isaac may switch to a SQL username and password later (the server is Entra-only right now, so that needs turning off first). New IPs need a firewall rule on the server.
