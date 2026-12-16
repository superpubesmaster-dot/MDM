import React, { useState } from 'react';
import {
  LayoutDashboard,
  Smartphone,
  ShieldCheck,
  AppWindow,
  QrCode,
  FileText,
  Sun,
  Moon,
  RotateCcw,
  X,
} from 'lucide-react';
import { NavSection } from '../types/mdm';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  nonCompliantCount: number;
  darkMode: boolean;
  onToggleDark: () => void;
  onResetDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Fleet Overview', icon: LayoutDashboard },
  { id: 'devices', label: 'Devices', icon: Smartphone },
  { id: 'policies', label: 'Security Policies', icon: ShieldCheck },
  { id: 'apps', label: 'Managed Apps', icon: AppWindow },
  { id: 'enrollment', label: 'Enrollment', icon: QrCode },
  { id: 'audit', label: 'Audit & Commands', icon: FileText },
];

export function Sidebar({
  activeSection,
  onNavigate,
  nonCompliantCount,
  darkMode,
  onToggleDark,
  onResetDemo,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarError, setAvatarError] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Brand Lockup */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            viewBox="0 0 28 28"
            className="h-7 w-7 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <rect width="28" height="28" rx="6" className="fill-emerald-700 dark:fill-emerald-600" />
            <path
              d="M9.5 11.2L8.1 8.8M18.5 11.2L19.9 8.8"
              stroke="white"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M8.5 14.5C8.5 11.46 10.96 9 14 9C17.04 9 19.5 11.46 19.5 14.5V19C19.5 19.55 19.05 20 18.5 20H9.5C8.95 20 8.5 19.55 8.5 19V14.5Z"
              stroke="white"
              strokeWidth="1.6"
            />
            <circle cx="11.8" cy="13.5" r="0.9" fill="white" />
            <circle cx="16.2" cy="13.5" r="0.9" fill="white" />
          </svg>
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
            Android Enterprise
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'devices' && nonCompliantCount > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {nonCompliantCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Organization & Admin Footer */}
      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {!avatarError ? (
            <img
              src="/src/assets/images/avatar_it_admin_1795210800400.jpg"
              alt="Claire Chen, Fleet Administrator"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-semibold text-white">
              CC
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
              Claire Chen
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Acme Corp · Admin
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onToggleDark}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {darkMode ? (
              <>
                <Sun className="h-3.5 w-3.5 shrink-0" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 shrink-0" />
                <span>Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            title="Restore initial fleet dataset"
            className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-[260px] shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[260px] max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
