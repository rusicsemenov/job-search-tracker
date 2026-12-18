import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import type { AuthInfo } from '@modelcontextprotocol/server';
import { createAdminClient } from '@/lib/supabase/admin';

const TOKEN_PREFIX = 'jst_';

export interface McpUser {
    userId: string;
    email: string;
}

/**
 * Emails allowed to use the MCP endpoint, from MCP_ALLOWED_EMAILS (comma-separated).
 * An empty or missing variable allows no one.
 */
function allowedEmails(): Set<string> {
    return new Set(
        (process.env.MCP_ALLOWED_EMAILS ?? '')
            .split(',')
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean),
    );
}

export function isMcpAllowed(email: string | null | undefined): boolean {
    return !!email && allowedEmails().has(email.trim().toLowerCase());
}

export function generateToken(): string {
    return TOKEN_PREFIX + randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

/**
 * Resolves a bearer token to its user. Returns undefined, never throws, when the token is
 * missing or unknown, or when the user's verified email is not in MCP_ALLOWED_EMAILS.
 */
export async function verifyMcpToken(
    bearerToken: string | undefined,
): Promise<AuthInfo | undefined> {
    if (!bearerToken?.startsWith(TOKEN_PREFIX)) return undefined;
    if (allowedEmails().size === 0) return undefined;

    const admin = createAdminClient();
    const tokenHash = hashToken(bearerToken);

    const { data: row } = await admin
        .from('mcp_tokens')
        .select('user_id')
        .eq('token_hash', tokenHash)
        .maybeSingle();
    if (!row) return undefined;

    // The email comes from Supabase Auth, not from the request, so it cannot be spoofed.
    const { data, error } = await admin.auth.admin.getUserById(row.user_id);
    if (error || !data.user || !isMcpAllowed(data.user.email)) return undefined;
    // An unconfirmed email is a claim, not an identity.
    if (!data.user.email_confirmed_at) return undefined;

    await admin
        .from('mcp_tokens')
        .update({ last_used_at: new Date().toISOString() })
        .eq('user_id', row.user_id);

    const user: McpUser = { userId: data.user.id, email: data.user.email! };
    return { token: bearerToken, clientId: 'personal-token', scopes: [], extra: { ...user } };
}

export function mcpUserFrom(authInfo: AuthInfo | undefined): McpUser {
    const userId = authInfo?.extra?.userId;
    const email = authInfo?.extra?.email;
    if (typeof userId !== 'string' || typeof email !== 'string') {
        throw new Error('Not authenticated');
    }
    return { userId, email };
}
