import React from 'react';
import { ChevronRight, Menu, Plus } from 'lucide-react';
import { NavSection } from '../types/mdm';

interface TopBarProps {
  activeSection: NavSection;
  detailLabel?: string;
  onOpenMobileMenu: () => void;
  onEnrollClick: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Fleet Overview',
  devices: 'Devices',
  policies: 'Security Policies',
  apps: 'Managed Apps',
  enrollment: 'Enrollment',
  audit: 'Audit & Commands',
};

export function TopBar({
  activeSection,
  detailLabel,
  onOpenMobileMenu,
  onEnrollClick,
}: TopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            Acme Corp Enterprise
          </span>
          <ChevronRight
            className="hidden sm:inline h-4 w-4 shrink-0 text-slate-400 dark:text-slate-600"
            aria-hidden="true"
          />
          <span
            className={`whitespace-nowrap truncate ${
              detailLabel
                ? 'text-slate-500 dark:text-slate-400'
                : 'font-semibold text-slate-900 dark:text-slate-100'
            }`}
          >
            {SECTION_TITLES[activeSection]}
          </span>
          {detailLabel && (
            <>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-600"
                aria-hidden="true"
              />
              <span className="font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {detailLabel}
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onEnrollClick}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-emerald-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Enroll Device</span>
        </button>
      </div>
    </header>
  );
}
