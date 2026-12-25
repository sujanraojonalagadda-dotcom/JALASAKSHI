import { ExternalLink, FileText, ImageOff, Mic, Video } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { isSafeHttpUrl } from '../../services/complaintManagementService';
import type { ComplaintMediaRow, ProfileRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';

export interface ComplaintEvidenceSectionProps {
  media: ComplaintMediaRow[];
  profilesById: Record<string, ProfileRow>;
  t: TranslationDictionary;
}

export function ComplaintEvidenceSection({
  media,
  profilesById,
  t,
}: ComplaintEvidenceSectionProps) {
  const copy = t.complaintsModule.details;

  return (
    <section
      className="rounded-lg border border-border-soft bg-surface"
      aria-labelledby="complaint-evidence-heading"
    >
      <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
        <h3
          id="complaint-evidence-heading"
          className="font-display text-base font-semibold text-forest-dark"
        >
          {copy.evidenceTitle}
        </h3>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {media.length}
        </span>
      </div>

      {media.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage-pale text-ink-secondary">
            <ImageOff className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-forest-dark">
            {copy.noEvidenceTitle}
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary leading-relaxed">
            {copy.noEvidenceBody}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          {media.map((item) => {
            const safe = isSafeHttpUrl(item.file_url);
            const uploaderName =
              profilesById[item.uploaded_by]?.full_name ?? copy.systemActor;

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-md border border-border-soft bg-canvas/50"
              >
                <div className="flex-1">
                  {!safe ? (
                    <div className="flex h-36 items-center justify-center px-4 text-center text-xs text-error">
                      {copy.unsafeMediaNote}
                    </div>
                  ) : item.media_type === 'IMAGE' ? (
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block bg-surface"
                    >
                      <img
                        src={item.file_url}
                        alt={`Evidence uploaded by ${uploaderName}`}
                        loading="lazy"
                        className="h-48 w-full object-cover"
                      />
                    </a>
                  ) : item.media_type === 'AUDIO' ? (
                    <div className="flex flex-col gap-3 p-4">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-forest-dark">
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
                    <div className="bg-forest-dark">
                      <video
                        controls
                        preload="metadata"
                        src={item.file_url}
                        className="h-48 w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink">DOCUMENT</p>
                        <a
                          href={item.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-info hover:underline"
                        >
                          <span>{copy.openDocument}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border-soft bg-surface px-3.5 py-2.5 text-[11px] text-ink-muted">
                  <span className="truncate">
                    {item.media_type === 'VIDEO' ? (
                      <span className="inline-flex items-center gap-1 mr-1.5 text-ink-secondary">
                        <Video className="h-3 w-3" aria-hidden="true" />
                      </span>
                    ) : null}
                    {uploaderName}
                  </span>
                  <span className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span>{formatDateTime(item.created_at)}</span>
                    {safe ? (
                      <a
                        href={item.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={copy.openDocument}
                        className="text-info hover:text-forest-dark"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
