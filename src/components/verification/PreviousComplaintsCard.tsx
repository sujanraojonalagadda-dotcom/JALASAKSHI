import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { SimilarComplaintItem } from '../../services/verificationService';
import {
  formatShortDate,
  getComplaintStatusTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface PreviousComplaintsCardProps {
  items: SimilarComplaintItem[];
  selectedDuplicateId: string;
  canSelectOriginal: boolean;
  onSelectAsOriginal: (complaintId: string) => void;
  t: TranslationDictionary;
}

export function PreviousComplaintsCard({
  items,
  selectedDuplicateId,
  canSelectOriginal,
  onSelectAsOriginal,
  t,
}: PreviousComplaintsCardProps) {
  const copy = t.verificationModule.review;
  const [searchTerm, setSearchTerm] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items.slice(0, 8);
    return items.filter(({ complaint }) => {
      return (
        complaint.complaint_number.toLowerCase().includes(q) ||
        complaint.complaint_category.toLowerCase().includes(q) ||
        complaint.description.toLowerCase().includes(q) ||
        (complaint.landmark ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm]);

  return (
    <section
      className="rounded-lg border border-border-soft bg-surface"
      aria-labelledby="previous-complaints-heading"
    >
      <div className="border-b border-border-soft px-6 py-4">
        <h3
          id="previous-complaints-heading"
          className="font-display text-base font-semibold text-forest-dark"
        >
          {copy.previousTitle}
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">{copy.previousSubtitle}</p>
      </div>

      <div className="border-b border-border-soft px-6 py-3.5 space-y-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={copy.searchSimilarPlaceholder}
            aria-label={copy.searchSimilarPlaceholder}
            className="h-9 w-full rounded-md border border-border-soft bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>
        <p className="text-[11px] text-ink-muted">
          {copy.neverAutoRejectNote}
        </p>
      </div>

      {filteredItems.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-ink-secondary">
          {copy.noSimilarFound}
        </div>
      ) : (
        <ul className="divide-y divide-border-soft">
          {filteredItems.map(({ complaint, sameCategory, sharedKeywords }) => {
            const isSelected = selectedDuplicateId === complaint.id;
            const eligibleAsOriginal =
              complaint.status !== 'Duplicate Linked' &&
              complaint.status !== 'Rejected';

            return (
              <li
                key={complaint.id}
                className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-forest-dark tabular-nums">
                      {complaint.complaint_number}
                    </span>
                    <StatusBadge
                      label={complaint.status}
                      tone={getComplaintStatusTone(complaint.status)}
                    />
                    {sameCategory ? (
                      <StatusBadge
                        label={copy.sameCategoryBadge}
                        tone="water"
                        showIcon={false}
                      />
                    ) : null}
                  </div>

                  <p className="text-sm font-medium text-ink">
                    {complaint.complaint_category}
                  </p>
                  <p className="text-xs text-ink-secondary line-clamp-2">
                    {complaint.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted tabular-nums">
                    <span>{formatShortDate(complaint.submitted_at)}</span>
                    {complaint.landmark ? <span>· {complaint.landmark}</span> : null}
                    {sharedKeywords.length > 0 ? (
                      <span>
                        · {copy.sharedKeywordsLabel}{' '}
                        <strong className="font-medium text-ink-secondary">
                          {sharedKeywords.join(', ')}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                </div>

                {canSelectOriginal && eligibleAsOriginal ? (
                  <div className="shrink-0 sm:pt-1">
                    <Button
                      variant={isSelected ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => onSelectAsOriginal(complaint.id)}
                      leftIcon={
                        isSelected ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : undefined
                      }
                    >
                      {isSelected
                        ? copy.selectedOriginalBadge
                        : copy.selectAsOriginal}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
