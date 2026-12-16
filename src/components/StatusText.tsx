import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Trash2,
  WifiOff,
  Clock,
} from 'lucide-react';
import { ComplianceState, DeviceStatus } from '../types/mdm';

export function ComplianceIndicator({ state }: { state: ComplianceState }) {
  if (state === 'Compliant') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Compliant</span>
      </span>
    );
  }
  if (state === 'Policy Drift') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Policy Drift</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Non-Compliant</span>
    </span>
  );
}

export function DeviceStatusIndicator({ status }: { status: DeviceStatus }) {
  switch (status) {
    case 'Active':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active</span>
        </span>
      );
    case 'Locked':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Locked</span>
        </span>
      );
    case 'Wiped':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Wiped</span>
        </span>
      );
    case 'Offline':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Offline</span>
        </span>
      );
    case 'Pending Sync':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Pending Sync</span>
        </span>
      );
  }
}
