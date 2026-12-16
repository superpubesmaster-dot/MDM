import React, { useMemo, useState } from 'react';
import {
  Lock,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import {
  ComplianceState,
  Device,
  EnrollmentMode,
  SecurityPolicy,
} from '../types/mdm';
import { ComplianceIndicator, DeviceStatusIndicator } from './StatusText';
import { ENROLLMENT_MODE_SHORT } from '../utils/policyEngine';

interface DevicesViewProps {
  devices: Device[];
  policies: SecurityPolicy[];
  onInspectDevice: (deviceId: string) => void;
  onBulkSync: (deviceIds: string[]) => void;
  onBulkLock: (deviceIds: string[]) => void;
  onBulkAssignPolicy: (deviceIds: string[], policyId: string) => void;
  onEnrollClick: () => void;
}

export function DevicesView({
  devices,
  policies,
  onInspectDevice,
  onBulkSync,
  onBulkLock,
  onBulkAssignPolicy,
  onEnrollClick,
}: DevicesViewProps) {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<EnrollmentMode | 'ALL'>('ALL');
  const [complianceFilter, setComplianceFilter] = useState<ComplianceState | 'ALL'>('ALL');
  const [osFilter, setOsFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPolicyId, setBulkPolicyId] = useState<string>(policies[0]?.id || '');

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      if (modeFilter !== 'ALL' && d.enrollmentMode !== modeFilter) return false;
      if (complianceFilter !== 'ALL' && d.compliance !== complianceFilter) return false;
      if (osFilter !== 'ALL' && String(d.osVersion) !== osFilter) return false;
      if (!q) return true;
      return (
        d.hostname.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        d.manufacturer.toLowerCase().includes(q) ||
        d.ownerName.toLowerCase().includes(q) ||
        d.ownerEmail.toLowerCase().includes(q) ||
        d.serialNumber.toLowerCase().includes(q) ||
        d.imei.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q)
      );
    });
  }, [devices, search, modeFilter, complianceFilter, osFilter]);

  const allVisibleSelected =
    filteredDevices.length > 0 &&
    filteredDevices.every((d) => selectedIds.includes(d.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredDevices.map((d) => d.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setSearch('');
    setModeFilter('ALL');
    setComplianceFilter('ALL');
    setOsFilter('ALL');
  };

  const getPolicyName = (id: string) =>
    policies.find((p) => p.id === id)?.name || 'Unassigned';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Managed Android Fleet
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect hardware attestation, enforce security policies, and execute remote device commands.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Showing {filteredDevices.length} of {devices.length} endpoints
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative min-w-[240px] flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hostname, user, serial, IMEI..."
              aria-label="Search managed devices"
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          {/* Segmented Enrollment Mode Filter */}
          <div
            className="flex items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Filter by enrollment mode"
          >
            {(
              [
                { key: 'ALL', label: 'All' },
                { key: 'COBO', label: 'Fully Managed' },
                { key: 'BYOD', label: 'Work Profile' },
                { key: 'COSU', label: 'Dedicated' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setModeFilter(tab.key)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modeFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters:</span>
          </div>
          <select
            aria-label="Filter by compliance state"
            value={complianceFilter}
            onChange={(e) =>
              setComplianceFilter(e.target.value as ComplianceState | 'ALL')
            }
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="ALL">All Compliance</option>
            <option value="Compliant">Compliant</option>
            <option value="Policy Drift">Policy Drift</option>
            <option value="Non-Compliant">Non-Compliant</option>
          </select>

          <select
            aria-label="Filter by Android OS version"
            value={osFilter}
            onChange={(e) => setOsFilter(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="ALL">All Android OS</option>
            <option value="16">Android 16</option>
            <option value="15">Android 15</option>
            <option value="14">Android 14</option>
            <option value="13">Android 13</option>
          </select>
        </div>
      </div>

      {/* Contextual Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center gap-3 text-xs font-medium text-emerald-900 dark:text-emerald-200">
            <span className="font-mono font-semibold tabular-nums">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-emerald-700 underline hover:text-emerald-900 dark:text-emerald-400"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onBulkSync(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Policy</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onBulkLock(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-amber-950/50 whitespace-nowrap"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remote Lock</span>
            </button>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Select policy for bulk assignment"
                value={bulkPolicyId}
                onChange={(e) => setBulkPolicyId(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {policies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (bulkPolicyId) {
                    onBulkAssignPolicy(selectedIds, bulkPolicyId);
                    setSelectedIds([]);
                  }
                }}
                className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                Assign Policy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Density Fleet Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {devices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <Smartphone className="h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              No devices enrolled yet
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Enroll your first Android device using a 6-tap provisioning QR code or Zero-Touch hardware staging.
            </p>
            <button
              type="button"
              onClick={onEnrollClick}
              className="mt-4 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
            >
              Enroll First Device
            </button>
          </div>
        ) : filteredDevices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <Smartphone className="h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              No devices match the active filters
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Adjust your search query, OS filter, or compliance criteria to view managed endpoints.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="w-10 py-2.5 pl-4 pr-2">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible devices"
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                  </th>
                  <th className="px-3 py-2.5">Device / Serial</th>
                  <th className="px-3 py-2.5">User & Department</th>
                  <th className="px-3 py-2.5">Mode</th>
                  <th className="px-3 py-2.5">Android OS</th>
                  <th className="px-3 py-2.5">Assigned Policy</th>
                  <th className="px-3 py-2.5">Compliance</th>
                  <th className="px-3 py-2.5">State</th>
                  <th className="px-3 py-2.5 text-right">Battery</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Last Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredDevices.map((device) => {
                  const isSelected = selectedIds.includes(device.id);
                  return (
                    <tr
                      key={device.id}
                      className={`h-12 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        isSelected ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                      }`}
                    >
                      <td
                        className="py-2 pl-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(device.id)}
                          aria-label={`Select ${device.hostname}`}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        />
                      </td>

                      <td className="px-3 py-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspectDevice(device.id)}
                          className="text-left group"
                        >
                          <div className="font-mono text-xs font-semibold text-slate-900 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-emerald-400">
                            {device.hostname}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {device.manufacturer} {device.model}
                          </div>
                        </button>
                      </td>

                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {device.ownerName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {device.department}
                        </div>
                      </td>

                      <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {ENROLLMENT_MODE_SHORT[device.enrollmentMode]}
                      </td>

                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                          Android {device.osVersion}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          Patch {device.securityPatch}
                        </div>
                      </td>

                      <td className="px-3 py-2 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {getPolicyName(device.assignedPolicyId)}
                      </td>

                      <td className="px-3 py-2 whitespace-nowrap">
                        <ComplianceIndicator state={device.compliance} />
                      </td>

                      <td className="px-3 py-2 whitespace-nowrap">
                        <DeviceStatusIndicator status={device.status} />
                      </td>

                      <td className="px-3 py-2 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {device.batteryLevel}%
                      </td>

                      <td className="py-2 pl-3 pr-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {device.lastSync}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
