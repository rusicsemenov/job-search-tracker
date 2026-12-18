'use client';

import { useState, useTransition } from 'react';
import { createMcpToken, revokeMcpToken } from '@/app/actions/mcp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';

interface McpAccessCardProps {
    createdAt: string | null;
    lastUsedAt: string | null;
}

export function McpAccessCard({ createdAt, lastUsedAt }: McpAccessCardProps) {
    const [token, setToken] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [pending, startTransition] = useTransition();

    function generate() {
        startTransition(async () => {
            const result = await createMcpToken();
            setError(result.error ?? null);
            setToken(result.token ?? null);
            setCopied(false);
        });
    }

    function revoke() {
        startTransition(async () => {
            const result = await revokeMcpToken();
            setError(result.error ?? null);
            setToken(null);
        });
    }

    async function copy() {
        if (!token) return;
        await navigator.clipboard.writeText(token);
        setCopied(true);
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">MCP access</CardTitle>
                <CardDescription>
                    A token lets Claude read and update your tracker through /api/mcp
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {token ? (
                    <div className="space-y-2">
                        <div className="flex gap-2">
                            <Input readOnly value={token} className="font-mono text-xs" />
                            <Button type="button" variant="outline" onClick={copy}>
                                {copied ? 'Copied' : 'Copy'}
                            </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Copy it now: it won’t be shown again
                        </p>
                    </div>
                ) : createdAt ? (
                    <p className="text-sm text-muted-foreground">
                        Token created {formatDate(createdAt)}
                        {lastUsedAt ? `, last used ${formatDate(lastUsedAt)}` : ', not used yet'}
                    </p>
                ) : (
                    <p className="text-sm text-muted-foreground">No token yet</p>
                )}

                {error && <p className="text-sm text-destructive">{error}</p>}

                <div className="flex gap-2">
                    <Button type="button" onClick={generate} disabled={pending}>
                        {createdAt || token ? 'Replace token' : 'Create token'}
                    </Button>
                    {(createdAt || token) && (
                        <Button type="button" variant="outline" onClick={revoke} disabled={pending}>
                            Revoke
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
