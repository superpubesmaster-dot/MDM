/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AuditCategory,
  AuditEntry,
  Device,
  ManagedApp,
  NavSection,
  SecurityPolicy,
  ZeroTouchHardware,
} from './types/mdm';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_DEVICES,
  INITIAL_MANAGED_APPS,
  INITIAL_POLICIES,
  INITIAL_ZERO_TOUCH,
} from './data/initialFleetData';
import {
  evaluateDeviceCompliance,
  formatTimestampNow,
} from './utils/policyEngine';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { DevicesView } from './components/DevicesView';
import { DeviceInspectorDrawer } from './components/DeviceInspectorDrawer';
import { PoliciesView } from './components/PoliciesView';
import { AppsView } from './components/AppsView';
import { EnrollmentView } from './components/EnrollmentView';
import { AuditView } from './components/AuditView';
import { X } from 'lucide-react';

const STORAGE_KEY = 'android_enterprise_mdm_state_v2';

interface PersistedState {
  devices: Device[];
  policies: SecurityPolicy[];
  apps: ManagedApp[];
  auditLogs: AuditEntry[];
  zeroTouchList: ZeroTouchHardware[];
  darkMode: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.devices) &&
        Array.isArray(parsed.policies) &&
        Array.isArray(parsed.apps) &&
        Array.isArray(parsed.auditLogs) &&
        Array.isArray(parsed.zeroTouchList)
      ) {
        return {
          devices: parsed.devices,
          policies: parsed.policies,
          apps: parsed.apps,
          auditLogs: parsed.auditLogs,
          zeroTouchList: parsed.zeroTouchList,
          darkMode: Boolean(parsed.darkMode),
        };
      }
    }
  } catch {
    // Fallback to initial seed data
  }
  return {
    devices: INITIAL_DEVICES,
    policies: INITIAL_POLICIES,
    apps: INITIAL_MANAGED_APPS,
    auditLogs: INITIAL_AUDIT_LOGS,
    zeroTouchList: INITIAL_ZERO_TOUCH,
    darkMode: false,
  };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [devices, setDevices] = useState<Device[]>(initial.devices);
  const [policies, setPolicies] = useState<SecurityPolicy[]>(initial.policies);
  const [apps, setApps] = useState<ManagedApp[]>(initial.apps);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(initial.auditLogs);
  const [zeroTouchList, setZeroTouchList] = useState<ZeroTouchHardware[]>(
    initial.zeroTouchList
  );
  const [darkMode, setDarkMode] = useState<boolean>(initial.darkMode);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [inspectedDeviceId, setInspectedDeviceId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        devices,
        policies,
        apps,
        auditLogs,
        zeroTouchList,
        darkMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [devices, policies, apps, auditLogs, zeroTouchList, darkMode]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const appendAudit = (
    action: string,
    targetLabel: string,
    category: AuditCategory,
    details: string,
    targetDeviceId?: string
  ) => {
    const entry: AuditEntry = {
      id: `aud-${Date.now().toString().slice(-5)}`,
      timestamp: formatTimestampNow(),
      actor: 'claire.chen@acme-corp.io',
      action,
      targetDeviceId,
      targetLabel,
      category,
      status: 'Completed',
      details,
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const reevaluateAllDevices = (
    nextDevices: Device[],
    nextPolicies: SecurityPolicy[]
  ): Device[] => {
    return nextDevices.map((d) => {
      const pol = nextPolicies.find((p) => p.id === d.assignedPolicyId);
      const { compliance, violations } = evaluateDeviceCompliance(d, pol);
      return { ...d, compliance, violations };
    });
  };

  // Single Device Actions
  const handleSyncDevice = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    if (!target || target.status === 'Wiped') return;
    const pol = policies.find((p) => p.id === target.assignedPolicyId);

    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        // Apply remediable DPC configuration settings from policy
        const updated: Device = {
          ...d,
          status: d.status === 'Offline' || d.status === 'Pending Sync' ? 'Active' : d.status,
          lastSync: 'Just now',
          lastSyncMinutesAgo: 0,
          usbDebuggingEnabled: pol?.rules.disableUsbDebugging ? false : d.usbDebuggingEnabled,
          vpnActive: pol?.rules.alwaysOnVpnEnabled ? true : d.vpnActive,
          passcodeLength:
            pol && d.passcodeLength < pol.rules.minPasscodeLength
              ? pol.rules.minPasscodeLength
              : d.passcodeLength,
          biometricEnabled: pol?.rules.requireBiometric ? true : d.biometricEnabled,
        };
        const { compliance, violations } = evaluateDeviceCompliance(updated, pol);
        return { ...updated, compliance, violations };
      })
    );

    appendAudit(
      'Force Policy Sync',
      `${target.hostname} (${target.ownerName})`,
      'Remote Command',
      `DPC policy check-in and configuration remediation triggered under ${pol?.name || 'assigned policy'}.`,
      target.id
    );
    setToastMessage(`Synced policy on ${target.hostname}.`);
  };

  const handleToggleLock = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    if (!target || target.status === 'Wiped') return;
    const nextStatus = target.status === 'Locked' ? 'Active' : 'Locked';

    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId ? { ...d, status: nextStatus, lastSync: 'Just now' } : d
      )
    );

    appendAudit(
      nextStatus === 'Locked' ? 'Remote Lock Enforced' : 'Remote Unlock Issued',
      `${target.hostname} (${target.ownerName})`,
      'Remote Command',
      nextStatus === 'Locked'
        ? 'Endpoint screen locked immediately via Android Management API.'
        : 'Administrative lock cleared on endpoint.',
      target.id
    );
    setToastMessage(
      `${target.hostname} ${nextStatus === 'Locked' ? 'locked' : 'unlocked'}.`
    );
  };

  const handleReboot = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    if (!target || target.status === 'Wiped') return;
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId ? { ...d, lastSync: 'Just now', lastSyncMinutesAgo: 0 } : d
      )
    );
    appendAudit(
      'Remote Reboot Issued',
      `${target.hostname} (${target.ownerName})`,
      'Remote Command',
      'Dispatched immediate system reboot command to managed device.',
      target.id
    );
    setToastMessage(`Reboot command sent to ${target.hostname}.`);
  };

  const handleResetPasscode = (deviceId: string): string => {
    const pin = String(Math.floor(10000000 + Math.random() * 90000000));
    const target = devices.find((d) => d.id === deviceId);
    if (target) {
      appendAudit(
        'Passcode Reset Issued',
        `${target.hostname} (${target.ownerName})`,
        'Remote Command',
        'Generated single-use 8-digit recovery passcode for device unlock.',
        target.id
      );
    }
    return pin;
  };

  const handleWipeDevice = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    if (!target) return;

    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: 'Wiped',
              compliance: 'Compliant',
              violations: [],
              vpnActive: false,
              lastSync: 'Wiped just now',
            }
          : d
      )
    );

    appendAudit(
      target.enrollmentMode === 'BYOD' ? 'Work Profile Wiped' : 'Factory Wipe Executed',
      `${target.hostname} (${target.ownerName})`,
      'Remote Command',
      target.enrollmentMode === 'BYOD'
        ? 'Managed Work Profile container and enterprise credentials erased.'
        : 'Full enterprise factory reset command executed and device decommissioned.',
      target.id
    );
    setToastMessage(`Wipe executed on ${target.hostname}.`);
  };

  const handleChangeDevicePolicy = (deviceId: string, policyId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    const pol = policies.find((p) => p.id === policyId);
    if (!target || !pol) return;

    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        const updated = { ...d, assignedPolicyId: policyId };
        const { compliance, violations } = evaluateDeviceCompliance(updated, pol);
        return { ...updated, compliance, violations };
      })
    );

    appendAudit(
      'Policy Reassigned',
      `${target.hostname} (${target.ownerName})`,
      'Policy Enforcement',
      `Assigned policy "${pol.name}" (v${pol.version}) to endpoint.`,
      target.id
    );
    setToastMessage(`Assigned "${pol.name}" to ${target.hostname}.`);
  };

  // Bulk Actions
  const handleBulkSync = (deviceIds: string[]) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (!deviceIds.includes(d.id) || d.status === 'Wiped') return d;
        const pol = policies.find((p) => p.id === d.assignedPolicyId);
        const updated: Device = {
          ...d,
          status: d.status === 'Offline' || d.status === 'Pending Sync' ? 'Active' : d.status,
          lastSync: 'Just now',
          lastSyncMinutesAgo: 0,
          usbDebuggingEnabled: pol?.rules.disableUsbDebugging ? false : d.usbDebuggingEnabled,
          vpnActive: pol?.rules.alwaysOnVpnEnabled ? true : d.vpnActive,
          passcodeLength:
            pol && d.passcodeLength < pol.rules.minPasscodeLength
              ? pol.rules.minPasscodeLength
              : d.passcodeLength,
        };
        const { compliance, violations } = evaluateDeviceCompliance(updated, pol);
        return { ...updated, compliance, violations };
      })
    );
    appendAudit(
      'Bulk Policy Sync',
      `${deviceIds.length} managed devices`,
      'Remote Command',
      'Triggered fleet-wide policy check-in and configuration remediation on selected endpoints.'
    );
    setToastMessage(`Policy sync pushed to ${deviceIds.length} devices.`);
  };

  const handleBulkLock = (deviceIds: string[]) => {
    setDevices((prev) =>
      prev.map((d) =>
        deviceIds.includes(d.id) && d.status !== 'Wiped'
          ? { ...d, status: 'Locked', lastSync: 'Just now' }
          : d
      )
    );
    appendAudit(
      'Bulk Remote Lock',
      `${deviceIds.length} managed devices`,
      'Remote Command',
      'Enforced remote screen lock across selected endpoints.'
    );
    setToastMessage(`Remote lock enforced on ${deviceIds.length} devices.`);
  };

  const handleBulkAssignPolicy = (deviceIds: string[], policyId: string) => {
    const pol = policies.find((p) => p.id === policyId);
    if (!pol) return;
    setDevices((prev) =>
      prev.map((d) => {
        if (!deviceIds.includes(d.id)) return d;
        const updated = { ...d, assignedPolicyId: policyId };
        const { compliance, violations } = evaluateDeviceCompliance(updated, pol);
        return { ...updated, compliance, violations };
      })
    );
    appendAudit(
      'Bulk Policy Assignment',
      `${deviceIds.length} devices → ${pol.name}`,
      'Policy Enforcement',
      `Applied "${pol.name}" (v${pol.version}) to ${deviceIds.length} selected devices.`
    );
    setToastMessage(`Assigned "${pol.name}" to ${deviceIds.length} devices.`);
  };

  // Policies Actions
  const handleSavePolicy = (updated: SecurityPolicy) => {
    const bumped: SecurityPolicy = {
      ...updated,
      version: updated.version + 1,
      updatedAt: formatTimestampNow(),
    };
    const nextPolicies = policies.map((p) => (p.id === bumped.id ? bumped : p));
    setPolicies(nextPolicies);
    setDevices((prev) => reevaluateAllDevices(prev, nextPolicies));
    appendAudit(
      `Updated Policy Rules (v${bumped.version})`,
      bumped.name,
      'Policy Enforcement',
      `Enforced updated security policy rules (Min Android ${bumped.rules.minOsVersion}, Min PIN ${bumped.rules.minPasscodeLength}) and re-evaluated fleet compliance.`
    );
    setToastMessage(`Enforced "${bumped.name}" (v${bumped.version}) across fleet.`);
  };

  const handleCreatePolicy = (created: SecurityPolicy) => {
    const next = [...policies, { ...created, updatedAt: formatTimestampNow() }];
    setPolicies(next);
    appendAudit(
      'Created Security Policy',
      created.name,
      'Policy Enforcement',
      `Created new Android Enterprise policy targeting ${created.targetMode} devices.`
    );
    setToastMessage(`Created policy "${created.name}".`);
  };

  // Apps Actions
  const handleUpdateApp = (updated: ManagedApp) => {
    setApps((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    appendAudit(
      'Updated Managed App Policy',
      `${updated.name} (${updated.installMode})`,
      'App Deployment',
      `Set install mode to ${updated.installMode} with ${updated.autoUpdatePriority} update priority.`
    );
    setToastMessage(`Updated deployment settings for ${updated.name}.`);
  };

  const handleAddApp = (newApp: ManagedApp) => {
    setApps((prev) => [newApp, ...prev]);
    appendAudit(
      'Approved Managed Play App',
      `${newApp.name} (${newApp.packageName})`,
      'App Deployment',
      'Approved application from Managed Google Play catalog for enterprise deployment.'
    );
    setToastMessage(`Approved ${newApp.name} in Managed Play catalog.`);
  };

  // Enrollment Actions
  const handleEnrollSimulatedDevice = (
    rawDevice: Omit<Device, 'compliance' | 'violations'>
  ) => {
    const pol = policies.find((p) => p.id === rawDevice.assignedPolicyId);
    const { compliance, violations } = evaluateDeviceCompliance(
      { ...rawDevice, compliance: 'Compliant', violations: [] },
      pol
    );
    const newDevice: Device = { ...rawDevice, compliance, violations };
    setDevices((prev) => [newDevice, ...prev]);
    appendAudit(
      `Device Enrolled (${newDevice.enrollmentMode})`,
      `${newDevice.hostname} (${newDevice.ownerName})`,
      'Enrollment',
      `Completed Android Enterprise DPC provisioning under ${pol?.name || 'default policy'}.`,
      newDevice.id
    );
    setToastMessage(`Enrolled ${newDevice.hostname} into fleet.`);
  };

  const handleAddZeroTouch = (hw: ZeroTouchHardware) => {
    setZeroTouchList((prev) => [hw, ...prev]);
    appendAudit(
      'Zero-Touch Hardware Staged',
      `${hw.model} (${hw.serialNumber})`,
      'Enrollment',
      `Pre-staged IMEI ${hw.imei} for automatic provisioning on first boot.`
    );
    setToastMessage(`Staged ${hw.serialNumber} in Zero-Touch registry.`);
  };

  const handleResetDemo = () => {
    setDevices(INITIAL_DEVICES);
    setPolicies(INITIAL_POLICIES);
    setApps(INITIAL_MANAGED_APPS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setZeroTouchList(INITIAL_ZERO_TOUCH);
    setInspectedDeviceId(null);
    localStorage.removeItem(STORAGE_KEY);
    setToastMessage('Reset fleet and console state.');
  };

  const inspectedDevice =
    devices.find((d) => d.id === inspectedDeviceId) || null;
  const attentionCount = devices.filter(
    (d) => d.status !== 'Wiped' && d.compliance !== 'Compliant'
  ).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        nonCompliantCount={attentionCount}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onResetDemo={handleResetDemo}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          detailLabel={inspectedDevice?.hostname}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onEnrollClick={() => {
            setInspectedDeviceId(null);
            setActiveSection('enrollment');
          }}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1280px]">
            {activeSection === 'overview' && (
              <OverviewView
                devices={devices}
                policies={policies}
                apps={apps}
                auditLogs={auditLogs}
                onNavigate={setActiveSection}
                onInspectDevice={(id) => setInspectedDeviceId(id)}
                onQuickSyncDevice={handleSyncDevice}
              />
            )}

            {activeSection === 'devices' && (
              <DevicesView
                devices={devices}
                policies={policies}
                onInspectDevice={(id) => setInspectedDeviceId(id)}
                onBulkSync={handleBulkSync}
                onBulkLock={handleBulkLock}
                onBulkAssignPolicy={handleBulkAssignPolicy}
                onEnrollClick={() => {
                  setInspectedDeviceId(null);
                  setActiveSection('enrollment');
                }}
              />
            )}

            {activeSection === 'policies' && (
              <PoliciesView
                policies={policies}
                devices={devices}
                onSavePolicy={handleSavePolicy}
                onCreatePolicy={handleCreatePolicy}
              />
            )}

            {activeSection === 'apps' && (
              <AppsView
                apps={apps}
                devices={devices}
                onUpdateApp={handleUpdateApp}
                onAddApp={handleAddApp}
              />
            )}

            {activeSection === 'enrollment' && (
              <EnrollmentView
                policies={policies}
                zeroTouchList={zeroTouchList}
                onEnrollSimulatedDevice={handleEnrollSimulatedDevice}
                onAddZeroTouch={handleAddZeroTouch}
              />
            )}

            {activeSection === 'audit' && (
              <AuditView
                logs={auditLogs}
                onInspectDevice={(id) => setInspectedDeviceId(id)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Device Inspector Drawer */}
      <DeviceInspectorDrawer
        device={inspectedDevice}
        policies={policies}
        apps={apps}
        onClose={() => setInspectedDeviceId(null)}
        onSyncPolicy={handleSyncDevice}
        onToggleLock={handleToggleLock}
        onReboot={handleReboot}
        onResetPasscode={handleResetPasscode}
        onWipeDevice={handleWipeDevice}
        onChangePolicy={handleChangeDevicePolicy}
      />

      {/* Non-intrusive Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
