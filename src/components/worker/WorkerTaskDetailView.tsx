import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  Link2,
  Lock,
  MapPin,
  MapPinOff,
  Navigation,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  formatFileSize,
  inferMediaTypeFromMime,
  MAX_EVIDENCE_FILE_BYTES,
  workerOfflineQueue,
  type QueuedEvidenceItem,
} from '../../services/workerOfflineQueue';
import {
  workerPortalService,
  type WorkerTaskDetailBundle,
} from '../../services/workerPortalService';
import type { MediaType } from '../../types/database';
import {
  formatDateTime,
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { ComplaintEvidenceSection } from '../complaints/ComplaintEvidenceSection';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  buildOsmDirectionsUrl,
  buildOsmViewUrl,
  getAssignmentStatusText,
  getAssignmentStatusTone,
} from './workerHelpers';

export interface WorkerTaskDetailViewProps {
  workerId: string;
  workerName: string;
  taskId: string;
  isOnline: boolean;
  onBack: () => void;
  onQueueChanged: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  t: TranslationDictionary;
}

export function WorkerTaskDetailView({
  workerId,
  workerName,
  taskId,
  isOnline,
  onBack,
  onQueueChanged,
  onSuccess,
  onError,
  t,
}: WorkerTaskDetailViewProps) {
  const copy = t.workerPortal.details;
  const syncCopy = t.workerPortal.sync;
  const toasts = t.workerPortal.toasts;

  const [bundle, setBundle] = useState<WorkerTaskDetailBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Accept / Decline state
  const [showDeclineForm, setShowDeclineForm] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // Workflow remarks drafts (persisted offline per worker + complaint + stage)
  const [inspectionRemarks, setInspectionRemarks] = useState('');
  const [repairRemarks, setRepairRemarks] = useState('');
  const [materialsReason, setMaterialsReason] = useState('');
  const [showMaterialsForm, setShowMaterialsForm] = useState(false);
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [noPhotoAck, setNoPhotoAck] = useState(false);
  const [draftIndicator, setDraftIndicator] = useState<string | null>(null);

  // Evidence upload state
  const [queuedEvidence, setQueuedEvidence] = useState<QueuedEvidenceItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceUrlType, setEvidenceUrlType] = useState<MediaType>('IMAGE');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDetail = async () => {
    setIsLoading(true);
    setLoadError(null);
    const result = await workerPortalService.fetchTaskDetail(workerId, taskId);
    setIsLoading(false);

    if (result.error || !result.data) {
      setLoadError(result.error || 'Unable to load task details.');
      setBundle(null);
      return;
    }

    setBundle(result.data);
    const cId = result.data.complaint.id;

    // Restore offline drafts & local evidence queue
    const [dInsp, dRep, dMat, dComp, dDecline, localQueue] = await Promise.all([
      workerOfflineQueue.getDraft(workerId, cId, 'inspection'),
      workerOfflineQueue.getDraft(workerId, cId, 'repair'),
      workerOfflineQueue.getDraft(workerId, cId, 'materials'),
      workerOfflineQueue.getDraft(workerId, cId, 'completion'),
      workerOfflineQueue.getDraft(workerId, cId, 'decline'),
      workerOfflineQueue.listEvidenceForComplaint(workerId, cId),
    ]);

    if (dInsp?.text) setInspectionRemarks(dInsp.text);
    if (dRep?.text) setRepairRemarks(dRep.text);
    if (dMat?.text) setMaterialsReason(dMat.text);
    if (dComp?.text) setCompletionRemarks(dComp.text);
    if (dDecline?.text) setDeclineReason(dDecline.text);
    setQueuedEvidence(localQueue);
  };

  useEffect(() => {
    void loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workerId, taskId]);

  const complaintId = bundle?.complaint.id ?? null;

  const persistDraft = (
    stage: 'inspection' | 'repair' | 'materials' | 'completion' | 'decline',
    value: string
  ) => {
    if (!complaintId) return;
    if (!value.trim()) {
      void workerOfflineQueue.deleteDraft(workerId, complaintId, stage);
      setDraftIndicator(null);
      return;
    }
    void workerOfflineQueue
      .saveDraft({ workerId, complaintId, stage, text: value, syncState: 'pending' })
      .then(() => {
        setDraftIndicator(syncCopy.draftSaved);
        onQueueChanged();
      });
  };

  const refreshEvidenceQueue = async (cId: string) => {
    const items = await workerOfflineQueue.listEvidenceForComplaint(workerId, cId);
    setQueuedEvidence(items);
    onQueueChanged();
  };

  const handleAccept = async () => {
    if (!bundle) return;
    setIsSaving(true);
    const result = await workerPortalService.acceptAssignment(
      bundle.assignment.id,
      bundle.complaint.id,
      workerId
    );
    setIsSaving(false);

    if (result.error) {
      onError(result.error);
      return;
    }
    onSuccess(toasts.accepted);
    await loadDetail();
  };

  const handleConfirmDecline = async () => {
    if (!bundle) return;
    if (!declineReason.trim()) {
      onError(copy.declineReasonLabel);
      return;
    }
    setIsSaving(true);
    const result = await workerPortalService.declineAssignment(
      bundle.assignment.id,
      workerId,
      declineReason
    );
    setIsSaving(false);

    if (result.error) {
      onError(result.error);
      return;
    }
    await workerOfflineQueue.deleteDraft(workerId, bundle.complaint.id, 'decline');
    onQueueChanged();
    onSuccess(toasts.declined);
    onBack();
  };

  const handleStatusTransition = async (
    nextStatus: 'Inspection Started' | 'Repair In Progress' | 'Waiting for Materials',
    remarks: string,
    draftStage?: 'inspection' | 'repair' | 'materials'
  ) => {
    if (!bundle) return;

    if (!isOnline) {
      if (draftStage && remarks.trim()) {
        await workerOfflineQueue.saveDraft({
          workerId,
          complaintId: bundle.complaint.id,
          stage: draftStage,
          text: remarks,
          syncState: 'pending',
        });
        onQueueChanged();
      }
      onError(toasts.draftSavedOffline);
      return;
    }

    setIsSaving(true);
    const result = await workerPortalService.updateComplaintWorkflowStatus({
      complaintId: bundle.complaint.id,
      workerId,
      previousStatus: bundle.complaint.status,
      nextStatus,
      remarks,
    });
    setIsSaving(false);

    if (result.error) {
      onError(result.error);
      return;
    }

    if (draftStage) {
      await workerOfflineQueue.deleteDraft(workerId, bundle.complaint.id, draftStage);
      if (draftStage === 'inspection') setInspectionRemarks('');
      if (draftStage === 'repair') setRepairRemarks('');
      if (draftStage === 'materials') {
        setMaterialsReason('');
        setShowMaterialsForm(false);
      }
      onQueueChanged();
    }
    setDraftIndicator(null);
    onSuccess(toasts.statusUpdated);
    await loadDetail();
  };

  const handleSaveRemarkOnly = async (
    remarks: string,
    draftStage: 'inspection' | 'repair'
  ) => {
    if (!bundle) return;
    if (!remarks.trim()) {
      onError('Please enter remarks before saving.');
      return;
    }

    if (!isOnline) {
      await workerOfflineQueue.saveDraft({
        workerId,
        complaintId: bundle.complaint.id,
        stage: draftStage,
        text: remarks,
        syncState: 'pending',
      });
      setDraftIndicator(syncCopy.draftSaved);
      onQueueChanged();
      onSuccess(toasts.draftSavedOffline);
      return;
    }

    setIsSaving(true);
    const result = await workerPortalService.addProgressRemark({
      complaintId: bundle.complaint.id,
      workerId,
      currentStatus: bundle.complaint.status,
      remarks,
    });
    setIsSaving(false);

    if (result.error) {
      onError(result.error);
      return;
    }

    await workerOfflineQueue.deleteDraft(workerId, bundle.complaint.id, draftStage);
    if (draftStage === 'inspection') setInspectionRemarks('');
    if (draftStage === 'repair') setRepairRemarks('');
    setDraftIndicator(null);
    onQueueChanged();
    onSuccess(toasts.remarkSaved);
    await loadDetail();
  };

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file || !bundle) return;

    if (file.size > MAX_EVIDENCE_FILE_BYTES) {
      onError('File exceeds 10 MB limit. Choose a smaller photo or document.');
      return;
    }

    const mediaType = inferMediaTypeFromMime(file.type);
    const queued = await workerOfflineQueue.enqueueEvidence({
      workerId,
      complaintId: bundle.complaint.id,
      mediaType,
      file,
      status: isOnline ? 'syncing' : 'pending',
    });

    await refreshEvidenceQueue(bundle.complaint.id);

    if (!isOnline) {
      onSuccess(toasts.evidenceQueued);
      return;
    }

    await uploadQueuedItem(queued, bundle.complaint.id);
  };

  const uploadQueuedItem = async (item: QueuedEvidenceItem, cId: string) => {
    setIsUploading(true);
    await workerOfflineQueue.updateEvidenceItem(item.id, {
      status: 'syncing',
      errorMessage: null,
    });
    await refreshEvidenceQueue(cId);

    const result = await workerPortalService.uploadEvidenceFile({
      complaintId: cId,
      workerId,
      file: item.blob,
      fileName: item.fileName,
      mimeType: item.mimeType,
      mediaType: item.mediaType,
    });
    setIsUploading(false);

    if (result.error || !result.data) {
      await workerOfflineQueue.updateEvidenceItem(item.id, {
        status: 'failed',
        errorMessage: result.error || 'Upload failed.',
      });
      await refreshEvidenceQueue(cId);
      onError(result.error || toasts.evidenceUploadFailed);
      return;
    }

    await workerOfflineQueue.updateEvidenceItem(item.id, {
      status: 'synced',
      errorMessage: null,
      syncedAt: new Date().toISOString(),
    });
    await refreshEvidenceQueue(cId);
    onSuccess(toasts.evidenceUploaded);
    await loadDetail();
  };

  const handleRemoveQueuedItem = async (itemId: string) => {
    if (!bundle) return;
    await workerOfflineQueue.removeEvidenceItem(itemId);
    await refreshEvidenceQueue(bundle.complaint.id);
  };

  const handleAddEvidenceUrl = async () => {
    if (!bundle) return;
    if (!isOnline) {
      onError(syncCopy.offline);
      return;
    }
    setIsUploading(true);
    const result = await workerPortalService.addEvidenceByUrl({
      complaintId: bundle.complaint.id,
      workerId,
      fileUrl: evidenceUrl,
      mediaType: evidenceUrlType,
    });
    setIsUploading(false);

    if (result.error) {
      onError(result.error);
      return;
    }

    setEvidenceUrl('');
    setShowUrlForm(false);
    onSuccess(toasts.evidenceUploaded);
    await loadDetail();
  };

  const handleSubmitCompletion = async () => {
    if (!bundle) return;
    if (!completionRemarks.trim()) {
      onError(copy.completionRemarksLabel);
      return;
    }
    const workerPhotosCount = bundle.media.filter(
      (m) => m.uploaded_by === workerId && m.media_type === 'IMAGE'
    ).length;
    if (workerPhotosCount === 0 && !noPhotoAck) {
      onError(
        'Upload an after-repair photo or check the acknowledgment box if no photo is applicable.'
      );
      return;
    }
    if (!isOnline) {
      await workerOfflineQueue.saveDraft({
        workerId,
        complaintId: bundle.complaint.id,
        stage: 'completion',
        text: completionRemarks,
        syncState: 'pending',
      });
      onQueueChanged();
      onError(toasts.draftSavedOffline);
      return;
    }

    setIsSaving(true);
    const result = await workerPortalService.submitCompletion({
      assignmentId: bundle.assignment.id,
      complaintId: bundle.complaint.id,
      workerId,
      previousComplaintStatus: bundle.complaint.status,
      completionRemarks,
    });
    setIsSaving(false);

    if (result.error) {
      onError(result.error);
      return;
    }

    await workerOfflineQueue.deleteDraft(workerId, bundle.complaint.id, 'completion');
    setCompletionRemarks('');
    setNoPhotoAck(false);
    setDraftIndicator(null);
    onQueueChanged();
    onSuccess(toasts.completionSubmitted);
    await loadDetail();
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-10 w-36 rounded-md bg-border-soft animate-pulse" />
        <div className="h-44 rounded-lg bg-surface border border-border-soft animate-pulse" />
        <div className="h-56 rounded-lg bg-surface border border-border-soft animate-pulse" />
      </div>
    );
  }

  if (loadError || !bundle) {
    return (
      <div className="mx-auto max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="md"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToTasks}
        </Button>
        <div className="rounded-lg border border-error/35 bg-surface p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-forest-dark">
            {loadError || 'Task not found.'}
          </p>
        </div>
      </div>
    );
  }

  const {
    assignment,
    complaint,
    village,
    media,
    statusHistory,
    verificationRemarks,
    instructionEntries,
  } = bundle;

  const isAssignedPending = assignment.assignment_status === 'ASSIGNED';
  const isAcceptedActive = assignment.assignment_status === 'ACCEPTED';
  const isCompletedSubmitted =
    assignment.assignment_status === 'COMPLETED_SUBMITTED' ||
    complaint.status === 'Completion Submitted';
  const isDeclined = assignment.assignment_status === 'DECLINED';
  const isCancelled = assignment.assignment_status === 'CANCELLED';

  const hasCoordinates =
    typeof complaint.latitude === 'number' &&
    typeof complaint.longitude === 'number' &&
    Number.isFinite(complaint.latitude) &&
    Number.isFinite(complaint.longitude);

  const workerProfilesMap = {
    [workerId]: {
      id: workerId,
      full_name: workerName,
      mobile_number: null,
      email: null,
      role: 'FIELD_WORKER' as const,
      village_id: null,
      account_status: 'ACTIVE' as const,
      created_at: '',
      updated_at: '',
    },
  };

  const canModifyComplaintWorkflow =
    isAcceptedActive &&
    complaint.status !== 'Completion Submitted' &&
    complaint.status !== 'Resolved' &&
    complaint.status !== 'Rejected' &&
    complaint.status !== 'Duplicate Linked';

  const workerPhotoCount = media.filter(
    (m) => m.uploaded_by === workerId && m.media_type === 'IMAGE'
  ).length;

  return (
    <div className="mx-auto max-w-[1000px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Back + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="md"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToTasks}
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadDetail()}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.workerPortal.dashboard.refresh}
        </Button>
      </div>

      {/* Primary Task Header */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm font-semibold text-forest-dark tabular-nums">
            {complaint.complaint_number}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={getAssignmentStatusText(assignment.assignment_status)}
              tone={getAssignmentStatusTone(assignment.assignment_status)}
            />
            <StatusBadge
              label={complaint.status}
              tone={getComplaintStatusTone(complaint.status)}
            />
            <StatusBadge
              label={complaint.priority}
              tone={getPriorityTone(complaint.priority)}
              showIcon={false}
            />
          </div>
        </div>

        <h2 className="mt-3 font-display text-xl font-bold text-forest-dark sm:text-2xl">
          {complaint.complaint_category}
        </h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
          <span>{village?.village_name ?? '—'}</span>
          {village?.mandal ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{village.mandal}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatShortDate(complaint.submitted_at)}</span>
        </div>

        <div className="mt-4 border-t border-border-soft pt-4">
          <h3 className="text-xs font-medium text-ink-muted">
            {copy.descriptionTitle}
          </h3>
          <p className="mt-1.5 text-sm text-ink leading-relaxed whitespace-pre-line">
            {complaint.description}
          </p>
        </div>
      </section>

      {/* Status notices for closed / rework states */}
      {isCompletedSubmitted ? (
        <div className="flex items-start gap-3 rounded-lg border border-success/40 bg-success/10 p-4 text-sm text-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <div>
            <p className="font-semibold text-forest-dark">{copy.alreadySubmittedTitle}</p>
            <p className="mt-0.5 text-xs text-ink-secondary leading-relaxed">
              {copy.alreadySubmittedBody}
            </p>
          </div>
        </div>
      ) : null}

      {complaint.status === 'Rework Required' ? (
        <div className="flex items-start gap-3 rounded-lg border border-warning/45 bg-warning/10 p-4 text-sm text-ink">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="leading-relaxed">{copy.reworkNotice}</p>
        </div>
      ) : null}

      {isDeclined ? (
        <div className="flex items-start gap-3 rounded-lg border border-error/35 bg-error/10 p-4 text-sm text-ink">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
          <div>
            <p className="font-medium text-error">{copy.declinedNotice}</p>
            {assignment.decline_reason ? (
              <p className="mt-1 text-xs text-ink-secondary">{assignment.decline_reason}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {isCancelled ? (
        <div className="flex items-start gap-3 rounded-lg border border-border-soft bg-surface p-4 text-sm text-ink-secondary">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
          <p>{copy.cancelledNotice}</p>
        </div>
      ) : null}

      {/* Accept or Decline card (when ASSIGNED) */}
      {isAssignedPending ? (
        <section className="rounded-lg border border-warning/45 bg-surface p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {copy.acceptDeclineTitle}
            </h3>
            <p className="mt-1 text-xs text-ink-secondary">{copy.acceptHint}</p>
          </div>

          {!showDeclineForm ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant="primary"
                size="lg"
                disabled={isSaving || !isOnline}
                onClick={() => void handleAccept()}
                className="flex-1 min-h-[48px]"
                leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                {isSaving ? copy.saving : copy.acceptButton}
              </Button>
              <Button
                variant="danger"
                size="lg"
                disabled={isSaving}
                onClick={() => setShowDeclineForm(true)}
                className="flex-1 min-h-[48px]"
                leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
              >
                {copy.declineButton}
              </Button>
            </div>
          ) : (
            <div className="space-y-3 rounded-md border border-border-soft bg-canvas p-4">
              <label
                htmlFor="decline-reason-input"
                className="block text-sm font-medium text-forest-dark"
              >
                {copy.declineReasonLabel}
              </label>
              <textarea
                id="decline-reason-input"
                rows={3}
                value={declineReason}
                onChange={(e) => {
                  setDeclineReason(e.target.value);
                  persistDraft('decline', e.target.value);
                }}
                placeholder={copy.declineReasonPlaceholder}
                className="w-full rounded-md border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
              />
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setShowDeclineForm(false)}
                  disabled={isSaving}
                >
                  {copy.cancel}
                </Button>
                <Button
                  variant="danger"
                  size="lg"
                  disabled={isSaving || !isOnline || !declineReason.trim()}
                  onClick={() => void handleConfirmDecline()}
                >
                  {isSaving ? copy.saving : copy.confirmDecline}
                </Button>
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 text-[11px] text-ink-muted">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.lockedOwnershipNote}</span>
          </p>
        </section>
      ) : null}

      {/* Assignment Instructions & Verification Remarks */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-border-soft bg-surface p-5">
          <h3 className="font-display text-sm font-semibold text-forest-dark">
            {copy.instructionsTitle}
          </h3>
          {instructionEntries.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">{copy.noInstructions}</p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {instructionEntries.map((entry, idx) => (
                <li
                  key={idx}
                  className="rounded-md bg-sage-pale/60 px-3.5 py-2.5 text-sm text-ink leading-relaxed"
                >
                  {entry}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-border-soft bg-surface p-5">
          <h3 className="font-display text-sm font-semibold text-forest-dark">
            {copy.verificationTitle}
          </h3>
          {verificationRemarks.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">{copy.noVerificationRemarks}</p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {verificationRemarks.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-md bg-canvas px-3.5 py-2.5 text-sm text-ink leading-relaxed"
                >
                  <p>{entry.remarks}</p>
                  <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                    {formatDateTime(entry.changed_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Location & OpenStreetMap Navigation */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.locationTitle}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            <span>{complaint.landmark || village?.village_name || '—'}</span>
          </span>
        </div>

        {hasCoordinates ? (
          <>
            <p className="font-mono text-xs text-forest-dark tabular-nums">
              {complaint.latitude!.toFixed(6)}, {complaint.longitude!.toFixed(6)}
            </p>
            <div className="overflow-hidden rounded-md border border-border-soft bg-canvas">
              <iframe
                title="OpenStreetMap task location"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.max(-180, complaint.longitude! - 0.004).toFixed(6)}%2C${Math.max(-90, complaint.latitude! - 0.004).toFixed(6)}%2C${Math.min(180, complaint.longitude! + 0.004).toFixed(6)}%2C${Math.min(90, complaint.latitude! + 0.004).toFixed(6)}&layer=mapnik&marker=${complaint.latitude!.toFixed(6)}%2C${complaint.longitude!.toFixed(6)}`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                className="h-56 w-full border-0"
              />
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <a
                href={buildOsmDirectionsUrl(complaint.latitude!, complaint.longitude!)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border border-forest bg-forest px-4 py-2 text-sm font-medium text-ink-white hover:bg-forest-dark"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>{copy.openNavigation}</span>
              </a>
              <a
                href={buildOsmViewUrl(complaint.latitude!, complaint.longitude!)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border border-border-soft bg-surface px-4 py-2 text-sm font-medium text-forest-dark hover:bg-sage-pale"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>{copy.openMap}</span>
              </a>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border-soft bg-canvas/50 px-5 py-7 text-center">
            <MapPinOff className="h-5 w-5 text-ink-secondary" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-forest-dark">{copy.noGpsTitle}</p>
            <p className="mt-1 text-xs text-ink-secondary">{copy.noGpsBody}</p>
          </div>
        )}
      </section>

      {/* Resident Privacy Notice */}
      <section className="rounded-lg border border-border-soft bg-surface p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-forest-dark">
              {copy.residentTitle}
            </h3>
            <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
              {copy.residentRestrictedNote}
            </p>
          </div>
        </div>
      </section>

      {/* Active Inspection, Repair & Materials Workflow */}
      {canModifyComplaintWorkflow ? (
        <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-3">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark">
              <Wrench className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{copy.workflowTitle}</span>
            </h3>
            {draftIndicator ? (
              <span className="text-[11px] font-medium text-info">{draftIndicator}</span>
            ) : null}
          </div>

          {/* Primary stage action buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {complaint.status === 'Accepted' ||
            complaint.status === 'Assigned' ||
            complaint.status === 'Rework Required' ? (
              <Button
                variant="primary"
                size="lg"
                disabled={isSaving}
                onClick={() =>
                  void handleStatusTransition(
                    'Inspection Started',
                    inspectionRemarks || 'Site inspection started.',
                    'inspection'
                  )
                }
                className="min-h-[48px]"
              >
                {copy.startInspection}
              </Button>
            ) : null}

            {complaint.status === 'Inspection Started' ||
            complaint.status === 'Waiting for Materials' ||
            complaint.status === 'Rework Required' ? (
              <Button
                variant="primary"
                size="lg"
                disabled={isSaving}
                onClick={() =>
                  void handleStatusTransition(
                    'Repair In Progress',
                    repairRemarks || 'Repair work started on site.',
                    'repair'
                  )
                }
                className="min-h-[48px]"
              >
                {copy.startRepair}
              </Button>
            ) : null}

            {complaint.status === 'Inspection Started' ||
            complaint.status === 'Repair In Progress' ||
            complaint.status === 'Rework Required' ? (
              <Button
                variant="outline"
                size="lg"
                disabled={isSaving}
                onClick={() => setShowMaterialsForm((prev) => !prev)}
                className="min-h-[48px]"
              >
                {copy.markWaitingMaterials}
              </Button>
            ) : null}
          </div>

          {/* Waiting for materials form */}
          {showMaterialsForm ? (
            <div className="space-y-3 rounded-md border border-warning/40 bg-warning/10 p-4">
              <label
                htmlFor="materials-reason-input"
                className="block text-sm font-medium text-forest-dark"
              >
                {copy.materialsReasonLabel}
              </label>
              <textarea
                id="materials-reason-input"
                rows={3}
                value={materialsReason}
                onChange={(e) => {
                  setMaterialsReason(e.target.value);
                  persistDraft('materials', e.target.value);
                }}
                placeholder={copy.materialsReasonPlaceholder}
                className="w-full rounded-md border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
              />
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setShowMaterialsForm(false)}
                >
                  {copy.cancel}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={isSaving || !materialsReason.trim()}
                  onClick={() =>
                    void handleStatusTransition(
                      'Waiting for Materials',
                      materialsReason,
                      'materials'
                    )
                  }
                >
                  {isSaving ? copy.saving : copy.confirmWaitingMaterials}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Inspection / Progress Remarks Input */}
          {complaint.status === 'Inspection Started' ||
          complaint.status === 'Accepted' ? (
            <div className="space-y-2.5">
              <label
                htmlFor="inspection-remarks-input"
                className="block text-sm font-medium text-forest-dark"
              >
                {copy.inspectionRemarksLabel}
              </label>
              <textarea
                id="inspection-remarks-input"
                rows={3}
                value={inspectionRemarks}
                onChange={(e) => {
                  setInspectionRemarks(e.target.value);
                  persistDraft('inspection', e.target.value);
                }}
                placeholder={copy.inspectionRemarksPlaceholder}
                className="w-full rounded-md border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
              />
              <Button
                variant="outline"
                size="lg"
                disabled={isSaving || !inspectionRemarks.trim()}
                onClick={() =>
                  void handleSaveRemarkOnly(inspectionRemarks, 'inspection')
                }
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                {copy.saveInspectionRemark}
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label
                htmlFor="repair-remarks-input"
                className="block text-sm font-medium text-forest-dark"
              >
                {copy.repairRemarksLabel}
              </label>
              <textarea
                id="repair-remarks-input"
                rows={3}
                value={repairRemarks}
                onChange={(e) => {
                  setRepairRemarks(e.target.value);
                  persistDraft('repair', e.target.value);
                }}
                placeholder={copy.repairRemarksPlaceholder}
                className="w-full rounded-md border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
              />
              <Button
                variant="outline"
                size="lg"
                disabled={isSaving || !repairRemarks.trim()}
                onClick={() =>
                  void handleSaveRemarkOnly(repairRemarks, 'repair')
                }
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                {copy.saveProgressRemark}
              </Button>
            </div>
          )}
        </section>
      ) : null}

      {/* Evidence Upload & Queue */}
      {canModifyComplaintWorkflow ? (
        <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {copy.uploadEvidenceTitle}
            </h3>
            <p className="mt-1 text-xs text-ink-secondary">{copy.maxFileSizeNote}</p>
          </div>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void handleSelectedFile(file);
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*,video/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void handleSelectedFile(file);
            }}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              variant="primary"
              size="lg"
              disabled={isUploading}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[48px]"
              leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.capturePhoto}
            </Button>
            <Button
              variant="outline"
              size="lg"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px]"
              leftIcon={<ImagePlus className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.chooseFile}
            </Button>
          </div>

          {/* Optional direct URL link for already-hosted evidence */}
          <div>
            <button
              type="button"
              onClick={() => setShowUrlForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-info hover:underline cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.addEvidenceUrlToggle}</span>
            </button>
            {showUrlForm ? (
              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <select
                  value={evidenceUrlType}
                  onChange={(e) => setEvidenceUrlType(e.target.value as MediaType)}
                  className="min-h-[44px] rounded-md border border-border-soft bg-surface px-3 text-sm text-ink"
                >
                  <option value="IMAGE">Image</option>
                  <option value="AUDIO">Audio</option>
                  <option value="VIDEO">Video</option>
                  <option value="DOCUMENT">Document</option>
                </select>
                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder={copy.evidenceUrlPlaceholder}
                  className="min-h-[44px] flex-1 rounded-md border border-border-soft bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
                />
                <Button
                  variant="outline"
                  size="lg"
                  disabled={isUploading || !evidenceUrl.trim()}
                  onClick={() => void handleAddEvidenceUrl()}
                >
                  {copy.addEvidenceUrlButton}
                </Button>
              </div>
            ) : null}
          </div>

          <p className="text-[11px] text-ink-muted leading-relaxed">{copy.storageNote}</p>

          {/* Local offline evidence queue */}
          {queuedEvidence.length > 0 ? (
            <div className="space-y-2 border-t border-border-soft pt-4">
              <h4 className="text-xs font-semibold text-forest-dark">
                {copy.queuedEvidenceTitle}
              </h4>
              <ul className="space-y-2">
                {queuedEvidence.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-soft bg-canvas p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink truncate">{item.fileName}</p>
                      <p className="text-ink-muted tabular-nums">
                        {item.mediaType} · {formatFileSize(item.size)} ·{' '}
                        <span
                          className={
                            item.status === 'synced'
                              ? 'text-success font-medium'
                              : item.status === 'failed'
                                ? 'text-error font-medium'
                                : 'text-info font-medium'
                          }
                        >
                          {item.status === 'synced'
                            ? syncCopy.synced
                            : item.status === 'failed'
                              ? syncCopy.syncFailed
                              : syncCopy.pendingSync}
                        </span>
                      </p>
                      {item.errorMessage ? (
                        <p className="mt-1 text-[11px] text-error">{item.errorMessage}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.status !== 'synced' && isOnline ? (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => void uploadQueuedItem(item, complaint.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-border-soft bg-surface px-2.5 text-xs font-medium text-forest hover:bg-sage-pale cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{syncCopy.retryItem}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleRemoveQueuedItem(item.id)}
                        aria-label={syncCopy.removeItem}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-error/10 hover:text-error cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Existing Uploaded Complaint Media */}
      <ComplaintEvidenceSection
        media={media}
        profilesById={workerProfilesMap}
        t={t}
      />

      {/* Completion Submission Card (Strictly COMPLETION_SUBMITTED — NEVER Resolved) */}
      {canModifyComplaintWorkflow &&
      (complaint.status === 'Repair In Progress' ||
        complaint.status === 'Inspection Started' ||
        complaint.status === 'Waiting for Materials' ||
        complaint.status === 'Rework Required') ? (
        <section className="rounded-lg border border-success/40 bg-surface p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.completionTitle}
          </h3>

          <div className="space-y-2">
            <label
              htmlFor="completion-remarks-input"
              className="block text-sm font-medium text-forest-dark"
            >
              {copy.completionRemarksLabel}
            </label>
            <textarea
              id="completion-remarks-input"
              rows={4}
              value={completionRemarks}
              onChange={(e) => {
                setCompletionRemarks(e.target.value);
                persistDraft('completion', e.target.value);
              }}
              placeholder={copy.completionRemarksPlaceholder}
              className="w-full rounded-md border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
            />
          </div>

          {workerPhotoCount === 0 ? (
            <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-md border border-border-soft bg-canvas p-3 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={noPhotoAck}
                onChange={(e) => setNoPhotoAck(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-forest"
              />
              <span>{copy.noPhotoAck}</span>
            </label>
          ) : null}

          <Button
            variant="primary"
            size="lg"
            disabled={isSaving || !completionRemarks.trim()}
            onClick={() => void handleSubmitCompletion()}
            className="w-full min-h-[48px]"
            leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          >
            {isSaving ? copy.saving : copy.submitCompletion}
          </Button>

          <p className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
            <span>{copy.resolutionPolicyNote}</span>
          </p>
        </section>
      ) : null}

      {/* Timeline & Remarks History */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-border-soft pb-3">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark">
            <Clock className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>{copy.historyTitle}</span>
          </h3>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {statusHistory.length}
          </span>
        </div>

        {statusHistory.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">{copy.noHistory}</p>
        ) : (
          <ol className="divide-y divide-border-soft">
            {statusHistory.map((item) => (
              <li key={item.id} className="py-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-forest-dark">
                    {item.previous_status
                      ? `${item.previous_status} → ${item.new_status}`
                      : item.new_status}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {formatDateTime(item.changed_at)}
                  </span>
                </div>
                {item.remarks ? (
                  <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                    {item.remarks}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
