import React from 'react';
import {
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  AuditEntry,
  Device,
  ManagedApp,
  NavSection,
  SecurityPolicy,
} from '../types/mdm';
import { ComplianceIndicator, DeviceStatusIndicator } from './StatusText';
import { ENROLLMENT_MODE_SHORT } from '../utils/policyEngine';

interface OverviewViewProps {
  devices: Device[];
  policies: SecurityPolicy[];
  apps: ManagedApp[];
  auditLogs: AuditEntry[];
  onNavigate: (section: NavSection) => void;
  onInspectDevice: (deviceId: string) => void;
  onQuickSyncDevice: (deviceId: string) => void;
}

export function OverviewView({
  devices,
  policies,
  apps,
  auditLogs,
  onNavigate,
  onInspectDevice,
  onQuickSyncDevice,
}: OverviewViewProps) {
  const activeFleet = devices.filter((d) => d.status !== 'Wiped');
  const compliantCount = activeFleet.filter((d) => d.compliance === 'Compliant').length;
  const driftCount = activeFleet.filter((d) => d.compliance === 'Policy Drift').length;
  const nonCompliantCount = activeFleet.filter((d) => d.compliance === 'Non-Compliant').length;
  const complianceRate =
    activeFleet.length > 0 ? Math.round((compliantCount / activeFleet.length) * 100) : null;

  const coboCount = activeFleet.filter((d) => d.enrollmentMode === 'COBO').length;
  const byodCount = activeFleet.filter((d) => d.enrollmentMode === 'BYOD').length;
  const cosuCount = activeFleet.filter((d) => d.enrollmentMode === 'COSU').length;

  const totalAppTargets = apps.reduce(
    (sum, app) =>
      sum +
      (app.installMode === 'Force Install'
        ? activeFleet.length
        : activeFleet.filter((d) => d.installedAppIds.includes(app.id)).length),
    0
  );
  const totalAppInstalled = apps.reduce(
    (sum, app) =>
      sum + activeFleet.filter((d) => d.installedAppIds.includes(app.id)).length,
    0
  );
  const appCoverageRate =
    activeFleet.length > 0 && totalAppTargets > 0
      ? Math.round((totalAppInstalled / totalAppTargets) * 100)
      : null;

  const osVersions = [16, 15, 14, 13].map((ver) => {
    const count = activeFleet.filter((d) => d.osVersion === ver).length;
    const pct = activeFleet.length > 0 ? Math.round((count / activeFleet.length) * 100) : 0;
    return { ver, count, pct };
  });

  const attentionDevices = activeFleet.filter((d) => d.compliance !== 'Compliant');

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Fleet Administration Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time Android Enterprise compliance posture, OS patch distribution, and active policy alerts.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>{policies.length} Active Policies</span>
          <span aria-hidden="true">·</span>
          <span>Android Management API</span>
        </div>
      </div>

      {/* 4-Column KPI Strip (single elevation flat surface with hairline dividers) */}
      <section
        aria-label="Fleet summary metrics"
        className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Managed Fleet
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
            {activeFleet.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {coboCount} Fully Managed · {byodCount} Work · {cosuCount} Kiosk
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Compliance Rate
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
            {complianceRate !== null ? `${complianceRate}%` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeFleet.length > 0
              ? `${compliantCount} of ${activeFleet.length} endpoints verified`
              : 'No endpoints enrolled yet'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Policy Violations
          </p>
          <p
            className={`mt-2 font-display text-3xl font-bold tracking-tight tabular-nums ${
              nonCompliantCount + driftCount > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {nonCompliantCount + driftCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {nonCompliantCount} Non-Compliant · {driftCount} Policy Drift
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Managed App Rollout
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
            {appCoverageRate !== null ? `${appCoverageRate}%` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {apps.length} approved Play packages configured
          </p>
        </div>
      </section>

      {/* Split 2-Column Row: OS Posture + Attention Required */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: OS & Ownership Breakdown */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Android OS Distribution
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('policies')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 whitespace-nowrap"
            >
              <span>Manage Policies</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {osVersions.map(({ ver, count, pct }) => (
              <div key={ver}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Android {ver}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {count} devices ({pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ver >= 15
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : ver === 14
                        ? 'bg-slate-500 dark:bg-slate-400'
                        : 'bg-amber-600 dark:bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Hardware Attestation Summary
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Play Protect Verified</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeFleet.filter((d) => d.playProtectVerified).length} / {activeFleet.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Bootloader Locked</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeFleet.filter((d) => d.bootloaderLocked).length} / {activeFleet.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Always-On VPN Active</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeFleet.filter((d) => d.vpnActive).length} / {activeFleet.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Encrypted Storage</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeFleet.filter((d) => d.encryptionEnabled).length} / {activeFleet.length}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Right: Devices Requiring Attention */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Devices Requiring Remediation
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 whitespace-nowrap"
            >
              <span>All Devices</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeFleet.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-md border border-dashed border-slate-200 py-12 text-center px-4 dark:border-slate-800">
              <Smartphone className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                No Devices Enrolled
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Enroll an Android device via QR provisioning or Zero-Touch to monitor compliance and push security policies.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('enrollment')}
                className="mt-4 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Enroll First Device
              </button>
            </div>
          ) : attentionDevices.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-md border border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
              <ShieldCheck className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                100% Fleet Compliance Achieved
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                All active endpoints satisfy their assigned Android Enterprise security policy.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {attentionDevices.map((device) => (
                <div
                  key={device.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <button
                        type="button"
                        onClick={() => onInspectDevice(device.id)}
                        className="font-mono text-sm font-semibold text-slate-900 hover:text-emerald-700 dark:text-slate-100 dark:hover:text-emerald-400"
                      >
                        {device.hostname}
                      </button>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <ComplianceIndicator state={device.compliance} />
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {device.ownerName} ({ENROLLMENT_MODE_SHORT[device.enrollmentMode]})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
                      {device.violations[0] || 'Policy evaluation pending'}
                      {device.violations.length > 1
                        ? ` (+${device.violations.length - 1} more)`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickSyncDevice(device.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Sync</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectDevice(device.id)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 whitespace-nowrap"
                    >
                      <Smartphone className="h-3 w-3" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Command & Audit Activity */}
      <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Remote Commands & Policy Events
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 whitespace-nowrap"
          >
            <span>Full Audit Log</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">Timestamp</th>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Target</th>
                <th className="px-3 py-2.5">Administrator</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {auditLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No remote commands or policy events recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.slice(0, 5).map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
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
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {entry.actor}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {entry.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
