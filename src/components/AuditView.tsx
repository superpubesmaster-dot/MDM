import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AuditCategory, AuditEntry } from '../types/mdm';
import { downloadCsv } from '../utils/policyEngine';

interface AuditViewProps {
  logs: AuditEntry[];
  onInspectDevice: (deviceId: string) => void;
}

export function AuditView({ logs, onInspectDevice }: AuditViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | 'ALL'>('ALL');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.targetLabel.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
  }, [logs, search, categoryFilter]);

  const handleExportCsv = () => {
    downloadCsv(
      'android-enterprise-audit-log.csv',
      ['ID', 'Timestamp', 'Category', 'Action', 'Target', 'Administrator', 'Status', 'Details'],
      filteredLogs.map((l) => [
        l.id,
        l.timestamp,
        l.category,
        l.action,
        l.targetLabel,
        l.actor,
        l.status,
        l.details,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Audit & Command History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Immutable operational ledger of remote device commands, policy updates, and enrollment events.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by action, admin, target device, or details..."
            aria-label="Search audit log"
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
          role="group"
          aria-label="Filter by audit category"
        >
          {(
            [
              'ALL',
              'Remote Command',
              'Policy Enforcement',
              'Enrollment',
              'App Deployment',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {cat === 'ALL' ? 'All Events' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">Timestamp</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Target & Details</th>
                <th className="px-3 py-2.5">Actor</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    {logs.length === 0
                      ? 'No audit events recorded yet. Enroll a device or update a policy to begin logging.'
                      : 'No audit events match your current search or category filter.'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap align-top">
                      {entry.timestamp}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap align-top">
                      {entry.category}
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap align-top">
                      {entry.action}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {entry.targetDeviceId ? (
                          <button
                            type="button"
                            onClick={() => onInspectDevice(entry.targetDeviceId!)}
                            className="text-left hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                          >
                            {entry.targetLabel}
                          </button>
                        ) : (
                          entry.targetLabel
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {entry.details}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap align-top">
                      {entry.actor}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap align-top">
                      {entry.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
