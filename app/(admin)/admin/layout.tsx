import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import '@/app/dashboard/theme.css';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Check if user is authenticated and is admin
  const session = await auth.api.getSession({
    headers: { headers: new Headers() },
  });

  if (!session?.user?.id) {
    redirect('/sign-in');
  }

  // TODO: Add proper admin role check
  // For now, we'll use a simple check on email
  const isAdmin = session.user.email === 'admin@example.com' ||
                  session.user.email?.endsWith('@admin.com');

  if (!isAdmin) {
    redirect('/dashboard');
  }

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "calc(var(--spacing) * 72)",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="border-b bg-red-50 px-6 py-3">
            <div className="flex items-center gap-2 text-red-700">
              <span className="font-semibold">Admin Panel</span>
              <span className="text-sm text-red-600">(Access restricted)</span>
            </div>
          </div>
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}