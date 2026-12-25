import type { LucideIcon } from 'lucide-react';
import type { StatusTone } from '../../types/app';

export interface StatCardProps {
  label: string;
  value: number | string;
  caption?: string;
  icon?: LucideIcon;
  tone?: StatusTone;
}

const ICON_TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'text-pending bg-pending/12',
  pending: 'text-warning bg-warning/15',
  assigned: 'text-info bg-info/12',
  'in-progress': 'text-forest bg-sage-pale',
  resolved: 'text-success bg-success/12',
  water: 'text-info bg-water/20',
  error: 'text-error bg-error/12',
  info: 'text-info bg-info/12',
};

export function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'neutral',
}: StatCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-ink-secondary leading-snug">
          {label}
        </h3>
        {Icon ? (
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${ICON_TONE_CLASSES[tone]}`}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>

      <div className="mt-4">
        <p className="font-mono text-3xl font-semibold tracking-tight text-forest-dark tabular-nums">
          {value}
        </p>
        {caption ? (
          <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
            {caption}
          </p>
        ) : null}
      </div>
    </article>
  );
}
