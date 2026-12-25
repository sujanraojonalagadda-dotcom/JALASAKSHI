import { Info } from 'lucide-react';
import {
  formatDurationHours,
  type CategoryAnalyticsItem,
  type WorkerPerformanceItem,
} from '../../services/analyticsService';
import type { Language } from '../../types/app';

export interface CategoryAndWorkerSectionProps {
  language: Language;
  categories: CategoryAnalyticsItem[];
  workers: WorkerPerformanceItem[];
}

export function CategoryAndWorkerSection({
  language,
  categories,
  workers,
}: CategoryAndWorkerSectionProps) {
  const isTe = language === 'te';

  return (
    <div className="space-y-4">
      {/* Category Analysis */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'ఫిర్యాదు వర్గాల విశ్లేషణ' : 'Complaint Category Analysis'}
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {isTe
              ? 'ప్రతి వర్గంలో వచ్చిన ఫిర్యాదులు, శాతం, పరిష్కారం మరియు పెండింగ్ సంఖ్యలు.'
              : 'Count, percentage share, resolved count, and pending count by reported category.'}
          </p>
        </div>

        <p className="flex items-start gap-2 rounded-md border border-border-soft bg-canvas px-3 py-2 text-[11px] text-ink-secondary">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
          <span>
            {isTe
              ? 'నీటి కలుషితం ఫిర్యాదులు నివాసితుల అంచనాలు మాత్రమే. శాస్త్రీయ ల్యాబ్ పరీక్షల ద్వారా ధృవీకరించబడినవి కావు.'
              : 'Reported water contamination concerns reflect citizen observations only and are not scientifically verified laboratory results.'}
          </span>
        </p>

        {categories.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">
            {isTe ? 'ఈ కాలపరిమితిలో ఫిర్యాదులు లేవు.' : 'No category data available in this date range.'}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border-soft">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-soft bg-canvas text-ink-secondary">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'వర్గం' : 'Category'}</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'సంఖ్య' : 'Count'}</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'శాతం' : '% of Total'}</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పరిష్కారం' : 'Resolved'}</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పెండింగ్' : 'Pending'}</th>
                  <th className="px-3.5 py-2.5 font-semibold w-40">{isTe ? 'వాటా' : 'Share'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {categories.map((cat) => (
                  <tr key={cat.category} className="hover:bg-sage-pale/30">
                    <td className="px-3.5 py-2.5 font-medium text-forest-dark">
                      {cat.category}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-forest-dark">
                      {cat.total}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-ink-secondary">
                      {cat.percentage}%
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-success">
                      {cat.resolved}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-warning">
                      {cat.pending}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="h-2 w-full overflow-hidden rounded bg-border-soft">
                        <div
                          style={{ width: `${cat.percentage}%` }}
                          className="h-full bg-forest"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Worker Performance Analytics */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'ఫీల్డ్ వర్కర్ పనితీరు విశ్లేషణ' : 'Field Worker Performance Analytics'}
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {isTe
              ? 'వాస్తవ అసైన్‌మెంట్‌లు మరియు పరిష్కార తేదీల ఆధారంగా లెక్కించబడిన సంఖ్యలు.'
              : 'Computed strictly from actual worker_assignments and Resolved status-history timestamps.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-md border border-border-soft">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-soft bg-canvas text-ink-secondary">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'వర్కర్ పేరు' : 'Worker Name'}</th>
                <th className="px-3.5 py-2.5 font-semibold">{isTe ? 'గ్రామం' : 'Village'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'మొత్తం పనులు' : 'Total Assignments'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'స్వీకరించినవి' : 'Accepted'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'తిరస్కరించినవి' : 'Declined'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పూర్తి సమర్పణ' : 'Completion Submitted'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'పరిష్కారం' : 'Resolved'}</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">{isTe ? 'సగటు సమయం' : 'Avg Resolution'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {workers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3.5 py-8 text-center text-ink-muted">
                    {isTe
                      ? 'డేటాబేస్‌లో ఫీల్డ్ వర్కర్ ప్రొఫైల్‌లు లేవు.'
                      : 'No field worker profiles found in Supabase yet.'}
                  </td>
                </tr>
              ) : (
                workers.map((w) => (
                  <tr key={w.workerId} className="hover:bg-sage-pale/30">
                    <td className="px-3.5 py-2.5 font-medium text-forest-dark">
                      {w.workerName}
                    </td>
                    <td className="px-3.5 py-2.5 text-ink-secondary">
                      {w.villageName || '—'}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-forest-dark">
                      {w.totalAssignments}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-info">
                      {w.acceptedAssignments}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-error">
                      {w.declinedAssignments}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-forest">
                      {w.completionSubmitted}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-success">
                      {w.resolvedComplaints}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-ink-secondary">
                      {formatDurationHours(w.averageResolutionHours)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
