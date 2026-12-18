import { createClient } from '@/lib/supabase/server';
import { isMcpAllowed } from '@/lib/mcp/auth';
import { ChangePasswordCard } from './change-password-card';
import { McpAccessCard } from './mcp-access-card';

export default async function ProfilePage() {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    const allowed = isMcpAllowed(user?.email);
    const { data: token } = allowed
        ? await supabase.from('mcp_tokens').select('created_at, last_used_at').maybeSingle()
        : { data: null };

    return (
        <div className="p-8 max-w-lg space-y-6">
            <h1 className="text-2xl font-medium">Profile</h1>
            <ChangePasswordCard />
            {allowed && (
                <McpAccessCard
                    createdAt={token?.created_at ?? null}
                    lastUsedAt={token?.last_used_at ?? null}
                />
            )}
        </div>
    );
}
