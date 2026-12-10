'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { use } from 'react';
import { updateCompany } from '@/app/actions/companies';
import { createClient } from '@/lib/supabase/client';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COMPANY_STATUS_LABELS } from '@/lib/types';
import type { Company } from '@/lib/types';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function EditCompanyPage({ params }: PageProps) {
    const { id } = use(params);
    const [state, action, pending] = useActionState(updateCompany, null);
    const [company, setCompany] = useState<Company | null>(null);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('companies')
            .select('*')
            .eq('id', id)
            .single()
            .then(({ data }) => {
                setCompany(data);
            });
    }, [id]);

    if (!company) {
        return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
    }

    return (
        <div className="p-8 max-w-xl">
            <Link
                href={`/companies/${id}`}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to company
            </Link>

            <Card>
                <CardHeader>
                    <CardTitle>Edit company</CardTitle>
                </CardHeader>
                <CardContent>
                    <form action={action} className="space-y-4">
                        <input type="hidden" name="id" value={id} />
                        <input type="hidden" name="type" value="job" />

                        <div className="space-y-1.5">
                            <Label htmlFor="name">Company name *</Label>
                            <Input id="name" name="name" defaultValue={company.name} required />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="website">Website</Label>
                            <Input
                                id="website"
                                name="website"
                                defaultValue={company.website ?? ''}
                                type="url"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="telegram">Telegram</Label>
                            <Input
                                id="telegram"
                                name="telegram"
                                defaultValue={company.telegram ?? ''}
                                placeholder="@acmecorp"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="phone">Phone</Label>
                            <Input
                                id="phone"
                                name="phone"
                                defaultValue={company.phone ?? ''}
                                placeholder="+1 555 000 0000"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="company_email">Email</Label>
                            <Input
                                id="company_email"
                                name="company_email"
                                type="email"
                                defaultValue={company.company_email ?? ''}
                                placeholder="hr@acme.com"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="instagram">Instagram</Label>
                            <Input
                                id="instagram"
                                name="instagram"
                                defaultValue={company.instagram ?? ''}
                                placeholder="https://instagram.com/acmecorp"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="location">Location</Label>
                            <Input
                                id="location"
                                name="location"
                                defaultValue={company.location ?? ''}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="status">Status</Label>
                            <Select name="status" defaultValue={company.status}>
                                <SelectTrigger id="status" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(COMPANY_STATUS_LABELS).map(([value, label]) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                                id="notes"
                                name="notes"
                                defaultValue={company.notes ?? ''}
                                rows={3}
                            />
                        </div>

                        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

                        <div className="flex gap-3 pt-2">
                            <Button type="submit" disabled={pending}>
                                {pending ? 'Saving…' : 'Save changes'}
                            </Button>
                            <Link
                                href={`/companies/${id}`}
                                className={cn(buttonVariants({ variant: 'outline' }))}
                            >
                                Cancel
                            </Link>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
