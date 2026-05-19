'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSyncExternalStore } from 'react';

const useHasMounted = () =>
    useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

export function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const mounted = useHasMounted();

    if (!mounted) return <div className="h-8 w-8" />;

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="w-full justify-start gap-2 text-muted-foreground"
            aria-label="Toggle theme"
        >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
        </Button>
    );
}
