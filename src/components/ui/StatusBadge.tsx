import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplet,
  Info,
  UserCheck,
  Wrench,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { StatusTone } from '../../types/app';

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  showIcon?: boolean;
  className?: string;
}

const TONE_CONFIG: Record<
  StatusTone,
  { container: string; iconColor: string; textColor: string; icon: LucideIcon }
> = {
  neutral: {
    container: 'bg-pending/12 border-pending/35',
    iconColor: 'text-pending',
    textColor: 'text-ink-secondary',
    icon: Clock,
  },
  pending: {
    container: 'bg-warning/12 border-warning/40',
    iconColor: 'text-warning',
    textColor: 'text-ink',
    icon: AlertTriangle,
  },
  assigned: {
    container: 'bg-info/10 border-info/35',
    iconColor: 'text-info',
    textColor: 'text-info',
    icon: UserCheck,
  },
  'in-progress': {
    container: 'bg-sage-pale border-sage/60',
    iconColor: 'text-forest',
    textColor: 'text-forest',
    icon: Wrench,
  },
  resolved: {
    container: 'bg-success/10 border-success/35',
    iconColor: 'text-success',
    textColor: 'text-success',
    icon: CheckCircle2,
  },
  water: {
    container: 'bg-water/18 border-water/60',
    iconColor: 'text-info',
    textColor: 'text-ink',
    icon: Droplet,
  },
  error: {
    container: 'bg-error/10 border-error/35',
    iconColor: 'text-error',
    textColor: 'text-error',
    icon: XCircle,
  },
  info: {
    container: 'bg-info/10 border-info/35',
    iconColor: 'text-info',
    textColor: 'text-info',
    icon: Info,
  },
};

export function StatusBadge({
  label,
  tone = 'neutral',
  showIcon = true,
  className = '',
}: StatusBadgeProps) {
  const { container, iconColor, textColor, icon: Icon } = TONE_CONFIG[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${container} ${textColor} ${className}`}
    >
      {showIcon ? (
        <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} aria-hidden="true" />
      ) : null}
      <span>{label}</span>
    </span>
  );
}
