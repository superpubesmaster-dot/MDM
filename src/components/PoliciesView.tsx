import React, { useEffect, useState } from 'react';
import { Check, Copy, Plus, ShieldCheck } from 'lucide-react';
import { Device, EnrollmentMode, SecurityPolicy } from '../types/mdm';
import {
  buildAndroidManagementPayload,
  ENROLLMENT_MODE_SHORT,
  evaluateDeviceCompliance,
} from '../utils/policyEngine';

interface PoliciesViewProps {
  policies: SecurityPolicy[];
  devices: Device[];
  onSavePolicy: (updated: SecurityPolicy) => void;
  onCreatePolicy: (created: SecurityPolicy) => void;
}

type EditorTab = 'general' | 'security' | 'network' | 'json';

export function PoliciesView({
  policies,
  devices,
  onSavePolicy,
  onCreatePolicy,
}: PoliciesViewProps) {
  const [selectedPolicyId, setSelectedPolicyId] = useState<string>(policies[0]?.id || '');
  const selectedPolicy =
    policies.find((p) => p.id === selectedPolicyId) || policies[0];

  const [draft, setDraft] = useState<SecurityPolicy | null>(selectedPolicy || null);
  const [activeTab, setActiveTab] = useState<EditorTab>('general');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    if (selectedPolicy) {
      setDraft(JSON.parse(JSON.stringify(selectedPolicy)));
      setSavedNotice(false);
    }
  }, [selectedPolicyId, policies]);

  if (!draft) return null;

  const assignedDevices = devices.filter(
    (d) => d.assignedPolicyId === draft.id && d.status !== 'Wiped'
  );

  // Live impact preview against draft rules
  const projectedCompliantCount = assignedDevices.filter(
    (d) => evaluateDeviceCompliance(d, draft).compliance === 'Compliant'
  ).length;
  const projectedIssuesCount = assignedDevices.length - projectedCompliantCount;

  const hasChanges =
    JSON.stringify(draft) !== JSON.stringify(selectedPolicy);

  const handleRuleChange = <K extends keyof SecurityPolicy['rules']>(
    key: K,
    value: SecurityPolicy['rules'][K]
  ) => {
    setDraft((prev) =>
      prev ? { ...prev, rules: { ...prev.rules, [key]: value } } : prev
    );
    setSavedNotice(false);
  };

  const handleCreateNew = () => {
    const newId = `pol-custom-${Date.now().toString().slice(-4)}`;
    const base = policies[0];
    const newPolicy: SecurityPolicy = {
      id: newId,
      name: `Custom Policy ${policies.length + 1}`,
      description: 'Custom Android Enterprise security baseline.',
      targetMode: 'COBO',
      version: 1,
      updatedAt: 'Just now',
      rules: { ...base.rules },
    };
    onCreatePolicy(newPolicy);
    setSelectedPolicyId(newId);
    setActiveTab('general');
  };

  const jsonPayload = JSON.stringify(buildAndroidManagementPayload(draft), null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonPayload);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Clipboard API fallback ignored
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Security Policy Enforcement
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Configure Android Management API policies. Saving immediately re-evaluates fleet compliance.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Policy</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Policy Selector List */}
        <aside className="lg:col-span-4 space-y-2">
          {policies.map((policy) => {
            const count = devices.filter(
              (d) => d.assignedPolicyId === policy.id && d.status !== 'Wiped'
            ).length;
            const isSelected = policy.id === draft.id;
            return (
              <button
                key={policy.id}
                type="button"
                onClick={() => setSelectedPolicyId(policy.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/50 dark:border-emerald-500 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {policy.name}
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    v{policy.version}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {policy.description}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {policy.targetMode === 'All'
                      ? 'All Modes'
                      : ENROLLMENT_MODE_SHORT[policy.targetMode]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{count} devices</span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {policy.updatedAt}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Policy Workbench */}
        <section className="rounded-lg border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {/* Workbench Header */}
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {draft.name}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Assigned to {assignedDevices.length} active devices · Projected:{' '}
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {projectedCompliantCount} compliant
                </span>
                {projectedIssuesCount > 0 && (
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    , {projectedIssuesCount} flagged
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enforced</span>
                </span>
              )}
              <button
                type="button"
                disabled={!hasChanges}
                onClick={() => {
                  onSavePolicy(draft);
                  setSavedNotice(true);
                }}
                className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                Save & Enforce Policy
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex items-center gap-6 border-b border-slate-200 px-6 dark:border-slate-800 overflow-x-auto">
            {(
              [
                { id: 'general', label: 'General & OS' },
                { id: 'security', label: 'Security & Hardware' },
                { id: 'network', label: 'Network & Kiosk' },
                { id: 'json', label: 'API JSON Payload' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 py-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'general' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Policy Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => {
                        setDraft({ ...draft, name: e.target.value });
                        setSavedNotice(false);
                      }}
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Target Enrollment Mode
                    </label>
                    <select
                      value={draft.targetMode}
                      onChange={(e) => {
                        setDraft({
                          ...draft,
                          targetMode: e.target.value as EnrollmentMode | 'All',
                        });
                        setSavedNotice(false);
                      }}
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="COBO">Fully Managed (COBO)</option>
                      <option value="BYOD">Work Profile (BYOD)</option>
                      <option value="COSU">Dedicated Kiosk (COSU)</option>
                      <option value="All">All Enrollment Modes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={draft.description}
                    onChange={(e) => {
                      setDraft({ ...draft, description: e.target.value });
                      setSavedNotice(false);
                    }}
                    className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Minimum Android OS
                    </label>
                    <select
                      value={draft.rules.minOsVersion}
                      onChange={(e) =>
                        handleRuleChange('minOsVersion', Number(e.target.value))
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value={13}>Android 13 (API 33)</option>
                      <option value={14}>Android 14 (API 34)</option>
                      <option value={15}>Android 15 (API 35)</option>
                      <option value={16}>Android 16 (API 36)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Max Security Patch Age
                    </label>
                    <select
                      value={draft.rules.maxSecurityPatchAgeDays}
                      onChange={(e) =>
                        handleRuleChange(
                          'maxSecurityPatchAgeDays',
                          Number(e.target.value)
                        )
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value={30}>30 Days (Strict)</option>
                      <option value={45}>45 Days</option>
                      <option value={90}>90 Days (Standard)</option>
                      <option value={180}>180 Days (Extended)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      System OTA Update Mode
                    </label>
                    <select
                      value={draft.rules.systemUpdateMode}
                      onChange={(e) =>
                        handleRuleChange(
                          'systemUpdateMode',
                          e.target.value as SecurityPolicy['rules']['systemUpdateMode']
                        )
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="Automatic">Automatic</option>
                      <option value="Windowed (02:00–05:00)">
                        Windowed (02:00–05:00)
                      </option>
                      <option value="Postponed 30 Days">Postponed 30 Days</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Minimum Passcode Length
                    </label>
                    <select
                      value={draft.rules.minPasscodeLength}
                      onChange={(e) =>
                        handleRuleChange(
                          'minPasscodeLength',
                          Number(e.target.value)
                        )
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value={4}>4 Digits (Kiosk Minimum)</option>
                      <option value={6}>6 Characters</option>
                      <option value={8}>8 Characters (Complex)</option>
                      <option value={12}>12 Characters (High Assurance)</option>
                    </select>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {(
                    [
                      {
                        key: 'requirePlayProtect',
                        label: 'Require Google Play Protect Integrity',
                        desc: 'Flag endpoints failing Play Integrity API device attestation.',
                      },
                      {
                        key: 'requireBootloaderLocked',
                        label: 'Require Verified Boot (Locked Bootloader)',
                        desc: 'Mark rooted or unlocked bootloader hardware as Non-Compliant.',
                      },
                      {
                        key: 'requireEncryption',
                        label: 'Enforce File-Based Hardware Encryption',
                        desc: 'Require active AES-256 storage encryption on work and system partitions.',
                      },
                      {
                        key: 'disableUsbDebugging',
                        label: 'Disable ADB & USB Debugging',
                        desc: 'Block developer debugging bridge and USB data transfer.',
                      },
                      {
                        key: 'requireBiometric',
                        label: 'Require Biometric Hardware Unlock',
                        desc: 'Enforce Class 3 biometric prompt alongside device passcode.',
                      },
                      {
                        key: 'cameraDisabled',
                        label: 'Disable Device Camera Hardware',
                        desc: 'Restrict camera sensor access across work and personal containers.',
                      },
                      {
                        key: 'screenCaptureDisabled',
                        label: 'Block Screenshots & Screen Recording',
                        desc: 'Prevent screen capture and casting of managed enterprise apps.',
                      },
                      {
                        key: 'factoryResetProtection',
                        label: 'Enterprise Factory Reset Protection (FRP)',
                        desc: 'Require corporate admin credentials after an unauthorized device wipe.',
                      },
                    ] as const
                  ).map((toggle) => (
                    <label
                      key={toggle.key}
                      className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {toggle.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {toggle.desc}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.rules[toggle.key]}
                        onChange={(e) =>
                          handleRuleChange(toggle.key, e.target.checked)
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'network' && (
              <div className="space-y-5">
                <div className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
                  <label className="flex cursor-pointer items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Enforce Always-On VPN Lockdown
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Route all corporate traffic through the specified VPN package and block unencrypted fallback.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.rules.alwaysOnVpnEnabled}
                      onChange={(e) =>
                        handleRuleChange('alwaysOnVpnEnabled', e.target.checked)
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                  </label>

                  {draft.rules.alwaysOnVpnEnabled && (
                    <div className="mt-4">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        VPN Package Identifier
                      </label>
                      <input
                        type="text"
                        value={draft.rules.vpnPackageName}
                        onChange={(e) =>
                          handleRuleChange('vpnPackageName', e.target.value)
                        }
                        placeholder="com.cisco.anyconnect.vpn.android.avf"
                        className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Dedicated Kiosk / Lock Task Mode
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Pin a single enterprise application to the foreground on Dedicated (COSU) hardware.
                  </p>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Pinned Kiosk Package Name (optional)
                    </label>
                    <input
                      type="text"
                      value={draft.rules.kioskLockedPackage}
                      onChange={(e) =>
                        handleRuleChange('kioskLockedPackage', e.target.value)
                      }
                      placeholder="e.g. com.zebra.datawedge.enterprise"
                      className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'json' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Live Android Management API <code className="font-mono">enterprises.policies</code> JSON representation
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-[420px] overflow-auto rounded-md border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 dark:border-slate-800">
                  {jsonPayload}
                </pre>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
