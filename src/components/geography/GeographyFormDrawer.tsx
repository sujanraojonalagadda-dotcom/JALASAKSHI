import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  type GeoLevel,
  type GeoStatus,
  type GeographyData,
  type GeographyMutationInput,
} from '../../services/geographyService';
import type { Language } from '../../types/app';
import { Button } from '../ui/Button';

export interface GeographyDrawerTarget {
  level: GeoLevel;
  id?: string | null;
  parentId?: string | null;
  gramPanchayatId?: string | null;
  name?: string;
  code?: string;
  pincode?: string;
  wardNumber?: string;
  habitationType?: 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA';
  status?: GeoStatus;
}

export interface GeographyFormDrawerProps {
  target: GeographyDrawerTarget | null;
  data: GeographyData;
  language: Language;
  isSaving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: GeographyMutationInput) => Promise<void>;
}

const LEVEL_TITLES: Record<GeoLevel, { en: string; te: string }> = {
  state: { en: 'State', te: 'రాష్ట్రం' },
  district: { en: 'District', te: 'జిల్లా' },
  mandal: { en: 'Mandal', te: 'మండలం' },
  gram_panchayat: { en: 'Gram Panchayat', te: 'గ్రామ పంచాయతీ' },
  village: { en: 'Village / Habitation', te: 'గ్రామం / హ్యాబిటేషన్' },
  ward: { en: 'Ward', te: 'వార్డు' },
};

export function GeographyFormDrawer({
  target,
  data,
  language,
  isSaving,
  error,
  onClose,
  onSubmit,
}: GeographyFormDrawerProps) {
  const isTe = language === 'te';
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentId, setParentId] = useState('');
  const [gramPanchayatId, setGramPanchayatId] = useState('');
  const [pincode, setPincode] = useState('');
  const [wardNumber, setWardNumber] = useState('');
  const [habitationType, setHabitationType] = useState<'VILLAGE' | 'HABITATION' | 'LOCAL_AREA'>('VILLAGE');
  const [status, setStatus] = useState<GeoStatus>('ACTIVE');

  useEffect(() => {
    if (!target) return;
    setName(target.name ?? '');
    setCode(target.code ?? '');
    setParentId(target.parentId ?? '');
    setGramPanchayatId(target.gramPanchayatId ?? '');
    setPincode(target.pincode ?? '');
    setWardNumber(target.wardNumber ?? '');
    setHabitationType(target.habitationType ?? 'VILLAGE');
    setStatus(target.status ?? 'ACTIVE');
  }, [target]);

  if (!target) return null;

  const isEdit = Boolean(target.id);
  const title = `${isEdit ? (isTe ? 'సవరించండి:' : 'Edit') : (isTe ? 'జోడించండి:' : 'Add')} ${LEVEL_TITLES[target.level][language]}`;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    let stateText = '';
    let districtText = '';
    let mandalText = '';
    if (target.level === 'village' && parentId) {
      const m = data.mandals.find((row) => row.id === parentId);
      const d = m ? data.districts.find((row) => row.id === m.district_id) : undefined;
      const s = d ? data.states.find((row) => row.id === d.state_id) : undefined;
      mandalText = m?.mandal_name ?? '';
      districtText = d?.district_name ?? '';
      stateText = s?.state_name ?? '';
    }

    await onSubmit({
      level: target.level,
      id: target.id ?? null,
      parentId: parentId || null,
      gramPanchayatId: gramPanchayatId || null,
      name,
      code,
      pincode,
      wardNumber,
      habitationType,
      status,
      stateText,
      districtText,
      mandalText,
    });
  };

  const gpsForMandal =
    target.level === 'village' && parentId
      ? data.gramPanchayats.filter((gp) => gp.mandal_id === parentId)
      : data.gramPanchayats;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest-dark/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="geo-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-border-soft bg-surface shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-4">
          <h3 id="geo-drawer-title" className="font-display text-lg font-bold text-forest-dark">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTe ? 'మూసివేయండి' : 'Close'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-soft text-ink-secondary hover:bg-sage-pale cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
            {error ? (
              <div role="alert" className="rounded-md border border-error/40 bg-error/10 p-3 text-xs text-error">
                {error}
              </div>
            ) : null}

            {/* Parent selectors */}
            {target.level === 'district' ? (
              <Field label={isTe ? 'రాష్ట్రం *' : 'Parent State *'}>
                <select
                  required
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'ఎంచుకోండి' : 'Select state'}</option>
                  {data.states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.state_name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {target.level === 'mandal' ? (
              <Field label={isTe ? 'జిల్లా *' : 'Parent District *'}>
                <select
                  required
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'ఎంచుకోండి' : 'Select district'}</option>
                  {data.districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.district_name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {target.level === 'gram_panchayat' || target.level === 'village' ? (
              <Field label={isTe ? 'మండలం *' : 'Parent Mandal *'}>
                <select
                  required
                  value={parentId}
                  onChange={(e) => {
                    setParentId(e.target.value);
                    if (target.level === 'village') setGramPanchayatId('');
                  }}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'ఎంచుకోండి' : 'Select mandal'}</option>
                  {data.mandals.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.mandal_name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {target.level === 'village' ? (
              <Field label={isTe ? 'గ్రామ పంచాయతీ (ఐచ్ఛికం)' : 'Gram Panchayat (optional until confirmed)'}>
                <select
                  value={gramPanchayatId}
                  onChange={(e) => setGramPanchayatId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">
                    {isTe ? 'పెండింగ్ / కేటాయించబడలేదు' : 'Pending / not yet assigned'}
                  </option>
                  {gpsForMandal.map((gp) => (
                    <option key={gp.id} value={gp.id}>
                      {gp.panchayat_name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {target.level === 'ward' ? (
              <Field label={isTe ? 'గ్రామం *' : 'Parent Village *'}>
                <select
                  required
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'ఎంచుకోండి' : 'Select village'}</option>
                  {data.villages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name} ({v.mandal})
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {/* Ward number */}
            {target.level === 'ward' ? (
              <Field label={isTe ? 'వార్డు సంఖ్య *' : 'Ward Number *'}>
                <input
                  type="text"
                  required
                  value={wardNumber}
                  onChange={(e) => setWardNumber(e.target.value)}
                  placeholder={isTe ? 'ఉదా: 1, 2, W-03' : 'e.g., 1, 2, W-03'}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>
            ) : null}

            {/* Name */}
            <Field
              label={
                target.level === 'ward'
                  ? isTe
                    ? 'వార్డు పేరు (ఐచ్ఛికం)'
                    : 'Ward Name (optional)'
                  : `${LEVEL_TITLES[target.level][language]} ${isTe ? 'పేరు *' : 'Name *'}`
              }
            >
              <input
                type="text"
                required={target.level !== 'ward'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </Field>

            {/* Code for State/District/Mandal/GP */}
            {target.level !== 'village' && target.level !== 'ward' ? (
              <Field label={isTe ? 'అధికారిక కోడ్ (ఐచ్ఛికం)' : 'Official Code (optional)'}>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 font-mono text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>
            ) : null}

            {/* PIN & Habitation type for Village */}
            {target.level === 'village' ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label={isTe ? 'పిన్ కోడ్ *' : 'PIN Code *'}>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 font-mono text-sm text-ink focus:border-forest focus:outline-none"
                  />
                </Field>
                <Field label={isTe ? 'రకం' : 'Type'}>
                  <select
                    value={habitationType}
                    onChange={(e) =>
                      setHabitationType(
                        e.target.value as 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA'
                      )
                    }
                    className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                  >
                    <option value="VILLAGE">{isTe ? 'గ్రామం' : 'Village'}</option>
                    <option value="HABITATION">{isTe ? 'హ్యాబిటేషన్' : 'Habitation'}</option>
                    <option value="LOCAL_AREA">{isTe ? 'స్థానిక ప్రాంతం' : 'Local Area'}</option>
                  </select>
                </Field>
              </div>
            ) : null}

            {/* Status */}
            <Field label={isTe ? 'స్థితి' : 'Status'}>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GeoStatus)}
                className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
              >
                <option value="ACTIVE">{isTe ? 'చురుకుగా ఉంది' : 'Active'}</option>
                <option value="INACTIVE">{isTe ? 'నిష్క్రియంగా ఉంది' : 'Inactive'}</option>
              </select>
            </Field>
          </div>

          <div className="flex justify-end gap-2 border-t border-border-soft bg-canvas px-5 py-3">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              {isTe ? 'రద్దు' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={isSaving}>
              {isSaving
                ? isTe
                  ? 'సేవ్ అవుతోంది...'
                  : 'Saving...'
                : isEdit
                  ? isTe
                    ? 'మార్పులు సేవ్ చేయండి'
                    : 'Save Changes'
                  : isTe
                    ? 'సృష్టించండి'
                    : 'Create'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-ink-secondary">{label}</span>
      {children}
    </label>
  );
}
