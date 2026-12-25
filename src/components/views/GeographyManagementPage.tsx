import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  ChevronDown,
  ChevronRight,
  Edit3,
  Globe,
  Home,
  Info,
  Landmark,
  Layers,
  Map,
  MapPin,
  Plus,
  Power,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  geographyService,
  type GeoLevel,
  type GeoStatus,
  type GeographyData,
  type GeographyMutationInput,
} from '../../services/geographyService';
import type { Language } from '../../types/app';
import {
  GeographyFormDrawer,
  type GeographyDrawerTarget,
} from '../geography/GeographyFormDrawer';
import { Button } from '../ui/Button';

export interface GeographyManagementPageProps {
  language: Language;
}

export function GeographyManagementPage({
  language,
}: GeographyManagementPageProps) {
  const isTe = language === 'te';

  const [data, setData] = useState<GeographyData>({
    states: [],
    districts: [],
    mandals: [],
    gramPanchayats: [],
    villages: [],
    wards: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [breadcrumb, setBreadcrumb] = useState<string[]>([]);
  const [drawerTarget, setDrawerTarget] = useState<GeographyDrawerTarget | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await geographyService.fetchAll();
    setData(res.data);
    setError(res.error);
    setMigrationPending(res.migrationPending);
    // Auto-expand top level states so hierarchy is immediately readable
    setExpandedIds((prev) => {
      if (prev.size > 0) return prev;
      const next = new Set<string>();
      res.data.states.forEach((s) => next.add(`state:${s.id}`));
      res.data.districts.forEach((d) => next.add(`district:${d.id}`));
      res.data.mandals.forEach((m) => next.add(`mandal:${m.id}`));
      return next;
    });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleExpand = (key: string, trail: string[]) => {
    setBreadcrumb(trail);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const openDrawer = (target: GeographyDrawerTarget) => {
    setDrawerError(null);
    setDrawerTarget(target);
  };

  const handleSave = async (input: GeographyMutationInput) => {
    setIsSaving(true);
    setDrawerError(null);
    const res = await geographyService.saveRecord(input);
    setIsSaving(false);
    if (res.error) {
      setDrawerError(res.error);
      return;
    }
    setDrawerTarget(null);
    await loadData();
  };

  const handleToggleStatus = async (level: GeoLevel, id: string, current: GeoStatus) => {
    const next: GeoStatus = current === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const res = await geographyService.toggleStatus(level, id, next);
    if (res.error) {
      setError(res.error);
      return;
    }
    await loadData();
  };

  const q = searchQuery.trim().toLowerCase();

  const summaryCards = [
    { label: isTe ? 'రాష్ట్రాలు' : 'States', value: data.states.length, icon: Globe },
    { label: isTe ? 'జిల్లాలు' : 'Districts', value: data.districts.length, icon: Map },
    { label: isTe ? 'మండలాలు' : 'Mandals', value: data.mandals.length, icon: Landmark },
    {
      label: isTe ? 'గ్రామ పంచాయతీలు' : 'Gram Panchayats',
      value: data.gramPanchayats.length,
      icon: Building2,
    },
    {
      label: isTe ? 'గ్రామాలు / హ్యాబిటేషన్లు' : 'Villages / Habitations',
      value: data.villages.length,
      icon: Home,
    },
    { label: isTe ? 'వార్డులు' : 'Wards', value: data.wards.length, icon: Layers },
  ];

  const matchingStates = useMemo(() => {
    if (!q) return data.states;
    return data.states.filter((s) => {
      if (s.state_name.toLowerCase().includes(q)) return true;
      const dists = data.districts.filter((d) => d.state_id === s.id);
      if (dists.some((d) => d.district_name.toLowerCase().includes(q))) return true;
      const distIds = new Set(dists.map((d) => d.id));
      const mandals = data.mandals.filter((m) => distIds.has(m.district_id));
      if (mandals.some((m) => m.mandal_name.toLowerCase().includes(q))) return true;
      const mandalIds = new Set(mandals.map((m) => m.id));
      const gps = data.gramPanchayats.filter((g) => mandalIds.has(g.mandal_id));
      if (gps.some((g) => g.panchayat_name.toLowerCase().includes(q))) return true;
      const vills = data.villages.filter(
        (v) => v.mandal_id && mandalIds.has(v.mandal_id)
      );
      if (vills.some((v) => v.village_name.toLowerCase().includes(q))) return true;
      const villIds = new Set(vills.map((v) => v.id));
      return data.wards.some(
        (w) =>
          villIds.has(w.village_id) &&
          (w.ward_number.toLowerCase().includes(q) ||
            (w.ward_name ?? '').toLowerCase().includes(q))
      );
    });
  }, [data, q]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {isTe ? 'గ్రామం & పంచాయతీ భౌగోళిక నిర్వహణ' : 'Village & Panchayat Management'}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {isTe
              ? 'రాష్ట్రం → జిల్లా → మండలం → గ్రామ పంచాయతీ → గ్రామం → వార్డు స్థాయిల అనుసంధానం.'
              : 'Relational hierarchy: State → District → Mandal → Gram Panchayat → Village / Habitation → Ward.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            disabled={isLoading}
            onClick={() => void loadData()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          {!migrationPending ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => openDrawer({ level: 'state', status: 'ACTIVE' })}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              {isTe ? 'రాష్ట్రం జోడించండి' : 'Add State'}
            </Button>
          ) : null}
        </div>
      </div>

      {migrationPending ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-forest-dark"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            {isTe
              ? 'భౌగోళిక పట్టికలను ప్రారంభించడానికి Supabase SQL ఎడిటర్‌లో 20261225_geography_hierarchy.sql మైగ్రేషన్‌ను రన్ చేయండి.'
              : 'Run supabase/migrations/20261225_geography_hierarchy.sql in Supabase SQL Editor to create the State/District/Mandal/Gram Panchayat/Ward hierarchy tables while preserving existing villages.'}
          </p>
        </div>
      ) : null}

      {/* Summary cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-border-soft bg-surface p-4 flex flex-col justify-between gap-2.5"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-sage-pale text-forest">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-2xl font-bold text-forest-dark tabular-nums">
                  {isLoading ? '—' : card.value.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary leading-snug">
                  {card.label}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Search & Breadcrumb */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isTe
                ? 'రాష్ట్రం, జిల్లా, మండలం, పంచాయతీ, గ్రామం లేదా వార్డుతో వెతకండి...'
                : 'Search state, district, mandal, Gram Panchayat, village, or ward...'
            }
            className="h-10 w-full rounded-md border border-border-soft bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
          />
        </div>

        {breadcrumb.length > 0 ? (
          <nav aria-label="Hierarchy breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            {breadcrumb.map((part, idx) => (
              <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 ? <ChevronRight className="h-3 w-3 text-ink-muted" aria-hidden="true" /> : null}
                <span className={idx === breadcrumb.length - 1 ? 'font-semibold text-forest-dark' : ''}>
                  {part}
                </span>
              </span>
            ))}
          </nav>
        ) : null}
      </section>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-error/40 bg-error/10 p-3.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Expandable Hierarchy Tree */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 sm:p-5">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded-md bg-canvas animate-pulse" />
            ))}
          </div>
        ) : migrationPending ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {isTe ? 'ప్రస్తుతం ఉన్న గ్రామాలు' : 'Existing Villages (pre-migration)'}
            </p>
            {data.villages.length === 0 ? (
              <p className="text-sm text-ink-secondary py-6 text-center">
                {isTe ? 'గ్రామాలు లేవు.' : 'No villages found.'}
              </p>
            ) : (
              <ul className="divide-y divide-border-soft rounded-md border border-border-soft">
                {data.villages.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                    <span className="font-semibold text-forest-dark">{v.village_name}</span>
                    <span className="text-xs text-ink-secondary">
                      {v.mandal}, {v.district}, {v.state} · {v.pincode}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : matchingStates.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Globe className="mx-auto h-7 w-7 text-forest" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {isTe ? 'భౌగోళిక రికార్డులు లేవు' : 'No geography records found'}
            </h3>
            <p className="text-xs text-ink-secondary">
              {isTe
                ? 'పై బటన్ ద్వారా మొదటి రాష్ట్రాన్ని జోడించండి.'
                : 'Add a state to start building the geographical hierarchy.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {matchingStates.map((state) => {
              const sKey = `state:${state.id}`;
              const sOpen = expandedIds.has(sKey);
              const districts = data.districts.filter((d) => d.state_id === state.id);

              return (
                <div key={state.id} className="rounded-lg border border-border-soft bg-canvas/50 p-3 space-y-2">
                  <NodeRow
                    icon={Globe}
                    name={state.state_name}
                    meta={state.state_code || undefined}
                    status={state.status}
                    expanded={sOpen}
                    onToggle={() => toggleExpand(sKey, [state.state_name])}
                    addLabel={isTe ? 'జిల్లా' : 'District'}
                    onAdd={() =>
                      openDrawer({ level: 'district', parentId: state.id, status: 'ACTIVE' })
                    }
                    onEdit={() =>
                      openDrawer({
                        level: 'state',
                        id: state.id,
                        name: state.state_name,
                        code: state.state_code ?? '',
                        status: state.status,
                      })
                    }
                    onToggleStatus={() => void handleToggleStatus('state', state.id, state.status)}
                    language={language}
                  />

                  {sOpen ? (
                    <div className="ml-4 space-y-2 border-l border-border-soft pl-3 sm:ml-6 sm:pl-4">
                      {districts.length === 0 ? (
                        <EmptyLine text={isTe ? 'జిల్లాలు లేవు.' : 'No districts yet.'} />
                      ) : (
                        districts.map((dist) => {
                          const dKey = `district:${dist.id}`;
                          const dOpen = expandedIds.has(dKey);
                          const mandals = data.mandals.filter((m) => m.district_id === dist.id);

                          return (
                            <div key={dist.id} className="rounded-md border border-border-soft bg-surface p-2.5 space-y-2">
                              <NodeRow
                                icon={Map}
                                name={dist.district_name}
                                meta={dist.district_code || undefined}
                                status={dist.status}
                                expanded={dOpen}
                                onToggle={() =>
                                  toggleExpand(dKey, [state.state_name, dist.district_name])
                                }
                                addLabel={isTe ? 'మండలం' : 'Mandal'}
                                onAdd={() =>
                                  openDrawer({ level: 'mandal', parentId: dist.id, status: 'ACTIVE' })
                                }
                                onEdit={() =>
                                  openDrawer({
                                    level: 'district',
                                    id: dist.id,
                                    parentId: dist.state_id,
                                    name: dist.district_name,
                                    code: dist.district_code ?? '',
                                    status: dist.status,
                                  })
                                }
                                onToggleStatus={() =>
                                  void handleToggleStatus('district', dist.id, dist.status)
                                }
                                language={language}
                              />

                              {dOpen ? (
                                <div className="ml-4 space-y-2 border-l border-border-soft pl-3 sm:pl-4">
                                  {mandals.length === 0 ? (
                                    <EmptyLine text={isTe ? 'మండలాలు లేవు.' : 'No mandals yet.'} />
                                  ) : (
                                    mandals.map((mandal) => {
                                      const mKey = `mandal:${mandal.id}`;
                                      const mOpen = expandedIds.has(mKey);
                                      const gps = data.gramPanchayats.filter(
                                        (gp) => gp.mandal_id === mandal.id
                                      );
                                      const unassignedVillages = data.villages.filter(
                                        (v) => v.mandal_id === mandal.id && !v.gram_panchayat_id
                                      );

                                      return (
                                        <div key={mandal.id} className="rounded-md border border-border-soft bg-canvas/50 p-2.5 space-y-2">
                                          <NodeRow
                                            icon={Landmark}
                                            name={mandal.mandal_name}
                                            meta={mandal.mandal_code || undefined}
                                            status={mandal.status}
                                            expanded={mOpen}
                                            onToggle={() =>
                                              toggleExpand(mKey, [
                                                state.state_name,
                                                dist.district_name,
                                                mandal.mandal_name,
                                              ])
                                            }
                                            addLabel={isTe ? 'పంచాయతీ' : 'GP'}
                                            onAdd={() =>
                                              openDrawer({
                                                level: 'gram_panchayat',
                                                parentId: mandal.id,
                                                status: 'ACTIVE',
                                              })
                                            }
                                            secondaryAddLabel={isTe ? 'గ్రామం' : 'Village'}
                                            onSecondaryAdd={() =>
                                              openDrawer({
                                                level: 'village',
                                                parentId: mandal.id,
                                                status: 'ACTIVE',
                                              })
                                            }
                                            onEdit={() =>
                                              openDrawer({
                                                level: 'mandal',
                                                id: mandal.id,
                                                parentId: mandal.district_id,
                                                name: mandal.mandal_name,
                                                code: mandal.mandal_code ?? '',
                                                status: mandal.status,
                                              })
                                            }
                                            onToggleStatus={() =>
                                              void handleToggleStatus('mandal', mandal.id, mandal.status)
                                            }
                                            language={language}
                                          />

                                          {mOpen ? (
                                            <div className="ml-4 space-y-2 border-l border-border-soft pl-3 sm:pl-4">
                                              {gps.map((gp) => {
                                                const gpKey = `gp:${gp.id}`;
                                                const gpOpen = expandedIds.has(gpKey);
                                                const gpVillages = data.villages.filter(
                                                  (v) => v.gram_panchayat_id === gp.id
                                                );
                                                return (
                                                  <div key={gp.id} className="rounded border border-border-soft bg-surface p-2 space-y-1.5">
                                                    <NodeRow
                                                      icon={Building2}
                                                      name={gp.panchayat_name}
                                                      meta={gp.panchayat_code || undefined}
                                                      status={gp.status}
                                                      expanded={gpOpen}
                                                      onToggle={() =>
                                                        toggleExpand(gpKey, [
                                                          state.state_name,
                                                          dist.district_name,
                                                          mandal.mandal_name,
                                                          gp.panchayat_name,
                                                        ])
                                                      }
                                                      addLabel={isTe ? 'గ్రామం' : 'Village'}
                                                      onAdd={() =>
                                                        openDrawer({
                                                          level: 'village',
                                                          parentId: mandal.id,
                                                          gramPanchayatId: gp.id,
                                                          status: 'ACTIVE',
                                                        })
                                                      }
                                                      onEdit={() =>
                                                        openDrawer({
                                                          level: 'gram_panchayat',
                                                          id: gp.id,
                                                          parentId: gp.mandal_id,
                                                          name: gp.panchayat_name,
                                                          code: gp.panchayat_code ?? '',
                                                          status: gp.status,
                                                        })
                                                      }
                                                      onToggleStatus={() =>
                                                        void handleToggleStatus(
                                                          'gram_panchayat',
                                                          gp.id,
                                                          gp.status
                                                        )
                                                      }
                                                      language={language}
                                                    />
                                                    {gpOpen ? (
                                                      <VillageList
                                                        villages={gpVillages}
                                                        wards={data.wards}
                                                        expandedIds={expandedIds}
                                                        parentTrail={[
                                                          state.state_name,
                                                          dist.district_name,
                                                          mandal.mandal_name,
                                                          gp.panchayat_name,
                                                        ]}
                                                        onToggle={toggleExpand}
                                                        onOpenDrawer={openDrawer}
                                                        onToggleStatus={handleToggleStatus}
                                                        language={language}
                                                      />
                                                    ) : null}
                                                  </div>
                                                );
                                              })}

                                              {unassignedVillages.length > 0 ? (
                                                <div className="rounded border border-dashed border-warning/50 bg-warning/5 p-2 space-y-1.5">
                                                  <p className="text-[11px] font-semibold text-forest-dark">
                                                    {isTe
                                                      ? 'గ్రామ పంచాయతీ కేటాయింపు పెండింగ్‌లో ఉన్న గ్రామాలు'
                                                      : 'Gram Panchayat Pending Assignment'}
                                                  </p>
                                                  <VillageList
                                                    villages={unassignedVillages}
                                                    wards={data.wards}
                                                    expandedIds={expandedIds}
                                                    parentTrail={[
                                                      state.state_name,
                                                      dist.district_name,
                                                      mandal.mandal_name,
                                                    ]}
                                                    onToggle={toggleExpand}
                                                    onOpenDrawer={openDrawer}
                                                    onToggleStatus={handleToggleStatus}
                                                    language={language}
                                                  />
                                                </div>
                                              ) : null}

                                              {gps.length === 0 && unassignedVillages.length === 0 ? (
                                                <EmptyLine
                                                  text={
                                                    isTe
                                                      ? 'పంచాయతీలు లేదా గ్రామాలు లేవు.'
                                                      : 'No Gram Panchayats or villages yet.'
                                                  }
                                                />
                                              ) : null}
                                            </div>
                                          ) : null}
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <GeographyFormDrawer
        target={drawerTarget}
        data={data}
        language={language}
        isSaving={isSaving}
        error={drawerError}
        onClose={() => setDrawerTarget(null)}
        onSubmit={handleSave}
      />
    </div>
  );
}

function VillageList({
  villages,
  wards,
  expandedIds,
  parentTrail,
  onToggle,
  onOpenDrawer,
  onToggleStatus,
  language,
}: {
  villages: GeographyData['villages'];
  wards: GeographyData['wards'];
  expandedIds: Set<string>;
  parentTrail: string[];
  onToggle: (key: string, trail: string[]) => void;
  onOpenDrawer: (target: GeographyDrawerTarget) => void;
  onToggleStatus: (level: GeoLevel, id: string, status: GeoStatus) => Promise<void>;
  language: Language;
}) {
  const isTe = language === 'te';
  if (villages.length === 0) {
    return <EmptyLine text={isTe ? 'గ్రామాలు లేవు.' : 'No villages yet.'} />;
  }

  return (
    <div className="ml-3 space-y-1.5 border-l border-border-soft pl-3">
      {villages.map((v) => {
        const vKey = `village:${v.id}`;
        const vOpen = expandedIds.has(vKey);
        const vWards = wards.filter((w) => w.village_id === v.id);
        const vStatus: GeoStatus = v.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';

        return (
          <div key={v.id} className="rounded border border-border-soft bg-canvas/50 p-2 space-y-1.5">
            <NodeRow
              icon={Home}
              name={v.village_name}
              meta={`PIN ${v.pincode}`}
              status={vStatus}
              expanded={vOpen}
              onToggle={() => onToggle(vKey, [...parentTrail, v.village_name])}
              addLabel={isTe ? 'వార్డు' : 'Ward'}
              onAdd={() =>
                onOpenDrawer({ level: 'ward', parentId: v.id, status: 'ACTIVE' })
              }
              onEdit={() =>
                onOpenDrawer({
                  level: 'village',
                  id: v.id,
                  parentId: v.mandal_id ?? '',
                  gramPanchayatId: v.gram_panchayat_id ?? '',
                  name: v.village_name,
                  pincode: v.pincode,
                  habitationType: v.habitation_type ?? 'VILLAGE',
                  status: vStatus,
                })
              }
              onToggleStatus={() => void onToggleStatus('village', v.id, vStatus)}
              language={language}
            />
            {vOpen ? (
              <div className="ml-4 space-y-1 border-l border-border-soft pl-3">
                {vWards.length === 0 ? (
                  <EmptyLine text={isTe ? 'వార్డులు నమోదు కాలేదు.' : 'No wards registered yet.'} />
                ) : (
                  vWards.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-surface px-2.5 py-1.5 text-xs border border-border-soft"
                    >
                      <span className="inline-flex items-center gap-1.5 text-forest-dark font-medium">
                        <Layers className="h-3.5 w-3.5 text-info" aria-hidden="true" />
                        <span>
                          {isTe ? 'వార్డు' : 'Ward'} {w.ward_number}
                          {w.ward_name ? ` — ${w.ward_name}` : ''}
                        </span>
                      </span>
                      <div className="flex items-center gap-1">
                        <StatusPill status={w.status} language={language} />
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDrawer({
                              level: 'ward',
                              id: w.id,
                              parentId: w.village_id,
                              wardNumber: w.ward_number,
                              name: w.ward_name ?? '',
                              status: w.status,
                            })
                          }
                          className="p-1 text-ink-secondary hover:text-forest-dark cursor-pointer"
                          aria-label={isTe ? 'సవరించండి' : 'Edit ward'}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleStatus('ward', w.id, w.status)}
                          className="p-1 text-ink-secondary hover:text-forest-dark cursor-pointer"
                          aria-label={isTe ? 'స్థితి మార్చండి' : 'Toggle status'}
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function NodeRow({
  icon: Icon,
  name,
  meta,
  status,
  expanded,
  onToggle,
  addLabel,
  onAdd,
  secondaryAddLabel,
  onSecondaryAdd,
  onEdit,
  onToggleStatus,
  language,
}: {
  icon: typeof Globe;
  name: string;
  meta?: string;
  status: GeoStatus;
  expanded: boolean;
  onToggle: () => void;
  addLabel?: string;
  onAdd?: () => void;
  secondaryAddLabel?: string;
  onSecondaryAdd?: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
  language: Language;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        )}
        <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-forest-dark truncate">
          {name}
        </span>
        {meta ? (
          <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
            {meta}
          </span>
        ) : null}
        <StatusPill status={status} language={language} />
      </button>

      <div className="flex flex-wrap items-center gap-1">
        {addLabel && onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 rounded border border-border-soft bg-surface px-2 py-1 text-[11px] font-medium text-forest-dark hover:bg-sage-pale cursor-pointer"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            {addLabel}
          </button>
        ) : null}
        {secondaryAddLabel && onSecondaryAdd ? (
          <button
            type="button"
            onClick={onSecondaryAdd}
            className="inline-flex items-center gap-1 rounded border border-border-soft bg-surface px-2 py-1 text-[11px] font-medium text-forest-dark hover:bg-sage-pale cursor-pointer"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            {secondaryAddLabel}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-secondary hover:bg-sage-pale hover:text-forest-dark cursor-pointer"
          aria-label="Edit"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleStatus}
          className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-secondary hover:bg-sage-pale hover:text-forest-dark cursor-pointer"
          aria-label="Activate or deactivate"
        >
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function StatusPill({ status, language }: { status: GeoStatus; language: Language }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${
        status === 'ACTIVE'
          ? 'border-success/35 bg-success/10 text-success'
          : 'border-border-soft bg-canvas text-ink-muted'
      }`}
    >
      {status === 'ACTIVE'
        ? language === 'te'
          ? 'చురుకు'
          : 'Active'
        : language === 'te'
          ? 'నిష్క్రియం'
          : 'Inactive'}
    </span>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <p className="py-1 text-xs text-ink-muted">{text}</p>;
}
