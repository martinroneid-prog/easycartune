'use client';

import { Sidebar } from '@/components/ui/sidebar';
import { OBDDashboard } from '@/components/dashboard/obd-dashboard';
import { TuningEditor } from '@/components/dashboard/tuning-editor';
import { LoggingView } from '@/components/dashboard/logging-view';
import { ProfilesView } from '@/components/dashboard/profiles-view';
import { EDC16C35View } from '@/components/dashboard/edc16c35-view';
import { useStore } from '@/lib/store';

export default function Home() {
  const { sidebarOpen, activeTab } = useStore();

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900">
      <Sidebar />

      <main
        className={`
          min-h-screen transition-all duration-300
          ${sidebarOpen ? 'ml-64' : 'ml-16'}
        `}
      >
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
          <div className="px-6 py-4">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {activeTab === 'dashboard' && 'Dashboard'}
              {activeTab === 'tuning' && 'Tuning Editor'}
              {activeTab === 'logging' && 'Data Logging'}
              {activeTab === 'profiles' && 'Profiler'}
              {activeTab === 'edc16c35' && 'EDC16C35 Binary Tool'}
            </h1>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'dashboard' && <OBDDashboard />}
          {activeTab === 'tuning' && <TuningEditor />}
          {activeTab === 'logging' && <LoggingView />}
          {activeTab === 'profiles' && <ProfilesView />}
          {activeTab === 'edc16c35' && <EDC16C35View />}
        </div>
      </main>
    </div>
  );
}
