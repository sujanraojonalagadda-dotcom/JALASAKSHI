import { ArrowLeft, Check } from 'lucide-react';
import { NAV_ICONS } from '../../config/navigation';
import type { TranslationDictionary } from '../../config/translations';
import type { NavId } from '../../types/app';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatusBadge } from '../ui/StatusBadge';

export interface SectionPlaceholderProps {
  navId: NavId;
  titleOverride?: string;
  onBackToOverview: () => void;
  t: TranslationDictionary;
}

export function SectionPlaceholder({
  navId,
  titleOverride,
  onBackToOverview,
  t,
}: SectionPlaceholderProps) {
  const Icon = NAV_ICONS[navId];
  const info = t.nav[navId];
  const displayTitle = titleOverride ?? info.label;

  return (
    <PageContainer>
      <section className="rounded-lg border border-border-soft bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 max-w-2xl">
              <p className="text-xs font-medium text-ink-muted">
                {t.panchayatName}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-forest-dark">
                {displayTitle}
              </h2>
              <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                {info.description}
              </p>
            </div>
          </div>

          <StatusBadge label={t.placeholder.statusLabel} tone="neutral" />
        </div>

        <div className="mt-8 border-t border-border-soft pt-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h3 className="font-display text-sm font-semibold text-forest-dark">
                {t.placeholder.noticeTitle}
              </h3>
              <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                {t.placeholder.noticeBody}
              </p>

              <div className="mt-6">
                <Button
                  variant="outline"
                  onClick={onBackToOverview}
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                >
                  {t.placeholder.backToOverview}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 lg:border-l lg:border-border-soft lg:pl-8">
              <h3 className="font-display text-sm font-semibold text-forest-dark">
                {t.placeholder.plannedTitle}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {info.plannedScope.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-ink-secondary leading-relaxed"
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-sage-pale text-forest">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
