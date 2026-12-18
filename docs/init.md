# Project Init — Job Search Tracker

## What was built

A multi-user job search CRM. Each user sees only their own data.

### Stack

| Layer           | Choice                                |
| --------------- | ------------------------------------- |
| Framework       | Next.js 16 (App Router)               |
| UI              | shadcn/ui + Tailwind CSS              |
| Database + Auth | Supabase (PostgreSQL + Supabase Auth) |
| Hosting         | Vercel                                |
| Package manager | pnpm                                  |

### File structure

```
src/
  proxy.ts                              auth protection (Next.js 16 middleware)
  lib/
    types.ts                            TypeScript types, status label maps, status colors (tones)
    utils.ts                            cn(), formatDate(), displayUrl()
    supabase/
      client.ts                         browser Supabase client
      server.ts                         server Supabase client (cookies)
      admin.ts                          service-role client, MCP endpoint only
    mcp/
      auth.ts                           MCP tokens (hash, verify) + MCP_ALLOWED_EMAILS allowlist
      tools.ts                          MCP tools: read, add and update companies, applications, contacts, outreach
  components/
    sidebar.tsx                         nav sidebar with profile + sign-out
    sign-out-button.tsx                 client component for logout form
    theme-provider.tsx                  next-themes provider (sets data-theme on <html>)
    theme-toggle.tsx                    Light / System / Dark switch (header + login page)
    status-filter-select.tsx            status filter for the companies / clients lists
    applications-by-day-chart.tsx       dashboard bar chart of applications per day, by month
    applications-by-status.tsx          dashboard ranked list of applications per status
    ui/                                 shadcn/ui primitives (button, card, select, …)
  app/
    globals.css                         Tailwind + light/dark theme tokens
    actions/
      auth.ts                           login / register / logout / change password
      companies.ts                      create / update / update status / delete company or client
      contacts.ts                       create / delete contact
      applications.ts                   create / update / update status / delete application
      notices.ts                        create / update / delete client outreach
      mcp.ts                            create / revoke the MCP token
    api/mcp/route.ts                    MCP endpoint (Streamable HTTP, bearer token, 404 when refused)
    login/page.tsx                      sign-in + create account page
    (dashboard)/
      layout.tsx                        sidebar + header (theme switch), auth guard
      dashboard/page.tsx                stats, applications by day and by status
      companies/page.tsx                company list with search + status filter
      companies/new/page.tsx            add company form
      companies/[id]/page.tsx           company detail: applications + contacts
      companies/[id]/edit/page.tsx      edit company form
      companies/[id]/contacts/new/      add contact form
      companies/[id]/applications/new/  log application form
      companies/[id]/applications/[appId]/edit/  edit application form
      clients/page.tsx                  client list with search + status filter
      clients/new/page.tsx              add client form
      clients/[id]/page.tsx             client detail: outreach + contacts
      clients/[id]/edit/page.tsx        edit client form
      clients/[id]/contacts/new/        add contact form
      clients/[id]/notices/new/         log outreach form
      clients/[id]/notices/[noticeId]/edit/  edit outreach form
      profile/page.tsx                  change password, MCP access (token)

supabase/
  schema.sql                            full DB schema + RLS policies
  migration_clients.sql                 clients (companies.type) + notices table
  migration_closed_status.sql           'closed' application status
  migration_mcp_tokens.sql              mcp_tokens table (hashed MCP tokens)

docs/
  init.md                               this file
  mcp.md                                MCP setup and how to connect clients
```

### UI conventions

- **Theme.** Colors come from the tokens in `globals.css` (`bg-background`, `bg-card`, `text-muted-foreground`, `text-destructive`, `text-success`, `--chart-*`), never raw `bg-white` / `gray-*` / hex. The `dark:` variant is bound to `data-theme="dark"`, which `next-themes` sets from the switch in the header.
- **Statuses.** Labels and colors live only in `lib/types.ts`. Each status maps to a tone (`*_STATUS_TONE`); badge classes (`*_STATUS_COLOR`) and dashboard dots (`APPLICATION_STATUS_DOT`) derive from it. Form selects render their options from the `*_LABELS` maps.
- **Formatting.** Dates go through `formatDate()` ("3 Mar 2026"), websites through `displayUrl()`. Numbers use `tabular-nums`.
- **Copy.** Sentence case for titles, buttons and labels; no trailing periods on short strings.

### Data model

```
companies     id, user_id, name, website, location, notes, status, created_at
contacts      id, user_id, company_id, name, role, email, linkedin, notes, created_at
applications  id, user_id, company_id, job_title, job_url, date_sent, status, notes, created_at
```

Company status values: `researching` | `actively_applying` | `archived`

Client status values (`companies.type = 'client'`): `prospecting` | `contacted` | `interested` | `closed` | `archived`

Application status values: `interested` | `applied` | `phone_screen` | `interview` | `offer` | `accepted` | `rejected` | `closed`

Outreach (`notices`) channel values: `email` | `telegram` | `instagram` | `phone` | `other`; status values: `sent` | `seen` | `replied` | `interested` | `not_interested`

Row Level Security is enabled on all tables — users can only read/write their own rows.

---

## Next steps

### 1. Finish Supabase setup

Fill in the remaining values in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase > Settings > API > Project API keys > anon/public

### 2. Run the database schema

In Supabase → **SQL Editor** → paste `supabase/schema.sql` → Run.

### 3. Disable email confirmation

Supabase > **Authentication > Settings** > uncheck **"Enable email confirmations"**.

This lets friends register without needing to verify an email address.

### 4. Run locally

```bash
pnpm dev
# open http://localhost:3000
```

Register an account, add a company, log a contact and an application.

### 5. Deploy to Vercel

```bash
pnpm install -g vercel   # if not installed
vercel
```

Or connect the GitHub repo to vercel.com and it will auto-deploy on push.

Add the two env vars in Vercel: **Settings > Environment Variables**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 6. Share with friends

Send them the Vercel URL. Each person registers their own account. Data is fully private per user.

---

## Phase 2 (not built yet)

- Dashboard with stats (applied this week, interviews pending, offer rate)
- Activity log / follow-up tracking per company
- Global contacts list (across all companies)
- Application pipeline board view
- Delete company / contact / application buttons

### MCP endpoint

`/api/mcp` lets an MCP client (Claude Code, Claude Desktop, Cursor) read and update the tracker. Setup and connecting: `docs/mcp.md`.

- **Access.** A request needs `Authorization: Bearer <token>`. The token is created on the Profile page and only its SHA-256 hash is stored (`mcp_tokens`). The token's user must also be listed in `MCP_ALLOWED_EMAILS`, and their email is read from Supabase Auth, not from the request. Anything else gets an empty `404`.
- **Data.** Tools use the service-role client (`SUPABASE_SERVICE_ROLE_KEY`), so row-level security does not apply: every query filters by the token's `user_id`, and writes that name a `company_id` check that the company is the user's first.
- **Statuses.** Tool inputs take their allowed statuses from the `*_LABELS` maps in `lib/types.ts`.
- **No deletes.** The tools add and update only.
