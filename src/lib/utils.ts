import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
});

/** One date format across the app, e.g. "3 Mar 2026". Stable between server and client. */
export function formatDate(value: string | null | undefined): string {
    return value ? dateFormat.format(new Date(value)) : '—';
}

/** Website for display: no protocol, no trailing slash. */
export function displayUrl(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}
