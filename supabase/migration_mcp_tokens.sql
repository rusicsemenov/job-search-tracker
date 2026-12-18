-- Run this migration in your Supabase SQL editor

-- Personal access tokens for the MCP endpoint (/api/mcp).
-- Only a SHA-256 hash of the token is stored; the token itself is shown once on the Profile page.
CREATE TABLE mcp_tokens (
  user_id uuid references auth.users(id) on delete cascade primary key,
  token_hash text not null unique,
  created_at timestamptz default now() not null,
  last_used_at timestamptz
);

ALTER TABLE mcp_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_own_mcp_tokens" ON mcp_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
