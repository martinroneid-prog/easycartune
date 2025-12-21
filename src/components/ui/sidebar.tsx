'use client';

import { useStore } from '@/lib/store';
import {
  LayoutDashboard,
  Settings2,
  LineChart,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Car,
  Cpu,
} from 'lucide-react';

const navItems = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tuning' as const, label: 'Tuning', icon: Settings2 },
  { id: 'logging' as const, label: 'Logging', icon: LineChart },
  { id: 'profiles' as const, label: 'Profiler', icon: FolderOpen },
  { id: 'edc16c35' as const, label: 'EDC16C35', icon: Cpu },
];

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen, activeTab, setActiveTab } = useStore();

  return (
    <aside
      className={`
        fixed left-0 top-0 z-40 h-screen bg-zinc-900 text-white transition-all duration-300
        ${sidebarOpen ? 'w-64' : 'w-16'}
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-zinc-800">
        <div className={`flex items-center gap-3 ${!sidebarOpen && 'hidden'}`}>
          <Car className="w-8 h-8 text-blue-500" />
          <span className="text-xl font-bold">EasyCarTune</span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
        >
          {sidebarOpen ? (
            <ChevronLeft className="w-5 h-5" />
          ) : (
            <ChevronRight className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`
                w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors
                ${isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }
              `}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && (
                <span className="font-medium">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      {sidebarOpen && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-zinc-800">
          <p className="text-xs text-zinc-500 text-center">
            EasyCarTune v0.1.0
          </p>
        </div>
      )}
    </aside>
  );
}
