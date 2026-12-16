import React, { useMemo, useState } from 'react';
import { AppWindow, Plus, Search, Settings2, X } from 'lucide-react';
import { AppInstallMode, AppUpdatePriority, Device, ManagedApp } from '../types/mdm';

interface AppsViewProps {
  apps: ManagedApp[];
  devices: Device[];
  onUpdateApp: (updated: ManagedApp) => void;
  onAddApp: (newApp: ManagedApp) => void;
}

export function AppsView({ apps, devices, onUpdateApp, onAddApp }: AppsViewProps) {
  const activeDevices = useMemo(
    () => devices.filter((d) => d.status !== 'Wiped'),
    [devices]
  );
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<AppInstallMode | 'ALL'>('ALL');
  const [configuringApp, setConfiguringApp] = useState<ManagedApp | null>(null);
  const [configDraft, setConfigDraft] = useState<string>('');
  const [configError, setConfigError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPackage, setNewPackage] = useState('');
  const [newDeveloper, setNewDeveloper] = useState('');
  const [newCategory, setNewCategory] = useState('Productivity');

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (modeFilter !== 'ALL' && app.installMode !== modeFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [apps, search, modeFilter]);

  const openConfigure = (app: ManagedApp) => {
    setConfiguringApp(app);
    setConfigDraft(JSON.stringify(app.managedConfig, null, 2));
    setConfigError(null);
  };

  const handleSaveConfig = () => {
    if (!configuringApp) return;
    try {
      const parsed = JSON.parse(configDraft);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setConfigError('Managed configuration must be a valid JSON object.');
        return;
      }
      onUpdateApp({
        ...configuringApp,
        managedConfig: parsed,
      });
      setConfiguringApp(null);
    } catch {
      setConfigError('Invalid JSON syntax. Please check braces and quotes.');
    }
  };

  const handleCreateApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPackage.trim()) return;
    onAddApp({
      id: `app-${Date.now().toString().slice(-4)}`,
      name: newName.trim(),
      packageName: newPackage.trim(),
      developer: newDeveloper.trim() || 'Enterprise Publisher',
      category: newCategory,
      version: '1.0.0',
      track: 'Production',
      installMode: 'Available',
      autoUpdatePriority: 'Default',
      installedCount: 0,
      targetCount: 10,
      permissions: ['Managed Storage', 'Network Access'],
      managedConfig: {
        enterprise_managed: true,
      },
    });
    setNewName('');
    setNewPackage('');
    setNewDeveloper('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Managed Google Play Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Approve enterprise applications, enforce silent installation, and push Managed App Configurations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Approve Play App</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search app name, package ID, developer..."
            aria-label="Search managed apps"
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div
          className="flex items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
          role="group"
          aria-label="Filter by install mode"
        >
          {(['ALL', 'Force Install', 'Available', 'Blocked'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setModeFilter(mode)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                modeFilter === mode
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {mode === 'ALL' ? 'All Apps' : mode}
            </button>
          ))}
        </div>
      </div>

      {/* Apps Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {filteredApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <AppWindow className="h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              No managed applications match your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setModeFilter('ALL');
              }}
              className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">Application & Package</th>
                  <th className="px-3 py-2.5">Category · Track</th>
                  <th className="px-3 py-2.5">Install Policy</th>
                  <th className="px-3 py-2.5">Update Priority</th>
                  <th className="px-3 py-2.5 text-right">Fleet Rollout</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Config</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredApps.map((app) => {
                  const installedCount = activeDevices.filter((d) =>
                    d.installedAppIds.includes(app.id)
                  ).length;
                  const targetCount =
                    app.installMode === 'Force Install' ? activeDevices.length : installedCount;
                  const pct =
                    targetCount > 0
                      ? Math.min(100, Math.round((installedCount / targetCount) * 100))
                      : 0;
                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {app.name}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {app.packageName} · v{app.version}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {app.category} · {app.track}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Install mode for ${app.name}`}
                          value={app.installMode}
                          onChange={(e) =>
                            onUpdateApp({
                              ...app,
                              installMode: e.target.value as AppInstallMode,
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <option value="Force Install">Force Install</option>
                          <option value="Available">Available</option>
                          <option value="Blocked">Blocked</option>
                        </select>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Auto update priority for ${app.name}`}
                          value={app.autoUpdatePriority}
                          onChange={(e) =>
                            onUpdateApp({
                              ...app,
                              autoUpdatePriority: e.target.value as AppUpdatePriority,
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <option value="High">High Priority</option>
                          <option value="Default">Default</option>
                          <option value="Postponed">Postponed</option>
                        </select>
                      </td>

                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                            {installedCount}/{targetCount} ({pct}%)
                          </span>
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openConfigure(app)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Config</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Managed App Config Modal */}
      {configuringApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfiguringApp(null)}
        >
          <div
            className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Managed Configuration — {configuringApp.name}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {configuringApp.packageName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfiguringApp(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                AppRestrictions JSON Schema
              </label>
              <textarea
                rows={8}
                value={configDraft}
                onChange={(e) => {
                  setConfigDraft(e.target.value);
                  setConfigError(null);
                }}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-slate-950 p-3 font-mono text-xs text-emerald-300 focus:border-emerald-600 focus:outline-none dark:border-slate-700"
              />
              {configError && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {configError}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfiguringApp(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveConfig}
                className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Push Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Play App Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleCreateApp}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Approve Managed Play App
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Application Name
                </label>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Microsoft Teams Enterprise"
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Android Package ID
                </label>
                <input
                  required
                  type="text"
                  value={newPackage}
                  onChange={(e) => setNewPackage(e.target.value)}
                  placeholder="com.microsoft.teams"
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Developer
                  </label>
                  <input
                    type="text"
                    value={newDeveloper}
                    onChange={(e) => setNewDeveloper(e.target.value)}
                    placeholder="Microsoft Corp."
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Productivity">Productivity</option>
                    <option value="Endpoint Security">Endpoint Security</option>
                    <option value="Networking & VPN">Networking & VPN</option>
                    <option value="Field Operations">Field Operations</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Approve & Sync
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
