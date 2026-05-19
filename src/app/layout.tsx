import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });

export const metadata: Metadata = {
    title: 'Job Tracker',
    description: 'Track your job search — companies, contacts, and applications',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${geist.variable} h-full antialiased`} suppressHydrationWarning>
            <body className="h-full">
                <ThemeProvider>{children}</ThemeProvider>
            </body>
        </html>
    );
}
