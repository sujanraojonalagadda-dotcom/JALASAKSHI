import { useEffect, useState, type FormEvent } from 'react';
import { Crosshair, Loader2, X } from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  InfrastructureStatus,
  InfrastructureType,
  VillageRow,
  WardRow,
  WaterInfrastructureRow,
} from '../../types/database';
import {
  parseGeoJsonInput,
  saveWaterInfrastructure,
} from '../../services/gisMapService';
import {
  INFRASTRUCTURE_STATUS_META,
  INFRASTRUCTURE_TYPE_META,
} from './gisTheme';

interface InfrastructureFormDrawerProps {
  open: boolean;
  language: Language;
  villages: VillageRow[];
  wards: WardRow[];
  editingItem: WaterInfrastructureRow | null;
  pickedCoords: { lat: number; lng: number } | null;
  pickingOnMap: boolean;
  onStartPickOnMap: () => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const INFRA_TYPES: InfrastructureType[] = [
  'OVERHEAD_TANK',
  'HANDPUMP',
  'BOREWELL',
  'DISTRIBUTION_POINT',
  'TREATMENT_FACILITY',
  'PIPELINE',
];

const INFRA_STATUSES: InfrastructureStatus[] = [
  'FUNCTIONAL',
  'NON_FUNCTIONAL',
  'UNDER_MAINTENANCE',
  'UNKNOWN',
];

export function InfrastructureFormDrawer({
  open,
  language,
  villages,
  wards,
  editingItem,
  pickedCoords,
  pickingOnMap,
  onStartPickOnMap,
  onClose,
  onSaved,
}: InfrastructureFormDrawerProps) {
  const te = language === 'te';

  const [name, setName] = useState('');
  const [type, setType] = useState<InfrastructureType>('OVERHEAD_TANK');
  const [villageId, setVillageId] = useState('');
  const [wardId, setWardId] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');
  const [geoJsonStr, setGeoJsonStr] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<InfrastructureStatus>('UNKNOWN');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setName(editingItem.infrastructure_name);
      setType(editingItem.infrastructure_type);
      setVillageId(editingItem.village_id);
      setWardId(editingItem.ward_id ?? '');
      setLatStr(
        editingItem.latitude !== null ? String(editingItem.latitude) : ''
      );
      setLngStr(
        editingItem.longitude !== null ? String(editingItem.longitude) : ''
      );
      setGeoJsonStr(
        editingItem.geometry_geojson
          ? JSON.stringify(editingItem.geometry_geojson, null, 2)
          : ''
      );
      setDescription(editingItem.description ?? '');
      setStatus(editingItem.operational_status);
    } else {
      setName('');
      setType('OVERHEAD_TANK');
      setVillageId(villages[0]?.id ?? '');
      setWardId('');
      setLatStr('');
      setLngStr('');
      setGeoJsonStr('');
      setDescription('');
      setStatus('UNKNOWN');
    }
  }, [open, editingItem, villages]);

  useEffect(() => {
    if (pickedCoords && open) {
      setLatStr(pickedCoords.lat.toFixed(6));
      setLngStr(pickedCoords.lng.toFixed(6));
    }
  }, [pickedCoords, open]);

  if (!open) return null;

  const villageWards = wards.filter((w) => w.village_id === villageId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedLat = latStr.trim() === '' ? null : Number(latStr.trim());
    const parsedLng = lngStr.trim() === '' ? null : Number(lngStr.trim());
    if (
      (parsedLat !== null && !Number.isFinite(parsedLat)) ||
      (parsedLng !== null && !Number.isFinite(parsedLng))
    ) {
      setError(
        te
          ? 'సరైన అక్షాంశం మరియు రేఖాంశం సంఖ్యలను నమోదు చేయండి.'
          : 'Enter valid numeric latitude and longitude values.'
      );
      return;
    }

    const geoParsed = parseGeoJsonInput(geoJsonStr);
    if (geoParsed.error) {
      setError(geoParsed.error);
      return;
    }

    setSaving(true);
    const res = await saveWaterInfrastructure({
      id: editingItem?.id,
      infrastructure_name: name,
      infrastructure_type: type,
      village_id: villageId,
      ward_id: wardId || null,
      latitude: parsedLat,
      longitude: parsedLng,
      geometry_geojson: geoParsed.value,
      description: description || null,
      operational_status: status,
    });
    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    await onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end bg-forest-dark/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-border-soft bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-dark">
              {editingItem
                ? te
                  ? 'నీటి వసతి సవరణ'
                  : 'Edit Water Infrastructure'
                : te
                  ? 'నీటి వసతి నమోదు'
                  : 'Register Water Infrastructure'}
            </h3>
            <p className="text-xs text-ink-secondary">
              {te
                ? 'ధృవీకరించబడిన అసలు ఆస్తులు మరియు స్థాన వివరాలను మాత్రమే నమోదు చేయండి.'
                : 'Register verified assets and actual coordinates only.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-secondary transition hover:bg-sage-pale hover:text-forest-dark"
            aria-label={te ? 'మూసివేయి' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs text-error">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'పేరు' : 'Infrastructure Name'} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={te ? 'ఉదా: ప్రధాన ఓవర్‌హెడ్ ట్యాంక్' : 'e.g. Main Overhead Tank'}
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {te ? 'రకం' : 'Asset Type'} *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as InfrastructureType)}
                className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
              >
                {INFRA_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {te
                      ? INFRASTRUCTURE_TYPE_META[t].labelTe
                      : INFRASTRUCTURE_TYPE_META[t].labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {te ? 'పనితీరు స్థితి' : 'Operational Status'} *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InfrastructureStatus)}
                className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
              >
                {INFRA_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {te
                      ? INFRASTRUCTURE_STATUS_META[s].labelTe
                      : INFRASTRUCTURE_STATUS_META[s].labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {te ? 'గ్రామం / ఆవాసం' : 'Village / Habitation'} *
              </label>
              <select
                required
                value={villageId}
                onChange={(e) => {
                  setVillageId(e.target.value);
                  setWardId('');
                }}
                className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
              >
                <option value="">{te ? 'గ్రామాన్ని ఎంచుకోండి' : 'Select village'}</option>
                {villages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.village_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {te ? 'వార్డు (ఐచ్ఛికం)' : 'Ward (Optional)'}
              </label>
              <select
                value={wardId}
                onChange={(e) => setWardId(e.target.value)}
                className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
              >
                <option value="">{te ? 'వార్డు లేదు' : 'Not assigned'}</option>
                {villageWards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.ward_name
                      ? `${w.ward_number} — ${w.ward_name}`
                      : w.ward_number}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-border-soft bg-canvas p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                {te ? 'భౌగోళిక నిర్దేశాంకాలు' : 'Coordinates'}
              </span>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  pickingOnMap
                    ? 'border-forest bg-forest text-ink-white'
                    : 'border-border-soft bg-surface text-forest hover:bg-sage-pale'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {pickingOnMap
                  ? te
                    ? 'మ్యాప్‌పై క్లిక్ చేయండి...'
                    : 'Click on map...'
                  : te
                    ? 'మ్యాప్ నుండి ఎంచుకోండి'
                    : 'Pick on map'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  {te ? 'అక్షాంశం (Lat)' : 'Latitude'}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  placeholder="16.470000"
                  className="w-full rounded-md border border-border-soft bg-surface px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  {te ? 'రేఖాంశం (Lng)' : 'Longitude'}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  placeholder="80.620000"
                  className="w-full rounded-md border border-border-soft bg-surface px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-forest"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'వివరణ (ఐచ్ఛికం)' : 'Description (Optional)'}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                te
                  ? 'సామర్థ్యం, ల్యాండ్‌మార్క్ లేదా నిర్వహణ వివరాలు...'
                  : 'Capacity, landmark, or maintenance notes...'
              }
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te
                ? 'పైప్‌లైన్ / జ్యామితి GeoJSON (ఐచ్ఛికం)'
                : 'Pipeline / Geometry GeoJSON (Optional)'}
            </label>
            <textarea
              rows={3}
              value={geoJsonStr}
              onChange={(e) => setGeoJsonStr(e.target.value)}
              placeholder='{"type":"LineString","coordinates":[[lng,lat],[lng,lat]]}'
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-forest focus:bg-surface"
            />
            <p className="mt-1 text-[11px] text-ink-muted">
              {te
                ? 'బిందు ఆస్తులకు అక్షాంశం/రేఖాంశం లేదా పైప్‌లైన్‌లకు LineString GeoJSON ఇవ్వండి.'
                : 'Use lat/lng for point assets or GeoJSON LineString/Polygon for pipelines.'}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border-soft pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border-soft bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition hover:bg-canvas"
            >
              {te ? 'రద్దు' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-ink-white transition hover:bg-forest-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingItem
                ? te
                  ? 'మార్పులను సేవ్ చేయండి'
                  : 'Save Changes'
                : te
                  ? 'నమోదు చేయండి'
                  : 'Register Asset'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
