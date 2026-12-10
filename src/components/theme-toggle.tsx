'use client';

import { useTheme } from 'next-themes';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';

const useHasMounted = () =>
    useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

const options = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'system', label: 'System', icon: Monitor },
    { value: 'dark', label: 'Dark', icon: Moon },
] as const;

export function ThemeToggle({ className }: { className?: string }) {
    const { theme, setTheme } = useTheme();
    const mounted = useHasMounted();
    // The stored theme is only known on the client; render nothing selected until then.
    const current = mounted ? theme : undefined;

    return (
        <div
            role="radiogroup"
            aria-label="Color theme"
            className={cn(
                'inline-flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5',
                className,
            )}
        >
            {options.map(({ value, label, icon: Icon }) => {
                const active = current === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={label}
                        title={label}
                        onClick={() => setTheme(value)}
                        className={cn(
                            'inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                            active
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <Icon className="h-4 w-4" />
                    </button>
                );
            })}
        </div>
    );
}
