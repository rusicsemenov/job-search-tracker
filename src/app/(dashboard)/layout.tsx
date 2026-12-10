import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Sidebar } from '@/components/sidebar';
import { ThemeToggle } from '@/components/theme-toggle';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect('/login');

    return (
        <div className="flex h-screen bg-muted/30 dark:bg-background">
            <Sidebar userEmail={user.email ?? ''} />
            <div className="flex flex-1 flex-col ml-64 min-w-0">
                <header className="flex h-14 shrink-0 items-center justify-end gap-2 border-b bg-background px-6">
                    <ThemeToggle />
                </header>
                <main className="flex-1 overflow-y-auto">{children}</main>
            </div>
        </div>
    );
}
