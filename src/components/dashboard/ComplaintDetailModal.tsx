import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { NavId } from '../../types/app';
import type { ComplaintRow, VillageRow } from '../../types/database';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  formatDateTime,
  getComplaintStatusTone,
  getPriorityTone,
} from './dashboardFormatters';

export interface ComplaintDetailModalProps {
  complaint: ComplaintRow | null;
  village: VillageRow | null;
  onClose: () => void;
  onNavigate: (nav: NavId) => void;
  t: TranslationDictionary;
}

export function ComplaintDetailModal({
  complaint,
  village,
  onClose,
  onNavigate,
  t,
}: ComplaintDetailModalProps) {
  const copy = t.adminDashboard.detailModal;

  useEffect(() => {
    if (!complaint) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [complaint, onClose]);

  if (!complaint) return null;

  const methodLabel =
    t.adminDashboard.reportingMethodLabels[complaint.reporting_method] ??
    complaint.reporting_method;
  const priorityLabel =
    t.adminDashboard.priorityLabels[complaint.priority] ?? complaint.priority;

  const coordinates =
    complaint.latitude !== null && complaint.longitude !== null
      ? `${complaint.latitude.toFixed(5)}, ${complaint.longitude.toFixed(5)}`
      : copy.notProvided;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-border-soft bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-soft px-6 py-4">
          <div className="min-w-0">
            <h3
              id="complaint-detail-title"
              className="font-display text-lg font-semibold text-forest-dark"
            >
              {copy.title}
            </h3>
            <p className="mt-0.5 font-mono text-xs font-medium text-ink-secondary tabular-nums">
              {complaint.complaint_number}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-sage-pale hover:text-forest-dark cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge
              label={complaint.status}
              tone={getComplaintStatusTone(complaint.status)}
            />
            <StatusBadge
              label={priorityLabel}
              tone={getPriorityTone(complaint.priority)}
              showIcon={false}
            />
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.category}
              </dt>
              <dd className="mt-1 text-ink">{complaint.complaint_category}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.village}
              </dt>
              <dd className="mt-1 text-ink">
                {village ? village.village_name : copy.notProvided}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.reportingMethod}
              </dt>
              <dd className="mt-1 text-ink">{methodLabel}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.landmark}
              </dt>
              <dd className="mt-1 text-ink">
                {complaint.landmark || copy.notProvided}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.submittedAt}
              </dt>
              <dd className="mt-1 font-mono text-xs text-ink tabular-nums">
                {formatDateTime(complaint.submitted_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.updatedAt}
              </dt>
              <dd className="mt-1 font-mono text-xs text-ink tabular-nums">
                {formatDateTime(complaint.updated_at)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-ink-muted">
                {copy.coordinates}
              </dt>
              <dd className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                {coordinates}
              </dd>
            </div>
          </dl>

          <div className="border-t border-border-soft pt-4">
            <p className="text-xs font-medium text-ink-muted">
              {copy.description}
            </p>
            <p className="mt-1.5 text-sm text-ink leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-soft px-6 py-4">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {copy.close}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onClose();
              onNavigate('verification');
            }}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {copy.openVerification}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onClose();
              onNavigate('complaints');
            }}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {copy.openComplaints}
          </Button>
        </div>
      </div>
    </div>
  );
}
