import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { WorkspaceProvider } from '@/lib/workspace-context';
import { Analytics } from '@vercel/analytics/next';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'TapNexa Cards — Owner Dashboard',
  description: 'AI Workforce management for TapNexa NFC Cards business',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 antialiased">
        <WorkspaceProvider>
          {children}
        </WorkspaceProvider>
        <Analytics />
      </body>
    </html>
  );
}