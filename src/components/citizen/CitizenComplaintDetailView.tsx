import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  Mic,
  Video,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { isSafeHttpUrl } from '../../services/complaintManagementService';
import {
  citizenPortalService,
  type CitizenComplaintDetailBundle,
} from '../../services/citizenPortalService';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  buildOsmEmbedUrl,
  buildOsmViewUrl,
  getCitizenFriendlyStatus,
  getCitizenStatusTone,
  getExceptionKey,
  getProgressStageIndex,
} from './citizenHelpers';

export interface CitizenComplaintDetailViewProps {
  citizenId: string;
  complaintId: string;
  onBack: () => void;
  t: TranslationDictionary;
}

export function CitizenComplaintDetailView({
  citizenId,
  complaintId,
  onBack,
  t,
}: CitizenComplaintDetailViewProps) {
  const copy = t.citizenPortal.detail;

  const [bundle, setBundle] = useState<CitizenComplaintDetailBundle | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      const res = await citizenPortalService.fetchComplaintDetail(
        citizenId,
        complaintId
      );
      if (!active) return;
      setIsLoading(false);
      if (res.error || !res.data) {
        setError(res.error || copy.notFound);
        return;
      }
      setBundle(res.data);
    };
    void load();
    return () => {
      active = false;
    };
  }, [citizenId, complaintId, copy.notFound]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[900px] space-y-4 px-4 py-6 sm:px-6">
        <div className="h-10 w-44 rounded-md bg-border-soft animate-pulse" />
        <div className="h-44 rounded-lg border border-border-soft bg-surface animate-pulse" />
        <div className="h-40 rounded-lg border border-border-soft bg-surface animate-pulse" />
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="mx-auto max-w-[700px] px-4 py-8 sm:px-6">
        <Button
          variant="ghost"
          size="md"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.back}
        </Button>
        <div className="mt-4 rounded-lg border border-error/35 bg-surface p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-forest-dark">{error}</p>
        </div>
      </div>
    );
  }

  const { complaint, village, media, statusHistory } = bundle;
  const activeStage = getProgressStageIndex(complaint.status);
  const exceptionKey = getExceptionKey(complaint.status);

  const stageLabels = [
    copy.stages.submitted,
    copy.stages.awaitingVerification,
    copy.stages.verified,
    copy.stages.assigned,
    copy.stages.inProgress,
    copy.stages.completionSubmitted,
    copy.stages.resolved,
  ];

  const hasCoords =
    typeof complaint.latitude === 'number' &&
    typeof complaint.longitude === 'number' &&
    Number.isFinite(complaint.latitude) &&
    Number.isFinite(complaint.longitude);

  return (
    <div className="mx-auto max-w-[900px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <Button
        variant="ghost"
        size="md"
        onClick={onBack}
        leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
      >
        {copy.back}
      </Button>

      {/* Complaint Header */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold text-forest tabular-nums">
              {complaint.complaint_number}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-forest-dark">
              {complaint.complaint_category}
            </h2>
          </div>
          <StatusBadge
            label={getCitizenFriendlyStatus(complaint.status, t)}
            tone={getCitizenStatusTone(complaint.status)}
          />
        </div>

        <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
          {complaint.description}
        </p>

        <dl className="grid grid-cols-1 gap-3 border-t border-border-soft pt-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-ink-muted">{copy.fields.submitted}</dt>
            <dd className="mt-0.5 font-medium text-ink tabular-nums">
              {formatDateTime(complaint.submitted_at)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{copy.fields.village}</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {village ? `${village.village_name}, ${village.mandal}` : '—'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Exception status notice if applicable */}
      {exceptionKey ? (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-lg border p-4 text-sm ${
            exceptionKey === 'rejected'
              ? 'border-error/40 bg-error/10 text-error'
              : 'border-warning/45 bg-warning/12 text-ink'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              exceptionKey === 'rejected' ? 'text-error' : 'text-warning'
            }`}
            aria-hidden="true"
          />
          <span>{copy.exceptionTitles[exceptionKey]}</span>
        </div>
      ) : null}

      {/* Visual 7-stage Progress Timeline */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.progressTitle}
        </h3>

        <ol className="space-y-3">
          {stageLabels.map((label, idx) => {
            const isRejected = complaint.status === 'Rejected';
            const isDone = !isRejected && (idx < activeStage || (idx === 6 && complaint.status === 'Resolved'));
            const isCurrent = !isRejected && idx === activeStage && complaint.status !== 'Resolved';

            return (
              <li key={label} className="flex items-center gap-3">
                {isDone ? (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                ) : isCurrent ? (
                  <Clock
                    className="h-5 w-5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="h-5 w-5 shrink-0 text-border-soft"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`text-sm ${
                    isDone
                      ? 'font-semibold text-forest-dark'
                      : isCurrent
                        ? 'font-semibold text-forest'
                        : 'text-ink-muted'
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>

        <p className="border-t border-border-soft pt-3 text-xs text-ink-muted">
          {copy.expectedDateNote}
        </p>
      </section>

      {/* Recorded Updates (citizen-safe remarks only — no internal audit logs or worker PII) */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.updatesTitle}
        </h3>

        {statusHistory.length === 0 ? (
          <p className="text-sm text-ink-secondary">{copy.noUpdates}</p>
        ) : (
          <ul className="space-y-3">
            {statusHistory.map((h) => (
              <li
                key={h.id}
                className="rounded-md border border-border-soft bg-canvas p-3.5 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    label={getCitizenFriendlyStatus(h.new_status, t)}
                    tone={getCitizenStatusTone(h.new_status)}
                  />
                  <span className="text-xs text-ink-muted tabular-nums">
                    {formatDateTime(h.changed_at)}
                  </span>
                </div>
                {h.remarks ? (
                  <p className="text-sm text-ink leading-relaxed">{h.remarks}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Location */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.locationTitle}
          </h3>
          {hasCoords ? (
            <a
              href={buildOsmViewUrl(complaint.latitude!, complaint.longitude!)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-info hover:underline"
            >
              <span>{copy.openMap}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        <p className="text-sm text-ink">{complaint.landmark || '—'}</p>

        {hasCoords ? (
          <div className="overflow-hidden rounded-md border border-border-soft bg-canvas">
            <iframe
              title="OpenStreetMap location preview"
              src={buildOsmEmbedUrl(complaint.latitude!, complaint.longitude!)}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin"
              className="h-56 w-full border-0"
            />
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.noGps}</span>
          </p>
        )}
      </section>

      {/* Media Evidence */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.evidenceTitle}
        </h3>

        {media.length === 0 ? (
          <p className="text-sm text-ink-secondary">{copy.noEvidence}</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {media.map((item) => {
              if (!isSafeHttpUrl(item.file_url)) return null;
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-md border border-border-soft bg-canvas"
                >
                  {item.media_type === 'IMAGE' ? (
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={item.file_url}
                        alt="Attached complaint photo"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-44 w-full object-cover"
                      />
                    </a>
                  ) : item.media_type === 'AUDIO' ? (
                    <div className="space-y-2 p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest-dark">
                        <Mic className="h-4 w-4 text-info" aria-hidden="true" />
                        <span>AUDIO</span>
                      </span>
                      <audio
                        controls
                        preload="metadata"
                        src={item.file_url}
                        className="w-full"
                      />
                    </div>
                  ) : item.media_type === 'VIDEO' ? (
                    <video
                      controls
                      preload="metadata"
                      src={item.file_url}
                      className="h-44 w-full bg-forest-dark object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-3.5 text-xs">
                      <FileText className="h-4 w-4 text-forest" aria-hidden="true" />
                      <a
                        href={item.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-info hover:underline"
                      >
                        DOCUMENT
                      </a>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-border-soft bg-surface px-3 py-1.5 text-[11px] text-ink-muted tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      {item.media_type === 'VIDEO' ? (
                        <Video className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {item.media_type}
                    </span>
                    <span>{formatDateTime(item.created_at)}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-xs text-ink-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{copy.privacyNote}</span>
      </p>
    </div>
  );
}
