# Lights Off

Lights Off is a sleep tracking web application that helps users find out what affects their sleep. It's built for people with irregular schedules, like shift workers and students. Users log their sleep each night along with a few daily factors, and an AI sleep coach gives them short, personal feedback based on their own data.

## Status

Live at https://www.lightsoff.it.com. Sign in with email or Google.

## Features

- Sign up and log in with email and password, or Google
- Confirm your email before your first login (Google accounts skip this), and get a new link if the first one went missing
- Reset your password by email if you forget it
- Log a night of sleep, with optional factors like caffeine, exercise and stress
- See your latest night on the home page
- Update last night's log from the home page
- See the month on a calendar, coloured by how well you slept, and tap a night for the details
- Log a night you missed or edit an earlier one this month straight from the calendar
- Go back through past months on the dashboard (past months are locked from the 2nd, so their monthly review always matches the logs)
- Read the full monthly review in a popup when it's too long for the box
- Set your name and sleep goals, change your password (for email accounts) and delete your account
- Get AI feedback on last night's sleep and a review of each month
- Monthly review tips are based on trusted sleep articles, picked to match your month (RAG with OpenAI embeddings)
- AI feedback is saved and rate limited to keep costs down

## Screenshots

### Login

![Login page](lo-frontend/public/images/login.png)

### Register

![Register page](lo-frontend/public/images/register.png)

### Confirm email

![Confirm email page after clicking the link in the email](lo-frontend/public/images/confirm-email.png)

### Forgot password

![Forgot password page](lo-frontend/public/images/forgot-password.png)

### Reset password

![Reset password page](lo-frontend/public/images/reset-password.png)

### Home

![Home page](lo-frontend/public/images/home.webp)

### Log a night

![Log a night page](lo-frontend/public/images/log.png)

![Log a night page with the optional details open](lo-frontend/public/images/log-optional.webp)

### Update a night

![Update a night page](lo-frontend/public/images/update-log.webp)

### Dashboard

![Dashboard page with a month of sleep logs](lo-frontend/public/images/dashboard.png)

### Profile

![Profile page](lo-frontend/public/images/profile.png)

### Change password

![Change password page](lo-frontend/public/images/change-password.png)

## Technology Stack

### Frontend

- Next.js
- TypeScript
- Tailwind CSS
- TanStack Query
- Motion (animations)

### Backend

- ASP.NET Core Web API
- C#
- Entity Framework Core
- PostgreSQL (Neon)
- ASP.NET Core Identity (cookie authentication)
- Google OAuth
- MailKit (sending emails over SMTP)

### Testing

- xUnit

## Services and Providers

Every outside service the app uses, and where to manage it.

| What | Provider | Used for | Where to manage it |
| --- | --- | --- | --- |
| Domain and DNS | Namecheap | The `lightsoff.it.com` domain and its DNS records | [Namecheap dashboard](https://ap.www.namecheap.com) |
| Hosting | Vercel | The frontend (Next.js) and the backend (Docker container), in one project | [Vercel dashboard](https://vercel.com/dashboard) |
| Database | Neon | Serverless Postgres | [Neon console](https://console.neon.tech) |
| Email | Resend | Confirmation and password reset emails, sent over SMTP | [Resend dashboard](https://resend.com/domains) |
| Google sign-in | Google Cloud | The OAuth client and its allowed redirect addresses | [Google Cloud console](https://console.cloud.google.com/auth/clients) |
| AI feedback | Anthropic | Nightly feedback and monthly reviews (Claude API) | [Claude console](https://platform.claude.com) |
| Embeddings | OpenAI | Finding sleep articles for the monthly review (`text-embedding-3-small`) | [OpenAI dashboard](https://platform.openai.com) |
| Code | GitHub | The repo. Vercel deploys on every push | [Lights-Off repo](https://github.com/isaacnguyen10711-cpu/Lights-Off) |

## Getting Started

### Backend

1. Open `lo-backend`, copy `.env.example` to `.env` and fill in the values:
   - `ConnectionStrings__DefaultConnection` (your Postgres connection string, e.g. from Neon)
   - `Authentication__Google__ClientId`, `Authentication__Google__ClientSecret`
   - `Anthropic__Api__Key`
   - `OpenAI__Api__Key` (for the sleep article embeddings)
   - `Smtp__Server`, `Smtp__Port`, `Smtp__Username`, `Smtp__Password`, `Smtp__SenderName`, `Smtp__SenderEmail` (with Resend: server `smtp.resend.com`, port `587`, username `resend`, and an API key as the password)
2. Run `dotnet ef database update`, then `dotnet run`. The first run loads the sleep articles into the database.
3. Or run the backend in Docker instead: from the repo root, run `docker compose up --build` and the API is on http://localhost:8080 (set `NEXT_PUBLIC_API_URL=http://localhost:8080` in the frontend's `.env.local` to use it). Stop it with `docker compose down`. Google sign-in only works with the normal `dotnet run` setup.

### Frontend

1. Open `lo-frontend` and create a `.env.local` file with:
   ```text
   NEXT_PUBLIC_API_URL=https://localhost:7152
   ```
2. Run `npm install`, then `npm run dev` and open http://localhost:3000.

## Deployment

Both parts run in one Vercel project using Vercel Services (`vercel.json` in the repo root). The frontend is built as a normal Next.js app, and the backend runs as a container built from `lo-backend/Dockerfile`. Vercel sends `/api/...` and `/signin-google` to the backend and everything else to the frontend, so the whole app lives on one address: the login cookie belongs to that site and there's no CORS to set up.

- **Project settings:** root directory is the repo root (so Vercel finds `vercel.json`). `NEXT_PUBLIC_API_URL` is left unset, so the pages call `/api` on their own site.
- **Environment variables:** the values from `lo-backend/.env`, plus `Frontend__Url` set to `https://www.lightsoff.it.com` (no slash at the end) so email links point to the live site.

## Future Implementations

- Finish setting up Resend so emails come from my own domain
- Backend Tests

## Project Structure

```text
Lights-Off/
├── lo-backend/            # ASP.NET Core Web API
│   ├── Controllers/       # API endpoints (authentication, sleep logs, sleep coach)
│   ├── Data/              # Database context
│   ├── Filters/           # Request validation filters
│   ├── Migrations/        # Database migrations
│   ├── Models/            # Database models, DTOs and enums
│   ├── Services/          # Sleep coach that calls the Claude API, the sleep article search, and the email sender
│   ├── SleepDocuments/    # Sleep articles for the monthly review's knowledge base
│   ├── Dockerfile         # Builds the backend image that Vercel runs
│   └── Program.cs         # App setup
├── lo-backend.Tests/      # Backend tests
├── lo-frontend/           # Next.js frontend
│   ├── app/               # Pages (login, register, confirm-email, forgot-password, reset-password, home, log, update-log, dashboard, profile, change-password)
│   ├── components/        # Shared UI pieces and styles, plus a folder for each page's own pieces
│   ├── public/images/     # Screenshots for this README
│   └── type.ts            # TypeScript types for props and API data
├── docker-compose.yml     # Runs the backend in Docker locally
├── vercel.json            # Vercel Services: one project for the frontend and the backend container
└── README.md
```
