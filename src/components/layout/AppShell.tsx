'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthStore } from '@/lib/auth-store';
import Sidebar from './Sidebar';
import Header from './Header';

const PUBLIC_ROUTES = ['/', '/login', '/register'];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    if (!isPublic && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isPublic, pathname, router]);

  // Public pages: just render children (no sidebar/header)
  if (isPublic) {
    return <div className="h-screen overflow-auto">{children}</div>;
  }

  // Protected app pages: show full shell
  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-nexus-bg">
          {children}
        </main>
      </div>
    </div>
  );
}
