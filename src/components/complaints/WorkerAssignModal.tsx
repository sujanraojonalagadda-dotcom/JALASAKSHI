import { useEffect, useState } from 'react';
import { HardHat, X } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { ComplaintRow, ProfileRow } from '../../types/database';
import { Button } from '../ui/Button';

export interface WorkerAssignModalProps {
  isOpen: boolean;
  complaint: ComplaintRow | null;
  eligibleWorkers: ProfileRow[];
  isSubmitting: boolean;
  onConfirm: (workerId: string, workerName: string, notes: string) => void;
  onClose: () => void;
  t: TranslationDictionary;
}

export function WorkerAssignModal({
  isOpen,
  complaint,
  eligibleWorkers,
  isSubmitting,
  onConfirm,
  onClose,
  t,
}: WorkerAssignModalProps) {
  const copy = t.complaintsModule.details;
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedWorkerId('');
      setNotes('');
    }
  }, [isOpen, complaint?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !complaint) return null;

  const selectedWorker = eligibleWorkers.find((w) => w.id === selectedWorkerId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-worker-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-border-soft bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-soft px-6 py-4">
          <div className="min-w-0">
            <h3
              id="assign-worker-modal-title"
              className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
            >
              <HardHat className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{copy.workerTitle}</span>
            </h3>
            <p className="mt-0.5 font-mono text-xs text-ink-secondary tabular-nums">
              {complaint.complaint_number} · {complaint.complaint_category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={copy.cancel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-sage-pale hover:text-forest-dark disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-xs text-ink-secondary leading-relaxed">
            {copy.workerSectionHint}
          </p>

          {eligibleWorkers.length === 0 ? (
            <div className="rounded-md border border-border-soft bg-canvas/60 px-4 py-4 text-xs text-ink-secondary">
              {copy.noEligibleWorkers}
            </div>
          ) : (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink">
                  {copy.selectWorkerLabel}
                </span>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">{copy.selectWorkerPlaceholder}</option>
                  {eligibleWorkers.map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.full_name}
                      {worker.mobile_number ? ` · ${worker.mobile_number}` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-ink">
                  {copy.assignmentNotesLabel}
                </span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={copy.assignmentNotesPlaceholder}
                  className="w-full rounded-md border border-border-soft bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </label>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border-soft px-6 py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!selectedWorker || isSubmitting}
            onClick={() => {
              if (selectedWorker) {
                onConfirm(selectedWorker.id, selectedWorker.full_name, notes);
              }
            }}
          >
            {isSubmitting ? copy.submitting : copy.assignWorkerButton}
          </Button>
        </div>
      </div>
    </div>
  );
}
