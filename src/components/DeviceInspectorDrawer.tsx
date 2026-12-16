import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Lock,
  Power,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { Device, ManagedApp, SecurityPolicy } from '../types/mdm';
import { ComplianceIndicator, DeviceStatusIndicator } from './StatusText';
import { ENROLLMENT_MODE_LABELS } from '../utils/policyEngine';
import { ConfirmModal } from './ConfirmModal';

interface DeviceInspectorDrawerProps {
  device: Device | null;
  policies: SecurityPolicy[];
  apps: ManagedApp[];
  onClose: () => void;
  onSyncPolicy: (deviceId: string) => void;
  onToggleLock: (deviceId: string) => void;
  onReboot: (deviceId: string) => void;
  onResetPasscode: (deviceId: string) => string;
  onWipeDevice: (deviceId: string) => void;
  onChangePolicy: (deviceId: string, policyId: string) => void;
}

export function DeviceInspectorDrawer({
  device,
  policies,
  apps,
  onClose,
  onSyncPolicy,
  onToggleLock,
  onReboot,
  onResetPasscode,
  onWipeDevice,
  onChangePolicy,
}: DeviceInspectorDrawerProps) {
  const [confirmAction, setConfirmAction] = useState<'lock' | 'wipe' | 'reboot' | null>(null);
  const [generatedPin, setGeneratedPin] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  useEffect(() => {
    setGeneratedPin(null);
    setFeedbackBanner(null);
    setConfirmAction(null);
  }, [device?.id]);

  useEffect(() => {
    if (!device) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmAction) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [device, confirmAction, onClose]);

  if (!device) return null;

  const deviceApps = apps.filter((a) => device.installedAppIds.includes(a.id));
  const storagePct = Math.min(
    100,
    Math.round((device.storageUsedGb / device.storageTotalGb) * 100)
  );
  const isWiped = device.status === 'Wiped';

  return (
    <>
      <div className="fixed inset-0 z-40 flex justify-end">
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
          onClick={onClose}
          aria-hidden="true"
        />

        <aside
          aria-label={`Device inspector for ${device.hostname}`}
          className="relative z-50 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                  {device.hostname}
                </h2>
                <DeviceStatusIndicator status={device.status} />
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {device.manufacturer} {device.model} · {ENROLLMENT_MODE_LABELS[device.enrollmentMode]}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close device inspector"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {feedbackBanner && (
              <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                <span>{feedbackBanner}</span>
                <button
                  type="button"
                  onClick={() => setFeedbackBanner(null)}
                  className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-400"
                  aria-label="Dismiss message"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {generatedPin && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-900 dark:bg-amber-950/40">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Temporary Recovery Passcode Generated
                </p>
                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-amber-950 dark:text-amber-100">
                  {generatedPin}
                </p>
                <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                  Valid for 15 minutes. User will be prompted to set a compliant PIN on unlock.
                </p>
              </div>
            )}

            {/* Remote Enforcement Actions */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Remote Device Commands
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={isWiped}
                  onClick={() => {
                    onSyncPolicy(device.id);
                    setFeedbackBanner('Policy sync pushed and hardware attestation refreshed.');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sync Policy</span>
                </button>

                <button
                  type="button"
                  disabled={isWiped}
                  onClick={() => setConfirmAction('lock')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  {device.status === 'Locked' ? (
                    <>
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock Device</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remote Lock</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isWiped}
                  onClick={() => {
                    const pin = onResetPasscode(device.id);
                    setGeneratedPin(pin);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset PIN</span>
                </button>

                <button
                  type="button"
                  disabled={isWiped}
                  onClick={() => setConfirmAction('reboot')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Power className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reboot</span>
                </button>

                <button
                  type="button"
                  disabled={isWiped}
                  onClick={() => setConfirmAction('wipe')}
                  className="col-span-2 sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-40 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{device.enrollmentMode === 'BYOD' ? 'Wipe Work Profile' : 'Factory Wipe Device'}</span>
                </button>
              </div>
            </section>

            {/* Policy & Compliance */}
            <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Policy & Compliance
                </h3>
                <ComplianceIndicator state={device.compliance} />
              </div>

              <div className="mt-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Assigned Security Policy
                </label>
                <select
                  disabled={isWiped}
                  value={device.assignedPolicyId}
                  onChange={(e) => {
                    onChangePolicy(device.id, e.target.value);
                    setFeedbackBanner('Assigned security policy updated and evaluated.');
                  }}
                  className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {policies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (v{p.version})
                    </option>
                  ))}
                </select>
              </div>

              {device.violations.length > 0 && (
                <div className="mt-3 space-y-2 rounded-md border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Active Policy Violations ({device.violations.length})
                    </span>
                    <button
                      type="button"
                      disabled={isWiped}
                      onClick={() => {
                        onSyncPolicy(device.id);
                        setFeedbackBanner('Remediation command executed on endpoint.');
                      }}
                      className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Remediate Now
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-300">
                    {device.violations.map((v, idx) => (
                      <li key={idx}>• {v}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Hardware Security Attestation */}
            <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Hardware & Integrity Attestation
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">Google Play Protect</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    {device.playProtectVerified ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Verified</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                        <span className="text-red-700 dark:text-red-400">Failed</span>
                      </>
                    )}
                  </dd>
                </div>

                <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">Verified Boot</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    {device.bootloaderLocked ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Bootloader Locked</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                        <span className="text-red-700 dark:text-red-400">Unlocked</span>
                      </>
                    )}
                  </dd>
                </div>

                <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">USB Debugging (ADB)</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {device.usbDebuggingEnabled ? (
                      <span className="text-red-700 dark:text-red-400">Enabled (Risk)</span>
                    ) : (
                      'Disabled'
                    )}
                  </dd>
                </div>

                <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">Always-On VPN</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {device.vpnActive ? 'Tunnel Connected' : 'Disconnected'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Telemetry & Identifiers */}
            <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Device Identity & Telemetry
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Assigned User</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {device.ownerName}
                  </dd>
                  <dd className="text-slate-500 dark:text-slate-400">{device.ownerEmail}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Department · Location</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {device.department}
                  </dd>
                  <dd className="text-slate-500 dark:text-slate-400">{device.location}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Serial Number</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 dark:text-slate-100">
                    {device.serialNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">IMEI</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {device.imei}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">OS & Build</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 dark:text-slate-100">
                    Android {device.osVersion} ({device.osBuild})
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Security Patch</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {device.securityPatch}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Network IP / MAC</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {device.ipAddress}
                  </dd>
                  <dd className="font-mono text-slate-500 dark:text-slate-400">
                    {device.macAddress}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Storage & Battery</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {device.storageUsedGb}/{device.storageTotalGb} GB ({storagePct}%) · {device.batteryLevel}% Battery
                  </dd>
                </div>
              </dl>
            </section>

            {/* Installed Managed Apps */}
            <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Installed Managed Apps ({deviceApps.length})
              </h3>
              <ul className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {deviceApps.map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {app.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {app.packageName}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      v{app.version}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        open={confirmAction === 'lock'}
        title={device.status === 'Locked' ? 'Unlock Remote Device?' : 'Enforce Remote Lock?'}
        description={
          device.status === 'Locked'
            ? `Restores interactive access on ${device.hostname} (${device.ownerName}).`
            : `Immediately locks the screen and disables biometric unlock on ${device.hostname} (${device.ownerName}).`
        }
        confirmLabel={device.status === 'Locked' ? 'Unlock Device' : 'Lock Device'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          onToggleLock(device.id);
          setFeedbackBanner(
            device.status === 'Locked'
              ? 'Device unlocked remotely.'
              : 'Remote Lock command dispatched.'
          );
          setConfirmAction(null);
        }}
      />

      <ConfirmModal
        open={confirmAction === 'reboot'}
        title="Reboot Managed Device?"
        description={`Issues an immediate OS restart to ${device.hostname}. Active foreground sessions on the device will terminate.`}
        confirmLabel="Reboot Device"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          onReboot(device.id);
          setFeedbackBanner('Remote reboot command queued and executed.');
          setConfirmAction(null);
        }}
      />

      <ConfirmModal
        open={confirmAction === 'wipe'}
        title={
          device.enrollmentMode === 'BYOD'
            ? 'Wipe Corporate Work Profile?'
            : 'Factory Wipe Device?'
        }
        description={
          device.enrollmentMode === 'BYOD'
            ? `Permanently deletes the managed Work Profile container, corporate certificates, and enterprise apps on ${device.hostname}. Personal user data remains untouched.`
            : `Irreversibly erases all corporate and local data on ${device.hostname} (${device.model}) and triggers a factory reset.`
        }
        confirmLabel="Confirm Wipe"
        variant="danger"
        requireTypedMatch={device.serialNumber}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          onWipeDevice(device.id);
          setFeedbackBanner('Wipe command dispatched and device decommissioned.');
          setConfirmAction(null);
        }}
      />
    </>
  );
}
