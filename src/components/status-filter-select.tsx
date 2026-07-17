'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

interface StatusFilterSelectProps {
    basePath: string;
    statusLabels: Record<string, string>;
    value?: string;
}

export function StatusFilterSelect({ basePath, statusLabels, value }: StatusFilterSelectProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    function handleChange(next: string | null) {
        const params = new URLSearchParams(searchParams.toString());
        if (!next || next === 'all') {
            params.delete('status');
        } else {
            params.set('status', next);
        }
        const query = params.toString();
        router.push(query ? `${basePath}?${query}` : basePath, { scroll: false });
    }

    return (
        <Select value={value ?? 'all'} onValueChange={handleChange}>
            <SelectTrigger className="w-44">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(statusLabels).map(([status, label]) => (
                    <SelectItem key={status} value={status}>
                        {label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
