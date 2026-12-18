# MCP: connect Claude to the tracker

The app serves an MCP endpoint at `/api/mcp`. A connected client, such as Claude Code, can read your pipeline and add or update companies, clients, applications, contacts and outreach. It cannot delete anything.

Access needs two things:

- **A token**, created on the Profile page and sent as `Authorization: Bearer jst_…`.
- **An allowed email.** The token's account email must be listed in `MCP_ALLOWED_EMAILS` and confirmed in Supabase Auth.

Every refused request gets an empty `404`, as if the endpoint did not exist.

## 1. One-time setup

### Database

In the Supabase SQL editor, run `supabase/migration_mcp_tokens.sql`. It creates the `mcp_tokens` table, which stores only a SHA-256 hash of each token.

### Environment variables

| Variable                    | Where to find it                                       | Notes                                                   |
| --------------------------- | ------------------------------------------------------ | ------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project settings → API → `service_role` key | Server only. Never prefix it with `NEXT_PUBLIC_`.       |
| `MCP_ALLOWED_EMAILS`        | Your login email                                       | Comma-separated for several users. Empty allows no one. |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are needed as before. `.env.example` lists all four.

- **On Vercel:** Project → Settings → Environment Variables. Add both variables for Production, and for Preview if you use it, then redeploy. Variables only take effect on a new deployment.
- **Locally:** add both variables to `.env.local`, then restart `pnpm dev`.

### Token

1. Sign in to the deployed app and open **Profile**. The **MCP access** card only shows when your email is in `MCP_ALLOWED_EMAILS`.
2. Click **Create token** and copy it. It is shown once. Only its hash is stored, so it can't be shown again.
3. Keep it like a password: anyone with the token can change your tracker data.

**Replace token** issues a new one and the old one stops working at once. **Revoke** removes access.

> The database is the same for local and deployed runs, because both use the same Supabase project. One token therefore works against `https://<your-app>.vercel.app/api/mcp` and `http://localhost:3000/api/mcp` alike. The local server only needs the two variables above in `.env.local`.

## 2. Check the endpoint

```bash
curl -s https://<your-app>.vercel.app/api/mcp \
  -H "Authorization: Bearer $JST_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "MCP-Protocol-Version: 2025-06-18" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

A working setup returns the list of tools. If you get a `404` with an empty body, see [Troubleshooting](#troubleshooting).

## 3. Connect from your machine

### Claude Code

Add the server for your user, so it is available in every project and the token stays out of the repo:

```bash
claude mcp add --transport http --scope user job-tracker \
  https://<your-app>.vercel.app/api/mcp \
  --header "Authorization: Bearer jst_..."
```

Then run `/mcp` inside Claude Code: `job-tracker` should show as connected.

To use your local dev server instead, run `pnpm dev` and add a second server:

```bash
claude mcp add --transport http --scope user job-tracker-local \
  http://localhost:3000/api/mcp \
  --header "Authorization: Bearer jst_..."
```

To share the server through the repo without committing the token, use a project `.mcp.json` that reads the token from your environment. Claude Code expands `${VAR}`:

```json
{
    "mcpServers": {
        "job-tracker": {
            "type": "http",
            "url": "https://<your-app>.vercel.app/api/mcp",
            "headers": { "Authorization": "Bearer ${JOB_TRACKER_MCP_TOKEN}" }
        }
    }
}
```

Set `JOB_TRACKER_MCP_TOKEN` in your shell profile, not in the repo.

To remove a server: `claude mcp remove job-tracker --scope user`.

### Claude Desktop

Claude Desktop runs local (stdio) servers from its config file, so use `mcp-remote` as a bridge. It needs Node.js 20+.

1. Open the config file. On macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`. Newer versions of the app have no Developer section in Settings, so open it from the terminal:

    ```bash
    open -a TextEdit "$HOME/Library/Application Support/Claude/claude_desktop_config.json"
    ```

    The file already holds the app's own settings. Add `mcpServers` next to them, don't replace the file.

    Put `mcpServers` at the top level of the file, beside `preferences`, not inside it. The app ignores servers listed under `preferences`, and the server then fails with a 404 even when the token is right. Quit the app (⌘Q) before editing: it rewrites this file while running.

2. Add the server. Keep the token in `env` so the header has no space in `args`:

```json
{
    "mcpServers": {
        "job-tracker": {
            "command": "npx",
            "args": [
                "-y",
                "mcp-remote",
                "https://<your-app>.vercel.app/api/mcp",
                "--header",
                "Authorization:${AUTH_HEADER}"
            ],
            "env": { "AUTH_HEADER": "Bearer jst_..." }
        }
    }
}
```

3. Quit and reopen Claude Desktop. The tracker tools appear in the tools menu.

### Cursor and other clients

Any client that supports Streamable HTTP with custom headers connects with the URL plus the `Authorization: Bearer jst_…` header. Clients that only run stdio servers can use the `mcp-remote` setup above.

### claude.ai (web and mobile connectors)

Custom connectors on claude.ai sign in with OAuth and can't send a fixed token header, so this endpoint can't be added there yet. That needs OAuth support on the endpoint.

## 4. What Claude can do

| Tool                     | Does                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `pipeline_summary`       | Applications by status, sent in the last 7 and 30 days; companies and clients by status |
| `list_companies`         | Companies or clients, with filters by type, status or name                              |
| `get_company`            | One company with its applications, contacts and outreach                                |
| `list_applications`      | Applications, newest first, filtered by status or company                               |
| `add_company`            | New company (`job`) or client (`client`)                                                |
| `update_company`         | Any company field, including status                                                     |
| `add_application`        | New application at a company                                                            |
| `update_application`     | Title, link, date, notes or status                                                      |
| `set_application_status` | Only the status                                                                         |
| `add_contact`            | New contact at a company                                                                |
| `update_contact`         | Any contact field                                                                       |
| `log_notice`             | New outreach to a client                                                                |
| `update_notice`          | Outreach status, channel, date or notes                                                 |

Statuses are the same as in the app (`src/lib/types.ts`). For example, application statuses are `interested`, `applied`, `phone_screen`, `interview`, `offer`, `accepted`, `rejected` and `closed`. You can simply ask: "Move my Acme application to interview" or "Log that I emailed Studio X today".

## Troubleshooting

Every refusal is an empty `404` on purpose, so check these in order:

1. **The token is wrong or replaced.** It must start with `jst_` and be the latest one from Profile. Create a new token if unsure.
2. **The email is not allowed.** `MCP_ALLOWED_EMAILS` must contain your login email. Case doesn't matter, but spelling does. Redeploy after changing it.
3. **The email is unconfirmed.** Your Supabase Auth user needs a confirmed email (Authentication → Users).
4. **The service key is missing.** `SUPABASE_SERVICE_ROLE_KEY` isn't set on that deployment or in `.env.local`.
5. **The migration hasn't run.** The `mcp_tokens` table doesn't exist yet.
6. **The header is malformed.** It must be exactly `Authorization: Bearer <token>`.
7. **Claude Desktop reads a different entry.** If the config file has more than one `job-tracker`, only the top-level `mcpServers` one is used.

If the Profile page shows no **MCP access** card, your email isn't in `MCP_ALLOWED_EMAILS` on that deployment.
