import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATUS_DOT: Record<ApplicationStatus, string> = {
    interested: 'bg-blue-500',
    applied: 'bg-sky-500',
    phone_screen: 'bg-amber-500',
    interview: 'bg-orange-500',
    offer: 'bg-green-500',
    accepted: 'bg-emerald-500',
    rejected: 'bg-red-500',
    closed: 'bg-gray-400',
};

interface Props {
    data: { status: ApplicationStatus; count: number }[];
}

export function ApplicationsByStatus({ data }: Props) {
    const max = Math.max(1, ...data.map((d) => d.count));

    return (
        <ul className="space-y-3">
            {data.map(({ status, count }) => (
                <li key={status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                            <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[status])} />
                            {APPLICATION_STATUS_LABELS[status]}
                        </span>
                        <span
                            className={cn(
                                'tabular-nums',
                                count === 0 ? 'text-muted-foreground' : 'text-foreground',
                            )}
                        >
                            {count}
                        </span>
                    </div>
                    <div className="h-1 rounded-full bg-muted">
                        <div
                            className="h-1 rounded-full bg-foreground/25"
                            style={{ width: `${(count / max) * 100}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}
