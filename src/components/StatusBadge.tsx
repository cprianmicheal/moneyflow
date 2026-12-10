import { AlertTriangle, CheckCircle2, Clock, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import type { RequestStatus } from '../shared/types';
import { formatStatusLabel } from '../lib/format';

interface StatusBadgeProps {
  status: RequestStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007D1C] dark:text-[#00ED3B] whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
    case 'successful':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007D1C] dark:text-[#00ED3B] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-[#F5B942] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007D1C] dark:text-[#00ED3B] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
    case 'on_hold':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-[#FF9800] whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
    case 'rejected':
    case 'declined':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-extrabold border-2 border-[#B91C1C] dark:border-[#FF2424] bg-red-600/15 text-[#B91C1C] dark:text-[#FF2424] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
          <span>{formatStatusLabel(status)}</span>
        </span>
      );
  }
}
