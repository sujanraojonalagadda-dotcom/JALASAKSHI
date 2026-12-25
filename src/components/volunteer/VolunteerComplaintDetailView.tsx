import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  Mic,
  Phone,
  Video,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { isSafeHttpUrl } from '../../services/complaintManagementService';
import {
  getVerificationStatusCategory,
  volunteerPortalService,
  type VolunteerComplaintDetailBundle,
} from '../../services/volunteerPortalService';
import {
  formatDateTime,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { buildOsmViewUrl } from '../worker/workerHelpers';

export interface VolunteerComplaintDetailViewProps {
  volunteerId: string;
  complaintId: string;
  onBack: () => void;
  t: TranslationDictionary;
}

export function VolunteerComplaintDetailView({
  volunteerId,
  complaintId,
  onBack,
  t,
}: VolunteerComplaintDetailViewProps) {
  const copy = t.volunteerPortal.detail;
  const reportsCopy = t.volunteerPortal.reports;

  const [bundle, setBundle] = useState<VolunteerComplaintDetailBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      const res = await volunteerPortalService.fetchComplaintDetail(
        volunteerId,
        complaintId
      );
      if (!active) return;
      setIsLoading(false);
      if (res.error || !res.data) {
        setError(res.error || copy.notFoundTitle);
        return;
      }
      setBundle(res.data);
    };
    void load();
    return () => {
      active = false;
    };
  }, [volunteerId, complaintId, copy.notFoundTitle]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[960px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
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
          {copy.backToReports}
        </Button>

        <div className="mt-4 rounded-lg border border-error/35 bg-surface p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-semibold text-forest-dark">
            {copy.notFoundTitle}
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">{error}</p>
        </div>
      </div>
    );
  }

  const { assistance, complaint, village, media, statusHistory } = bundle;
  const verKey = getVerificationStatusCategory(complaint.status);
  const hasCoords =
    typeof complaint.latitude === 'number' &&
    typeof complaint.longitude === 'number' &&
    Number.isFinite(complaint.latitude) &&
    Number.isFinite(complaint.longitude);

  return (
    <div className="mx-auto max-w-[960px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="md"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToReports}
        </Button>
      </div>

      {/* Header card */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold text-forest tabular-nums">
              {complaint.complaint_number}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-forest-dark">
              {complaint.complaint_category}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

        {complaint.status === 'Clarification Required' ? (
          <div className="flex items-start gap-2.5 rounded-md border border-warning/45 bg-warning/12 p-3.5 text-sm text-ink">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <span>{copy.clarificationAlert}</span>
          </div>
        ) : null}

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm pt-2 border-t border-border-soft">
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.verificationStatus}
            </dt>
            <dd className="mt-1 font-medium text-ink">
              {reportsCopy.verificationStates[verKey]}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.reportingMethod}
            </dt>
            <dd className="mt-1 font-medium text-ink">{complaint.reporting_method}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.submittedAt}
            </dt>
            <dd className="mt-1 text-ink tabular-nums">
              {formatDateTime(complaint.submitted_at)}
            </dd>
          </div>
        </dl>

        <div className="pt-2 border-t border-border-soft">
          <p className="text-xs font-medium text-ink-muted">
            {copy.fields.description}
          </p>
          <p className="mt-1.5 text-sm text-ink leading-relaxed whitespace-pre-line">
            {complaint.description}
          </p>
        </div>
      </section>

      {/* Resident & Assistance Record */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.residentInfoTitle}
        </h3>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.residentName}
            </dt>
            <dd className="mt-1 font-medium text-ink">{assistance.citizen_name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.residentMobile}
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-ink tabular-nums">
              <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span>{assistance.citizen_mobile || copy.notProvided}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.assistanceType}
            </dt>
            <dd className="mt-1 font-mono text-xs text-forest-dark">
              {assistance.assistance_type}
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

      {/* Location & OpenStreetMap */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.locationTitle}
          </h3>
          {hasCoords ? (
            <a
              href={buildOsmViewUrl(complaint.latitude!, complaint.longitude!)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-info hover:underline"
            >
              <span>{copy.openInOsm}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.landmark}
            </dt>
            <dd className="mt-1 text-ink">{complaint.landmark || copy.notProvided}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.coordinates}
            </dt>
            <dd className="mt-1 font-mono text-xs text-forest-dark tabular-nums">
              {hasCoords
                ? `${complaint.latitude!.toFixed(6)}, ${complaint.longitude!.toFixed(6)}`
                : copy.notProvided}
            </dd>
          </div>
        </dl>

        {hasCoords ? (
          <div className="overflow-hidden rounded-md border border-border-soft bg-canvas">
            <iframe
              title="OpenStreetMap location preview"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.max(-180, complaint.longitude! - 0.004).toFixed(6)}%2C${Math.max(-90, complaint.latitude! - 0.004).toFixed(6)}%2C${Math.min(180, complaint.longitude! + 0.004).toFixed(6)}%2C${Math.min(90, complaint.latitude! + 0.004).toFixed(6)}&layer=mapnik&marker=${complaint.latitude!.toFixed(6)}%2C${complaint.longitude!.toFixed(6)}`}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin"
              className="h-60 w-full border-0"
            />
          </div>
        ) : (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.noGps}</span>
          </p>
        )}
      </section>

      {/* Media Evidence */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.evidenceTitle}
          </h3>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {media.length}
          </span>
        </div>

        {media.length === 0 ? (
          <p className="text-sm text-ink-secondary">{copy.noEvidence}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {media.map((item) => {
              const safe = isSafeHttpUrl(item.file_url);
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-md border border-border-soft bg-canvas/50"
                >
                  {!safe ? (
                    <p className="p-4 text-xs text-error">
                      Media link could not be displayed safely.
                    </p>
                  ) : item.media_type === 'IMAGE' ? (
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={item.file_url}
                        alt="Submitted complaint evidence"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-48 w-full object-cover"
                      />
                    </a>
                  ) : item.media_type === 'AUDIO' ? (
                    <div className="space-y-2.5 p-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest-dark">
                        <Mic className="h-4 w-4 text-info" aria-hidden="true" />
                        <span>AUDIO</span>
                      </span>
                      <audio controls preload="metadata" src={item.file_url} className="w-full" />
                    </div>
                  ) : item.media_type === 'VIDEO' ? (
                    <div className="bg-forest-dark">
                      <video
                        controls
                        preload="metadata"
                        src={item.file_url}
                        className="h-48 w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 p-4 text-xs">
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
                  <div className="flex items-center justify-between border-t border-border-soft bg-surface px-3 py-2 text-[11px] text-ink-muted tabular-nums">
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

      {/* Timeline */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.timelineTitle}
        </h3>

        {statusHistory.length === 0 ? (
          <p className="text-sm text-ink-secondary">{copy.noTimeline}</p>
        ) : (
          <ol className="space-y-3 border-l border-border-soft pl-4">
            {statusHistory.map((entry) => (
              <li key={entry.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    label={entry.new_status}
                    tone={getComplaintStatusTone(entry.new_status)}
                  />
                  <span className="text-xs text-ink-muted tabular-nums">
                    {formatDateTime(entry.changed_at)}
                  </span>
                </div>
                {entry.remarks ? (
                  <p className="text-sm text-ink leading-relaxed">{entry.remarks}</p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Read-only enforcement note */}
      <div className="flex items-start gap-2.5 rounded-md border border-border-soft bg-surface p-4 text-xs text-ink-secondary leading-relaxed">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <span>{copy.readOnlyNotice}</span>
      </div>
    </div>
  );
}
