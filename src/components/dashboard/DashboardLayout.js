'use client';

import { useSidebar } from '@/context/SidebarContext';
import AppSidebar from '@/layout/AppSidebar';
import AppHeader from '@/layout/AppHeader';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardLayout({ children }) {
  const { isExpanded, isMobileOpen, toggleMobileSidebar } = useSidebar();
  const pathname = usePathname();

  // Close mobile menu when route changes
  useEffect(() => {
    if (isMobileOpen) {
      toggleMobileSidebar();
    }
  }, [pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <AppSidebar />

      {/* Backdrop for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={toggleMobileSidebar}
        />
      )}

      <div 
        className={`relative flex flex-col flex-1 overflow-hidden transition-all duration-300 ${
          isExpanded ? "lg:ml-[290px]" : "lg:ml-[90px]"
        }`}
      >
        <AppHeader />

        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 2xl:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
