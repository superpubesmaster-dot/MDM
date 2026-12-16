import { ComplianceState, Device, EnrollmentMode, SecurityPolicy } from '../types/mdm';

export const ENROLLMENT_MODE_LABELS: Record<EnrollmentMode, string> = {
  COBO: 'Fully Managed (COBO)',
  BYOD: 'Work Profile (BYOD)',
  COSU: 'Dedicated Kiosk (COSU)',
};

export const ENROLLMENT_MODE_SHORT: Record<EnrollmentMode, string> = {
  COBO: 'Fully Managed',
  BYOD: 'Work Profile',
  COSU: 'Dedicated',
};

const REFERENCE_DATE = new Date('2026-11-20T13:00:00Z');

export function daysSincePatch(patchDate: string): number {
  const parsed = new Date(`${patchDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = REFERENCE_DATE.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function evaluateDeviceCompliance(
  device: Device,
  policy: SecurityPolicy | undefined
): { compliance: ComplianceState; violations: string[] } {
  if (device.status === 'Wiped') {
    return { compliance: 'Compliant', violations: [] };
  }

  if (!policy) {
    return { compliance: 'Policy Drift', violations: ['No security policy assigned'] };
  }

  const violations: string[] = [];
  const { rules } = policy;

  if (device.osVersion < rules.minOsVersion) {
    violations.push(`OS Android ${device.osVersion} below minimum Android ${rules.minOsVersion}`);
  }

  const patchAge = daysSincePatch(device.securityPatch);
  if (patchAge > rules.maxSecurityPatchAgeDays) {
    violations.push(
      `Security patch (${device.securityPatch}) exceeds ${rules.maxSecurityPatchAgeDays}-day window`
    );
  }

  if (rules.requirePlayProtect && !device.playProtectVerified) {
    violations.push('Play Protect attestation failed or disabled');
  }

  if (rules.requireEncryption && !device.encryptionEnabled) {
    violations.push('File-based encryption inactive');
  }

  if (rules.requireBootloaderLocked && !device.bootloaderLocked) {
    violations.push('Bootloader unlocked (Verified Boot integrity risk)');
  }

  if (rules.disableUsbDebugging && device.usbDebuggingEnabled) {
    violations.push('ADB / USB debugging enabled');
  }

  if (device.passcodeLength < rules.minPasscodeLength) {
    violations.push(
      `Passcode length (${device.passcodeLength}) below required ${rules.minPasscodeLength} characters`
    );
  }

  if (rules.requireBiometric && !device.biometricEnabled) {
    violations.push('Biometric hardware unlock not configured');
  }

  if (rules.alwaysOnVpnEnabled && !device.vpnActive) {
    violations.push(`Always-On VPN (${rules.vpnPackageName || 'Corporate VPN'}) disconnected`);
  }

  if (violations.length === 0) {
    return { compliance: 'Compliant', violations: [] };
  }

  const hasCritical =
    !device.playProtectVerified ||
    !device.bootloaderLocked ||
    !device.encryptionEnabled ||
    device.usbDebuggingEnabled ||
    device.osVersion < rules.minOsVersion;

  return {
    compliance: hasCritical ? 'Non-Compliant' : 'Policy Drift',
    violations,
  };
}

export function buildAndroidManagementPayload(policy: SecurityPolicy) {
  const { rules } = policy;
  return {
    name: `enterprises/LC0298k81a/policies/${policy.id}`,
    version: String(policy.version),
    minimumApiLevel: rules.minOsVersion + 20,
    playStoreMode: policy.targetMode === 'COSU' ? 'WHITELIST' : 'BLACKLIST',
    keyguardDisabled: false,
    passwordPolicies: [
      {
        passwordMinimumLength: rules.minPasscodeLength,
        passwordQuality:
          rules.minPasscodeLength >= 8 ? 'COMPLEX' : 'NUMERIC_COMPLEX',
        passwordScope: policy.targetMode === 'BYOD' ? 'SCOPE_PROFILE' : 'SCOPE_DEVICE',
        requirePasswordUnlock: rules.requireBiometric
          ? 'REQUIRE_EVERY_DAY'
          : 'PASSWORD_REQUIREMENT_UNSPECIFIED',
      },
    ],
    cameraDisabled: rules.cameraDisabled,
    screenCaptureDisabled: rules.screenCaptureDisabled,
    debuggingFeaturesAllowed: !rules.disableUsbDebugging,
    encryptionPolicy: rules.requireEncryption
      ? 'ENABLED_WITHOUT_PASSWORD'
      : 'ENCRYPTION_POLICY_UNSPECIFIED',
    factoryResetDisabled: rules.factoryResetProtection,
    alwaysOnVpnPackage: rules.alwaysOnVpnEnabled
      ? {
          packageName: rules.vpnPackageName || 'com.cisco.anyconnect.vpn.android.avf',
          lockdownEnabled: true,
        }
      : undefined,
    systemUpdate: {
      type:
        rules.systemUpdateMode === 'Automatic'
          ? 'AUTOMATIC'
          : rules.systemUpdateMode === 'Windowed (02:00–05:00)'
          ? 'WINDOWED'
          : 'POSTPONE',
      ...(rules.systemUpdateMode === 'Windowed (02:00–05:00)'
        ? { startMinutes: 120, endMinutes: 300 }
        : {}),
    },
    kioskCustomLauncherEnabled: policy.targetMode === 'COSU' && Boolean(rules.kioskLockedPackage),
    kioskPackage: rules.kioskLockedPackage || undefined,
    safetyNetDisabled: !rules.requirePlayProtect,
    advancedSecurityOverrides: {
      untrustedAppsPolicy: 'DISALLOW_INSTALL',
      developerSettings: rules.disableUsbDebugging
        ? 'DEVELOPER_SETTINGS_DISABLED'
        : 'DEVELOPER_SETTINGS_ALLOWED',
    },
  };
}

/**
 * Generates a deterministic 25x25 QR-style matrix with genuine 7x7 finder patterns
 * and timing lines derived from the input string so the visual updates dynamically.
 */
export function generateQrMatrix(payload: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (startR: number, startC: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = startR + r;
        const cc = startC + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[rr][cc] = true;
        } else {
          grid[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Alignment pattern at (16, 16)
  for (let r = 16; r <= 20; r++) {
    for (let c = 16; c <= 20; c++) {
      reserved[r][c] = true;
      const dr = r - 16;
      const dc = c - 16;
      grid[r][c] = dr === 0 || dr === 4 || dc === 0 || dc === 4 || (dr === 2 && dc === 2);
    }
  }

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 3) & 1) === 1;
    }
  }

  return grid;
}

export function formatTimestampNow(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
