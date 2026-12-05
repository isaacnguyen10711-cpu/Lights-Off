# Lights Off

Lights Off is a sleep tracking web application that helps users find out what affects their sleep. It's built for people with irregular schedules, like shift workers and students. Users log their sleep each night along with a few daily factors, and an AI sleep coach gives them short, personal feedback based on their own data.

## Status

In Development

## Features

- Sign up and log in with email and password, Google or Facebook
- Confirm your email before your first login (Google and Facebook accounts skip this), and get a new link if the first one went missing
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

### Backend

- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQL Server
- ASP.NET Core Identity (cookie authentication)
- Google and Facebook OAuth
- MailKit (sending emails over SMTP)

### Testing

- xUnit

### External APIs

- Anthropic Claude API
- OpenAI Embeddings API (`text-embedding-3-small`)

## Getting Started

### Backend

1. Open `lo-backend`, copy `.env.example` to `.env` and fill in the values:
   - `ConnectionStrings__DefaultConnection` (your SQL Server connection string)
   - `Authentication__Google__ClientId`, `Authentication__Google__ClientSecret`
   - `Authentication__Facebook__AppId`, `Authentication__Facebook__AppSecret`
   - `Anthropic__Api__Key`
   - `OpenAI__Api__Key` (for the sleep article embeddings)
   - `Smtp__Server`, `Smtp__Port`, `Smtp__Username`, `Smtp__Password`, `Smtp__SenderName`, `Smtp__SenderEmail` (with Gmail, the password has to be an app password, not your normal one)
3. Run `dotnet ef database update`, then `dotnet run`. The first run loads the sleep articles into the database.

### Frontend

1. Open `lo-frontend` and create a `.env.local` file with:
   ```text
   NEXT_PUBLIC_API_URL=https://localhost:7152
   ```
2. Run `npm install`, then `npm run dev` and open http://localhost:3000.

## Future Implementations

- Deploy to Azure
- Send emails from my own domain through Azure Communication Services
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
│   └── Program.cs         # App setup
├── lo-backend.Tests/      # Backend tests
├── lo-frontend/           # Next.js frontend
│   ├── app/               # Pages (login, register, confirm-email, forgot-password, reset-password, home, log, update-log, dashboard, profile, change-password)
│   ├── components/        # Shared UI pieces and styles, plus a folder for each page's own pieces
│   ├── public/images/     # Screenshots for this README
│   └── type.ts            # TypeScript types for props and API data
└── README.md
```
