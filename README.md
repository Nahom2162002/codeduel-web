# CodeDuel

**CodeDuel** puts you head-to-head against Claude on real coding problems. Same problem, same time, one winner — the idea being that the best way to know if AI is making you worse at coding is to race it directly and get an honest, scored answer.

Live at [duelai.dev](https://duelai.dev).

## How it works

1. **Pick a problem** from 300+ problems across 36 categories (Arrays, Trees, Graphs, Dynamic Programming, Backtracking, Concurrency, System Design, and more) and three difficulties.
2. **Start coding** in a full Monaco editor, in any of 9 languages (Python, JavaScript, TypeScript, Java, C++, C, C#, Rust, Go). The moment you type your first character, your timer starts — and so does Claude's. A second, read-only editor pane shows Claude typing live alongside you, in sync with its real pace. That pane never reveals actual code (it streams only character-count deltas from the server and renders obfuscated placeholder text), so there's nothing to read or copy mid-duel — it's there for the competitive pressure, not as a hint.
3. **Submit**, and both solutions run against the same hidden test cases via [Judge0](https://judge0.com/).
4. **Get scored** out of 100 points: 50 for correctness (% of tests passed), 30 for speed (relative to your opponent's time — beating a slow solution is worth less than beating a fast one), and 20 for code quality (Claude reviews both solutions for complexity, readability, and edge-case handling). A margin of more than 5 points decides a win or loss; anything closer is a draw.
5. **See the results**: side-by-side scores, your ELO change (bigger swings on Hard problems), and Claude's own explanation of its approach so every duel teaches you something.

## Features

**Compete**
- **ELO rating system** — climb or drop based on results, scaled by problem difficulty.
- **Global leaderboard** (`/leaderboard`) — public, ranks players by ELO, works whether you're logged in or not, and surfaces your own rank even outside the top 100.
- **Dashboard** (`/dashboard`) — win rate, streaks, ELO history chart, weak-spot detection by category, and recent duel history (Pro only).

**Learn**
- **Guided Practice** (`/practice`) — no opponent, no ELO. Claude tutors you through a problem with hints as you go, then scores correctness + hint efficiency once you submit. Problems are queued from your own weak categories, or pick any problem from a topic-grouped, searchable list.
- **Daily Drills** (`/drills`) — 3 short problems a day pulled from your weak spots, with a day-streak counter. Pro only.
- **Flashcard Mode** (`/flashcards`) — see a problem, pick the right algorithmic approach from 4 options, no coding required. Trains pattern recognition in isolation. Free tier gets 1 round/day (5 cards); Pro gets unlimited 10-card rounds.
- **Code Review** (`/review`) — paste code you've already written (from here, LeetCode, an interview, your day job) and Claude reviews it on complexity, readability, and edge cases across as many revision rounds as you want. No ELO, purely educational. Pro only.
- **Sandbox mode** — run and iterate on any problem's visible test cases without it counting as a real submission, from a "Sandbox" link on each problem.

**Execution engine**
- **9-language Judge0 execution** with per-language code generation (`lib/newLangCodegen.ts`), including full support for "design" problems (multi-call class instantiation), LeetCode-style interactive problems (hidden judge callbacks), and concurrency problems (hand-written multi-threaded drivers per language).
- **Debug output capture** — `print`/`console.log` statements in Sandbox and Guided Practice runs are captured separately from the graded return value and shown back to you, instead of corrupting the test result.

**Account & billing**
- **Email verification** — new accounts must verify via emailed link before dueling; resend flow included.
- **Daily limits for the free tier** — 3 duels/day, enforced with an atomic reserve-then-refund pattern to avoid race conditions under concurrent requests (shared across duels/practice; drills/flashcards/review have their own separate allowances noted above).
- **Stripe billing** — Pro subscriptions with monthly and annual pricing, a 7-day free trial, and a self-serve customer portal for managing/cancelling.
- **Contact form** (`/contact`) — rate-limited, emails `support@duelai.dev` with reply-to set to the sender.

**Other**
- **Blog** (`/blog`) — statically generated long-form content.
- **PostHog analytics** — pageviews plus custom events (duel started/submitted/completed, upgrade clicks, registrations) with user identification tied to account plan.

## Tech stack

- **[Next.js 16](https://nextjs.org/)** (App Router, Turbopack) + React 19 + TypeScript
- **MongoDB** via Mongoose
- **[Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript)** — Claude generates solutions (including streamed, live generation), judges code quality, tutors Guided Practice, and reviews code in Code Review mode
- **[Judge0](https://judge0.com/)** — sandboxed code execution for scoring, across 9 languages
- **[Monaco Editor](https://microsoft.github.io/monaco-editor/)** — the in-browser code editor
- **Stripe** — subscriptions, billing portal, webhooks
- **Nodemailer** (Brevo SMTP) — email verification, password reset, and contact form emails
- **PostHog** — product analytics
- **JWT** (`jsonwebtoken` + `bcrypt`) — auth
- **MongoDB-backed rate limiter** (`lib/rateLimit.ts`) — fixed-window, used across sandbox runs, practice/drill submissions, and the contact form

## Project structure

```
app/
  api/
    auth/            login, register, verify/resend email, forgot/reset password
    duels/           duel submission + scoring, live Claude solving stream
    practice/        guided practice: next problem, hints, submit
    drills/          daily drill set + submission (Pro)
    flashcards/      flashcard session, answer grading, stats
    review/          code review sessions: start, submit round, list/resume
    sandbox/         free-form test-case runner (no scoring, no ELO)
    problems/        problem list/detail
    leaderboard/     public ELO rankings
    stripe/          checkout, billing portal, webhook, subscription status
    user/            profile, plan, stats, settings
    contact/         contact form submission (rate-limited email)
  duel/[id]/         the duel page (editor + live Claude pane)
  results/[id]/      post-duel results and Claude's explanation
  practice/[id]/     guided practice workspace
  drills/            daily drills page
  flashcards/        flashcard mode page
  review/            code review page (problem picker + workspace)
  sandbox/[id]/      sandbox workspace for a single problem
  dashboard/         stats, ELO chart, weak-spot detection (Pro)
  leaderboard/       public rankings page
  problems/          problem browser
  blog/              blog listing + posts
  contact/           contact page
  login, register, forgot-password, reset-password, verify-email/
  privacy, terms, rules, success/
  components/        shared UI (UpgradeBanner, UserMenu, PostHogProvider, legal-page links)

models/              Mongoose schemas — User, Problem, Duel, LiveSolveSession, PracticeAttempt,
                     CodeReviewSession, DailyDuelCount, DailyDrillSet, DailyFlashcardCount, RateLimit
lib/                 Anthropic client, auth helpers, Stripe client, Mongo connection, mailer,
                     code execution + per-language codegen, rate limiter, input validation,
                     weak-category/drill-selection logic, hint generator
scripts/             seedProblems.ts (problem bank source of truth) + migration/codegen scripts
                     that derive per-language starter code and drivers from it
middleware.ts        CORS handling for /api/*
```

## Getting started

Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Seed the problem bank (requires `MONGODB_URI` to be set):

```bash
npm run seed
```

### Environment variables

Create a `.env.local` with:

```bash
# Database / auth
MONGODB_URI=
JWT_SECRET=

# Anthropic (Claude solves problems, judges quality, tutors, reviews code)
ANTHROPIC_API_KEY=

# Judge0 (sandboxed code execution)
JUDGE0_API_URL=
JUDGE0_API_KEY=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_PRICE_ID=            # monthly Pro price
STRIPE_ANNUAL_PRICE_ID=     # annual Pro price
STRIPE_WEBHOOK_SECRET=

# Email (verification, password reset, contact form — via Brevo SMTP)
EMAIL_USER=                 # your Brevo login email
EMAIL_PASS=                 # your Brevo SMTP key

# App
NEXT_PUBLIC_APP_URL=        # e.g. https://duelai.dev

# Analytics
NEXT_PUBLIC_POSTHOG_KEY=
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed the full problem bank into MongoDB (destructive — wipes and reinserts) |
| `npm run seed:add` | Safely upsert new problems from `seedProblems.ts` by title, without touching existing ones |
| `npm run seed:dedupe` | Remove duplicate problems by title |
