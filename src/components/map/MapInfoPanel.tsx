import {
  AlertTriangle,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  VillageRow,
  WardRow,
  WaterInfrastructureRow,
} from '../../types/database';
import type { GisComplaintItem } from '../../services/gisMapService';
import {
  COMPLAINT_MARKER_LEGEND,
  getComplaintStatusVisual,
  INFRASTRUCTURE_STATUS_META,
  INFRASTRUCTURE_TYPE_META,
} from './gisTheme';

interface MapInfoPanelProps {
  language: Language;
  selectedComplaint: GisComplaintItem | null;
  selectedCluster: GisComplaintItem[] | null;
  selectedInfra: WaterInfrastructureRow | null;
  villagesById: Map<string, VillageRow>;
  wardsById: Map<string, WardRow>;
  mappedComplaintsCount: number;
  unmappedComplaintsCount: number;
  infrastructureCount: number;
  wardsTotalCount: number;
  wardsWithGeometryCount: number;
  onCloseSelection: () => void;
  onSelectComplaint: (item: GisComplaintItem) => void;
  onOpenComplaint: (complaintId: string) => void;
  onEditInfra: (item: WaterInfrastructureRow) => void;
  onRequestDeleteInfra: (item: WaterInfrastructureRow) => void;
}

export function MapInfoPanel({
  language,
  selectedComplaint,
  selectedCluster,
  selectedInfra,
  villagesById,
  wardsById,
  mappedComplaintsCount,
  unmappedComplaintsCount,
  infrastructureCount,
  wardsTotalCount,
  wardsWithGeometryCount,
  onCloseSelection,
  onSelectComplaint,
  onOpenComplaint,
  onEditInfra,
  onRequestDeleteInfra,
}: MapInfoPanelProps) {
  const te = language === 'te';

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <aside className="flex h-full flex-col divide-y divide-border-soft rounded-xl border border-border-soft bg-surface">
      {/* Selection Inspector */}
      {selectedComplaint && (
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-semibold text-forest">
                {selectedComplaint.complaint_number}
              </span>
              <h3 className="mt-0.5 font-display text-base font-bold text-forest-dark">
                {selectedComplaint.complaint_category}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCloseSelection}
              className="rounded-md p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              aria-label={te ? 'మూసివేయి' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span
              className={`rounded-md px-2 py-0.5 font-semibold ${
                getComplaintStatusVisual(selectedComplaint.status).badgeClass
              }`}
            >
              {selectedComplaint.status}
            </span>
            <span className="rounded-md bg-sage-pale px-2 py-0.5 font-semibold text-forest-dark">
              {selectedComplaint.priority}
            </span>
          </div>

          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">{te ? 'గ్రామం' : 'Village'}</dt>
              <dd className="font-medium text-ink text-right">
                {villagesById.get(selectedComplaint.village_id)?.village_name ?? '—'}
              </dd>
            </div>
            {selectedComplaint.landmark && (
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">{te ? 'ల్యాండ్‌మార్క్' : 'Landmark'}</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedComplaint.landmark}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">{te ? 'నమోదు తేదీ' : 'Reported Date'}</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatDate(selectedComplaint.submitted_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">{te ? 'కేటాయించిన సిబ్బంది' : 'Assigned Worker'}</dt>
              <dd className="font-medium text-ink text-right">
                {selectedComplaint.assigned_worker_name ??
                  (te ? 'ఇంకా కేటాయించబడలేదు' : 'Unassigned')}
              </dd>
            </div>
          </dl>

          <p className="mt-3 rounded-lg bg-canvas p-2.5 text-xs leading-relaxed text-ink-secondary">
            {selectedComplaint.description.length > 160
              ? `${selectedComplaint.description.slice(0, 160)}...`
              : selectedComplaint.description}
          </p>

          <button
            type="button"
            onClick={() => onOpenComplaint(selectedComplaint.id)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-forest px-3 py-2 text-xs font-semibold text-ink-white transition hover:bg-forest-dark"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {te ? 'ఫిర్యాదు వివరాలు చూడండి' : 'View Complaint'}
          </button>
        </div>
      )}

      {selectedCluster && selectedCluster.length > 0 && !selectedComplaint && (
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-forest">
                {te ? 'ఫిర్యాదు సమూహం' : 'Complaint Cluster'}
              </span>
              <h3 className="mt-0.5 font-display text-base font-bold text-forest-dark">
                {selectedCluster.length}{' '}
                {te ? 'నమోదు చేసిన ఫిర్యాదులు' : 'Reported Complaints'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCloseSelection}
              className="rounded-md p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              aria-label={te ? 'మూసివేయి' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-2 text-[11px] text-ink-secondary">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <span>
              {te
                ? 'ఈ సమూహం భౌగోళికంగా నమోదు చేసిన ఫిర్యాదుల సంఖ్యను మాత్రమే సూచిస్తుంది. ఇది పైప్‌లైన్ లీక్ లేదా నీటి కలుషితానికి రుజువు కాదు.'
                : 'A cluster only shows geographical concentration of reported complaints. It does not prove a pipeline leak or water contamination.'}
            </span>
          </div>

          <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {selectedCluster.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectComplaint(item)}
                className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-left transition hover:border-forest hover:bg-sage-pale/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-forest">
                    {item.complaint_number}
                  </span>
                  <span className="text-[10px] font-medium text-ink-secondary">
                    {item.status}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-ink">
                  {item.complaint_category}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedInfra && !selectedComplaint && !selectedCluster && (
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-info">
                {te
                  ? INFRASTRUCTURE_TYPE_META[selectedInfra.infrastructure_type].labelTe
                  : INFRASTRUCTURE_TYPE_META[selectedInfra.infrastructure_type].labelEn}
              </span>
              <h3 className="mt-0.5 font-display text-base font-bold text-forest-dark">
                {selectedInfra.infrastructure_name}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCloseSelection}
              className="rounded-md p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              aria-label={te ? 'మూసివేయి' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2">
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                INFRASTRUCTURE_STATUS_META[selectedInfra.operational_status].badgeClass
              }`}
            >
              {te
                ? INFRASTRUCTURE_STATUS_META[selectedInfra.operational_status].labelTe
                : INFRASTRUCTURE_STATUS_META[selectedInfra.operational_status].labelEn}
            </span>
          </div>

          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">{te ? 'గ్రామం' : 'Village'}</dt>
              <dd className="font-medium text-ink">
                {villagesById.get(selectedInfra.village_id)?.village_name ?? '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">{te ? 'వార్డు' : 'Ward'}</dt>
              <dd className="font-medium text-ink">
                {selectedInfra.ward_id
                  ? wardsById.get(selectedInfra.ward_id)?.ward_number ?? '—'
                  : te
                    ? 'కేటాయించబడలేదు'
                    : 'Not assigned'}
              </dd>
            </div>
            {selectedInfra.latitude !== null && selectedInfra.longitude !== null && (
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">{te ? 'నిర్దేశాంకాలు' : 'Coordinates'}</dt>
                <dd className="font-mono text-[11px] font-medium text-ink">
                  {selectedInfra.latitude.toFixed(5)}, {selectedInfra.longitude.toFixed(5)}
                </dd>
              </div>
            )}
          </dl>

          {selectedInfra.description && (
            <p className="mt-3 rounded-lg bg-canvas p-2.5 text-xs text-ink-secondary">
              {selectedInfra.description}
            </p>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onEditInfra(selectedInfra)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3 py-1.5 text-xs font-semibold text-forest transition hover:bg-sage-pale"
            >
              <Pencil className="h-3.5 w-3.5" />
              {te ? 'సవరించు' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteInfra(selectedInfra)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-error/30 bg-error/10 px-3 py-1.5 text-xs font-semibold text-error transition hover:bg-error/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {te ? 'తొలగించు' : 'Delete'}
            </button>
          </div>
        </div>
      )}

      {/* Map Information & Summary */}
      <div className="p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
          <Info className="h-3.5 w-3.5 text-forest" />
          {te ? 'మ్యాప్ సమాచారం' : 'Map Information'}
        </div>

        <dl className="mt-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-ink-secondary">
              {te ? 'మ్యాప్‌పై ఫిర్యాదులు' : 'Mapped complaints'}
            </dt>
            <dd className="font-mono font-semibold text-forest-dark tabular-nums">
              {mappedComplaintsCount}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-ink-secondary">
              {te ? 'నిర్దేశాంకాలు లేని ఫిర్యాదులు' : 'Complaints without coordinates'}
            </dt>
            <dd className="font-mono font-semibold text-ink-secondary tabular-nums">
              {unmappedComplaintsCount}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-ink-secondary">
              {te ? 'నమోదు చేసిన నీటి వసతులు' : 'Registered infrastructure'}
            </dt>
            <dd className="font-mono font-semibold text-forest-dark tabular-nums">
              {infrastructureCount}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-ink-secondary">
              {te ? 'సరిహద్దు ఉన్న వార్డులు' : 'Wards with geometry'}
            </dt>
            <dd className="font-mono font-semibold text-forest-dark tabular-nums">
              {wardsWithGeometryCount} / {wardsTotalCount}
            </dd>
          </div>
        </dl>

        {wardsWithGeometryCount === 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-border-soft bg-canvas p-2.5 text-[11px] text-ink-secondary">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
            <span>
              {te
                ? 'వార్డు సరిహద్దు GeoJSON డేటా ఇంకా నమోదు చేయబడలేదు. ఊహాత్మక సరిహద్దులు గీయబడలేదు.'
                : 'Official ward boundary geometry has not yet been registered. No imaginary boundaries are drawn.'}
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
          <Layers className="h-3.5 w-3.5 text-forest" />
          {te ? 'మార్కర్ సూచిక' : 'Legend'}
        </div>

        <p className="mt-2.5 text-[11px] font-semibold text-ink-secondary">
          {te ? 'ఫిర్యాదు స్థితి మార్కర్లు' : 'Water Complaint Status'}
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {COMPLAINT_MARKER_LEGEND.map((item) => (
            <li key={item.key} className="flex items-center gap-2 text-xs text-ink">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-full border border-surface shadow-sm"
                style={{ backgroundColor: item.colorVar }}
              />
              <span>{te ? item.labelTe : item.labelEn}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-[11px] font-semibold text-ink-secondary">
          {te ? 'నీటి వసతుల గుర్తులు' : 'Water Infrastructure Types'}
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {Object.entries(INFRASTRUCTURE_TYPE_META).map(([type, meta]) => (
            <li key={type} className="flex items-center gap-2 text-xs text-ink">
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-forest bg-surface font-display text-[9px] font-bold text-forest-dark">
                {meta.glyph}
              </span>
              <span>{te ? meta.labelTe : meta.labelEn}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
