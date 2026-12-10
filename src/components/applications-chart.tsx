'use client';

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Cell,
    ResponsiveContainer,
} from 'recharts';
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from '@/lib/types';

const STATUS_COLORS: Record<ApplicationStatus, string> = {
    interested: '#3b82f6',
    applied: '#0ea5e9',
    phone_screen: '#f59e0b',
    interview: '#f97316',
    offer: '#22c55e',
    accepted: '#10b981',
    rejected: '#ef4444',
    closed: '#9ca3af',
};

interface Props {
    data: { status: ApplicationStatus; count: number }[];
}

export function ApplicationsChart({ data }: Props) {
    const chartData = data.map((d) => ({
        name: APPLICATION_STATUS_LABELS[d.status],
        count: d.count,
        status: d.status,
    }));

    return (
        <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 4, right: 16, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                    tickLine={false}
                    axisLine={false}
                />
                <Tooltip
                    cursor={{ fill: 'var(--chart-cursor)' }}
                    contentStyle={{
                        fontSize: 12,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        background: 'var(--popover)',
                        color: 'var(--popover-foreground)',
                    }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry) => (
                        <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status as ApplicationStatus]}
                        />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
