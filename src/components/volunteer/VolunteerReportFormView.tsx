import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  LocateFixed,
  Mic,
  Save,
  Send,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  createDraftId,
  formatBytes,
  generateUuidV4,
  MAX_VOLUNTEER_MEDIA_BYTES,
  volunteerOfflineQueue,
  type VolunteerComplaintDraft,
  type VolunteerQueuedMedia,
} from '../../services/volunteerOfflineQueue';
import {
  isValidOptionalMobile,
  VOLUNTEER_CATEGORY_VALUES,
  volunteerPortalService,
  type VolunteerCategoryKey,
} from '../../services/volunteerPortalService';
import type { Language } from '../../types/app';
import type { VillageRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { buildOsmViewUrl } from '../worker/workerHelpers';

export interface VolunteerReportFormViewProps {
  volunteerId: string;
  assignedVillage: VillageRow | null;
  allVillages: VillageRow[];
  initialDraft: VolunteerComplaintDraft | null;
  language: Language;
  isOnline: boolean;
  onDraftsChanged: () => void;
  onSubmissionConfirmed: (complaintId: string) => void;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
  t: TranslationDictionary;
}

const CATEGORY_KEYS: VolunteerCategoryKey[] = [
  'NO_WATER_SUPPLY',
  'IRREGULAR_WATER_SUPPLY',
  'PIPELINE_LEAKAGE',
  'CONTAMINATED_WATER',
  'DAMAGED_PUBLIC_TAP',
  'BOREWELL_PROBLEM',
  'OTHER',
];

interface PreviewMediaItem extends VolunteerQueuedMedia {
  previewUrl: string;
}

export function VolunteerReportFormView({
  volunteerId,
  assignedVillage,
  allVillages,
  initialDraft,
  language,
  isOnline,
  onDraftsChanged,
  onSubmissionConfirmed,
  onSuccessToast,
  onErrorToast,
  t,
}: VolunteerReportFormViewProps) {
  const copy = t.volunteerPortal.reportForm;
  const catLabels = t.volunteerPortal.categories;
  const syncCopy = t.volunteerPortal.sync;

  // Draft & idempotency IDs
  const [draftId, setDraftId] = useState<string>(
    () => initialDraft?.id ?? createDraftId()
  );
  const [clientComplaintId, setClientComplaintId] = useState<string>(
    () => initialDraft?.clientComplaintId ?? generateUuidV4()
  );
  const [complaintRowCreated, setComplaintRowCreated] = useState<boolean>(
    () => initialDraft?.complaintRowCreated ?? false
  );
  const [assistanceLinkCreated, setAssistanceLinkCreated] = useState<boolean>(
    () => initialDraft?.assistanceLinkCreated ?? false
  );

  // Form fields
  const [residentName, setResidentName] = useState(
    initialDraft?.residentName ?? ''
  );
  const [residentMobile, setResidentMobile] = useState(
    initialDraft?.residentMobile ?? ''
  );
  const [villageId, setVillageId] = useState(
    initialDraft?.villageId || assignedVillage?.id || allVillages[0]?.id || ''
  );
  const [wardHabitation, setWardHabitation] = useState(
    initialDraft?.wardHabitation ?? ''
  );
  const [landmark, setLandmark] = useState(initialDraft?.landmark ?? '');
  const [category, setCategory] = useState(initialDraft?.category ?? '');
  const [description, setDescription] = useState(
    initialDraft?.description ?? ''
  );

  // Location state
  const [locationMode, setLocationMode] = useState<'gps' | 'manual' | 'none'>(
    initialDraft?.locationMode ?? 'none'
  );
  const [latitude, setLatitude] = useState<string>(
    initialDraft?.latitude != null ? String(initialDraft.latitude) : ''
  );
  const [longitude, setLongitude] = useState<string>(
    initialDraft?.longitude != null ? String(initialDraft.longitude) : ''
  );
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Consent state (NEVER auto-checked!)
  const [consentConfirmed, setConsentConfirmed] = useState(
    Boolean(initialDraft?.consentConfirmed && initialDraft?.consentConfirmedAt)
  );
  const [consentConfirmedAt, setConsentConfirmedAt] = useState<string | null>(
    initialDraft?.consentConfirmedAt ?? null
  );

  // Evidence state with managed object URLs
  const [mediaList, setMediaList] = useState<PreviewMediaItem[]>(() =>
    (initialDraft?.mediaItems ?? []).map((item) => ({
      ...item,
      previewUrl: URL.createObjectURL(item.blob),
    }))
  );
  const mediaListRef = useRef<PreviewMediaItem[]>(mediaList);
  mediaListRef.current = mediaList;

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Text-to-speech state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsWarning, setTtsWarning] = useState<string | null>(null);

  // Submission state + duplicate-submit lock
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const [confirmedResult, setConfirmedResult] = useState<{
    complaintId: string;
    complaintNumber: string;
    partialMediaCount: number;
  } | null>(null);
  const [offlineSavedBanner, setOfflineSavedBanner] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URLs, recorder stream, and speech synthesis on unmount
  useEffect(() => {
    return () => {
      for (const m of mediaListRef.current) {
        URL.revokeObjectURL(m.previewUrl);
      }
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectedVillageName = useMemo(() => {
    if (assignedVillage) {
      return `${assignedVillage.village_name}, ${assignedVillage.mandal}`;
    }
    const found = allVillages.find((v) => v.id === villageId);
    return found ? `${found.village_name}, ${found.mandal}` : '';
  }, [assignedVillage, allVillages, villageId]);

  const parsedLat = latitude.trim() ? Number(latitude) : null;
  const parsedLng = longitude.trim() ? Number(longitude) : null;
  const hasValidCoords =
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const getLocalizedCategoryName = (catValue: string): string => {
    const match = CATEGORY_KEYS.find(
      (k) => VOLUNTEER_CATEGORY_VALUES[k] === catValue
    );
    return match ? catLabels[match] : catValue;
  };

  const buildDraftObject = (
    status: VolunteerComplaintDraft['status'],
    overrides?: Partial<VolunteerComplaintDraft>
  ): VolunteerComplaintDraft => {
    const now = new Date().toISOString();
    return {
      id: draftId,
      clientComplaintId,
      volunteerId,
      villageId: assignedVillage?.id || villageId,
      residentName: residentName.trim(),
      residentMobile: residentMobile.trim(),
      wardHabitation: wardHabitation.trim(),
      landmark: landmark.trim(),
      category,
      description: description.trim(),
      latitude: hasValidCoords ? parsedLat : null,
      longitude: hasValidCoords ? parsedLng : null,
      locationMode,
      consentConfirmed,
      consentConfirmedAt,
      mediaItems: mediaList.map(({ previewUrl: _unused, ...rest }) => rest),
      status,
      complaintRowCreated,
      assistanceLinkCreated,
      serverComplaintId: null,
      serverComplaintNumber: null,
      errorMessage: null,
      createdAt: initialDraft?.createdAt ?? now,
      updatedAt: now,
      syncedAt: null,
      ...overrides,
    };
  };

  const handleCaptureGps = () => {
    setGpsError(null);
    setGpsStatus(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError(copy.location.gpsUnavailable);
      setLocationMode('manual');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocationMode('gps');
        setGpsStatus(copy.location.gpsCaptured);
      },
      (err) => {
        setIsLocating(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? copy.location.gpsDenied
            : copy.location.gpsUnavailable
        );
        setLocationMode('manual');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleAddFiles = (
    files: FileList | null,
    expectedType: 'IMAGE' | 'AUDIO'
  ) => {
    if (!files || files.length === 0) return;
    const added: PreviewMediaItem[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (file.size > MAX_VOLUNTEER_MEDIA_BYTES) {
        onErrorToast(t.volunteerPortal.toasts.fileTooLarge);
        continue;
      }
      added.push({
        id: generateUuidV4(),
        mediaType: expectedType,
        fileName:
          file.name || (expectedType === 'IMAGE' ? 'photo.jpg' : 'voice.webm'),
        mimeType:
          file.type ||
          (expectedType === 'IMAGE' ? 'image/jpeg' : 'audio/webm'),
        size: file.size,
        blob: file,
        uploaded: false,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (added.length > 0) {
      setMediaList((prev) => [...prev, ...added]);
    }
  };

  const handleRemoveMedia = (id: string) => {
    setMediaList((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleStartRecording = async () => {
    setMicError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError(copy.media.micUnavailable);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > 0 && blob.size <= MAX_VOLUNTEER_MEDIA_BYTES) {
          const item: PreviewMediaItem = {
            id: generateUuidV4(),
            mediaType: 'AUDIO',
            fileName: `voice_note_${Date.now()}.webm`,
            mimeType,
            size: blob.size,
            blob,
            uploaded: false,
            previewUrl: URL.createObjectURL(blob),
          };
          setMediaList((prev) => [...prev, item]);
        } else if (blob.size > MAX_VOLUNTEER_MEDIA_BYTES) {
          onErrorToast(t.volunteerPortal.toasts.fileTooLarge);
        }
        if (streamRef.current) {
          for (const track of streamRef.current.getTracks()) {
            track.stop();
          }
          streamRef.current = null;
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMicError(copy.media.micUnavailable);
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleToggleReadAloud = () => {
    setTtsWarning(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsWarning(copy.readAloud.unsupported);
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const parts = [
      copy.readAloud.scriptIntro,
      residentName.trim()
        ? `${copy.fields.residentName}: ${residentName.trim()}.`
        : '',
      selectedVillageName
        ? `${copy.fields.village}: ${selectedVillageName}.`
        : '',
      wardHabitation.trim()
        ? `${copy.fields.wardHabitation}: ${wardHabitation.trim()}.`
        : '',
      category
        ? `${copy.fields.category}: ${getLocalizedCategoryName(category)}.`
        : '',
      description.trim()
        ? `${copy.fields.description}: ${description.trim()}.`
        : '',
      copy.readAloud.scriptProcess,
    ].filter(Boolean);

    const utterance = new SpeechSynthesisUtterance(parts.join(' '));
    utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
    utterance.rate = 0.92;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setTtsWarning(copy.readAloud.unsupported);
    };

    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleConsent = (checked: boolean) => {
    setConsentConfirmed(checked);
    setConsentConfirmedAt(checked ? new Date().toISOString() : null);
    setFormError(null);
  };

  const handleSaveDraft = async () => {
    setFormError(null);
    if (residentMobile.trim() && !isValidOptionalMobile(residentMobile)) {
      setFormError(copy.validation.mobileInvalid);
      onErrorToast(t.volunteerPortal.toasts.invalidMobile);
      return;
    }
    setIsSavingDraft(true);
    const draft = buildDraftObject('draft');
    await volunteerOfflineQueue.saveDraft(draft);
    setIsSavingDraft(false);
    setOfflineSavedBanner(true);
    onDraftsChanged();
    onSuccessToast(t.volunteerPortal.toasts.draftSaved);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setOfflineSavedBanner(false);

    if (submitLockRef.current || confirmedResult) {
      setFormError(copy.validation.duplicateBlocked);
      return;
    }

    if (!residentName.trim()) {
      setFormError(copy.validation.nameRequired);
      return;
    }
    if (residentMobile.trim() && !isValidOptionalMobile(residentMobile)) {
      setFormError(copy.validation.mobileInvalid);
      return;
    }
    const targetVillageId = assignedVillage?.id || villageId;
    if (!targetVillageId) {
      setFormError(copy.validation.villageRequired);
      return;
    }
    if (!category) {
      setFormError(copy.validation.categoryRequired);
      return;
    }
    if (!consentConfirmed || !consentConfirmedAt) {
      setFormError(copy.validation.consentRequired);
      return;
    }

    // Offline path: save safely in IndexedDB without inventing a complaint number!
    if (!isOnline) {
      const pendingDraft = buildDraftObject('pending_sync');
      await volunteerOfflineQueue.saveDraft(pendingDraft);
      setOfflineSavedBanner(true);
      onDraftsChanged();
      onSuccessToast(t.volunteerPortal.toasts.queuedForSync);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    // Save in-flight local copy first so network drops never lose user input
    const syncingDraft = buildDraftObject('syncing');
    await volunteerOfflineQueue.saveDraft(syncingDraft);

    const res = await volunteerPortalService.submitAssistedComplaint({
      clientComplaintId,
      complaintRowCreated,
      assistanceLinkCreated,
      volunteerId,
      villageId: targetVillageId,
      residentName,
      residentMobile,
      wardHabitation,
      landmark,
      category,
      description,
      latitude: hasValidCoords ? parsedLat : null,
      longitude: hasValidCoords ? parsedLng : null,
      consentConfirmed,
      consentConfirmedAt,
      mediaItems: mediaList.map(({ previewUrl: _unused, ...rest }) => rest),
    });

    setIsSubmitting(false);
    submitLockRef.current = false;

    if (res.complaintRowCreated) setComplaintRowCreated(true);
    if (res.assistanceLinkCreated) setAssistanceLinkCreated(true);

    if (res.error || !res.data) {
      const failedDraft = buildDraftObject('failed', {
        complaintRowCreated: res.complaintRowCreated ?? complaintRowCreated,
        assistanceLinkCreated:
          res.assistanceLinkCreated ?? assistanceLinkCreated,
        errorMessage: res.error || 'Submission failed.',
      });
      await volunteerOfflineQueue.saveDraft(failedDraft);
      setFormError(res.error || 'Submission failed.');
      onDraftsChanged();
      onErrorToast(t.volunteerPortal.toasts.syncFailed);
      return;
    }

    // Only remove draft once server confirms complaint + assistance link
    const failedMediaCount = res.data.failedMediaItems.length;
    await volunteerOfflineQueue.deleteDraft(volunteerId, draftId);
    onDraftsChanged();

    setConfirmedResult({
      complaintId: res.data.complaint.id,
      complaintNumber: res.data.complaint.complaint_number,
      partialMediaCount: failedMediaCount,
    });
    onSuccessToast(t.volunteerPortal.toasts.submittedConfirmed);
  };

  const handleResetForAnother = () => {
    for (const m of mediaList) {
      URL.revokeObjectURL(m.previewUrl);
    }
    setDraftId(createDraftId());
    setClientComplaintId(generateUuidV4());
    setComplaintRowCreated(false);
    setAssistanceLinkCreated(false);
    setResidentName('');
    setResidentMobile('');
    setWardHabitation('');
    setLandmark('');
    setCategory('');
    setDescription('');
    setLatitude('');
    setLongitude('');
    setLocationMode('none');
    setGpsStatus(null);
    setGpsError(null);
    setConsentConfirmed(false);
    setConsentConfirmedAt(null);
    setMediaList([]);
    setFormError(null);
    setOfflineSavedBanner(false);
    setConfirmedResult(null);
  };

  // Server-confirmed success state (ONLY rendered after Supabase confirms!)
  if (confirmedResult) {
    return (
      <div className="mx-auto max-w-[700px] px-4 py-8 sm:px-6 lg:py-12">
        <section className="rounded-lg border border-success/40 bg-surface p-6 sm:p-8 text-center space-y-5">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-md bg-success/12 text-success">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </span>

          <div>
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.success.title}
            </h2>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              {copy.success.body}
            </p>
          </div>

          <div className="rounded-md border border-border-soft bg-canvas px-5 py-4">
            <p className="text-xs font-medium text-ink-muted">
              {copy.success.complaintNumberLabel}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-forest-dark tabular-nums">
              {confirmedResult.complaintNumber}
            </p>
            <p className="mt-1 text-xs text-success">
              {copy.success.serverConfirmedNote}
            </p>
          </div>

          {confirmedResult.partialMediaCount > 0 ? (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3.5 text-left text-xs text-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>
                {copy.success.partialMediaWarning} ({confirmedResult.partialMediaCount})
              </span>
            </div>
          ) : null}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              variant="primary"
              size="lg"
              className="min-h-[48px]"
              onClick={() => onSubmissionConfirmed(confirmedResult.complaintId)}
            >
              {copy.actions.viewSubmitted}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="min-h-[48px]"
              onClick={handleResetForAnother}
            >
              {copy.actions.registerAnother}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mx-auto max-w-[820px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7"
      noValidate
    >
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      {initialDraft ? (
        <div className="rounded-md border border-info/35 bg-info/10 p-3.5 text-xs text-ink">
          {copy.editingDraftBanner}
        </div>
      ) : null}

      {!isOnline ? (
        <div className="flex items-start gap-2.5 rounded-md border border-warning/45 bg-warning/12 p-3.5 text-xs text-ink">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>{t.volunteerPortal.dashboard.offlineBannerBody}</span>
        </div>
      ) : null}

      {offlineSavedBanner ? (
        <div className="rounded-md border border-warning/45 bg-warning/10 p-4 space-y-1">
          <p className="text-sm font-semibold text-forest-dark">
            {copy.offlineSaved.title}
          </p>
          <p className="text-xs text-ink-secondary leading-relaxed">
            {copy.offlineSaved.body}
          </p>
        </div>
      ) : null}

      {/* Section 1: Resident Details */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          1. {copy.sections.resident}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="vol-resident-name"
              className="block text-sm font-medium text-ink"
            >
              {copy.fields.residentName} *
            </label>
            <input
              id="vol-resident-name"
              type="text"
              required
              value={residentName}
              onChange={(e) => setResidentName(e.target.value)}
              placeholder={copy.fields.residentNamePlaceholder}
              className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="vol-resident-mobile"
              className="block text-sm font-medium text-ink"
            >
              {copy.fields.residentMobile}{' '}
              <span className="text-xs font-normal text-ink-muted">
                ({copy.fields.optionalTag})
              </span>
            </label>
            <input
              id="vol-resident-mobile"
              type="tel"
              inputMode="numeric"
              value={residentMobile}
              onChange={(e) => setResidentMobile(e.target.value)}
              placeholder={copy.fields.residentMobilePlaceholder}
              className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Location Details */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          2. {copy.sections.location}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="vol-village"
              className="block text-sm font-medium text-ink"
            >
              {copy.fields.village} *
            </label>
            {assignedVillage ? (
              <input
                id="vol-village"
                type="text"
                readOnly
                value={`${assignedVillage.village_name}, ${assignedVillage.mandal}`}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-sage-pale/45 px-3.5 text-sm font-medium text-forest-dark"
              />
            ) : (
              <select
                id="vol-village"
                value={villageId}
                onChange={(e) => setVillageId(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:bg-surface focus:outline-none"
              >
                {allVillages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.village_name}, {v.mandal}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="vol-ward"
              className="block text-sm font-medium text-ink"
            >
              {copy.fields.wardHabitation}{' '}
              <span className="text-xs font-normal text-ink-muted">
                ({copy.fields.optionalTag})
              </span>
            </label>
            <input
              id="vol-ward"
              type="text"
              value={wardHabitation}
              onChange={(e) => setWardHabitation(e.target.value)}
              placeholder={copy.fields.wardHabitationPlaceholder}
              className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="vol-landmark"
            className="block text-sm font-medium text-ink"
          >
            {copy.fields.landmark}{' '}
            <span className="text-xs font-normal text-ink-muted">
              ({copy.fields.optionalTag})
            </span>
          </label>
          <input
            id="vol-landmark"
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder={copy.fields.landmarkPlaceholder}
            className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            disabled={isLocating}
            onClick={handleCaptureGps}
            leftIcon={<LocateFixed className="h-4 w-4 text-forest" aria-hidden="true" />}
          >
            {isLocating ? copy.location.capturing : copy.location.useGps}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => setLocationMode('manual')}
          >
            {copy.location.manualMode}
          </Button>
          {hasValidCoords ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setLatitude('');
                setLongitude('');
                setGpsStatus(null);
                setLocationMode('none');
              }}
            >
              {copy.location.clearGps}
            </Button>
          ) : null}
        </div>

        {gpsStatus ? (
          <p className="text-xs font-medium text-success">
            {gpsStatus}:{' '}
            <span className="font-mono tabular-nums">
              {parsedLat?.toFixed(6)}, {parsedLng?.toFixed(6)}
            </span>
            {hasValidCoords ? (
              <a
                href={buildOsmViewUrl(parsedLat!, parsedLng!)}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 inline-flex items-center gap-1 text-info hover:underline"
              >
                <span>{copy.location.openMap}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : null}
          </p>
        ) : null}

        {gpsError ? (
          <p className="text-xs text-warning">{gpsError}</p>
        ) : null}

        {locationMode === 'manual' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-md border border-border-soft bg-canvas p-3.5">
            <div>
              <label
                htmlFor="vol-lat"
                className="block text-xs font-medium text-ink-muted"
              >
                {copy.location.latitudeLabel} ({copy.fields.optionalTag})
              </label>
              <input
                id="vol-lat"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="16.432100"
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-soft bg-surface px-3 font-mono text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="vol-lng"
                className="block text-xs font-medium text-ink-muted"
              >
                {copy.location.longitudeLabel} ({copy.fields.optionalTag})
              </label>
              <input
                id="vol-lng"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="80.512300"
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-soft bg-surface px-3 font-mono text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Section 3: Water Issue Category & Optional Description */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          3. {copy.sections.issue}
        </h3>

        <div>
          <p className="text-sm font-medium text-ink mb-2">
            {copy.fields.category} *
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CATEGORY_KEYS.map((key) => {
              const dbValue = VOLUNTEER_CATEGORY_VALUES[key];
              const isSelected = category === dbValue;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(dbValue)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[48px] items-center justify-between rounded-md border px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-forest bg-forest text-ink-white'
                      : 'border-border-soft bg-canvas text-ink hover:bg-sage-pale hover:border-sage'
                  }`}
                >
                  <span>{catLabels[key]}</span>
                  {isSelected ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-water" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="vol-description"
            className="block text-sm font-medium text-ink"
          >
            {copy.fields.description}{' '}
            <span className="text-xs font-normal text-ink-muted">
              ({copy.fields.optionalTag})
            </span>
          </label>
          <textarea
            id="vol-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={copy.fields.descriptionPlaceholder}
            className="mt-1.5 w-full rounded-md border border-border-soft bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
          />
          <p className="mt-1 text-xs text-ink-muted">
            {copy.fields.descriptionOptionalNote}
          </p>
        </div>
      </section>

      {/* Section 4: Photo & Voice Evidence */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          4. {copy.sections.evidence}
        </h3>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            handleAddFiles(e.target.files, 'IMAGE');
            e.target.value = '';
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleAddFiles(e.target.files, 'IMAGE');
            e.target.value = '';
          }}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            handleAddFiles(e.target.files, 'AUDIO');
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => cameraInputRef.current?.click()}
            leftIcon={<Camera className="h-4 w-4 text-forest" aria-hidden="true" />}
          >
            {copy.media.takePhoto}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => galleryInputRef.current?.click()}
            leftIcon={<ImagePlus className="h-4 w-4 text-forest" aria-hidden="true" />}
          >
            {copy.media.choosePhoto}
          </Button>
          {isRecording ? (
            <Button
              variant="danger"
              size="lg"
              onClick={handleStopRecording}
              leftIcon={<Square className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.media.stopRecording} ({recordSeconds}s)
            </Button>
          ) : (
            <Button
              variant="outline"
              size="lg"
              onClick={() => void handleStartRecording()}
              leftIcon={<Mic className="h-4 w-4 text-info" aria-hidden="true" />}
            >
              {copy.media.recordVoice}
            </Button>
          )}
          <Button
            variant="ghost"
            size="lg"
            onClick={() => audioInputRef.current?.click()}
            leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.media.uploadAudioFile}
          </Button>
        </div>

        {micError ? <p className="text-xs text-warning">{micError}</p> : null}

        <p className="text-xs text-ink-muted">
          {copy.media.maxSizeNote} {copy.media.storageNote}
        </p>

        {mediaList.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mediaList.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-md border border-border-soft bg-canvas"
              >
                {item.mediaType === 'IMAGE' ? (
                  <img
                    src={item.previewUrl}
                    alt={item.fileName}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="p-3.5 space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest-dark">
                      <Mic className="h-4 w-4 text-info" aria-hidden="true" />
                      <span>{copy.media.audioLabel}</span>
                    </span>
                    <audio controls src={item.previewUrl} className="w-full" />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border-soft bg-surface px-3 py-2 text-xs">
                  <span className="truncate text-ink-secondary">
                    {item.fileName} · {formatBytes(item.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveMedia(item.id)}
                    className="inline-flex min-h-[32px] items-center gap-1 text-error hover:underline cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.media.remove}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Section 5: Read Aloud Summary */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          5. {copy.sections.readAloud}
        </h3>
        <p className="text-xs text-ink-secondary leading-relaxed">
          {copy.readAloud.description}
        </p>

        <div className="rounded-md border border-border-soft bg-canvas p-3.5 text-xs text-ink leading-relaxed space-y-1">
          <p>{copy.readAloud.scriptIntro}</p>
          <p>
            <strong>{copy.fields.residentName}:</strong>{' '}
            {residentName.trim() || '—'} ·{' '}
            <strong>{copy.fields.category}:</strong>{' '}
            {category ? getLocalizedCategoryName(category) : '—'}
          </p>
          <p>{copy.readAloud.scriptProcess}</p>
        </div>

        <Button
          variant="secondary"
          size="lg"
          onClick={handleToggleReadAloud}
          leftIcon={
            isSpeaking ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )
          }
        >
          {isSpeaking ? copy.readAloud.stopButton : copy.readAloud.playButton}
        </Button>

        {ttsWarning ? (
          <p className="text-xs text-warning">{ttsWarning}</p>
        ) : null}
      </section>

      {/* Section 6: Mandatory Resident Consent */}
      <section className="rounded-lg border border-forest/35 bg-sage-pale/35 p-5 space-y-3">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          6. {copy.sections.consent}
        </h3>
        <p className="text-sm font-medium text-forest-dark">
          {copy.consent.title}
        </p>
        <p className="text-xs text-ink-secondary leading-relaxed">
          {copy.consent.statement}
        </p>

        <label className="flex min-h-[48px] items-start gap-3 rounded-md border border-border-soft bg-surface p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={consentConfirmed}
            onChange={(e) => handleToggleConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-forest cursor-pointer"
          />
          <span className="text-sm font-medium text-ink leading-snug">
            {copy.consent.checkboxLabel}
          </span>
        </label>

        {consentConfirmed && consentConfirmedAt ? (
          <p className="text-xs font-medium text-success tabular-nums">
            {copy.consent.confirmedAtLabel}: {formatDateTime(consentConfirmedAt)}
          </p>
        ) : null}

        <p className="text-[11px] text-ink-muted leading-relaxed">
          {copy.consent.schemaNote}
        </p>
      </section>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-error/40 bg-error/10 p-4 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end pt-2">
        <Button
          variant="outline"
          size="lg"
          disabled={isSavingDraft || isSubmitting}
          onClick={() => void handleSaveDraft()}
          className="min-h-[48px]"
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {isSavingDraft ? copy.actions.savingDraft : copy.actions.saveDraft}
        </Button>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting || !consentConfirmed}
          className="min-h-[48px]"
          leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
        >
          {isSubmitting
            ? copy.actions.submitting
            : isOnline
              ? copy.actions.submit
              : syncCopy.pendingSync}
        </Button>
      </div>
    </form>
  );
}
