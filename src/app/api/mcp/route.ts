import { createMcpHandler } from 'mcp-handler';
import { verifyMcpToken } from '@/lib/mcp/auth';
import { registerTools } from '@/lib/mcp/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const mcpHandler = createMcpHandler(registerTools, {
    serverInfo: { name: 'job-search-tracker', version: '1.0.0' },
});

/**
 * Requests without a valid token, or from an email not in MCP_ALLOWED_EMAILS, get a bare 404:
 * the endpoint does not confirm that it exists.
 */
async function handler(req: Request): Promise<Response> {
    const [scheme, token] = req.headers.get('authorization')?.split(' ') ?? [];
    const authInfo =
        scheme?.toLowerCase() === 'bearer'
            ? await verifyMcpToken(token).catch(() => undefined)
            : undefined;

    if (!authInfo) return new Response(null, { status: 404 });

    req.auth = authInfo;
    return mcpHandler(req);
}

export { handler as GET, handler as POST, handler as DELETE };
