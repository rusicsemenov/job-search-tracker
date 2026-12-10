export type CompanyType = 'job' | 'client';
export type CompanyStatus = 'researching' | 'actively_applying' | 'archived';
export type ClientStatus = 'prospecting' | 'contacted' | 'interested' | 'closed' | 'archived';
export type ApplicationStatus =
    | 'interested'
    | 'applied'
    | 'phone_screen'
    | 'interview'
    | 'offer'
    | 'accepted'
    | 'rejected'
    | 'closed';
export type NoticeChannel = 'email' | 'telegram' | 'instagram' | 'phone' | 'other';
export type NoticeStatus = 'sent' | 'seen' | 'replied' | 'interested' | 'not_interested';

export interface Company {
    id: string;
    user_id: string;
    name: string;
    type: CompanyType;
    website: string | null;
    telegram: string | null;
    phone: string | null;
    company_email: string | null;
    instagram: string | null;
    location: string | null;
    notes: string | null;
    status: string;
    created_at: string;
}

export interface Contact {
    id: string;
    user_id: string;
    company_id: string;
    name: string;
    role: string | null;
    email: string | null;
    linkedin: string | null;
    telegram: string | null;
    instagram: string | null;
    notes: string | null;
    created_at: string;
}

export interface Application {
    id: string;
    user_id: string;
    company_id: string;
    job_title: string;
    job_url: string | null;
    date_sent: string | null;
    status: ApplicationStatus;
    notes: string | null;
    created_at: string;
}

export interface Notice {
    id: string;
    user_id: string;
    company_id: string;
    date_sent: string | null;
    channel: NoticeChannel;
    status: NoticeStatus;
    notes: string | null;
    created_at: string;
}

/**
 * Status colors live here only. Each status maps to a tone; badges and dots read their classes
 * from the tone, so changing a status color is a one-line edit. Class strings are written out
 * in full so Tailwind can find them.
 */
export type StatusTone = 'blue' | 'sky' | 'amber' | 'orange' | 'green' | 'emerald' | 'red' | 'gray';

const STATUS_TONE_BADGE: Record<StatusTone, string> = {
    blue: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    sky: 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    amber: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    orange: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
    green: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
    emerald:
        'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    red: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    gray: 'bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-500/15 dark:text-gray-400 dark:border-gray-500/30',
};

const STATUS_TONE_DOT: Record<StatusTone, string> = {
    blue: 'bg-blue-500',
    sky: 'bg-sky-500',
    amber: 'bg-amber-500',
    orange: 'bg-orange-500',
    green: 'bg-green-500',
    emerald: 'bg-emerald-500',
    red: 'bg-red-500',
    gray: 'bg-gray-400',
};

function toneClasses<S extends string>(
    tones: Record<S, StatusTone>,
    classes: Record<StatusTone, string>,
): Record<S, string> {
    return Object.fromEntries(
        Object.entries<StatusTone>(tones).map(([status, tone]) => [status, classes[tone]]),
    ) as Record<S, string>;
}

export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
    researching: 'Researching',
    actively_applying: 'Actively applying',
    archived: 'Archived',
};

export const COMPANY_STATUS_TONE: Record<CompanyStatus, StatusTone> = {
    researching: 'amber',
    actively_applying: 'green',
    archived: 'gray',
};

export const COMPANY_STATUS_COLOR = toneClasses(COMPANY_STATUS_TONE, STATUS_TONE_BADGE);

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
    prospecting: 'Prospecting',
    contacted: 'Contacted',
    interested: 'Interested',
    closed: 'Closed',
    archived: 'Archived',
};

export const CLIENT_STATUS_TONE: Record<ClientStatus, StatusTone> = {
    prospecting: 'blue',
    contacted: 'amber',
    interested: 'green',
    closed: 'emerald',
    archived: 'gray',
};

export const CLIENT_STATUS_COLOR = toneClasses(CLIENT_STATUS_TONE, STATUS_TONE_BADGE);

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
    interested: 'Interested',
    applied: 'Applied',
    phone_screen: 'Phone screen',
    interview: 'Interview',
    offer: 'Offer',
    accepted: 'Accepted',
    rejected: 'Rejected',
    closed: 'Closed',
};

export const APPLICATION_STATUS_TONE: Record<ApplicationStatus, StatusTone> = {
    interested: 'blue',
    applied: 'sky',
    phone_screen: 'amber',
    interview: 'orange',
    offer: 'green',
    accepted: 'emerald',
    rejected: 'red',
    closed: 'gray',
};

export const APPLICATION_STATUS_COLOR = toneClasses(APPLICATION_STATUS_TONE, STATUS_TONE_BADGE);
export const APPLICATION_STATUS_DOT = toneClasses(APPLICATION_STATUS_TONE, STATUS_TONE_DOT);

export const NOTICE_CHANNEL_LABELS: Record<NoticeChannel, string> = {
    email: 'Email',
    telegram: 'Telegram',
    instagram: 'Instagram',
    phone: 'Phone',
    other: 'Other',
};

export const NOTICE_STATUS_LABELS: Record<NoticeStatus, string> = {
    sent: 'Sent',
    seen: 'Seen',
    replied: 'Replied',
    interested: 'Interested',
    not_interested: 'Not interested',
};

export const NOTICE_STATUS_TONE: Record<NoticeStatus, StatusTone> = {
    sent: 'gray',
    seen: 'blue',
    replied: 'amber',
    interested: 'green',
    not_interested: 'red',
};

export const NOTICE_STATUS_COLOR = toneClasses(NOTICE_STATUS_TONE, STATUS_TONE_BADGE);
