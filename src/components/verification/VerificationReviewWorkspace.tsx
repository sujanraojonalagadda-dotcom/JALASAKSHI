import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  History,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  User,
  XCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { isVerifiableStatus } from '../../services/complaintManagementService';
import {
  verificationService,
  type VerificationReviewBundle,
} from '../../services/verificationService';
import type { ComplaintRow } from '../../types/database';
import { ComplaintEvidenceSection } from '../complaints/ComplaintEvidenceSection';
import {
  formatDateTime,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StatusBadge } from '../ui/StatusBadge';
import { LocationVerificationCard } from './LocationVerificationCard';
import { PreviousComplaintsCard } from './PreviousComplaintsCard';

export interface VerificationReviewWorkspaceProps {
  complaintId: string;
  adminUserId: string;
  isAdmin: boolean;
  allComplaints: ComplaintRow[];
  onBack: () => void;
  onDecisionComplete: (toastMessage: string, tone?: 'success' | 'info') => Promise<void>;
  onErrorToast: (message: string) => void;
  onOpenComplaintInManagement: (complaintId: string) => void;
  t: TranslationDictionary;
}

type DecisionType =
  | 'Verified'
  | 'Clarification Required'
  | 'Duplicate Linked'
  | 'Rejected';

export function VerificationReviewWorkspace({
  complaintId,
  adminUserId,
  isAdmin,
  allComplaints,
  onBack,
  onDecisionComplete,
  onErrorToast,
  onOpenComplaintInManagement,
  t,
}: VerificationReviewWorkspaceProps) {
  const copy = t.verificationModule.review;

  const [bundle, setBundle] = useState<VerificationReviewBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState<string | null>(null);
  const [duplicateTargetId, setDuplicateTargetId] = useState('');
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  const [pendingDecision, setPendingDecision] = useState<DecisionType | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReview = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await verificationService.fetchReviewBundle(complaintId);
    if (result.error || !result.data) {
      setErrorMessage(result.error || t.verificationModule.errorTitle);
      setBundle(null);
    } else {
      setBundle(result.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    setRemarks('');
    setRemarksError(null);
    setDuplicateTargetId('');
    setDuplicateError(null);
    setPendingDecision(null);
    void loadReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaintId]);

  const requestDecision = (decision: DecisionType) => {
    setRemarksError(null);
    setDuplicateError(null);

    if (decision === 'Clarification Required' && !remarks.trim()) {
      setRemarksError(copy.remarksErrorClarification);
      return;
    }

    if (decision === 'Rejected' && !remarks.trim()) {
      setRemarksError(copy.remarksErrorRejection);
      return;
    }

    if (decision === 'Duplicate Linked' && !duplicateTargetId) {
      setDuplicateError(copy.duplicateError);
      return;
    }

    setPendingDecision(decision);
  };

  const executeDecision = async () => {
    if (!bundle || !pendingDecision || !isAdmin) return;
    setIsSubmitting(true);

    const result = await verificationService.submitVerificationDecision({
      complaintId: bundle.complaint.id,
      complaintNumber: bundle.complaint.complaint_number,
      previousStatus: bundle.complaint.status,
      newStatus: pendingDecision,
      adminUserId,
      citizenId: bundle.complaint.citizen_id,
      remarks,
      duplicateOfComplaintId:
        pendingDecision === 'Duplicate Linked' ? duplicateTargetId : null,
    });

    setIsSubmitting(false);
    const completed = pendingDecision;
    setPendingDecision(null);

    if (result.error || !result.data) {
      onErrorToast(result.error || t.verificationModule.errorTitle);
      return;
    }

    setRemarks('');
    setDuplicateTargetId('');
    await loadReview();

    if (completed === 'Verified') {
      await onDecisionComplete(t.verificationModule.toasts.verified, 'success');
    } else if (completed === 'Clarification Required') {
      if (bundle.complaint.citizen_id && !result.data.notificationSent) {
        await onDecisionComplete(
          t.verificationModule.toasts.clarificationNoNotif,
          'info'
        );
      } else {
        await onDecisionComplete(
          t.verificationModule.toasts.clarificationSent,
          'success'
        );
      }
    } else if (completed === 'Duplicate Linked') {
      await onDecisionComplete(
        t.verificationModule.toasts.duplicateLinked,
        'success'
      );
    } else {
      await onDecisionComplete(t.verificationModule.toasts.rejected, 'success');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToQueue}
        </Button>
        <div className="h-28 animate-pulse rounded-lg border border-border-soft bg-surface" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-lg border border-border-soft bg-surface lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-lg border border-border-soft bg-surface lg:col-span-5" />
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
          {copy.backToQueue}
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
                {t.verificationModule.errorTitle}
              </p>
              <p className="mt-0.5 text-xs text-ink">{errorMessage}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadReview()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.verificationModule.retry}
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
    duplicateTarget,
    sameVillageComplaints,
    profilesById,
  } = bundle;

  const isVerifiable = isVerifiableStatus(complaint.status);
  const methodLabel =
    t.adminDashboard.reportingMethodLabels[complaint.reporting_method] ??
    complaint.reporting_method;
  const priorityLabel =
    t.adminDashboard.priorityLabels[complaint.priority] ?? complaint.priority;

  const duplicateCandidates = allComplaints.filter(
    (c) =>
      c.id !== complaint.id &&
      c.status !== 'Duplicate Linked' &&
      c.status !== 'Rejected'
  );

  const selectedOriginal = duplicateCandidates.find(
    (c) => c.id === duplicateTargetId
  );

  const confirmConfig = (() => {
    if (!pendingDecision) return null;
    const num = complaint.complaint_number;
    switch (pendingDecision) {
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
            .replace('{target}', selectedOriginal?.complaint_number ?? ''),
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
      {/* Navigation strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToQueue}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadReview()}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.verificationModule.refresh}
        </Button>
      </div>

      {/* Review header */}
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
              {copy.fields.dateSubmitted}: {formatDateTime(complaint.submitted_at)}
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
          <span>{copy.accessDeniedNote}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Main Review Column: Sections B, C, D, E */}
        <div className="space-y-6 lg:col-span-7">
          {/* SECTION B — Problem Details */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="problem-details-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="problem-details-heading"
                className="font-display text-base font-semibold text-forest-dark"
              >
                {copy.problemTitle}
              </h3>
            </div>
            <div className="space-y-5 p-6">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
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
                    {copy.fields.dateSubmitted}
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                    {formatDateTime(complaint.submitted_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    {copy.fields.currentStatus}
                  </dt>
                  <dd className="mt-1.5">
                    <StatusBadge
                      label={complaint.status}
                      tone={getComplaintStatusTone(complaint.status)}
                    />
                  </dd>
                </div>
                {duplicateTarget ? (
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">
                      {copy.fields.linkedOriginal}
                    </dt>
                    <dd className="mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenComplaintInManagement(duplicateTarget.id)
                        }
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-info hover:underline cursor-pointer"
                      >
                        <span>{duplicateTarget.complaint_number}</span>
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

          {/* SECTION C — Evidence Review */}
          <ComplaintEvidenceSection
            media={media}
            profilesById={profilesById}
            t={t}
          />

          {/* SECTION D — Location Verification */}
          <LocationVerificationCard
            complaint={complaint}
            isAdmin={isAdmin}
            onLocationSaved={(updated) => {
              setBundle((prev) =>
                prev ? { ...prev, complaint: updated } : prev
              );
              void onDecisionComplete(
                t.verificationModule.toasts.locationUpdated,
                'success'
              );
            }}
            onError={onErrorToast}
            t={t}
          />

          {/* SECTION E — Previous Complaints (Same Village) */}
          <PreviousComplaintsCard
            items={sameVillageComplaints}
            selectedDuplicateId={duplicateTargetId}
            canSelectOriginal={isAdmin && isVerifiable}
            onSelectAsOriginal={(id) => {
              setDuplicateTargetId(id);
              setDuplicateError(null);
            }}
            t={t}
          />
        </div>

        {/* Right Decision Column: Section A + Official Decision Panel */}
        <div className="space-y-6 lg:col-span-5">
          {/* SECTION A — Resident Details */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="resident-details-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="resident-details-heading"
                className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
              >
                <User className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>{copy.residentTitle}</span>
              </h3>
            </div>
            <dl className="grid grid-cols-1 gap-4 p-6 text-sm">
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.residentName}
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
                  {copy.fields.village}
                </dt>
                <dd className="mt-1 text-ink">
                  {village
                    ? `${village.village_name}, ${village.mandal}, ${village.district}`
                    : copy.notProvided}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">
                  {copy.fields.registrationMethod}
                </dt>
                <dd className="mt-1 text-ink">{methodLabel}</dd>
              </div>
            </dl>
          </section>

          {/* 4. Official Decision Panel */}
          <section
            className="rounded-lg border border-border-soft bg-surface"
            aria-labelledby="official-decision-heading"
          >
            <div className="border-b border-border-soft px-6 py-4">
              <h3
                id="official-decision-heading"
                className="font-display text-base font-semibold text-forest-dark"
              >
                {copy.decisionTitle}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                {copy.decisionSubtitle}
              </p>
            </div>

            <div className="space-y-4 p-6">
              {!isAdmin ? (
                <p className="text-xs text-ink-secondary">
                  {copy.accessDeniedNote}
                </p>
              ) : !isVerifiable ? (
                <div className="space-y-4">
                  <p className="rounded-md bg-canvas px-4 py-3 text-xs text-ink-secondary leading-relaxed">
                    {copy.alreadyDecidedNote}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => onOpenComplaintInManagement(complaint.id)}
                    rightIcon={
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    }
                  >
                    {copy.openComplaintsLink}
                  </Button>
                </div>
              ) : (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-ink">
                      {copy.remarksLabel}
                    </span>
                    <textarea
                      rows={4}
                      value={remarks}
                      onChange={(e) => {
                        setRemarks(e.target.value);
                        if (remarksError) setRemarksError(null);
                      }}
                      placeholder={copy.remarksPlaceholder}
                      className="w-full rounded-md border border-border-soft bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                    />
                    <span className="mt-1 block text-[11px] text-ink-muted">
                      {copy.remarksClarificationHint}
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
                      onClick={() => requestDecision('Verified')}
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
                      onClick={() => requestDecision('Clarification Required')}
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
                      onClick={() => requestDecision('Duplicate Linked')}
                      leftIcon={
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    >
                      {copy.duplicateAction}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => requestDecision('Rejected')}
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
        </div>
      </div>

      {/* 5. Verification History Table */}
      <section
        className="rounded-lg border border-border-soft bg-surface"
        aria-labelledby="verification-history-heading"
      >
        <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
          <h3
            id="verification-history-heading"
            className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
          >
            <History className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>{copy.historyTitle}</span>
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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                  <th scope="col" className="px-6 py-3 whitespace-nowrap">
                    {copy.historyColumns.previousStatus}
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    {copy.historyColumns.newStatus}
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    {copy.historyColumns.administrator}
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    {copy.historyColumns.timestamp}
                  </th>
                  <th scope="col" className="px-6 py-3 whitespace-nowrap">
                    {copy.historyColumns.remarks}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {statusHistory.map((entry) => {
                  const actor = entry.changed_by
                    ? profilesById[entry.changed_by]
                    : null;
                  return (
                    <tr key={entry.id}>
                      <td className="px-6 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                        {entry.previous_status ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge
                          label={entry.new_status}
                          tone={getComplaintStatusTone(entry.new_status)}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink whitespace-nowrap">
                        {actor ? actor.full_name : copy.systemActor}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                        {formatDateTime(entry.changed_at)}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-ink">
                        {entry.remarks || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {confirmConfig ? (
        <ConfirmDialog
          isOpen={Boolean(pendingDecision)}
          title={confirmConfig.title}
          description={confirmConfig.description}
          confirmLabel={isSubmitting ? copy.submitting : copy.confirm}
          cancelLabel={copy.cancel}
          confirmVariant={confirmConfig.variant}
          isSubmitting={isSubmitting}
          onConfirm={() => void executeDecision()}
          onCancel={() => setPendingDecision(null)}
        />
      ) : null}
    </div>
  );
}
