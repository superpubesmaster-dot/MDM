export type EnrollmentMode = 'COBO' | 'BYOD' | 'COSU';

export type DeviceStatus = 'Active' | 'Locked' | 'Wiped' | 'Offline' | 'Pending Sync';

export type ComplianceState = 'Compliant' | 'Policy Drift' | 'Non-Compliant';

export type NavSection = 'overview' | 'devices' | 'policies' | 'apps' | 'enrollment' | 'audit';

export interface PolicyRules {
  minOsVersion: number; // e.g., 14, 15, 16
  maxSecurityPatchAgeDays: number;
  requirePlayProtect: boolean;
  requireEncryption: boolean;
  requireBootloaderLocked: boolean;
  disableUsbDebugging: boolean;
  minPasscodeLength: number;
  requireBiometric: boolean;
  cameraDisabled: boolean;
  screenCaptureDisabled: boolean;
  factoryResetProtection: boolean;
  alwaysOnVpnEnabled: boolean;
  vpnPackageName: string;
  systemUpdateMode: 'Automatic' | 'Windowed (02:00–05:00)' | 'Postponed 30 Days';
  kioskLockedPackage: string;
}

export interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  targetMode: EnrollmentMode | 'All';
  version: number;
  updatedAt: string;
  rules: PolicyRules;
}

export interface Device {
  id: string;
  hostname: string;
  model: string;
  manufacturer: string;
  osVersion: number;
  osBuild: string;
  securityPatch: string;
  serialNumber: string;
  imei: string;
  macAddress: string;
  ipAddress: string;
  enrollmentMode: EnrollmentMode;
  status: DeviceStatus;
  compliance: ComplianceState;
  violations: string[];
  assignedPolicyId: string;
  ownerName: string;
  ownerEmail: string;
  department: string;
  location: string;
  lastSync: string;
  lastSyncMinutesAgo: number;
  batteryLevel: number;
  storageUsedGb: number;
  storageTotalGb: number;
  playProtectVerified: boolean;
  encryptionEnabled: boolean;
  bootloaderLocked: boolean;
  usbDebuggingEnabled: boolean;
  passcodeLength: number;
  biometricEnabled: boolean;
  vpnActive: boolean;
  installedAppIds: string[];
}

export type AppInstallMode = 'Force Install' | 'Available' | 'Blocked';
export type AppUpdatePriority = 'High' | 'Default' | 'Postponed';

export interface ManagedApp {
  id: string;
  name: string;
  packageName: string;
  developer: string;
  category: string;
  version: string;
  track: 'Production' | 'Enterprise Beta';
  installMode: AppInstallMode;
  autoUpdatePriority: AppUpdatePriority;
  installedCount: number;
  targetCount: number;
  permissions: string[];
  managedConfig: Record<string, string | boolean>;
}

export type AuditCategory =
  | 'Remote Command'
  | 'Policy Enforcement'
  | 'Enrollment'
  | 'App Deployment';

export type AuditStatus = 'Completed' | 'Dispatched' | 'Failed';

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetDeviceId?: string;
  targetLabel: string;
  category: AuditCategory;
  status: AuditStatus;
  details: string;
}

export interface ZeroTouchHardware {
  id: string;
  imei: string;
  serialNumber: string;
  model: string;
  reseller: string;
  assignedMode: EnrollmentMode;
  assignedPolicyId: string;
  state: 'Awaiting First Boot' | 'Provisioned';
}
