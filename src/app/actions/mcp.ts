'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { generateToken, hashToken, isMcpAllowed } from '@/lib/mcp/auth';

/** Creates a new MCP token, replacing any earlier one. The token is returned once and never stored. */
export async function createMcpToken(): Promise<{ token?: string; error?: string }> {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: 'Not authenticated' };
    if (!isMcpAllowed(user.email)) return { error: 'MCP access is not enabled for this account' };

    const token = generateToken();
    const { error } = await supabase.from('mcp_tokens').upsert(
        {
            user_id: user.id,
            token_hash: hashToken(token),
            created_at: new Date().toISOString(),
            last_used_at: null,
        },
        { onConflict: 'user_id' },
    );
    if (error) return { error: error.message };

    revalidatePath('/profile');
    return { token };
}

export async function revokeMcpToken(): Promise<{ error?: string }> {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: 'Not authenticated' };

    const { error } = await supabase.from('mcp_tokens').delete().eq('user_id', user.id);
    if (error) return { error: error.message };

    revalidatePath('/profile');
    return {};
}
