import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  HardHat,
  History,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  User,
  XCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  canAssignWorkerToComplaint,
  complaintManagementService,
  isVerifiableStatus,
  type ComplaintDetailBundle,
} from '../../services/complaintManagementService';
import type {
  ComplaintPriority,
  ComplaintRow,
  ProfileRow,
} from '../../types/database';
import {
  formatDateTime,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StatusBadge } from '../ui/StatusBadge';
import { ComplaintEvidenceSection } from './ComplaintEvidenceSection';
import { ComplaintMapPreview } from './ComplaintMapPreview';
import { WorkerAssignModal } from './WorkerAssignModal';

export interface ComplaintDetailViewProps {
  complaintId: string;
  adminUserId: string;
  isAdmin: boolean;
  allComplaints: ComplaintRow[];
  eligibleWorkers: ProfileRow[];
  onBack: () => void;
  onDataChanged: (toastMessage: string) => Promise<void>;
  onErrorToast: (message: string) => void;
  onOpenComplaintById: (complaintId: string) => void;
  t: TranslationDictionary;
}

type PendingVerificationAction =
  | 'Verified'
  | 'Clarification Required'
  | 'Duplicate Linked'
  | 'Rejected';

const PRIORITIES: readonly ComplaintPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

export function ComplaintDetailView({
  complaintId,
  adminUserId,
  isAdmin,
  allComplaints,
  eligibleWorkers,
  onBack,
  onDataChanged,
  onErrorToast,
  onOpenComplaintById,
  t,
}: ComplaintDetailViewProps) {
  const copy = t.complaintsModule.details;

  const [bundle, setBundle] = useState<ComplaintDetailBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedPriority, setSelectedPriority] =
    useState<ComplaintPriority>('MEDIUM');
  const [isSavingPriority, setIsSavingPriority] = useState(false);

  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState<string | null>(null);
  const [duplicateTargetId, setDuplicateTargetId] = useState('');
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] =
    useState<PendingVerificationAction | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [isAssigningWorker, setIsAssigningWorker] = useState(false);

  const loadDetail = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await complaintManagementService.fetchComplaintDetail(
      complaintId
    );
    if (result.error || !result.data) {
      setErrorMessage(result.error || t.complaintsModule.errorTitle);
      setBundle(null);
    } else {
      setBundle(result.data);
      setSelectedPriority(result.data.complaint.priority);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    setRemarks('');
    setRemarksError(null);
    setDuplicateTargetId('');
    setDuplicateError(null);
    setConfirmAction(null);
    void loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaintId]);

  const handleSavePriority = async () => {
    if (!bundle || !isAdmin) return;
    setIsSavingPriority(true);
    const result = await complaintManagementService.updateComplaintPriority(
      bundle.complaint.id,
      selectedPriority
    );
    setIsSavingPriority(false);

    if (result.error) {
      onErrorToast(result.error);
      return;
    }

    await loadDetail();
    await onDataChanged(t.complaintsModule.toasts.priorityUpdated);
  };

  const requestVerificationAction = (action: PendingVerificationAction) => {
    setRemarksError(null);
    setDuplicateError(null);

    if (
      (action === 'Clarification Required' || action === 'Rejected') &&
      !remarks.trim()
    ) {
      setRemarksError(copy.remarksRequiredHint);
      return;
    }

    if (action === 'Duplicate Linked' && !duplicateTargetId) {
      setDuplicateError(copy.duplicateSelectPlaceholder);
      return;
    }

    setConfirmAction(action);
  };

  const executeVerificationAction = async () => {
    if (!bundle || !confirmAction || !isAdmin) return;
    setIsSubmittingAction(true);

    const result = await complaintManagementService.transitionComplaintStatus({
      complaintId: bundle.complaint.id,
      previousStatus: bundle.complaint.status,
      newStatus: confirmAction,
      adminUserId,
      remarks,
      duplicateOfComplaintId:
        confirmAction === 'Duplicate Linked' ? duplicateTargetId : null,
    });

    setIsSubmittingAction(false);
    const actionDone = confirmAction;
    setConfirmAction(null);

    if (result.error) {
      onErrorToast(result.error);
      if (result.data) {
        await loadDetail();
      }
      return;
    }

    setRemarks('');
    setDuplicateTargetId('');
    await loadDetail();

    const toastMap: Record<PendingVerificationAction, string> = {
      Verified: t.complaintsModule.toasts.verified,
      'Clarification Required':
        t.complaintsModule.toasts.clarificationRequested,
      'Duplicate Linked': t.complaintsModule.toasts.markedDuplicate,
      Rejected: t.complaintsModule.toasts.rejected,
    };
    await onDataChanged(toastMap[actionDone]);
  };

  const handleAssignWorker = async (
    workerId: string,
    workerName: string,
    notes: string
  ) => {
    if (!bundle || !isAdmin) return;
    setIsAssigningWorker(true);

    const result = await complaintManagementService.assignWorkerToComplaint({
      complaintId: bundle.complaint.id,
      currentStatus: bundle.complaint.status,
      workerId,
      workerName,
      adminUserId,
      remarks: notes,
    });

    setIsAssigningWorker(false);

    if (result.error) {
      onErrorToast(result.error);
      return;
    }

    setAssignModalOpen(false);
    await loadDetail();
    await onDataChanged(t.complaintsModule.toasts.workerAssigned);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.backToRegister}
          </Button>
        </div>
        <div className="h-32 animate-pulse rounded-lg border border-border-soft bg-surface" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-lg border border-border-soft bg-surface lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-lg border border-border-soft bg-surface lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (errorMessage || !bundle) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToRegister}
        </Button>

        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-error/35 bg-error/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-error"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-error">
                {t.complaintsModule.errorTitle}
              </p>
              <p className="mt-0.5 text-xs text-ink">{errorMessage}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadDetail()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.complaintsModule.retry}
          </Button>
        </div>
      </div>
    );
  }

  const {
    complaint,
    village,
    citizen,
    media,
    statusHistory,
    assignments,
    duplicateTarget,
    profilesById,
  } = bundle;

  const activeAssignment =
    assignments.find(
      (a) =>
        a.assignment_status === 'ASSIGNED' || a.assignment_status === 'ACCEPTED'
    ) ?? null;

  const methodLabel =
    t.adminDashboard.reportingMethodLabels[complaint.reporting_method] ??
    complaint.reporting_method;
  const priorityLabel =
    t.adminDashboard.priorityLabels[complaint.priority] ?? complaint.priority;

  const isVerifiable = isVerifiableStatus(complaint.status);
  const canAssign = canAssignWorkerToComplaint(complaint, activeAssignment);

  const duplicateCandidates = allComplaints.filter(
    (item) =>
      item.id !== complaint.id &&
      item.status !== 'Duplicate Linked' &&
      item.status !== 'Rejected'
  );

  const selectedDuplicateComplaint = duplicateCandidates.find(
    (item) => item.id === duplicateTargetId
  );

  const confirmDialogConfig = (() => {
    if (!confirmAction) return null;
    const num = complaint.complaint_number;
    switch (confirmAction) {
      case 'Verified':
        return {
          title: copy.confirmVerifyTitle,
          description: copy.confirmVerifyBody.replace('{number}', num),
          variant: 'primary' as const,
        };
      case 'Clarification Required':
        return {
          title: copy.confirmClarificationTitle,
          description: copy.confirmClarificationBody.replace('{number}', num),
          variant: 'secondary' as const,
        };
      case 'Duplicate Linked':
        return {
          title: copy.confirmDuplicateTitle,
          description: copy.confirmDuplicateBody
            .replace('{number}', num)
            .replace(
              '{target}',
              selectedDuplicateComplaint?.complaint_number ?? ''
            ),
          variant: 'secondary' as const,
        };
      case 'Rejected':
        return {
          title: copy.confirmRejectTitle,
          description: copy.confirmRejectBody.replace('{number}', num),
          variant: 'danger' as const,
        };
    }
  })();

  return (
    <div className="space-y-6">
      {/* Top navigation & summary header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToRegister}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadDetail()}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.complaintsModule.refresh}
        </Button>
      </div>

      <section className="rounded-lg border border-border-soft bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium text-ink-secondary tabular-nums">
              {complaint.complaint_number}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-forest-dark leading-tight">
              {complaint.complaint_category}
            </h2>
            <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
              {copy.fields.submittedAt}: {formatDateTime(complaint.submitted_at)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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
        </div>
      </section>

      {!isAdmin ? (
        <div className="flex items-center gap-3 rounded-lg border border-warning/40 bg-warning/10 px-5 py-3 text-xs text-ink">
          <ShieldAlert
            className="h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <span>{t.complaintsModule.accessNotice}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left main column: A, C, D, E */}
        <div className="space-y-6 lg:col-span-7">
          {/* A. Complaint Information */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="complaint-info-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="complaint-info-heading"
                className="font-display text-base font-semibold text-forest-dark"
              >
                {copy.infoTitle}
              </h3>
            </div>
            <div className="p-6 space-y-5">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    {copy.fields.complaintNumber}
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-forest-dark tabular-nums">
                    {complaint.complaint_number}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    {copy.fields.category}
                  </dt>
                  <dd className="mt-1 text-ink">
                    {complaint.complaint_category}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    {copy.fields.reportingMethod}
                  </dt>
                  <dd className="mt-1 text-ink">{methodLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    {copy.fields.updatedAt}
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                    {formatDateTime(complaint.updated_at)}
                  </dd>
                </div>
                {duplicateTarget ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-ink-muted">
                      {copy.fields.linkedDuplicate}
                    </dt>
                    <dd className="mt-1">
                      <button
                        type="button"
                        onClick={() => onOpenComplaintById(duplicateTarget.id)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-info hover:underline cursor-pointer"
                      >
                        <span>{duplicateTarget.complaint_number}</span>
                        <span className="font-sans text-ink-secondary">
                          ({duplicateTarget.complaint_category})
                        </span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="border-t border-border-soft pt-4">
                <p className="text-xs font-medium text-ink-muted">
                  {copy.fields.description}
                </p>
                <p className="mt-1.5 text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {complaint.description}
                </p>
              </div>
            </div>
          </section>

          {/* C. Location & OpenStreetMap Preview */}
          <ComplaintMapPreview
            latitude={complaint.latitude}
            longitude={complaint.longitude}
            landmark={complaint.landmark}
            t={t}
          />

          {/* D. Evidence & Attachments */}
          <ComplaintEvidenceSection
            media={media}
            profilesById={profilesById}
            t={t}
          />

          {/* E. Complaint Timeline */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="complaint-timeline-heading"
          >
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3
                id="complaint-timeline-heading"
                className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
              >
                <History className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>{copy.timelineTitle}</span>
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {statusHistory.length}
              </span>
            </div>

            {statusHistory.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-ink-secondary">
                {copy.noHistory}
              </div>
            ) : (
              <ol className="divide-y divide-border-soft">
                {statusHistory.map((entry) => {
                  const actor = entry.changed_by
                    ? profilesById[entry.changed_by]
                    : null;
                  const actorLabel = actor ? actor.full_name : copy.systemActor;

                  return (
                    <li key={entry.id} className="px-6 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.previous_status ? (
                            <>
                              <span className="text-xs text-ink-muted">
                                {entry.previous_status}
                              </span>
                              <ArrowRight
                                className="h-3 w-3 text-ink-muted"
                                aria-hidden="true"
                              />
                            </>
                          ) : null}
                          <StatusBadge
                            label={entry.new_status}
                            tone={getComplaintStatusTone(entry.new_status)}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {formatDateTime(entry.changed_at)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">
                        <span className="font-medium text-ink">{actorLabel}</span>
                        {actor ? ` · ${t.roles[actor.role]?.label ?? actor.role}` : ''}
                      </p>
                      {entry.remarks ? (
                        <p className="mt-1.5 rounded-md bg-canvas px-3 py-2 text-xs text-ink leading-relaxed">
                          {entry.remarks}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Right sidebar column: B (Citizen), Priority, Verification Workflow, Worker Assignment */}
        <div className="space-y-6 lg:col-span-5">
          {/* B. Citizen Information */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="citizen-info-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="citizen-info-heading"
                className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
              >
                <User className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>{copy.citizenTitle}</span>
              </h3>
            </div>
            <dl className="grid grid-cols-1 gap-4 p-6 text-sm">
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.citizenName}
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {citizen?.full_name || copy.notProvided}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.mobileNumber}
                </dt>
                <dd className="mt-1 font-mono text-xs text-ink tabular-nums">
                  {citizen?.mobile_number || copy.notProvided}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.email}
                </dt>
                <dd className="mt-1 text-xs text-ink-secondary break-all">
                  {citizen?.email || copy.notProvided}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.village}
                </dt>
                <dd className="mt-1 text-ink">
                  {village
                    ? `${village.village_name}, ${village.mandal}, ${village.district}`
                    : copy.notProvided}
                </dd>
              </div>
            </dl>
          </section>

          {/* Priority Management */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="priority-management-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="priority-management-heading"
                className="font-display text-base font-semibold text-forest-dark"
              >
                {copy.priorityTitle}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">{copy.priorityHint}</p>
            </div>
            <div className="space-y-4 p-6">
              <div className="flex flex-wrap gap-2">
                {PRIORITIES.map((priority) => {
                  const selected = selectedPriority === priority;
                  return (
                    <button
                      key={priority}
                      type="button"
                      disabled={!isAdmin || isSavingPriority}
                      onClick={() => setSelectedPriority(priority)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                        selected
                          ? 'border-forest bg-forest text-ink-white'
                          : 'border-border-soft bg-surface text-ink hover:bg-sage-pale'
                      }`}
                    >
                      {t.adminDashboard.priorityLabels[priority]}
                    </button>
                  );
                })}
              </div>

              {isAdmin ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleSavePriority()}
                  disabled={
                    selectedPriority === complaint.priority || isSavingPriority
                  }
                >
                  {isSavingPriority ? copy.savingPriority : copy.savePriority}
                </Button>
              ) : null}
            </div>
          </section>

          {/* Verification Workflow */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="verification-workflow-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="verification-workflow-heading"
                className="font-display text-base font-semibold text-forest-dark"
              >
                {copy.verificationTitle}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                {copy.verificationHint}
              </p>
            </div>

            <div className="space-y-4 p-6">
              {!isAdmin ? (
                <p className="text-xs text-ink-secondary">
                  {t.complaintsModule.accessNotice}
                </p>
              ) : !isVerifiable ? (
                <div className="rounded-md bg-canvas px-4 py-3 text-xs text-ink-secondary leading-relaxed">
                  {copy.alreadyVerifiedNote}
                </div>
              ) : (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-ink">
                      {copy.remarksLabel}
                    </span>
                    <textarea
                      rows={3}
                      value={remarks}
                      onChange={(e) => {
                        setRemarks(e.target.value);
                        if (remarksError) setRemarksError(null);
                      }}
                      placeholder={copy.remarksPlaceholder}
                      className="w-full rounded-md border border-border-soft bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                    />
                    <span className="mt-1 block text-[11px] text-ink-muted">
                      {copy.remarksRequiredHint}
                    </span>
                    {remarksError ? (
                      <span className="mt-1 block text-xs font-medium text-error">
                        {remarksError}
                      </span>
                    ) : null}
                  </label>

                  <label className="block border-t border-border-soft pt-4">
                    <span className="mb-1.5 block text-xs font-medium text-ink">
                      {copy.duplicateSelectLabel}
                    </span>
                    {duplicateCandidates.length === 0 ? (
                      <span className="block text-xs text-ink-muted">
                        {copy.noDuplicateCandidates}
                      </span>
                    ) : (
                      <select
                        value={duplicateTargetId}
                        onChange={(e) => {
                          setDuplicateTargetId(e.target.value);
                          if (duplicateError) setDuplicateError(null);
                        }}
                        className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                      >
                        <option value="">
                          {copy.duplicateSelectPlaceholder}
                        </option>
                        {duplicateCandidates.map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {candidate.complaint_number} —{' '}
                            {candidate.complaint_category}
                          </option>
                        ))}
                      </select>
                    )}
                    <span className="mt-1 block text-[11px] text-ink-muted">
                      {copy.duplicatePreservedNote}
                    </span>
                    {duplicateError ? (
                      <span className="mt-1 block text-xs font-medium text-error">
                        {duplicateError}
                      </span>
                    ) : null}
                  </label>

                  <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => requestVerificationAction('Verified')}
                      leftIcon={
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      }
                    >
                      {copy.verifyAction}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        requestVerificationAction('Clarification Required')
                      }
                      leftIcon={
                        <MessageSquare
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      }
                    >
                      {copy.clarificationAction}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={duplicateCandidates.length === 0}
                      onClick={() =>
                        requestVerificationAction('Duplicate Linked')
                      }
                      leftIcon={
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    >
                      {copy.duplicateAction}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => requestVerificationAction('Rejected')}
                      leftIcon={
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    >
                      {copy.rejectAction}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Worker Assignment Entry Point */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="worker-assignment-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="worker-assignment-heading"
                className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
              >
                <HardHat className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>{copy.workerTitle}</span>
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                {copy.workerSectionHint}
              </p>
            </div>

            <div className="space-y-4 p-6">
              {activeAssignment ? (
                <div className="rounded-md bg-sage-pale/60 px-4 py-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-forest-dark">
                      {copy.currentAssignmentLabel}
                    </span>
                    <StatusBadge
                      label={activeAssignment.assignment_status}
                      tone="assigned"
                      showIcon={false}
                    />
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    {profilesById[activeAssignment.worker_id]?.full_name ??
                      activeAssignment.worker_id}
                  </p>
                  <p className="text-ink-secondary tabular-nums">
                    {copy.assignedByLabel}:{' '}
                    {profilesById[activeAssignment.assigned_by]?.full_name ??
                      copy.systemActor}
                  </p>
                  <p className="text-ink-muted tabular-nums">
                    {copy.assignedAtLabel}:{' '}
                    {formatDateTime(activeAssignment.assigned_at)}
                  </p>
                </div>
              ) : canAssign && isAdmin ? (
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full justify-center"
                  onClick={() => setAssignModalOpen(true)}
                  leftIcon={
                    <HardHat className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  {copy.assignWorkerButton}
                </Button>
              ) : (
                <p className="rounded-md bg-canvas px-4 py-3 text-xs text-ink-secondary leading-relaxed">
                  {copy.requiresVerificationNote}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Verification Confirmation Dialog */}
      {confirmDialogConfig ? (
        <ConfirmDialog
          isOpen={Boolean(confirmAction)}
          title={confirmDialogConfig.title}
          description={confirmDialogConfig.description}
          confirmLabel={isSubmittingAction ? copy.submitting : copy.confirm}
          cancelLabel={copy.cancel}
          confirmVariant={confirmDialogConfig.variant}
          isSubmitting={isSubmittingAction}
          onConfirm={() => void executeVerificationAction()}
          onCancel={() => setConfirmAction(null)}
        />
      ) : null}

      {/* Worker Assignment Modal */}
      <WorkerAssignModal
        isOpen={assignModalOpen}
        complaint={complaint}
        eligibleWorkers={eligibleWorkers}
        isSubmitting={isAssigningWorker}
        onConfirm={(workerId, workerName, notes) =>
          void handleAssignWorker(workerId, workerName, notes)
        }
        onClose={() => setAssignModalOpen(false)}
        t={t}
      />
    </div>
  );
}
