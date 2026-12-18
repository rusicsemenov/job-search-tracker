import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Service-role client: bypasses row-level security. Only the MCP endpoint uses it, and every
 * query it makes is scoped to the authenticated user's id by hand. Never import it in client code.
 */
export function createAdminClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');

    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}
