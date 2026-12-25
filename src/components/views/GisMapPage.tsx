import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  GeoJSON as LeafletGeoJSON,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import type { GeoJsonObject } from 'geojson';
import {
  AlertCircle,
  Compass,
  Crosshair,
  Droplets,
  Layers,
  Loader2,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import type { WaterInfrastructureRow } from '../../types/database';
import {
  deleteWaterInfrastructure,
  fetchGisDataSnapshot,
  isValidCoordPair,
  type GisDataSnapshot,
  type GisComplaintItem,
} from '../../services/gisMapService';
import { clusterComplaints } from '../map/gisClustering';
import {
  createClusterDivIcon,
  createComplaintDivIcon,
  createInfrastructureDivIcon,
  createWardPinIcon,
} from '../map/gisTheme';
import { InfrastructureFormDrawer } from '../map/InfrastructureFormDrawer';
import { MapInfoPanel } from '../map/MapInfoPanel';

interface GisMapPageProps {
  session: UserSession;
  language: Language;
  onOpenComplaint: (complaintId: string) => void;
}

type BaseMapStyle = 'osm' | 'topo' | 'satellite';

const DEFAULT_REGIONAL_CENTER: [number, number] = [15.9129, 79.74];
const DEFAULT_REGIONAL_ZOOM = 7;

const BASE_TILE_CONFIG: Record<
  BaseMapStyle,
  { labelEn: string; labelTe: string; url: string; attribution: string; maxZoom: number }
> = {
  osm: {
    labelEn: 'Street Map',
    labelTe: 'వీధి మ్యాప్',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  topo: {
    labelEn: 'Terrain',
    labelTe: 'భూభాగం',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors, SRTM | &copy; OpenTopoMap',
    maxZoom: 17,
  },
  satellite: {
    labelEn: 'Satellite',
    labelTe: 'ఉపగ్రహ చిత్రం',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
};

function MapLifecycleBridge({
  pickingOnMap,
  onMapReady,
  onZoomChange,
  onPickCoords,
}: {
  pickingOnMap: boolean;
  onMapReady: (map: L.Map) => void;
  onZoomChange: (zoom: number) => void;
  onPickCoords: (coords: { lat: number; lng: number }) => void;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    onZoomChange(map.getZoom());
  }, [map, onMapReady, onZoomChange]);

  useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
    click: (event) => {
      if (pickingOnMap) {
        onPickCoords({ lat: event.latlng.lat, lng: event.latlng.lng });
      }
    },
  });

  return null;
}

export function GisMapPage({
  session,
  language,
  onOpenComplaint,
}: GisMapPageProps) {
  const te = language === 'te';

  const [snapshot, setSnapshot] = useState<GisDataSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Cascading geographic filters
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [mandalId, setMandalId] = useState('');
  const [gpId, setGpId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [wardId, setWardId] = useState('');

  // Map & layers state
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>('osm');
  const [showComplaints, setShowComplaints] = useState(true);
  const [showInfrastructure, setShowInfrastructure] = useState(true);
  const [showWards, setShowWards] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [currentZoom, setCurrentZoom] = useState(DEFAULT_REGIONAL_ZOOM);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Selections
  const [selectedComplaint, setSelectedComplaint] = useState<GisComplaintItem | null>(
    null
  );
  const [selectedCluster, setSelectedCluster] = useState<GisComplaintItem[] | null>(
    null
  );
  const [selectedInfra, setSelectedInfra] = useState<WaterInfrastructureRow | null>(
    null
  );

  // Infrastructure drawer & coordinate picker
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingInfra, setEditingInfra] = useState<WaterInfrastructureRow | null>(null);
  const [pickingOnMap, setPickingOnMap] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<WaterInfrastructureRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const mapRef = useRef<L.Map | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement | null>(null);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    const res = await fetchGisDataSnapshot();
    if (res.error || !res.data) {
      setError(res.error ?? 'Failed to load GIS map data.');
    } else {
      setSnapshot(res.data);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Derived hierarchy maps
  const districtsByState = useMemo(() => {
    const list = snapshot?.districts ?? [];
    return stateId ? list.filter((d) => d.state_id === stateId) : list;
  }, [snapshot?.districts, stateId]);

  const mandalsByDistrict = useMemo(() => {
    const list = snapshot?.mandals ?? [];
    if (districtId) return list.filter((m) => m.district_id === districtId);
    if (stateId) {
      const allowedDistrictIds = new Set(districtsByState.map((d) => d.id));
      return list.filter((m) => allowedDistrictIds.has(m.district_id));
    }
    return list;
  }, [snapshot?.mandals, districtId, stateId, districtsByState]);

  const gpsByMandal = useMemo(() => {
    const list = snapshot?.gramPanchayats ?? [];
    if (mandalId) return list.filter((g) => g.mandal_id === mandalId);
    if (districtId || stateId) {
      const allowedMandalIds = new Set(mandalsByDistrict.map((m) => m.id));
      return list.filter((g) => allowedMandalIds.has(g.mandal_id));
    }
    return list;
  }, [snapshot?.gramPanchayats, mandalId, districtId, stateId, mandalsByDistrict]);

  const filteredVillages = useMemo(() => {
    const list = snapshot?.villages ?? [];
    const allowedMandalIds = new Set(mandalsByDistrict.map((m) => m.id));
    return list.filter((v) => {
      if (stateId || districtId) {
        if (!v.mandal_id || !allowedMandalIds.has(v.mandal_id)) return false;
      }
      if (mandalId && v.mandal_id !== mandalId) return false;
      if (gpId === '__UNASSIGNED__') {
        if (v.gram_panchayat_id) return false;
      } else if (gpId && v.gram_panchayat_id !== gpId) {
        return false;
      }
      if (villageId && v.id !== villageId) return false;
      return true;
    });
  }, [snapshot?.villages, stateId, districtId, mandalId, gpId, villageId, mandalsByDistrict]);

  const filteredVillageIds = useMemo(
    () => new Set(filteredVillages.map((v) => v.id)),
    [filteredVillages]
  );

  const wardsForSelection = useMemo(() => {
    const list = snapshot?.wards ?? [];
    if (villageId) return list.filter((w) => w.village_id === villageId);
    return list.filter((w) => filteredVillageIds.has(w.village_id));
  }, [snapshot?.wards, villageId, filteredVillageIds]);

  const activeWards = useMemo(() => {
    if (wardId) return wardsForSelection.filter((w) => w.id === wardId);
    return wardsForSelection;
  }, [wardsForSelection, wardId]);

  const villagesById = useMemo(() => {
    const map = new Map<string, (typeof filteredVillages)[number]>();
    for (const v of snapshot?.villages ?? []) map.set(v.id, v);
    return map;
  }, [snapshot?.villages]);

  const wardsById = useMemo(() => {
    const map = new Map<string, (typeof activeWards)[number]>();
    for (const w of snapshot?.wards ?? []) map.set(w.id, w);
    return map;
  }, [snapshot?.wards]);

  // Filtered complaints & infrastructure
  const filteredComplaints = useMemo(() => {
    return (snapshot?.complaints ?? []).filter((c) =>
      filteredVillageIds.has(c.village_id)
    );
  }, [snapshot?.complaints, filteredVillageIds]);

  const mappedComplaints = useMemo(
    () => filteredComplaints.filter((c) => isValidCoordPair(c.latitude, c.longitude)),
    [filteredComplaints]
  );

  const unmappedComplaintsCount = filteredComplaints.length - mappedComplaints.length;

  const filteredInfrastructure = useMemo(() => {
    return (snapshot?.infrastructure ?? []).filter((item) => {
      if (!filteredVillageIds.has(item.village_id)) return false;
      if (wardId && item.ward_id !== wardId) return false;
      return true;
    });
  }, [snapshot?.infrastructure, filteredVillageIds, wardId]);

  const clusterNodes = useMemo(() => {
    if (!showClusters) {
      return mappedComplaints.map((item) => ({
        id: item.id,
        latitude: item.latitude as number,
        longitude: item.longitude as number,
        items: [item],
        isCluster: false,
      }));
    }
    return clusterComplaints(mappedComplaints, currentZoom, 54);
  }, [mappedComplaints, currentZoom, showClusters]);

  const activeClusterCount = useMemo(
    () => clusterNodes.filter((n) => n.isCluster).length,
    [clusterNodes]
  );

  const wardsWithGeometry = useMemo(
    () =>
      activeWards.filter(
        (w) =>
          w.boundary_geojson !== null &&
          w.boundary_geojson !== undefined &&
          typeof w.boundary_geojson === 'object'
      ),
    [activeWards]
  );

  const wardsWithPin = useMemo(
    () =>
      activeWards.filter((w) => isValidCoordPair(w.latitude, w.longitude)),
    [activeWards]
  );

  const clearSelection = () => {
    setSelectedComplaint(null);
    setSelectedCluster(null);
    setSelectedInfra(null);
  };

  // Map fitting helpers
  const collectFilteredBounds = useCallback((): L.LatLngBounds | null => {
    const pts: Array<[number, number]> = [];
    for (const c of mappedComplaints) {
      pts.push([c.latitude as number, c.longitude as number]);
    }
    for (const inf of filteredInfrastructure) {
      if (isValidCoordPair(inf.latitude, inf.longitude)) {
        pts.push([inf.latitude as number, inf.longitude as number]);
      }
    }
    for (const v of filteredVillages) {
      if (isValidCoordPair(v.latitude, v.longitude)) {
        pts.push([v.latitude as number, v.longitude as number]);
      }
    }
    for (const w of wardsWithPin) {
      pts.push([w.latitude as number, w.longitude as number]);
    }
    if (pts.length === 0) return null;
    return L.latLngBounds(pts);
  }, [mappedComplaints, filteredInfrastructure, filteredVillages, wardsWithPin]);

  const handleFitFiltered = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = collectFilteredBounds();
    if (!bounds) {
      setNotice(
        te
          ? 'ఎంచుకున్న ప్రాంతానికి నమోదైన నిర్దేశాంకాలు ఇంకా లేవు.'
          : 'No registered coordinates are available yet for the current filter.'
      );
      return;
    }
    setNotice(null);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
  }, [collectFilteredBounds, te]);

  const handleResetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setNotice(null);
    const bounds = collectFilteredBounds();
    if (bounds) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    } else {
      map.setView(DEFAULT_REGIONAL_CENTER, DEFAULT_REGIONAL_ZOOM);
    }
  }, [collectFilteredBounds]);

  const handleLocateCurrent = useCallback(() => {
    if (!navigator.geolocation) {
      setNotice(
        te
          ? 'ఈ బ్రౌజర్‌లో జియోలొకేషన్ అందుబాటులో లేదు.'
          : 'Geolocation is not supported in this browser.'
      );
      return;
    }
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.setView(
          [pos.coords.latitude, pos.coords.longitude],
          15
        );
      },
      () => {
        setNotice(
          te
            ? 'ప్రస్తుత స్థానాన్ని పొందలేకపోయాము. బ్రౌజర్ లొకేషన్ అనుమతిని తనిఖీ చేయండి.'
            : 'Unable to retrieve your current location. Check browser location permissions.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [te]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = mapWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteWaterInfrastructure(deleteTarget.id);
    setDeleting(false);
    if (res.error) {
      setError(res.error);
      setDeleteTarget(null);
      return;
    }
    if (selectedInfra?.id === deleteTarget.id) setSelectedInfra(null);
    setDeleteTarget(null);
    await loadData(true);
  };

  // Initial auto-fit once real data arrives
  const initialFitDoneRef = useRef(false);
  useEffect(() => {
    if (!loading && snapshot && mapRef.current && !initialFitDoneRef.current) {
      const bounds = collectFilteredBounds();
      if (bounds) {
        mapRef.current.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
      }
      initialFitDoneRef.current = true;
    }
  }, [loading, snapshot, collectFilteredBounds]);

  const formatTimestamp = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const adminScopeLabel = session.villageName
    ? `${session.villageName}${session.mandal ? `, ${session.mandal}` : ''}${session.district ? `, ${session.district}` : ''}`
    : te
      ? 'అన్ని గ్రామాలు & పంచాయతీలు'
      : 'All Villages & Panchayats';

  const tileConfig = BASE_TILE_CONFIG[baseStyle];

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {te ? 'మ్యాప్ వీక్షణ' : 'Map View'}
          </h2>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {te
              ? 'భౌగోళిక నీటి ఫిర్యాదులు మరియు నమోదు చేసిన వసతుల పర్యవేక్షణ'
              : 'Geographic monitoring overview across villages and Gram Panchayats'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
            <span className="rounded-md bg-sage-pale px-2 py-0.5 font-medium text-forest-dark">
              {te ? 'పరిధి: ' : 'Scope: '}
              {adminScopeLabel}
            </span>
            <span className="tabular-nums">
              {te ? 'చివరి అప్‌డేట్: ' : 'Last updated: '}
              {formatTimestamp(snapshot?.fetchedAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={snapshot?.infrastructureMigrationPending}
            onClick={() => {
              setEditingInfra(null);
              setPickedCoords(null);
              setPickingOnMap(false);
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-sm font-semibold text-ink-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Droplets className="h-4 w-4" />
            {te ? 'నీటి వసతి జోడించు' : 'Add Infrastructure'}
          </button>

          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-sage-pale disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {te ? 'రిఫ్రెష్' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Notices & Errors */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {(snapshot?.infrastructureMigrationPending ||
        snapshot?.wardGeometryMigrationPending) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs text-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            {te
              ? 'నీటి వసతులు మరియు వార్డు సరిహద్దు GeoJSON ఫీల్డ్‌లను సక్రియం చేయడానికి supabase/migrations/20261225_gis_infrastructure.sql ఫైల్‌ను Supabase SQL Editorలో అమలు చేయండి.'
              : 'To enable Water Infrastructure registration and GeoJSON ward boundary storage, run supabase/migrations/20261225_gis_infrastructure.sql in Supabase SQL Editor.'}
          </span>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border-soft bg-sage-pale/60 px-4 py-2.5 text-xs text-forest-dark">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold underline"
          >
            {te ? 'మూసివేయి' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Cascading Geographic Filters */}
      <section className="rounded-xl border border-border-soft bg-surface p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'రాష్ట్రం' : 'State'}
            </label>
            <select
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setDistrictId('');
                setMandalId('');
                setGpId('');
                setVillageId('');
                setWardId('');
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని రాష్ట్రాలు' : 'All States'}</option>
              {(snapshot?.states ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.state_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'జిల్లా' : 'District'}
            </label>
            <select
              value={districtId}
              onChange={(e) => {
                setDistrictId(e.target.value);
                setMandalId('');
                setGpId('');
                setVillageId('');
                setWardId('');
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
              {districtsByState.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.district_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'మండలం' : 'Mandal'}
            </label>
            <select
              value={mandalId}
              onChange={(e) => {
                setMandalId(e.target.value);
                setGpId('');
                setVillageId('');
                setWardId('');
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
              {mandalsByDistrict.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.mandal_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'గ్రామ పంచాయతీ' : 'Gram Panchayat'}
            </label>
            <select
              value={gpId}
              onChange={(e) => {
                setGpId(e.target.value);
                setVillageId('');
                setWardId('');
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని పంచాయతీలు' : 'All Gram Panchayats'}</option>
              <option value="__UNASSIGNED__">
                {te ? 'పంచాయతీ కేటాయించనివి' : 'Pending Assignment'}
              </option>
              {gpsByMandal.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.panchayat_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'గ్రామం / ఆవాసం' : 'Village / Habitation'}
            </label>
            <select
              value={villageId}
              onChange={(e) => {
                setVillageId(e.target.value);
                setWardId('');
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని గ్రామాలు' : 'All Villages'}</option>
              {filteredVillages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.village_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              {te ? 'వార్డు' : 'Ward'}
            </label>
            <select
              value={wardId}
              onChange={(e) => setWardId(e.target.value)}
              className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-forest focus:bg-surface"
            >
              <option value="">{te ? 'అన్ని వార్డులు' : 'All Wards'}</option>
              {wardsForSelection.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.ward_name
                    ? `${w.ward_number} — ${w.ward_name}`
                    : w.ward_number}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          {
            label: te ? 'మ్యాప్‌పై ఫిర్యాదులు' : 'Mapped Complaints',
            value: mappedComplaints.length,
          },
          {
            label: te ? 'నిర్దేశాంకాలు లేనివి' : 'Unmapped Complaints',
            value: unmappedComplaintsCount,
          },
          {
            label: te ? 'నీటి వసతులు' : 'Water Infrastructure',
            value: filteredInfrastructure.length,
          },
          {
            label: te ? 'సరిహద్దు ఉన్న వార్డులు' : 'Ward Boundaries',
            value: wardsWithGeometry.length,
          },
          {
            label: te ? 'ఫిర్యాదు సమూహాలు' : 'Active Clusters',
            value: showClusters ? activeClusterCount : 0,
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-border-soft bg-surface px-4 py-3"
          >
            <p className="text-[11px] font-medium text-ink-secondary">
              {metric.label}
            </p>
            <p className="mt-1 font-display text-xl font-bold text-forest-dark tabular-nums">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Split View: Map + Information Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          ref={mapWrapperRef}
          className={`flex flex-col overflow-hidden rounded-xl border border-border-soft bg-surface lg:col-span-8 xl:col-span-9 ${
            isFullscreen ? 'h-screen w-screen rounded-none' : 'min-h-[580px]'
          }`}
        >
          {/* Layer & Tile Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft bg-surface px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                <Layers className="h-3.5 w-3.5 text-forest" />
                {te ? 'లేయర్లు' : 'Layers'}
              </span>
              {[
                {
                  active: showComplaints,
                  toggle: () => setShowComplaints((v) => !v),
                  label: te ? 'ఫిర్యాదులు' : 'Water Complaints',
                },
                {
                  active: showInfrastructure,
                  toggle: () => setShowInfrastructure((v) => !v),
                  label: te ? 'వసతులు' : 'Infrastructure',
                },
                {
                  active: showWards,
                  toggle: () => setShowWards((v) => !v),
                  label: te ? 'వార్డు సరిహద్దులు' : 'Ward Boundaries',
                },
                {
                  active: showClusters,
                  toggle: () => setShowClusters((v) => !v),
                  label: te ? 'సమూహాలు' : 'Clusters',
                },
              ].map((layer) => (
                <button
                  key={layer.label}
                  type="button"
                  onClick={layer.toggle}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    layer.active
                      ? 'border-forest bg-sage-pale text-forest-dark'
                      : 'border-border-soft bg-canvas text-ink-secondary hover:bg-surface'
                  }`}
                >
                  {layer.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border-soft bg-canvas p-0.5">
              {(['osm', 'topo', 'satellite'] as BaseMapStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setBaseStyle(style)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    baseStyle === style
                      ? 'bg-forest text-ink-white'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {te ? BASE_TILE_CONFIG[style].labelTe : BASE_TILE_CONFIG[style].labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Map Canvas */}
          <div className="relative flex-1 min-h-[500px]">
            {loading ? (
              <div className="flex h-full min-h-[500px] items-center justify-center bg-canvas">
                <div className="flex items-center gap-2 text-sm text-ink-secondary">
                  <Loader2 className="h-5 w-5 animate-spin text-forest" />
                  {te ? 'మ్యాప్ డేటా లోడ్ అవుతోంది...' : 'Loading geographical data...'}
                </div>
              </div>
            ) : (
              <>
                {pickingOnMap && (
                  <div className="pointer-events-none absolute left-1/2 top-3 z-[900] -translate-x-1/2 rounded-lg border border-forest bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white shadow-md">
                    <span className="inline-flex items-center gap-1.5">
                      <Crosshair className="h-3.5 w-3.5" />
                      {te
                        ? 'నిర్దేశాంకాలను ఎంచుకోవడానికి మ్యాప్‌పై క్లిక్ చేయండి'
                        : 'Click anywhere on the map to set coordinates'}
                    </span>
                  </div>
                )}

                {/* Map Controls */}
                <div className="absolute right-3 top-3 z-[900] flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomIn()}
                    title={te ? 'జూమ్ ఇన్' : 'Zoom in'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomOut()}
                    title={te ? 'జూమ్ అవుట్' : 'Zoom out'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleLocateCurrent}
                    title={te ? 'ప్రస్తుత స్థానం' : 'Current location'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    <LocateFixed className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleFitFiltered}
                    title={te ? 'ఎంచుకున్న ప్రాంతాన్ని చూపు' : 'Fit selected village / data'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    <Compass className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleFullscreen()}
                    title={te ? 'పూర్తి స్క్రీన్' : 'Fullscreen'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    title={te ? 'మ్యాప్ రీసెట్' : 'Reset map position'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-surface text-forest-dark shadow-sm hover:bg-sage-pale"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                <MapContainer
                  center={DEFAULT_REGIONAL_CENTER}
                  zoom={DEFAULT_REGIONAL_ZOOM}
                  zoomControl={false}
                  className="h-full min-h-[500px] w-full z-0"
                >
                  <MapLifecycleBridge
                    pickingOnMap={pickingOnMap}
                    onMapReady={(m) => {
                      mapRef.current = m;
                    }}
                    onZoomChange={setCurrentZoom}
                    onPickCoords={(coords) => {
                      setPickedCoords(coords);
                      setPickingOnMap(false);
                      setDrawerOpen(true);
                    }}
                  />

                  <TileLayer
                    key={baseStyle}
                    url={tileConfig.url}
                    attribution={tileConfig.attribution}
                    maxZoom={tileConfig.maxZoom}
                  />

                  {/* Layer C: Ward Boundaries (GeoJSON only if real geometry exists) */}
                  {showWards &&
                    wardsWithGeometry.map((ward) => (
                      <LeafletGeoJSON
                        key={`ward-geo-${ward.id}`}
                        data={ward.boundary_geojson as unknown as GeoJsonObject}
                        style={{
                          color: 'var(--color-deep-forest)',
                          weight: 2,
                          fillColor: 'var(--color-water-blue)',
                          fillOpacity: 0.16,
                        }}
                      />
                    ))}
                  {showWards &&
                    wardsWithPin.map((ward) => (
                      <Marker
                        key={`ward-pin-${ward.id}`}
                        position={[ward.latitude as number, ward.longitude as number]}
                        icon={createWardPinIcon(
                          ward.ward_name
                            ? `${ward.ward_number}: ${ward.ward_name}`
                            : ward.ward_number
                        )}
                      />
                    ))}

                  {/* Layer B: Water Infrastructure */}
                  {showInfrastructure &&
                    filteredInfrastructure.map((asset) => {
                      const isSelected = selectedInfra?.id === asset.id;
                      return (
                        <div key={`infra-${asset.id}`}>
                          {asset.geometry_geojson && (
                            <LeafletGeoJSON
                              data={asset.geometry_geojson as unknown as GeoJsonObject}
                              style={{
                                color:
                                  asset.operational_status === 'NON_FUNCTIONAL'
                                    ? 'var(--color-status-error)'
                                    : asset.operational_status === 'UNDER_MAINTENANCE'
                                      ? 'var(--color-status-warning)'
                                      : 'var(--color-status-info)',
                                weight: isSelected ? 5 : 3.5,
                                dashArray:
                                  asset.infrastructure_type === 'PIPELINE'
                                    ? '6 4'
                                    : undefined,
                              }}
                              eventHandlers={{
                                click: () => {
                                  clearSelection();
                                  setSelectedInfra(asset);
                                },
                              }}
                            />
                          )}
                          {isValidCoordPair(asset.latitude, asset.longitude) && (
                            <Marker
                              position={[
                                asset.latitude as number,
                                asset.longitude as number,
                              ]}
                              icon={createInfrastructureDivIcon(
                                asset.infrastructure_type,
                                asset.operational_status,
                                isSelected
                              )}
                              eventHandlers={{
                                click: () => {
                                  clearSelection();
                                  setSelectedInfra(asset);
                                },
                              }}
                            />
                          )}
                        </div>
                      );
                    })}

                  {/* Layer A & D: Water Complaints & Clusters */}
                  {showComplaints &&
                    clusterNodes.map((node) => {
                      if (node.isCluster) {
                        const isClusterSelected =
                          selectedCluster !== null &&
                          selectedCluster.length === node.items.length &&
                          selectedCluster[0]?.id === node.items[0]?.id;
                        return (
                          <Marker
                            key={node.id}
                            position={[node.latitude, node.longitude]}
                            icon={createClusterDivIcon(
                              node.items.length,
                              isClusterSelected
                            )}
                            eventHandlers={{
                              click: () => {
                                clearSelection();
                                setSelectedCluster(node.items);
                                if (currentZoom < 16 && mapRef.current) {
                                  mapRef.current.setView(
                                    [node.latitude, node.longitude],
                                    Math.min(17, currentZoom + 2)
                                  );
                                }
                              },
                            }}
                          />
                        );
                      }
                      const complaint = node.items[0];
                      const isSelected = selectedComplaint?.id === complaint.id;
                      return (
                        <Marker
                          key={complaint.id}
                          position={[node.latitude, node.longitude]}
                          icon={createComplaintDivIcon(
                            complaint.status,
                            isSelected
                          )}
                          eventHandlers={{
                            click: () => {
                              clearSelection();
                              setSelectedComplaint(complaint);
                            },
                          }}
                        />
                      );
                    })}
                </MapContainer>

                {/* Honest Empty Coordinates Banner */}
                {mappedComplaints.length === 0 &&
                  filteredInfrastructure.length === 0 &&
                  wardsWithGeometry.length === 0 && (
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[800] mx-auto max-w-xl rounded-lg border border-border-soft bg-surface/95 px-4 py-2.5 text-center text-xs text-ink-secondary shadow-sm backdrop-blur-[2px]">
                      {te
                        ? 'ప్రస్తుతం నమోదైన ఫిర్యాదులు, నీటి వసతులు లేదా వార్డు సరిహద్దులకు భౌగోళిక నిర్దేశాంకాలు లేవు. ఊహాత్మక గుర్తులు చూపబడవు.'
                        : 'No registered coordinates exist yet for complaints, infrastructure, or ward boundaries in this filter. No fake pins or polygons are shown.'}
                    </div>
                  )}
              </>
            )}
          </div>
        </div>

        {/* Right Info Panel */}
        <div className="lg:col-span-4 xl:col-span-3">
          <MapInfoPanel
            language={language}
            selectedComplaint={selectedComplaint}
            selectedCluster={selectedCluster}
            selectedInfra={selectedInfra}
            villagesById={villagesById}
            wardsById={wardsById}
            mappedComplaintsCount={mappedComplaints.length}
            unmappedComplaintsCount={unmappedComplaintsCount}
            infrastructureCount={filteredInfrastructure.length}
            wardsTotalCount={activeWards.length}
            wardsWithGeometryCount={wardsWithGeometry.length}
            onCloseSelection={clearSelection}
            onSelectComplaint={(item) => {
              setSelectedComplaint(item);
            }}
            onOpenComplaint={onOpenComplaint}
            onEditInfra={(item) => {
              setEditingInfra(item);
              setPickedCoords(null);
              setPickingOnMap(false);
              setDrawerOpen(true);
            }}
            onRequestDeleteInfra={(item) => setDeleteTarget(item)}
          />
        </div>
      </div>

      {/* Infrastructure Add / Edit Drawer */}
      <InfrastructureFormDrawer
        open={drawerOpen && !pickingOnMap}
        language={language}
        villages={snapshot?.villages ?? []}
        wards={snapshot?.wards ?? []}
        editingItem={editingInfra}
        pickedCoords={pickedCoords}
        pickingOnMap={pickingOnMap}
        onStartPickOnMap={() => setPickingOnMap(true)}
        onClose={() => {
          setDrawerOpen(false);
          setPickingOnMap(false);
          setEditingInfra(null);
        }}
        onSaved={() => loadData(true)}
      />

      {/* Safe Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-forest-dark/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-xl border border-border-soft bg-surface p-5 shadow-xl">
            <div className="flex items-center gap-2 text-error">
              <Trash2 className="h-5 w-5" />
              <h3 className="font-display text-base font-bold">
                {te ? 'నీటి వసతిని తొలగించాలా?' : 'Delete water infrastructure?'}
              </h3>
            </div>
            <p className="mt-2 text-xs text-ink-secondary">
              {te
                ? `"${deleteTarget.infrastructure_name}" రికార్డు శాశ్వతంగా తొలగించబడుతుంది.`
                : `This will permanently remove "${deleteTarget.infrastructure_name}" from the GIS registry.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-border-soft px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-canvas"
              >
                {te ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-error px-3 py-1.5 text-xs font-semibold text-ink-white hover:bg-error/90 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {te ? 'తొలగించు' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
