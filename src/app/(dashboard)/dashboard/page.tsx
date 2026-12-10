import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApplicationsByStatus } from '@/components/applications-by-status';
import { ApplicationsByDayChart } from '@/components/applications-by-day-chart';
import { type ApplicationStatus } from '@/lib/types';

const APPLICATION_STATUSES: ApplicationStatus[] = [
    'interested',
    'applied',
    'phone_screen',
    'interview',
    'offer',
    'accepted',
    'rejected',
    'closed',
];

export default async function DashboardPage() {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    const [
        { count: companiesCount },
        { count: clientsCount },
        { count: contactsCount },
        { data: applications },
    ] = await Promise.all([
        supabase
            .from('companies')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user!.id)
            .eq('type', 'job'),
        supabase
            .from('companies')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user!.id)
            .eq('type', 'client'),
        supabase
            .from('contacts')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user!.id),
        supabase.from('applications').select('status, created_at').eq('user_id', user!.id),
    ]);

    const statusCounts = (applications ?? []).reduce<Record<string, number>>((acc, app) => {
        acc[app.status] = (acc[app.status] ?? 0) + 1;
        return acc;
    }, {});

    const chartData = APPLICATION_STATUSES.map((status) => ({
        status,
        count: statusCounts[status] ?? 0,
    }));

    const totalApplications = applications?.length ?? 0;
    const applicationDates = (applications ?? []).map((a) => a.created_at);

    const stats = [
        { label: 'Applications', value: totalApplications },
        { label: 'Companies', value: companiesCount ?? 0 },
        { label: 'Clients', value: clientsCount ?? 0 },
        { label: 'Contacts', value: contactsCount ?? 0 },
    ];

    return (
        <div className="p-8">
            <h2 className="mb-6 text-2xl font-medium">Dashboard</h2>

            <div className="mb-4 grid grid-cols-4 gap-4">
                {stats.map(({ label, value }) => (
                    <Card key={label} className="gap-2 px-5 py-5">
                        <p className="text-sm text-muted-foreground">{label}</p>
                        <p className="text-3xl font-medium tabular-nums">{value}</p>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-3 gap-4">
                <Card className="col-span-2">
                    <CardHeader>
                        <CardTitle>Applications by day</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ApplicationsByDayChart dates={applicationDates} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>By status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ApplicationsByStatus data={chartData} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
