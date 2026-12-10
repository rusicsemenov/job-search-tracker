'use client';

import { useActionState, useState } from 'react';
import { login, register } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PasswordInput } from '@/components/ui/password-input';
import { ThemeToggle } from '@/components/theme-toggle';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const STAGES = ['Interested', 'Applied', 'Interview', 'Offer'];

const MODES = [
    { value: 'login', label: 'Sign in' },
    { value: 'register', label: 'Create account' },
] as const;

export default function LoginPage() {
    const [mode, setMode] = useState<(typeof MODES)[number]['value']>('login');
    const [loginState, loginAction, loginPending] = useActionState(login, null);
    const [registerState, registerAction, registerPending] = useActionState(register, null);

    const isLogin = mode === 'login';
    const state = isLogin ? loginState : registerState;
    const action = isLogin ? loginAction : registerAction;
    const pending = isLogin ? loginPending : registerPending;

    return (
        <div className="relative min-h-screen flex items-center justify-center bg-background p-4">
            <ThemeToggle className="absolute top-4 right-4" />
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-medium">Job Tracker</h1>
                    <p
                        className="mt-2 flex items-center justify-center gap-1.5 text-sm text-muted-foreground"
                        aria-label="Interested, applied, interview, offer"
                    >
                        {STAGES.map((stage, i) => (
                            <span key={stage} className="flex items-center gap-1.5" aria-hidden>
                                {i > 0 && <ArrowRight className="h-3 w-3 opacity-60" />}
                                {stage}
                            </span>
                        ))}
                    </p>
                </div>

                <Card>
                    <CardHeader className="pb-2">
                        <div
                            role="tablist"
                            aria-label="Account"
                            className="flex gap-1 rounded-lg bg-muted/60 p-1"
                        >
                            {MODES.map(({ value, label }) => {
                                const active = mode === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setMode(value)}
                                        className={cn(
                                            'flex-1 rounded py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                                            active
                                                ? 'bg-card text-foreground shadow-sm ring-1 ring-foreground/10'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <form action={action} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="password">Password</Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    placeholder="••••••••"
                                    required
                                    minLength={6}
                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                />
                            </div>
                            {state?.error && (
                                <p className="text-sm text-destructive">{state.error}</p>
                            )}
                            <Button type="submit" className="w-full" disabled={pending}>
                                {pending
                                    ? isLogin
                                        ? 'Signing in…'
                                        : 'Creating account…'
                                    : isLogin
                                      ? 'Sign in'
                                      : 'Create account'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
