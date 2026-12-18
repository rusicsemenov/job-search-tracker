import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { CallToolResult, McpServer, ServerContext } from '@modelcontextprotocol/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { mcpUserFrom } from '@/lib/mcp/auth';
import {
    APPLICATION_STATUS_LABELS,
    CLIENT_STATUS_LABELS,
    COMPANY_STATUS_LABELS,
    NOTICE_CHANNEL_LABELS,
    NOTICE_STATUS_LABELS,
    type ApplicationStatus,
    type ClientStatus,
    type CompanyStatus,
    type NoticeChannel,
    type NoticeStatus,
} from '@/lib/types';

/*
 * The admin client bypasses row-level security, so every query below filters by the
 * authenticated user's id, and every write that references a company checks that the
 * company belongs to that user first.
 */

function keysOf<K extends string>(labels: Record<K, string>) {
    return Object.keys(labels) as [K, ...K[]];
}

const applicationStatus = z.enum(keysOf<ApplicationStatus>(APPLICATION_STATUS_LABELS));
const companyStatus = z.enum(keysOf<CompanyStatus>(COMPANY_STATUS_LABELS));
const clientStatus = z.enum(keysOf<ClientStatus>(CLIENT_STATUS_LABELS));
const noticeChannel = z.enum(keysOf<NoticeChannel>(NOTICE_CHANNEL_LABELS));
const noticeStatus = z.enum(keysOf<NoticeStatus>(NOTICE_STATUS_LABELS));
const companyType = z.enum(['job', 'client']);

const id = z.string().uuid();
const date = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .describe('Date as YYYY-MM-DD');
/** Optional text field; null clears it. */
const text = z.string().trim().nullable().optional();

function ok(data: unknown): CallToolResult {
    return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

function fail(message: string): CallToolResult {
    return { content: [{ type: 'text', text: message }], isError: true };
}

/** Drops keys the caller left out, so an update only touches the fields it names. */
function defined<T extends Record<string, unknown>>(values: T): Partial<T> {
    return Object.fromEntries(
        Object.entries(values).filter(([, value]) => value !== undefined),
    ) as Partial<T>;
}

function refreshPages() {
    revalidatePath('/', 'layout');
}

function context(ctx: ServerContext) {
    const { userId } = mcpUserFrom(ctx.http?.authInfo);
    return { db: createAdminClient(), userId };
}

async function findCompany(
    db: ReturnType<typeof createAdminClient>,
    userId: string,
    companyId: string,
) {
    const { data } = await db
        .from('companies')
        .select('id, name, type')
        .eq('id', companyId)
        .eq('user_id', userId)
        .maybeSingle();
    return data as { id: string; name: string; type: 'job' | 'client' } | null;
}

function statusAllowedFor(type: 'job' | 'client', status: string) {
    return type === 'client'
        ? clientStatus.safeParse(status).success
        : companyStatus.safeParse(status).success;
}

const companyFields = {
    website: text,
    location: text,
    notes: text,
    telegram: text,
    phone: text,
    company_email: text,
    instagram: text,
};

const contactFields = {
    role: text,
    email: text,
    linkedin: text,
    telegram: text,
    instagram: text,
    notes: text,
};

export function registerTools(server: McpServer) {
    // ---------- Read ----------

    server.registerTool(
        'pipeline_summary',
        {
            title: 'Pipeline summary',
            description:
                'Counts of job applications by status, companies and clients by status, and applications sent in the last 7 and 30 days.',
            inputSchema: z.object({}),
            annotations: { readOnlyHint: true },
        },
        async (_args, ctx) => {
            const { db, userId } = context(ctx);
            const [apps, companies] = await Promise.all([
                db.from('applications').select('status, date_sent').eq('user_id', userId),
                db.from('companies').select('type, status').eq('user_id', userId),
            ]);
            if (apps.error) return fail(apps.error.message);
            if (companies.error) return fail(companies.error.message);

            const count = (values: string[]) =>
                values.reduce<Record<string, number>>((acc, v) => {
                    acc[v] = (acc[v] ?? 0) + 1;
                    return acc;
                }, {});
            const daysAgo = (n: number) =>
                new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

            return ok({
                applications_total: apps.data.length,
                applications_by_status: count(apps.data.map((a) => a.status)),
                applications_sent_last_7_days: apps.data.filter(
                    (a) => a.date_sent && a.date_sent >= daysAgo(7),
                ).length,
                applications_sent_last_30_days: apps.data.filter(
                    (a) => a.date_sent && a.date_sent >= daysAgo(30),
                ).length,
                companies_by_status: count(
                    companies.data.filter((c) => c.type === 'job').map((c) => c.status),
                ),
                clients_by_status: count(
                    companies.data.filter((c) => c.type === 'client').map((c) => c.status),
                ),
            });
        },
    );

    server.registerTool(
        'list_companies',
        {
            title: 'List companies',
            description:
                'List companies (type "job": places you apply to) or clients (type "client": freelance prospects). Use it to find a company_id before adding or updating records.',
            inputSchema: z.object({
                type: companyType.optional(),
                status: z.string().optional().describe('Filter by company or client status'),
                search: z.string().optional().describe('Case-insensitive match on the name'),
            }),
            annotations: { readOnlyHint: true },
        },
        async ({ type, status, search }, ctx) => {
            const { db, userId } = context(ctx);
            let query = db
                .from('companies')
                .select('id, name, type, status, location, website, created_at')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });
            if (type) query = query.eq('type', type);
            if (status) query = query.eq('status', status);
            if (search) query = query.ilike('name', `%${search.replace(/[%_]/g, '\\$&')}%`);

            const { data, error } = await query;
            return error ? fail(error.message) : ok(data);
        },
    );

    server.registerTool(
        'get_company',
        {
            title: 'Get company',
            description:
                'A company or client with all its applications, contacts and outreach (notices).',
            inputSchema: z.object({ company_id: id }),
            annotations: { readOnlyHint: true },
        },
        async ({ company_id }, ctx) => {
            const { db, userId } = context(ctx);
            const { data: company, error } = await db
                .from('companies')
                .select('*, applications(*), contacts(*), notices(*)')
                .eq('id', company_id)
                .eq('user_id', userId)
                // Nested rows match on company_id only; another user could point a row at this
                // company, so they are scoped to the user too.
                .eq('applications.user_id', userId)
                .eq('contacts.user_id', userId)
                .eq('notices.user_id', userId)
                .maybeSingle();
            if (error) return fail(error.message);
            return company ? ok(company) : fail('Company not found');
        },
    );

    server.registerTool(
        'list_applications',
        {
            title: 'List applications',
            description: 'Job applications, newest first, with the company name.',
            inputSchema: z.object({
                status: applicationStatus.optional(),
                company_id: id.optional(),
                limit: z.number().int().min(1).max(200).default(50),
            }),
            annotations: { readOnlyHint: true },
        },
        async ({ status, company_id, limit }, ctx) => {
            const { db, userId } = context(ctx);
            let query = db
                .from('applications')
                .select(
                    'id, job_title, job_url, date_sent, status, notes, company_id, companies(name)',
                )
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(limit);
            if (status) query = query.eq('status', status);
            if (company_id) query = query.eq('company_id', company_id);

            const { data, error } = await query;
            return error ? fail(error.message) : ok(data);
        },
    );

    // ---------- Companies and clients ----------

    server.registerTool(
        'add_company',
        {
            title: 'Add company or client',
            description: `Add a company (type "job") or a client (type "client"). Job statuses: ${keysOf(COMPANY_STATUS_LABELS).join(', ')}. Client statuses: ${keysOf(CLIENT_STATUS_LABELS).join(', ')}.`,
            inputSchema: z.object({
                name: z.string().trim().min(1),
                type: companyType.default('job'),
                status: z.string().optional(),
                ...companyFields,
            }),
        },
        async ({ name, type, status, ...fields }, ctx) => {
            const { db, userId } = context(ctx);
            const finalStatus = status ?? (type === 'client' ? 'prospecting' : 'researching');
            if (!statusAllowedFor(type, finalStatus)) {
                return fail(`Status "${finalStatus}" is not valid for type "${type}"`);
            }

            const { data, error } = await db
                .from('companies')
                .insert({ user_id: userId, name, type, status: finalStatus, ...defined(fields) })
                .select()
                .single();
            if (error) return fail(error.message);
            refreshPages();
            return ok(data);
        },
    );

    server.registerTool(
        'update_company',
        {
            title: 'Update company or client',
            description:
                'Change a company or client: any of its fields, including status. Fields you leave out stay as they are; null clears a field.',
            inputSchema: z.object({
                company_id: id,
                name: z.string().trim().min(1).optional(),
                status: z.string().optional(),
                ...companyFields,
            }),
        },
        async ({ company_id, ...changes }, ctx) => {
            const { db, userId } = context(ctx);
            const company = await findCompany(db, userId, company_id);
            if (!company) return fail('Company not found');
            if (changes.status && !statusAllowedFor(company.type, changes.status)) {
                return fail(`Status "${changes.status}" is not valid for a ${company.type}`);
            }

            const update = defined(changes);
            if (Object.keys(update).length === 0) return fail('Nothing to update');

            const { data, error } = await db
                .from('companies')
                .update(update)
                .eq('id', company_id)
                .eq('user_id', userId)
                .select()
                .single();
            if (error) return fail(error.message);
            refreshPages();
            return ok(data);
        },
    );

    // ---------- Applications ----------

    server.registerTool(
        'add_application',
        {
            title: 'Add application',
            description: 'Log a job application at a company.',
            inputSchema: z.object({
                company_id: id,
                job_title: z.string().trim().min(1),
                job_url: text,
                date_sent: date.nullable().optional(),
                status: applicationStatus.default('applied'),
                notes: text,
            }),
        },
        async ({ company_id, ...fields }, ctx) => {
            const { db, userId } = context(ctx);
            if (!(await findCompany(db, userId, company_id))) return fail('Company not found');

            const { data, error } = await db
                .from('applications')
                .insert({ user_id: userId, company_id, ...defined(fields) })
                .select()
                .single();
            if (error) return fail(error.message);
            refreshPages();
            return ok(data);
        },
    );

    server.registerTool(
        'update_application',
        {
            title: 'Update application',
            description:
                'Change an application: status, title, link, date or notes. Fields you leave out stay as they are; null clears a field.',
            inputSchema: z.object({
                application_id: id,
                status: applicationStatus.optional(),
                job_title: z.string().trim().min(1).optional(),
                job_url: text,
                date_sent: date.nullable().optional(),
                notes: text,
            }),
        },
        async ({ application_id, ...changes }, ctx) => {
            const { db, userId } = context(ctx);
            const update = defined(changes);
            if (Object.keys(update).length === 0) return fail('Nothing to update');

            const { data, error } = await db
                .from('applications')
                .update(update)
                .eq('id', application_id)
                .eq('user_id', userId)
                .select()
                .maybeSingle();
            if (error) return fail(error.message);
            if (!data) return fail('Application not found');
            refreshPages();
            return ok(data);
        },
    );

    server.registerTool(
        'set_application_status',
        {
            title: 'Set application status',
            description: `Move an application to a new status: ${keysOf(APPLICATION_STATUS_LABELS).join(', ')}.`,
            inputSchema: z.object({ application_id: id, status: applicationStatus }),
        },
        async ({ application_id, status }, ctx) => {
            const { db, userId } = context(ctx);
            const { data, error } = await db
                .from('applications')
                .update({ status })
                .eq('id', application_id)
                .eq('user_id', userId)
                .select()
                .maybeSingle();
            if (error) return fail(error.message);
            if (!data) return fail('Application not found');
            refreshPages();
            return ok(data);
        },
    );

    // ---------- Contacts ----------

    server.registerTool(
        'add_contact',
        {
            title: 'Add contact',
            description: 'Add a person at a company or client.',
            inputSchema: z.object({
                company_id: id,
                name: z.string().trim().min(1),
                ...contactFields,
            }),
        },
        async ({ company_id, name, ...fields }, ctx) => {
            const { db, userId } = context(ctx);
            if (!(await findCompany(db, userId, company_id))) return fail('Company not found');

            const { data, error } = await db
                .from('contacts')
                .insert({ user_id: userId, company_id, name, ...defined(fields) })
                .select()
                .single();
            if (error) return fail(error.message);
            refreshPages();
            return ok(data);
        },
    );

    server.registerTool(
        'update_contact',
        {
            title: 'Update contact',
            description:
                'Change a contact. Fields you leave out stay as they are; null clears a field.',
            inputSchema: z.object({
                contact_id: id,
                name: z.string().trim().min(1).optional(),
                ...contactFields,
            }),
        },
        async ({ contact_id, ...changes }, ctx) => {
            const { db, userId } = context(ctx);
            const update = defined(changes);
            if (Object.keys(update).length === 0) return fail('Nothing to update');

            const { data, error } = await db
                .from('contacts')
                .update(update)
                .eq('id', contact_id)
                .eq('user_id', userId)
                .select()
                .maybeSingle();
            if (error) return fail(error.message);
            if (!data) return fail('Contact not found');
            refreshPages();
            return ok(data);
        },
    );

    // ---------- Client outreach (notices) ----------

    server.registerTool(
        'log_notice',
        {
            title: 'Log outreach',
            description: 'Log outreach to a client: when, through which channel, and how it went.',
            inputSchema: z.object({
                company_id: id,
                date_sent: date.nullable().optional(),
                channel: noticeChannel.default('email'),
                status: noticeStatus.default('sent'),
                notes: text,
            }),
        },
        async ({ company_id, ...fields }, ctx) => {
            const { db, userId } = context(ctx);
            if (!(await findCompany(db, userId, company_id))) return fail('Company not found');

            const { data, error } = await db
                .from('notices')
                .insert({ user_id: userId, company_id, ...defined(fields) })
                .select()
                .single();
            if (error) return fail(error.message);
            refreshPages();
            return ok(data);
        },
    );

    server.registerTool(
        'update_notice',
        {
            title: 'Update outreach',
            description:
                'Change a client outreach entry, e.g. mark it seen or replied. Fields you leave out stay as they are.',
            inputSchema: z.object({
                notice_id: id,
                date_sent: date.nullable().optional(),
                channel: noticeChannel.optional(),
                status: noticeStatus.optional(),
                notes: text,
            }),
        },
        async ({ notice_id, ...changes }, ctx) => {
            const { db, userId } = context(ctx);
            const update = defined(changes);
            if (Object.keys(update).length === 0) return fail('Nothing to update');

            const { data, error } = await db
                .from('notices')
                .update(update)
                .eq('id', notice_id)
                .eq('user_id', userId)
                .select()
                .maybeSingle();
            if (error) return fail(error.message);
            if (!data) return fail('Outreach entry not found');
            refreshPages();
            return ok(data);
        },
    );
}
