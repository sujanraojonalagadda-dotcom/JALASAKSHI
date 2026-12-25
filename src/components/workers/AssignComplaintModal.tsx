import { useEffect, useState } from 'react';
import { HardHat, X } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerWorkload } from '../../services/workerAssignmentService';
import type {
  ComplaintRow,
  ProfileRow,
  WorkerAssignmentRow,
} from '../../types/database';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface AssignComplaintModalProps {
  isOpen: boolean;
  mode: 'assign' | 'reassign';
  complaint: ComplaintRow | null;
  previousAssignment?: WorkerAssignmentRow | null;
  eligibleWorkers: ProfileRow[];
  workloadByWorkerId: Record<string, WorkerWorkload>;
  isSubmitting: boolean;
  onConfirm: (payload: {
    workerId: string;
    workerName: string;
    instructions: string;
    reason: string;
  }) => void;
  onClose: () => void;
  t: TranslationDictionary;
}

export function AssignComplaintModal({
  isOpen,
  mode,
  complaint,
  previousAssignment,
  eligibleWorkers,
  workloadByWorkerId,
  isSubmitting,
  onConfirm,
  onClose,
  t,
}: AssignComplaintModalProps) {
  const copy = t.workersModule.assignModal;
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedWorkerId('');
      setInstructions('');
      setReason('');
      setLocalError(null);
    }
  }, [isOpen, complaint?.id, mode]);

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

  const activeWorkers = eligibleWorkers.filter(
    (w) =>
      w.account_status === 'ACTIVE' &&
      (mode === 'assign' || w.id !== previousAssignment?.worker_id)
  );

  const selectedWorker = activeWorkers.find((w) => w.id === selectedWorkerId);

  const handleSubmit = () => {
    setLocalError(null);
    if (!selectedWorker) {
      setLocalError('Please select an active field worker.');
      return;
    }
    if (mode === 'reassign' && !reason.trim()) {
      setLocalError('Please enter a reason for reassignment.');
      return;
    }
    onConfirm({
      workerId: selectedWorker.id,
      workerName: selectedWorker.full_name,
      instructions,
      reason,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-complaint-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-border-soft bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-soft px-6 py-4">
          <div className="min-w-0">
            <h3
              id="assign-complaint-modal-title"
              className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
            >
              <HardHat className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>
                {mode === 'assign' ? copy.assignTitle : copy.reassignTitle}
              </span>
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

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
          {mode === 'reassign' ? (
            <div className="rounded-md bg-sage-pale/60 px-4 py-3 text-xs text-ink-secondary">
              {copy.previousHistoryNote}
            </div>
          ) : (
            <div className="rounded-md bg-canvas px-4 py-3 text-xs text-ink-secondary">
              {copy.verifiedOnlyNote}
            </div>
          )}

          <div>
            <p className="mb-2.5 text-xs font-medium text-ink">
              {copy.selectWorkerTitle}
            </p>

            {activeWorkers.length === 0 ? (
              <div className="rounded-md border border-border-soft bg-canvas/50 px-4 py-5 text-center text-xs text-ink-secondary">
                {copy.noEligibleWorkers}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeWorkers.map((worker) => {
                  const wl = workloadByWorkerId[worker.id] ?? {
                    activeAssignments: 0,
                    pendingAcceptance: 0,
                    acceptedTasks: 0,
                  };
                  const isSelected = selectedWorkerId === worker.id;
                  return (
                    <button
                      key={worker.id}
                      type="button"
                      onClick={() => {
                        setSelectedWorkerId(worker.id);
                        setLocalError(null);
                      }}
                      className={`flex flex-col gap-1.5 rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-forest bg-sage-pale/80'
                          : 'border-border-soft bg-surface hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink truncate">
                          {worker.full_name}
                        </span>
                        <StatusBadge
                          label={`${wl.activeAssignments}`}
                          tone={
                            wl.activeAssignments === 0
                              ? 'resolved'
                              : wl.activeAssignments <= 2
                              ? 'info'
                              : 'pending'
                          }
                          showIcon={false}
                        />
                      </div>
                      <span className="text-[11px] text-ink-secondary tabular-nums">
                        {copy.workloadSummary
                          .replace('{active}', String(wl.activeAssignments))
                          .replace('{pending}', String(wl.pendingAcceptance))
                          .replace('{accepted}', String(wl.acceptedTasks))}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {mode === 'reassign' ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink">
                {copy.reasonLabel}
              </span>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setLocalError(null);
                }}
                placeholder={copy.reasonPlaceholder}
                className="w-full rounded-md border border-border-soft bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
              />
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              {copy.instructionsLabel}
            </span>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={copy.instructionsPlaceholder}
              className="w-full rounded-md border border-border-soft bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </label>

          {localError ? (
            <p className="text-xs font-medium text-error">{localError}</p>
          ) : null}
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
            onClick={handleSubmit}
          >
            {isSubmitting
              ? copy.submitting
              : mode === 'assign'
              ? copy.confirmAssign
              : copy.confirmReassign}
          </Button>
        </div>
      </div>
    </div>
  );
}
