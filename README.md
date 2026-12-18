# Job Search Tracker

A personal CRM for job seekers. Track companies, contacts, job applications, and clients — all private per user.

## Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** shadcn/ui + Tailwind CSS v4
- **Database & Auth:** Supabase (PostgreSQL + Supabase Auth)
- **Hosting:** Vercel
- **Package manager:** pnpm

## Features

- **Companies** — add companies, view contacts and applications per company
- **Contacts** — track people at each company (name, role, email, LinkedIn)
- **Applications** — log job applications (title, URL, date sent, status, notes)
- **Clients** — track clients and notices (separate from job search companies)
- **Auth** — username + password via Supabase Auth; each user sees only their own data
- **MCP** — connect Claude to read and update the tracker; see [docs/mcp.md](docs/mcp.md)

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm
- A Supabase project

### Setup

1. Clone the repo and install dependencies:

```bash
pnpm install
```

2. Copy `.env.example` to `.env.local` and fill it in:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
# Only needed for MCP (see below)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-secret-key
MCP_ALLOWED_EMAILS=you@example.com
```

3. Run the database migrations in the Supabase SQL editor, in order: `supabase/schema.sql`, `supabase/migration_clients.sql`, `supabase/migration_closed_status.sql`, `supabase/migration_mcp_tokens.sql`.

4. Start the dev server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
  app/
    (dashboard)/        # Authenticated routes (sidebar layout)
      companies/        # Company list, detail, edit
      clients/          # Client list, detail, edit, notices
      profile/          # User profile
    login/              # Auth page
    actions/            # Server actions (companies, contacts, applications, notices, MCP token)
    api/mcp/            # MCP endpoint
  components/
    sidebar.tsx         # Nav sidebar
  lib/
    types.ts            # Shared TypeScript types
    mcp/                # MCP token check and tools
supabase/
  schema.sql            # Initial DB schema
  migration_clients.sql # Clients + notices tables
  migration_mcp_tokens.sql # Hashed MCP tokens
docs/
  mcp.md                # Full MCP setup and troubleshooting
```

## Data Model

| Table          | Key fields                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| `companies`    | name, type (`job` or `client`), status, website, location, telegram, phone, company_email, instagram, notes |
| `contacts`     | name, role, email, linkedin, telegram, instagram, notes, company_id                                         |
| `applications` | job_title, job_url, date_sent, status, notes, company_id                                                    |
| `notices`      | date_sent, channel, status, notes, company_id (outreach to clients)                                         |
| `mcp_tokens`   | token_hash, created_at, last_used_at (one MCP token per user)                                               |

Clients are `companies` rows with `type = 'client'`. Every table has a `user_id`, and Row Level Security limits each user to their own rows. Status values and labels live in `src/lib/types.ts`.

## Deploy

Deploy to [Vercel](https://vercel.com). Set the same environment variables in Vercel → Project → Settings → Environment Variables, with **Production** ticked, then redeploy. GitHub repository variables are not passed to Vercel.

Pushes that only change `docs/` or `.md` files don't trigger a build (`ignoreCommand` in `vercel.json`).

## MCP

The app has an MCP endpoint at `/api/mcp`, so Claude can read your pipeline and add or update companies, clients, applications, contacts and outreach. It can't delete anything. Full guide: [docs/mcp.md](docs/mcp.md).

1. **Database:** run `supabase/migration_mcp_tokens.sql` in the Supabase SQL editor.
2. **Variables:** in Vercel (and `.env.local` for local runs), set:
    - `SUPABASE_SERVICE_ROLE_KEY`: Supabase → Project Settings → API Keys → **Secret keys** (`sb_secret_…`). Server only, mark it Sensitive, never prefix it with `NEXT_PUBLIC_`.
    - `MCP_ALLOWED_EMAILS`: comma-separated login emails allowed to use MCP. Empty allows no one.

    Then redeploy.

3. **Token:** sign in, open **Profile → MCP access → Create token**, and copy it. It is shown once.
4. **Connect Claude Code:**

    ```bash
    claude mcp add --transport http --scope user job-tracker \
      https://<your-domain>/api/mcp \
      --header "Authorization: Bearer jst_..."
    ```

    Run `/mcp` in Claude Code to check that it's connected.

5. **Or connect Claude Desktop:** quit the app, then add this at the **top level** of `~/Library/Application Support/Claude/claude_desktop_config.json` (beside `preferences`, not inside it), and reopen the app:

    ```json
    "mcpServers": {
        "job-tracker": {
            "command": "npx",
            "args": ["-y", "mcp-remote", "https://<your-domain>/api/mcp", "--header", "Authorization:${AUTH_HEADER}"],
            "env": { "AUTH_HEADER": "Bearer jst_..." }
        }
    }
    ```

Every refused request gets an empty `404`. If a client won't connect, check the token, the allowed emails and the Vercel variables; [docs/mcp.md](docs/mcp.md#troubleshooting) lists the causes in order.
