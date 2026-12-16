import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, RefreshCw, Smartphone } from 'lucide-react';
import {
  Device,
  EnrollmentMode,
  SecurityPolicy,
  ZeroTouchHardware,
} from '../types/mdm';
import {
  ENROLLMENT_MODE_LABELS,
  generateQrMatrix,
} from '../utils/policyEngine';

interface EnrollmentViewProps {
  policies: SecurityPolicy[];
  zeroTouchList: ZeroTouchHardware[];
  onEnrollSimulatedDevice: (device: Omit<Device, 'compliance' | 'violations'>) => void;
  onAddZeroTouch: (hw: ZeroTouchHardware) => void;
}

export function EnrollmentView({
  policies,
  zeroTouchList,
  onEnrollSimulatedDevice,
  onAddZeroTouch,
}: EnrollmentViewProps) {
  const [mode, setMode] = useState<EnrollmentMode>('COBO');
  const [policyId, setPolicyId] = useState<string>(policies[0]?.id || '');
  const [wifiSsid, setWifiSsid] = useState<string>('ACME-CORP-EAP');
  const [tokenSeed, setTokenSeed] = useState<string>('AE-9482-K7X1-0942');
  const [copiedToken, setCopiedToken] = useState(false);

  // Simulated device check-in form
  const [simOwner, setSimOwner] = useState('Jordan Vance');
  const [simDept, setSimDept] = useState('Cloud Engineering');
  const [simModel, setSimModel] = useState('Google Pixel 9a');
  const [enrolledBanner, setEnrolledBanner] = useState<string | null>(null);

  // Zero-touch hardware add form
  const [ztImei, setZtImei] = useState('');
  const [ztSerial, setZtSerial] = useState('');
  const [ztModel, setZtModel] = useState('Google Pixel 9 Pro');

  const provisioningJson = useMemo(() => {
    return JSON.stringify(
      {
        'android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME':
          'com.google.android.apps.work.clouddpc/.receivers.CloudDeviceAdminReceiver',
        'android.app.extra.PROVISIONING_DEVICE_ADMIN_SIGNATURE_CHECKSUM':
          'I5YvS0O5hXY46mb01BlRjq4oJJGs2kuUcHvVkAPEXlg',
        'android.app.extra.PROVISIONING_WIFI_SSID': wifiSsid || undefined,
        'android.app.extra.PROVISIONING_ADMIN_EXTRAS_BUNDLE': {
          'com.google.android.apps.work.clouddpc.EXTRA_ENROLLMENT_TOKEN': tokenSeed,
          enrollmentMode: mode,
          assignedPolicyId: policyId,
        },
      },
      null,
      2
    );
  }, [wifiSsid, tokenSeed, mode, policyId]);

  const qrMatrix = useMemo(() => generateQrMatrix(provisioningJson), [provisioningJson]);

  const rotateToken = () => {
    const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
    setTokenSeed(`AE-${seg()}-${seg()}-${seg()}`);
  };

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(tokenSeed);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([provisioningJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `android-provisioning-${tokenSeed.toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSimulateEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const [manufacturer, ...restModel] = simModel.split(' ');
    const modelName = restModel.join(' ') || simModel;
    const prefix = simModel.includes('Pixel')
      ? 'PX9A'
      : simModel.includes('Galaxy')
      ? 'GAL'
      : simModel.toLowerCase().includes('moto')
      ? 'MOTGP'
      : 'AND';
    const hostname = `${prefix}-ENRL-${randomNum}`;
    const serial = `${randomNum}${prefix}8841A`;

    onEnrollSimulatedDevice({
      id: `dev-enr-${Date.now().toString().slice(-5)}`,
      hostname,
      model: modelName,
      manufacturer,
      osVersion: 16,
      osBuild: 'BP2A.261105.004',
      securityPatch: '2026-11-05',
      serialNumber: serial,
      imei: `35847210948${randomNum}`,
      macAddress: 'D8:3A:DD:71:22:09',
      ipAddress: `10.42.19.${randomNum % 250}`,
      enrollmentMode: mode,
      status: 'Active',
      assignedPolicyId: policyId,
      ownerName: simOwner.trim() || 'Provisioned User',
      ownerEmail: `${(simOwner.trim() || 'user').toLowerCase().replace(/\s+/g, '.')}@acme-corp.io`,
      department: simDept.trim() || 'Operations',
      location: 'San Francisco, US',
      lastSync: 'Just now',
      lastSyncMinutesAgo: 0,
      batteryLevel: 96,
      storageUsedGb: 24,
      storageTotalGb: 128,
      playProtectVerified: true,
      encryptionEnabled: true,
      bootloaderLocked: true,
      usbDebuggingEnabled: false,
      passcodeLength: 8,
      biometricEnabled: true,
      vpnActive: true,
      installedAppIds: ['app-workspace', 'app-crowdstrike', 'app-auth', 'app-vpn'],
    });

    setEnrolledBanner(`Enrolled ${hostname} (${simOwner}) under ${ENROLLMENT_MODE_LABELS[mode]}.`);
  };

  const handleAddZt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ztImei.trim() || !ztSerial.trim()) return;
    onAddZeroTouch({
      id: `zt-${Date.now().toString().slice(-4)}`,
      imei: ztImei.trim(),
      serialNumber: ztSerial.trim().toUpperCase(),
      model: ztModel,
      reseller: 'CDW Enterprise Mobility',
      assignedMode: mode,
      assignedPolicyId: policyId,
      state: 'Awaiting First Boot',
    });
    setZtImei('');
    setZtSerial('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Device Enrollment & Provisioning
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Generate Android Management API QR provisioning tokens or stage corporate hardware via Zero-Touch Enrollment.
        </p>
      </div>

      {/* QR Code & Token Generator + Live Enrollment Simulator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Provisioning Token & QR Builder */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            6-Tap Setup Wizard QR Provisioning
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tap the welcome screen 6 times on a factory-reset Android device to scan this provisioning payload.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-12">
            {/* Configuration Controls */}
            <div className="space-y-4 sm:col-span-7">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ownership & Enrollment Mode
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as EnrollmentMode)}
                  className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="COBO">Fully Managed (COBO)</option>
                  <option value="BYOD">Work Profile (BYOD)</option>
                  <option value="COSU">Dedicated Kiosk (COSU)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pre-Assigned Security Policy
                </label>
                <select
                  value={policyId}
                  onChange={(e) => setPolicyId(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {policies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Bootstrap Wi-Fi SSID
                </label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Enrollment Token
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 truncate">
                    {tokenSeed}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="rounded-md border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    title="Copy token"
                    aria-label="Copy enrollment token"
                  >
                    {copiedToken ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={rotateToken}
                    className="rounded-md border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    title="Rotate enrollment token"
                    aria-label="Rotate enrollment token"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* QR Code SVG Render */}
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-5 sm:col-span-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="rounded-md bg-white p-3 shadow-xs border border-slate-200">
                <svg
                  viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                  className="h-44 w-44"
                  role="img"
                  aria-label={`Android Enterprise provisioning QR code for token ${tokenSeed}`}
                >
                  <rect
                    width={qrMatrix.length}
                    height={qrMatrix.length}
                    fill="#ffffff"
                  />
                  {qrMatrix.map((row, r) =>
                    row.map((cell, c) =>
                      cell ? (
                        <rect
                          key={`${r}-${c}`}
                          x={c}
                          y={r}
                          width={1}
                          height={1}
                          fill="#0f172a"
                        />
                      ) : null
                    )
                  )}
                </svg>
              </div>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Provisioning JSON</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Simulate Live Device Enrollment */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Test Device Check-In
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Simulate an Android device completing DPC provisioning with the active configuration to verify fleet onboarding.
          </p>

          <form onSubmit={handleSimulateEnroll} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hardware Model
              </label>
              <select
                value={simModel}
                onChange={(e) => setSimModel(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="Google Pixel 9a">Google Pixel 9a</option>
                <option value="Google Pixel 9 Pro">Google Pixel 9 Pro</option>
                <option value="Samsung Galaxy S25">Samsung Galaxy S25</option>
                <option value="Samsung Galaxy XCover7">Samsung Galaxy XCover7</option>
                <option value="Zebra TC58 Rugged">Zebra TC58 Rugged</option>
                <option value="Motorola moto g power 2026 attpre">moto g power 2026 attpre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Assigned User / Kiosk Label
              </label>
              <input
                required
                type="text"
                value={simOwner}
                onChange={(e) => setSimOwner(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department
              </label>
              <input
                required
                type="text"
                value={simDept}
                onChange={(e) => setSimDept(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-emerald-700 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors"
            >
              Enroll Device into Fleet
            </button>

            {enrolledBanner && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                {enrolledBanner}
              </div>
            )}
          </form>
        </section>
      </div>

      {/* Zero-Touch Hardware Registry */}
      <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Zero-Touch Hardware Registry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hardware pre-registered by authorized resellers for automatic enterprise provisioning on first power-on.
            </p>
          </div>

          <form onSubmit={handleAddZt} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              value={ztImei}
              onChange={(e) => setZtImei(e.target.value)}
              placeholder="15-digit IMEI"
              aria-label="IMEI number"
              className="w-36 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <input
              type="text"
              required
              value={ztSerial}
              onChange={(e) => setZtSerial(e.target.value)}
              placeholder="Serial Number"
              aria-label="Hardware serial number"
              className="w-32 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <select
              aria-label="Zero-Touch hardware model"
              value={ztModel}
              onChange={(e) => setZtModel(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="Google Pixel 9 Pro">Google Pixel 9 Pro</option>
              <option value="Samsung Galaxy Tab Active5 Pro">Galaxy Tab Active5 Pro</option>
              <option value="Zebra TC58 Rugged">Zebra TC58 Rugged</option>
              <option value="Motorola moto g power 2026 attpre">moto g power 2026 attpre</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stage Hardware</span>
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">IMEI</th>
                <th className="px-3 py-2.5">Serial Number</th>
                <th className="px-3 py-2.5">Model</th>
                <th className="px-3 py-2.5">Reseller</th>
                <th className="px-3 py-2.5">Assigned Policy</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Zero-Touch State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {zeroTouchList.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No Zero-Touch hardware staged. Enter an IMEI and serial number above to pre-stage corporate devices.
                  </td>
                </tr>
              ) : (
                zeroTouchList.map((hw) => {
                  const pol = policies.find((p) => p.id === hw.assignedPolicyId);
                  return (
                    <tr key={hw.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                        {hw.imei}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {hw.serialNumber}
                      </td>
                      <td className="px-3 py-2.5 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {hw.model}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                        {hw.reseller}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300">
                        {pol?.name || 'Default'}
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {hw.state === 'Provisioned' ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            Provisioned
                          </span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400">
                            Awaiting First Boot
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
