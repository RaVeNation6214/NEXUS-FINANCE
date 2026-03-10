import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import Providers from './providers';
import AppShell from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'NEXUS Finance – Real-Time Financial Analytics',
  description: 'Advanced financial analytics, portfolio management, and AI-powered strategy simulation platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-nexus-bg h-screen overflow-hidden">
        <Providers>
          <AppShell>{children}</AppShell>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#111827',
                color: '#e2e8f0',
                border: '1px solid #1e2d45',
                borderRadius: '12px',
                fontSize: '13px',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
