import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Droplet,
  Droplets,
  ExternalLink,
  Gauge,
  HelpCircle,
  ImagePlus,
  LocateFixed,
  Mic,
  Send,
  Square,
  Trash2,
  Upload,
  Waves,
  Wrench,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  citizenOfflineQueue,
  makeCitizenId,
  MAX_CITIZEN_MEDIA_BYTES,
  type CitizenQueuedMedia,
} from '../../services/citizenOfflineQueue';
import {
  buildCitizenLandmark,
  citizenPortalService,
} from '../../services/citizenPortalService';
import type { VillageRow } from '../../types/database';
import { formatShortDate } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import {
  buildOsmEmbedUrl,
  buildOsmViewUrl,
  CITIZEN_CATEGORY_KEYS,
  CITIZEN_CATEGORY_VALUES,
  type CitizenCategoryKey,
} from './citizenHelpers';

export interface CitizenReportWizardViewProps {
  citizenId: string;
  defaultVillage: VillageRow | null;
  allVillages: VillageRow[];
  isOnline: boolean;
  onDraftsChanged: () => void;
  onViewComplaint: (complaintId: string) => void;
  onGoHome: () => void;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
  t: TranslationDictionary;
}

interface PreviewMedia extends CitizenQueuedMedia {
  previewUrl: string;
}

const CATEGORY_ICONS: Record<CitizenCategoryKey, typeof Droplet> = {
  NO_WATER_SUPPLY: Droplets,
  IRREGULAR_WATER_SUPPLY: Clock,
  PIPELINE_LEAKAGE: Waves,
  DIRTY_WATER: Droplet,
  DAMAGED_PUBLIC_TAP: Wrench,
  BOREWELL_PROBLEM: Droplets,
  LOW_PRESSURE: Gauge,
  OTHER: HelpCircle,
};

export function CitizenReportWizardView({
  citizenId,
  defaultVillage,
  allVillages,
  isOnline,
  onDraftsChanged,
  onViewComplaint,
  onGoHome,
  onSuccessToast,
  onErrorToast,
  t,
}: CitizenReportWizardViewProps) {
  const copy = t.citizenPortal.report;
  const catLabels = t.citizenPortal.categories;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [clientComplaintId] = useState<string>(() => makeCitizenId());

  // Step 1
  const [selectedKey, setSelectedKey] = useState<CitizenCategoryKey | null>(
    null
  );

  // Step 2 (all optional)
  const [description, setDescription] = useState('');
  const [problemDate, setProblemDate] = useState('');
  const [problemTime, setProblemTime] = useState('');
  const [mediaList, setMediaList] = useState<PreviewMedia[]>([]);
  const mediaListRef = useRef<PreviewMedia[]>(mediaList);
  mediaListRef.current = mediaList;

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Step 3
  const [villageId, setVillageId] = useState(
    defaultVillage?.id || allVillages[0]?.id || ''
  );
  const [habitation, setHabitation] = useState('');
  const [ward, setWard] = useState('');
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Submit state & double-tap guard
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const [savedOffline, setSavedOffline] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    id: string;
    number: string;
    submittedAt: string;
    failedMediaCount: number;
  } | null>(null);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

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
        for (const track of streamRef.current.getTracks()) track.stop();
      }
    };
  }, []);

  const addFiles = (files: FileList | null, type: 'IMAGE' | 'AUDIO') => {
    if (!files || files.length === 0) return;
    const added: PreviewMedia[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      if (f.size > MAX_CITIZEN_MEDIA_BYTES) {
        onErrorToast(copy.fileTooLarge);
        continue;
      }
      added.push({
        id: makeCitizenId(),
        mediaType: type,
        fileName: f.name || (type === 'IMAGE' ? 'photo.jpg' : 'voice.webm'),
        mimeType: f.type || (type === 'IMAGE' ? 'image/jpeg' : 'audio/webm'),
        size: f.size,
        blob: f,
        uploaded: false,
        previewUrl: URL.createObjectURL(f),
      });
    }
    if (added.length > 0) setMediaList((prev) => [...prev, ...added]);
  };

  const removeMedia = (id: string) => {
    setMediaList((prev) => {
      const item = prev.find((m) => m.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((m) => m.id !== id);
    });
  };

  const startRecording = async () => {
    setMicError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError(copy.micUnavailable);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > 0 && blob.size <= MAX_CITIZEN_MEDIA_BYTES) {
          setMediaList((prev) => [
            ...prev,
            {
              id: makeCitizenId(),
              mediaType: 'AUDIO',
              fileName: `voice_${Date.now()}.webm`,
              mimeType,
              size: blob.size,
              blob,
              uploaded: false,
              previewUrl: URL.createObjectURL(blob),
            },
          ]);
        }
        if (streamRef.current) {
          for (const tr of streamRef.current.getTracks()) tr.stop();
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
      setMicError(copy.micUnavailable);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleCaptureGps = () => {
    setGpsError(null);
    setGpsStatus(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError(copy.gpsFailed);
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setGpsStatus(copy.gpsCaptured);
      },
      () => {
        setIsLocating(false);
        setGpsError(copy.gpsFailed);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleNext = () => {
    setErrorMsg(null);
    if (step === 1 && !selectedKey) {
      setErrorMsg(copy.selectProblemError);
      return;
    }
    if (step === 3 && !villageId) {
      setErrorMsg(copy.selectVillageError);
      return;
    }
    if (step < 4) setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (submitLockRef.current || confirmed) return;
    if (!selectedKey) {
      setErrorMsg(copy.selectProblemError);
      return;
    }
    if (!villageId) {
      setErrorMsg(copy.selectVillageError);
      return;
    }

    const categoryDbValue = CITIZEN_CATEGORY_VALUES[selectedKey];
    const cleanMedia: CitizenQueuedMedia[] = mediaList.map(
      ({ previewUrl: _unused, ...rest }) => rest
    );

    if (!isOnline) {
      await citizenOfflineQueue.saveDraft({
        id: clientComplaintId,
        citizenId,
        villageId,
        category: categoryDbValue,
        description,
        problemDate,
        problemTime,
        ward,
        habitation,
        landmark,
        latitude,
        longitude,
        mediaItems: cleanMedia,
        status: 'pending_sync',
        errorMessage: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setSavedOffline(true);
      onDraftsChanged();
      onSuccessToast(t.citizenPortal.toasts.savedOffline);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    const res = await citizenPortalService.submitCitizenComplaint({
      clientComplaintId,
      citizenId,
      villageId,
      category: categoryDbValue,
      description,
      problemDate,
      problemTime,
      ward,
      habitation,
      landmark,
      latitude,
      longitude,
      mediaItems: cleanMedia,
    });

    setIsSubmitting(false);
    submitLockRef.current = false;

    if (res.error || !res.data) {
      await citizenOfflineQueue.saveDraft({
        id: clientComplaintId,
        citizenId,
        villageId,
        category: categoryDbValue,
        description,
        problemDate,
        problemTime,
        ward,
        habitation,
        landmark,
        latitude,
        longitude,
        mediaItems: cleanMedia,
        status: 'failed',
        errorMessage: res.error || 'Submission failed.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setErrorMsg(res.error || 'Could not submit right now.');
      onDraftsChanged();
      onErrorToast(t.citizenPortal.toasts.syncFailed);
      return;
    }

    await citizenOfflineQueue.deleteDraft(citizenId, clientComplaintId);
    onDraftsChanged();
    setConfirmed({
      id: res.data.complaint.id,
      number: res.data.complaint.complaint_number,
      submittedAt: res.data.complaint.submitted_at,
      failedMediaCount: res.data.failedMediaCount,
    });
    onSuccessToast(t.citizenPortal.toasts.submitted);
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-8 sm:px-6 lg:py-12">
        <section className="rounded-lg border border-success/40 bg-surface p-6 sm:p-8 text-center space-y-5">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/12 text-success">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>

          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.success.titleEn}
            </h2>
            <p className="font-display text-lg font-semibold text-forest">
              {copy.success.titleTe}
            </p>
            <p className="pt-1 text-sm text-ink-secondary">{copy.success.body}</p>
          </div>

          <div className="rounded-lg border border-border-soft bg-canvas p-5 space-y-3">
            <div>
              <p className="text-xs text-ink-muted">{copy.success.numberLabel}</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-forest-dark tabular-nums">
                {confirmed.number}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-border-soft pt-3 text-xs">
              <div>
                <p className="text-ink-muted">{copy.success.dateLabel}</p>
                <p className="mt-0.5 font-semibold text-ink tabular-nums">
                  {formatShortDate(confirmed.submittedAt)}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">{copy.success.statusLabel}</p>
                <p className="mt-0.5 font-semibold text-warning">
                  {copy.success.pendingStatusValue}
                </p>
              </div>
            </div>
          </div>

          {confirmed.failedMediaCount > 0 ? (
            <p className="text-xs text-warning">{copy.success.partialMediaNote}</p>
          ) : null}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              variant="primary"
              size="lg"
              className="min-h-[48px]"
              onClick={() => onViewComplaint(confirmed.id)}
            >
              {copy.success.viewComplaint}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="min-h-[48px]"
              onClick={onGoHome}
            >
              {copy.success.goHome}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  if (savedOffline) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-8 sm:px-6">
        <section className="rounded-lg border border-warning/45 bg-surface p-6 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-forest-dark">
            {copy.offlineSavedTitle}
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {copy.offlineSavedBody}
          </p>
          <Button variant="primary" size="lg" className="min-h-[48px]" onClick={onGoHome}>
            {copy.success.goHome}
          </Button>
        </section>
      </div>
    );
  }

  const villageName =
    allVillages.find((v) => v.id === villageId)?.village_name ??
    defaultVillage?.village_name ??
    '—';

  const stepTitles = [
    copy.steps.problem,
    copy.steps.details,
    copy.steps.location,
    copy.steps.review,
  ];

  return (
    <div className="mx-auto max-w-[820px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Simple step progress indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            {copy.stepLabel} {step} / 4
          </span>
          <span className="text-forest-dark font-semibold">
            {stepTitles[step - 1]}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`h-2 rounded-full ${
                num <= step ? 'bg-forest' : 'bg-border-soft'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Visual Category Cards */}
      {step === 1 ? (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.step1Title}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{copy.step1Hint}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CITIZEN_CATEGORY_KEYS.map((key) => {
              const Icon = CATEGORY_ICONS[key];
              const isSelected = selectedKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedKey(key);
                    setErrorMsg(null);
                  }}
                  aria-pressed={isSelected}
                  className={`flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-lg border p-4 text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-forest bg-forest text-ink-white'
                      : 'border-border-soft bg-surface text-forest-dark hover:bg-sage-pale hover:border-sage'
                  }`}
                >
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-md ${
                      isSelected
                        ? 'bg-sage-pale text-forest-dark'
                        : 'bg-sage-pale/70 text-forest'
                    }`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold leading-snug">
                    {catLabels[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Step 2: Optional Description, Voice, Photo, Date & Time */}
      {step === 2 ? (
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.step2Title}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{copy.step2Hint}</p>
          </div>

          <div>
            <label
              htmlFor="cit-desc"
              className="block text-sm font-medium text-ink"
            >
              {copy.descriptionLabel}
            </label>
            <textarea
              id="cit-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={copy.descriptionPlaceholder}
              className="mt-1.5 w-full rounded-md border border-border-soft bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
            />
            <p className="mt-1 text-xs text-ink-muted">
              {copy.descriptionOptionalNote}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cit-date"
                className="block text-sm font-medium text-ink"
              >
                {copy.dateLabel}
              </label>
              <input
                id="cit-date"
                type="date"
                value={problemDate}
                onChange={(e) => setProblemDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="cit-time"
                className="block text-sm font-medium text-ink"
              >
                {copy.timeLabel}
              </label>
              <input
                id="cit-time"
                type="time"
                value={problemTime}
                onChange={(e) => setProblemTime(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          {/* Photo & Voice */}
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files, 'IMAGE');
              e.target.value = '';
            }}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files, 'IMAGE');
              e.target.value = '';
            }}
          />
          <input
            ref={audioRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files, 'AUDIO');
              e.target.value = '';
            }}
          />

          <div className="space-y-3 border-t border-border-soft pt-4">
            <p className="text-sm font-medium text-ink">{copy.photoLabel}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => cameraRef.current?.click()}
                leftIcon={<Camera className="h-4 w-4 text-forest" aria-hidden="true" />}
              >
                {copy.takePhoto}
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => galleryRef.current?.click()}
                leftIcon={<ImagePlus className="h-4 w-4 text-forest" aria-hidden="true" />}
              >
                {copy.choosePhoto}
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-ink">{copy.voiceLabel}</p>
            <div className="flex flex-wrap gap-2">
              {isRecording ? (
                <Button
                  variant="danger"
                  size="lg"
                  onClick={stopRecording}
                  leftIcon={<Square className="h-4 w-4" aria-hidden="true" />}
                >
                  {copy.stopRecording} ({recordSeconds}s)
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => void startRecording()}
                  leftIcon={<Mic className="h-4 w-4 text-info" aria-hidden="true" />}
                >
                  {copy.recordVoice}
                </Button>
              )}
              <Button
                variant="ghost"
                size="lg"
                onClick={() => audioRef.current?.click()}
                leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
              >
                {copy.uploadAudio}
              </Button>
            </div>
            {micError ? <p className="text-xs text-warning">{micError}</p> : null}
            <p className="text-xs text-ink-muted">{copy.maxSizeNote}</p>
          </div>

          {mediaList.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {mediaList.map((m) => (
                <div
                  key={m.id}
                  className="overflow-hidden rounded-md border border-border-soft bg-canvas"
                >
                  {m.mediaType === 'IMAGE' ? (
                    <img
                      src={m.previewUrl}
                      alt={m.fileName}
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <div className="p-3">
                      <audio controls src={m.previewUrl} className="w-full" />
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-border-soft bg-surface px-3 py-1.5 text-xs">
                    <span className="truncate text-ink-secondary">{m.fileName}</span>
                    <button
                      type="button"
                      onClick={() => removeMedia(m.id)}
                      className="inline-flex items-center gap-1 text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.remove}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Step 3: Location (GPS optional + manual village/habitation/ward) */}
      {step === 3 ? (
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.step3Title}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{copy.step3Hint}</p>
          </div>

          <Button
            variant="secondary"
            size="lg"
            disabled={isLocating}
            onClick={handleCaptureGps}
            className="min-h-[48px]"
            leftIcon={<LocateFixed className="h-4 w-4" aria-hidden="true" />}
          >
            {isLocating ? copy.capturingGps : copy.useGps}
          </Button>

          {gpsStatus && latitude !== null && longitude !== null ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-success">
                  {gpsStatus}:{' '}
                  <span className="font-mono tabular-nums">
                    {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </span>
                </span>
                <a
                  href={buildOsmViewUrl(latitude, longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-info hover:underline"
                >
                  <span>{copy.openMap}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="overflow-hidden rounded-md border border-border-soft bg-canvas">
                <iframe
                  title="OpenStreetMap location preview"
                  src={buildOsmEmbedUrl(latitude, longitude)}
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin"
                  className="h-52 w-full border-0"
                />
              </div>
            </div>
          ) : null}

          {gpsError ? <p className="text-xs text-warning">{gpsError}</p> : null}

          <p className="text-xs text-ink-muted">{copy.gpsNote}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-border-soft pt-4">
            <div>
              <label
                htmlFor="cit-village"
                className="block text-sm font-medium text-ink"
              >
                {copy.villageLabel} *
              </label>
              <select
                id="cit-village"
                value={villageId}
                onChange={(e) => setVillageId(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              >
                {allVillages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.village_name}, {v.mandal}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cit-ward"
                className="block text-sm font-medium text-ink"
              >
                {copy.wardLabel}
              </label>
              <input
                id="cit-ward"
                type="text"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder={copy.wardPlaceholder}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cit-hab"
                className="block text-sm font-medium text-ink"
              >
                {copy.habitationLabel}
              </label>
              <input
                id="cit-hab"
                type="text"
                value={habitation}
                onChange={(e) => setHabitation(e.target.value)}
                placeholder={copy.habitationPlaceholder}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cit-landmark"
                className="block text-sm font-medium text-ink"
              >
                {copy.landmarkLabel}
              </label>
              <input
                id="cit-landmark"
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder={copy.landmarkPlaceholder}
                className="mt-1.5 min-h-[46px] w-full rounded-md border border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* Step 4: Review and Submit */}
      {step === 4 ? (
        <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-dark">
              {copy.step4Title}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{copy.step4Hint}</p>
          </div>

          <dl className="divide-y divide-border-soft text-sm">
            <div className="py-3">
              <dt className="text-xs text-ink-muted">{copy.reviewCategory}</dt>
              <dd className="mt-0.5 font-semibold text-forest-dark">
                {selectedKey ? catLabels[selectedKey] : '—'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-ink-muted">{copy.reviewDescription}</dt>
              <dd className="mt-0.5 text-ink">
                {description.trim() || copy.noDescriptionYet}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-ink-muted">{copy.reviewWhen}</dt>
              <dd className="mt-0.5 text-ink tabular-nums">
                {problemDate || problemTime
                  ? `${problemDate || '—'} ${problemTime || ''}`.trim()
                  : '—'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-ink-muted">{copy.reviewLocation}</dt>
              <dd className="mt-0.5 text-ink">
                {villageName}
                {buildCitizenLandmark({ ward, habitation, landmark })
                  ? ` · ${buildCitizenLandmark({ ward, habitation, landmark })}`
                  : ''}
                {latitude !== null && longitude !== null
                  ? ` (GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
                  : ''}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-ink-muted">{copy.reviewEvidence}</dt>
              <dd className="mt-0.5 text-ink">
                {mediaList.length > 0
                  ? mediaList.map((m) => m.fileName).join(', ')
                  : copy.noEvidenceYet}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-error/40 bg-error/10 p-3.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Wizard Navigation Buttons */}
      <div className="flex items-center justify-between gap-3 pt-2">
        {step > 1 ? (
          <Button
            variant="outline"
            size="lg"
            className="min-h-[48px]"
            disabled={isSubmitting}
            onClick={() => {
              setErrorMsg(null);
              setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
            }}
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.back}
          </Button>
        ) : (
          <span />
        )}

        {step < 4 ? (
          <Button
            variant="primary"
            size="lg"
            className="min-h-[48px]"
            onClick={handleNext}
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.next}
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            className="min-h-[48px]"
            disabled={isSubmitting}
            onClick={() => void handleSubmit()}
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? copy.submitting : copy.submit}
          </Button>
        )}
      </div>
    </div>
  );
}
