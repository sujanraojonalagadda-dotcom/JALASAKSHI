import { useState } from 'react';
import { ArrowLeft, Info, Search } from 'lucide-react';
import {
  formatDurationHours,
  type AnalyticsFilterState,
  type VillageAnalyticsItem,
} from '../../services/analyticsService';
import type { Language } from '../../types/app';
import type { ComplaintRow } from '../../types/database';
import { formatShortDate, getComplaintStatusTone } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface VillageAnalyticsSectionProps {
  language: Language;
  villages: VillageAnalyticsItem[];
  allVillagesCount: number;
  districts: string[];
  mandals: string[];
  filter: AnalyticsFilterState;
  onFilterChange: (patch: Partial<AnalyticsFilterState>) => void;
  filteredComplaints: ComplaintRow[];
  onOpenComplaint: (complaintId: string) => void;
}

export function VillageAnalyticsSection({
  language,
  villages,
  allVillagesCount,
  districts,
  mandals,
  filter,
  onFilterChange,
  filteredComplaints,
  onOpenComplaint,
}: VillageAnalyticsSectionProps) {
  const isTe = language === 'te';
  const [selectedVillageId, setSelectedVillageId] = useState<string | null>(null);

  const selectedVillage = selectedVillageId
    ? villages.find((v) => v.villageId === selectedVillageId) ?? null
    : null;

  const maxTotal = Math.max(1, ...villages.map((v) => v.total));

  if (selectedVillage) {
    const vComplaints = filteredComplaints.filter(
      (c) => c.village_id === selectedVillage.villageId
    );
    return (
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedVillageId(null)}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {isTe ? 'అన్ని గ్రామాలకు తిరిగి' : 'Back to all villages'}
            </Button>
            <h3 className="mt-2 font-display text-xl font-bold text-forest-dark">
              {selectedVillage.villageName}
            </h3>
            <p className="text-xs text-ink-secondary">
              {selectedVillage.mandal} · {selectedVillage.district} ·{' '}
              {selectedVillage.state}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: isTe ? 'మొత్తం' : 'Total', val: selectedVillage.total },
            { label: isTe ? 'పెండింగ్' : 'Pending', val: selectedVillage.pending },
            { label: isTe ? 'పనిలో' : 'In Progress', val: selectedVillage.inProgress },
            { label: isTe ? 'పరిష్కారం' : 'Resolved', val: selectedVillage.resolved },
            {
              label: isTe ? 'సగటు సమయం' : 'Avg Resolution',
              val: formatDurationHours(selectedVillage.averageResolutionHours),
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-md border border-border-soft bg-canvas p-3.5"
            >
              <p className="text-xs text-ink-secondary">{stat.label}</p>
              <p className="mt-1 font-mono text-xl font-bold text-forest-dark tabular-nums">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-forest-dark">
              {isTe ? 'సమస్యల వర్గాలు' : 'Category Breakdown'}
            </h4>
            {selectedVillage.categories.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {isTe ? 'ఈ కాలపరిమితిలో ఫిర్యాదులు లేవు.' : 'No complaints for this village in the selected range.'}
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {selectedVillage.categories.map((cat) => (
                  <li key={cat.category} className="space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="truncate font-medium text-ink">
                        {cat.category}
                      </span>
                      <span className="font-mono text-forest-dark tabular-nums">
                        {cat.total} ({cat.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded bg-border-soft">
                      <div
                        style={{ width: `${cat.percentage}%` }}
                        className="h-full bg-forest"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-forest-dark">
              {isTe ? 'ఇటీవలి ఫిర్యాదులు' : 'Recent Complaints'}
            </h4>
            {vComplaints.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {isTe ? 'ఫిర్యాదులు లేవు.' : 'No complaints found.'}
              </p>
            ) : (
              <ul className="divide-y divide-border-soft rounded-md border border-border-soft bg-canvas">
                {vComplaints.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => onOpenComplaint(c.id)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-sage-pale/45 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-forest-dark truncate">
                          <span className="font-mono">{c.complaint_number}</span> ·{' '}
                          {c.complaint_category}
                        </p>
                        <p className="text-ink-muted tabular-nums">
                          {formatShortDate(c.submitted_at)}
                        </p>
                      </div>
                      <StatusBadge
                        label={c.status}
                        tone={getComplaintStatusTone(c.status)}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'గ్రామాల వారీగా విశ్లేషణ & పోలిక' : 'Village-Wise Analytics & Comparison'}
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {isTe
              ? 'Supabase నుండి వచ్చిన అన్ని గ్రామాల నిజమైన డేటా. వివరాల కోసం గ్రామాన్ని ఎంచుకోండి.'
              : 'Dynamic multi-village data from Supabase. Click any village to open its focused breakdown.'}
          </p>
        </div>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {villages.length} / {allVillagesCount}
        </span>
      </div>

      {/* Hierarchy & Search Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filter.villageSearch}
            onChange={(e) => onFilterChange({ villageSearch: e.target.value })}
            placeholder={isTe ? 'గ్రామం శోధించండి...' : 'Search village, mandal...'}
            className="h-10 w-full rounded-md border border-border-soft bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by District"
          value={filter.district}
          onChange={(e) =>
            onFilterChange({
              district: e.target.value,
              mandal: '',
              villageId: '',
            })
          }
          className="h-10 rounded-md border border-border-soft bg-canvas px-3 text-xs text-ink focus:border-forest focus:outline-none"
        >
          <option value="">{isTe ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Mandal"
          value={filter.mandal}
          onChange={(e) =>
            onFilterChange({ mandal: e.target.value, villageId: '' })
          }
          className="h-10 rounded-md border border-border-soft bg-canvas px-3 text-xs text-ink focus:border-forest focus:outline-none"
        >
          <option value="">{isTe ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
          {mandals.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Village"
          value={filter.villageId}
          onChange={(e) => onFilterChange({ villageId: e.target.value })}
          className="h-10 rounded-md border border-border-soft bg-canvas px-3 text-xs text-ink focus:border-forest focus:outline-none"
        >
          <option value="">{isTe ? 'అన్ని గ్రామాలు' : 'All Villages'}</option>
          {villages.map((v) => (
            <option key={v.villageId} value={v.villageId}>
              {v.villageName}
            </option>
          ))}
        </select>
      </div>

      {/* Honest Schema Gap Note */}
      <p className="flex items-start gap-2 rounded-md border border-border-soft bg-canvas px-3 py-2 text-[11px] text-ink-secondary">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
        <span>
          {isTe
            ? 'గమనిక: ప్రస్తుత villages డేటాబేస్ టేబుల్‌లో district, mandal, village_name మాత్రమే ఉన్నాయి. ప్రత్యేక gram_panchayat కాలమ్ ఇంకా జోడించబడలేదు.'
            : 'Schema note: public.villages supports District, Mandal, and Village filters. A separate gram_panchayat hierarchy column is not present in the current schema.'}
        </span>
      </p>

      {/* Comparison Visual Bar */}
      {villages.length > 0 ? (
        <div className="space-y-2.5">
          {villages.slice(0, 8).map((v) => (
            <div key={v.villageId} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedVillageId(v.villageId)}
                  className="font-medium text-forest-dark hover:underline cursor-pointer truncate"
                >
                  {v.villageName}{' '}
                  <span className="font-normal text-ink-muted">({v.mandal})</span>
                </button>
                <span className="font-mono text-ink-secondary tabular-nums shrink-0">
                  {v.total} {isTe ? 'మొత్తం' : 'total'} ·{' '}
                  <span className="text-success">{v.resolved} {isTe ? 'పరిష్కారం' : 'resolved'}</span>
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded bg-border-soft">
                <span
                  style={{ width: `${(v.resolved / maxTotal) * 100}%` }}
                  className="bg-success"
                />
                <span
                  style={{ width: `${(v.inProgress / maxTotal) * 100}%` }}
                  className="bg-info"
                />
                <span
                  style={{ width: `${(v.pending / maxTotal) * 100}%` }}
                  className="bg-warning"
                />
                <span
                  style={{ width: `${(v.rejected / maxTotal) * 100}%` }}
                  className="bg-error"
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Detailed Village Comparison Table */}
      <div className="overflow-x-auto rounded-md border border-border-soft">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border-soft bg-canvas text-ink-secondary">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'గ్రామం' : 'Village'}</th>
              <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'మండలం' : 'Mandal'}</th>
              <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'జిల్లా' : 'District'}</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'మొత్తం' : 'Total'}</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పెండింగ్' : 'Pending'}</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పనిలో' : 'In Progress'}</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పరిష్కారం' : 'Resolved'}</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'సగటు సమయం' : 'Avg Resolution'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-soft">
            {villages.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3.5 py-8 text-center text-ink-muted">
                  {isTe ? 'సరిపోయే గ్రామాలు లేవు.' : 'No villages match the current filters.'}
                </td>
              </tr>
            ) : (
              villages.map((v) => (
                <tr key={v.villageId} className="hover:bg-sage-pale/35">
                  <td className="px-3.5 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => setSelectedVillageId(v.villageId)}
                      className="text-forest-dark hover:underline cursor-pointer"
                    >
                      {v.villageName}
                    </button>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-secondary">{v.mandal}</td>
                  <td className="px-3.5 py-2.5 text-ink-secondary">{v.district}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-forest-dark tabular-nums">
                    {v.total}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-warning tabular-nums">
                    {v.pending}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-info tabular-nums">
                    {v.inProgress}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-success tabular-nums">
                    {v.resolved}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-ink-secondary tabular-nums">
                    {formatDurationHours(v.averageResolutionHours)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
