import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { updateCompanyStatus } from '@/app/actions/companies';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { buttonVariants } from '@/components/ui/button';
import { StatusFilterSelect } from '@/components/status-filter-select';
import { Plus, Search, Building2, Archive, ArchiveRestore } from 'lucide-react';
import { COMPANY_STATUS_LABELS, COMPANY_STATUS_COLOR, type CompanyStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PageProps {
    searchParams: Promise<{ q?: string; status?: string }>;
}

export default async function CompaniesPage({ searchParams }: PageProps) {
    const { q, status } = await searchParams;
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    let query = supabase
        .from('companies')
        .select('*')
        .eq('user_id', user!.id)
        .eq('type', 'job')
        .order('created_at', { ascending: false });

    if (q?.trim()) {
        query = query.ilike('name', `%${q.trim()}%`);
    }

    if (status) {
        query = query.eq('status', status);
    }

    const { data: companies } = await query;
    const hasFilters = Boolean(q || status);

    return (
        <div className="p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-semibold">Companies</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {companies?.length ?? 0} {companies?.length === 1 ? 'company' : 'companies'}
                    </p>
                </div>
                <Link href="/companies/new" className={cn(buttonVariants())}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Company
                </Link>
            </div>

            <div className="flex items-center gap-3 mb-6">
                <form className="flex-1 max-w-sm">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            name="q"
                            defaultValue={q}
                            placeholder="Search companies…"
                            className="pl-9"
                        />
                    </div>
                </form>
                <StatusFilterSelect
                    basePath="/companies"
                    statusLabels={COMPANY_STATUS_LABELS}
                    value={status}
                />
            </div>

            {companies?.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <Building2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">
                        {hasFilters ? 'No companies match your filters' : 'No companies yet'}
                    </p>
                    {!hasFilters && (
                        <p className="text-sm mt-1">
                            <Link
                                href="/companies/new"
                                className="text-primary underline-offset-4 hover:underline"
                            >
                                Add your first company
                            </Link>
                        </p>
                    )}
                </div>
            ) : (
                <div className="rounded-lg border bg-card overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-muted/50">
                                <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                                    Company
                                </th>
                                <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                                    Location
                                </th>
                                <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                                    Status
                                </th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {companies?.map((company) => (
                                <tr
                                    key={company.id}
                                    className="hover:bg-muted/50 transition-colors"
                                >
                                    <td className="px-4 py-3 font-medium max-w-xs truncate">
                                        <Link
                                            href={`/companies/${company.id}`}
                                            className="hover:underline"
                                        >
                                            {company.name}
                                        </Link>
                                        {company.website && (
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                {company.website}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {company.location ?? '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge
                                            className={
                                                COMPANY_STATUS_COLOR[
                                                    company.status as CompanyStatus
                                                ]
                                            }
                                        >
                                            {COMPANY_STATUS_LABELS[company.status as CompanyStatus]}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <form
                                                action={updateCompanyStatus.bind(
                                                    null,
                                                    company.id,
                                                    company.status === 'archived'
                                                        ? 'researching'
                                                        : 'archived',
                                                    'job',
                                                )}
                                            >
                                                <button
                                                    type="submit"
                                                    className={cn(
                                                        buttonVariants({
                                                            variant: 'ghost',
                                                            size: 'sm',
                                                        }),
                                                    )}
                                                >
                                                    {company.status === 'archived' ? (
                                                        <>
                                                            <ArchiveRestore className="h-3.5 w-3.5 mr-1.5" />
                                                            Unarchive
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Archive className="h-3.5 w-3.5 mr-1.5" />
                                                            Archive
                                                        </>
                                                    )}
                                                </button>
                                            </form>
                                            <Link
                                                href={`/companies/${company.id}`}
                                                className={cn(
                                                    buttonVariants({
                                                        variant: 'ghost',
                                                        size: 'sm',
                                                    }),
                                                )}
                                            >
                                                View
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
