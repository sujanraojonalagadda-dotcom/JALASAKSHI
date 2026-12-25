import { useEffect } from 'react';
import {
  ChevronRight,
  Lock,
  ShieldAlert,
  User,
  Users,
  Wrench,
  FileText,
  Settings,
  X,
  Bot,
} from 'lucide-react';
import {
  getAuditCategoryLabel,
  getAuditEntityTypeLabel,
  getAuditResultLabel,
  getAuditRoleLabel,
  type AuditCategory,
  type AuditLogEntry,
} from '../../services/auditLogService';
import type { Language } from '../../types/app';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';

export interface AuditEventDetailDrawerProps {
  event: AuditLogEntry | null;
  language: Language;
  onClose: () => void;
  onOpenComplaint?: (complaintId: string) => void;
}

function getCategoryIcon(category: AuditCategory) {
  switch (category) {
    case 'COMPLAINT':
      return FileText;
    case 'WORKER':
      return Wrench;
    case 'VOLUNTEER':
      return Users;
    case 'CITIZEN':
      return User;
    case 'SECURITY':
      return ShieldAlert;
    default:
      return Settings;
  }
}

function formatValue(val: unknown, notAvailableLabel: string): string {
  if (val === null || val === undefined || val === '') return notAvailableLabel;
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

export function AuditEventDetailDrawer({
  event,
  language,
  onClose,
  onOpenComplaint,
}: AuditEventDetailDrawerProps) {
  const isTe = language === 'te';
  const notAvailable = isTe ? 'అందుబాటులో లేదు' : 'Not available';

  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  if (!event) return null;

  const CategoryIcon = getCategoryIcon(event.category);
  const diffKeys = Array.from(
    new Set([
      ...Object.keys(event.beforeData ?? {}),
      ...Object.keys(event.afterData ?? {}),
    ])
  ).sort();
  const metadataEntries = Object.entries(event.metadata);

  const complaintIdForLink =
    event.entityType === 'complaint' && event.entityId
      ? event.entityId
      : typeof event.metadata.complaint_id === 'string'
        ? event.metadata.complaint_id
        : null;

  const resultTone =
    event.result === 'SUCCESS'
      ? 'border-success/35 bg-success/10 text-success'
      : event.result === 'DENIED'
        ? 'border-warning/40 bg-warning/10 text-warning'
        : 'border-error/35 bg-error/10 text-error';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest-dark/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-detail-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-border-soft bg-surface shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border-soft px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-forest">
              <CategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-medium">
                {getAuditCategoryLabel(event.category, language)}
              </span>
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${resultTone}`}
              >
                {getAuditResultLabel(event.result, language)}
              </span>
            </div>
            <h3
              id="audit-detail-title"
              className="mt-1.5 font-display text-lg font-bold text-forest-dark leading-snug break-words"
            >
              {event.action}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {formatDateTime(event.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTe ? 'మూసివేయండి' : 'Close details'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-soft text-ink-secondary hover:bg-sage-pale hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <p className="rounded-md border border-border-soft bg-canvas p-3.5 text-sm text-ink leading-relaxed">
            {event.description}
          </p>

          {/* Core details grid */}
          <section className="space-y-2.5">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {isTe ? 'ఈవెంట్ వివరాలు' : 'Event Details'}
            </h4>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-lg border border-border-soft bg-surface p-4 text-sm sm:grid-cols-2">
              <DetailItem label={isTe ? 'ఈవెంట్ ID' : 'Event ID'} value={event.id} mono />
              <DetailItem
                label={isTe ? 'సమయం' : 'Timestamp'}
                value={formatDateTime(event.createdAt)}
              />
              <DetailItem
                label={isTe ? 'యాక్టర్ రకం' : 'Actor Type'}
                value={
                  event.actorType === 'SYSTEM' ? (
                    <span className="inline-flex items-center gap-1.5 text-info font-medium">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      {isTe ? 'సిస్టమ్ (ఆటోమేటిక్)' : 'System (Automated)'}
                    </span>
                  ) : (
                    <span>{isTe ? 'వినియోగదారు' : 'User'}</span>
                  )
                }
              />
              <DetailItem
                label={isTe ? 'యాక్టర్ పాత్ర' : 'Actor Role'}
                value={getAuditRoleLabel(event.actorRole, language)}
              />
              <DetailItem
                label={isTe ? 'యాక్టర్ పేరు' : 'Actor Name'}
                value={event.actorName || notAvailable}
              />
              <DetailItem
                label={isTe ? 'యాక్టర్ ID' : 'Actor ID'}
                value={event.actorId || notAvailable}
                mono
              />
              <DetailItem
                label={isTe ? 'ఎంటిటీ రకం' : 'Entity Type'}
                value={getAuditEntityTypeLabel(event.entityType, language)}
              />
              <DetailItem
                label={isTe ? 'ఎంటిటీ ID' : 'Entity ID'}
                value={event.entityId || notAvailable}
                mono
              />
              <DetailItem
                label={isTe ? 'సంబంధిత గ్రామం' : 'Related Village'}
                value={event.villageName || notAvailable}
              />
              <DetailItem
                label={isTe ? 'ఫలితం' : 'Result'}
                value={getAuditResultLabel(event.result, language)}
              />
            </dl>
          </section>

          {/* Before & After comparison */}
          <section className="space-y-2.5">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {isTe ? 'మార్పుకు ముందు & తర్వాత విలువలు' : 'Before & After Values'}
            </h4>
            {diffKeys.length === 0 ? (
              <p className="rounded-md border border-dashed border-border-soft bg-canvas px-4 py-3 text-xs text-ink-muted">
                {notAvailable}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border-soft">
                <table className="min-w-full divide-y divide-border-soft text-xs">
                  <thead className="bg-canvas text-left text-ink-secondary">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{isTe ? 'ఫీల్డ్' : 'Field'}</th>
                      <th className="px-3 py-2 font-semibold">{isTe ? 'ముందు' : 'Before'}</th>
                      <th className="px-3 py-2 font-semibold">{isTe ? 'తర్వాత' : 'After'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft bg-surface">
                    {diffKeys.map((key) => {
                      const beforeVal = event.beforeData?.[key];
                      const afterVal = event.afterData?.[key];
                      const changed =
                        JSON.stringify(beforeVal) !== JSON.stringify(afterVal);
                      return (
                        <tr key={key} className={changed ? 'bg-sage-pale/25' : ''}>
                          <td className="px-3 py-2 font-mono font-medium text-forest-dark whitespace-nowrap">
                            {key}
                          </td>
                          <td className="px-3 py-2 font-mono text-ink-secondary break-all">
                            {formatValue(beforeVal, notAvailable)}
                          </td>
                          <td
                            className={`px-3 py-2 font-mono break-all ${
                              changed ? 'font-semibold text-forest-dark' : 'text-ink-secondary'
                            }`}
                          >
                            {formatValue(afterVal, notAvailable)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Additional Metadata */}
          <section className="space-y-2.5">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {isTe ? 'అదనపు మెటాడేటా' : 'Additional Metadata'}
            </h4>
            {metadataEntries.length === 0 ? (
              <p className="rounded-md border border-dashed border-border-soft bg-canvas px-4 py-3 text-xs text-ink-muted">
                {notAvailable}
              </p>
            ) : (
              <dl className="divide-y divide-border-soft rounded-lg border border-border-soft bg-surface text-xs">
                {metadataEntries.map(([key, val]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-[160px_1fr]"
                  >
                    <dt className="font-mono font-medium text-ink-secondary break-all">
                      {key}
                    </dt>
                    <dd className="font-mono text-ink break-all">
                      {formatValue(val, notAvailable)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <p className="flex items-start gap-2 rounded-md border border-border-soft bg-canvas p-3 text-xs text-ink-secondary">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
            <span>
              {isTe
                ? 'ఆడిట్ రికార్డులు శాశ్వతమైనవి (append-only). ఏ వినియోగదారు కూడా వీటిని మార్చలేరు లేదా తొలగించలేరు.'
                : 'Audit records are strictly append-only. No user can modify or delete historical audit entries.'}
            </span>
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft bg-canvas px-5 py-3">
          {complaintIdForLink && onOpenComplaint ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                onClose();
                onOpenComplaint(complaintIdForLink);
              }}
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
            >
              {isTe ? 'ఫిర్యాదు తెరవండి' : 'Open Complaint'}
            </Button>
          ) : (
            <span />
          )}
          <Button variant="outline" size="md" onClick={onClose}>
            {isTe ? 'మూసివేయండి' : 'Close'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium text-ink-muted">{label}</dt>
      <dd
        className={`mt-0.5 text-xs text-ink break-all ${
          mono ? 'font-mono' : 'font-medium'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
