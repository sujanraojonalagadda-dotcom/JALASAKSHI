import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  HeartHandshake,
  Loader2,
  MapPin,
  Megaphone,
  RefreshCw,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import type {
  AccountStatus,
  ProfileRow,
  VolunteerAvailabilityStatus,
} from '../../types/database';
import {
  exportVolunteersCsv,
  fetchVolunteerAdminSnapshot,
  type VolunteerAdminSnapshot,
} from '../../services/volunteerAdminService';
import { RegisterUserDrawer } from '../users/RegisterUserDrawer';
import { VolunteerDetailDrawer } from '../volunteers/VolunteerDetailDrawer';
import {
  VolunteerAnnouncementsPanel,
  VolunteerOutreachPanel,
} from '../volunteers/OutreachAndAnnouncementPanels';

interface VolunteerManagementPageProps {
  session: UserSession;
  language: Language;
}

type VolunteerTab =
  | 'directory'
  | 'coverage'
  | 'outreach'
  | 'activity'
  | 'announcements';

type SortKey =
  | 'name'
  | 'accountStatus'
  | 'availability'
  | 'registered'
  | 'assistedCount'
  | 'lastActivity';

type DatePreset = '7d' | '30d' | '90d' | 'custom';

const PAGE_SIZE = 10;

const ACCOUNT_STATUS_BADGE: Record<AccountStatus, string> = {
  ACTIVE: 'bg-success/15 text-success',
  PENDING: 'bg-warning/15 text-warning',
  SUSPENDED: 'bg-error/15 text-error',
  INACTIVE: 'bg-pending/20 text-ink-secondary',
};

const AVAIL_STATUS_BADGE: Record<VolunteerAvailabilityStatus, string> = {
  AVAILABLE: 'bg-success/15 text-success',
  BUSY: 'bg-warning/15 text-warning',
  UNAVAILABLE: 'bg-error/15 text-error',
  ON_LEAVE: 'bg-info/15 text-info',
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'V';
}

export function VolunteerManagementPage({
  session,
  language,
}: VolunteerManagementPageProps) {
  const te = language === 'te';

  const [snapshot, setSnapshot] = useState<VolunteerAdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<VolunteerTab>('directory');
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [mandalFilter, setMandalFilter] = useState('');
  const [gpFilter, setGpFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState<AccountStatus | ''>('');
  const [availabilityFilter, setAvailabilityFilter] = useState<VolunteerAvailabilityStatus | ''>('');

  // Sorting & pagination
  const [sortKey, setSortKey] = useState<SortKey>('registered');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  // Activity Overview date range
  const [datePreset, setDatePreset] = useState<DatePreset>('30d');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));

  const isGlobalAdmin = !session.villageId;

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    const res = await fetchVolunteerAdminSnapshot();
    if (res.error || !res.data) {
      setError(res.error ?? (te ? 'డేటా లోడ్ కాలేదు.' : 'Failed to load volunteer records.'));
    } else {
      setSnapshot(res.data);
    }
    setLoading(false);
    setRefreshing(false);
  }, [te]);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Helper lookup maps
  const geoMaps = useMemo(() => {
    const statesById = new Map((snapshot?.states ?? []).map((s) => [s.id, s]));
    const districtsById = new Map((snapshot?.districts ?? []).map((d) => [d.id, d]));
    const mandalsById = new Map((snapshot?.mandals ?? []).map((m) => [m.id, m]));
    const gpsById = new Map((snapshot?.gramPanchayats ?? []).map((g) => [g.id, g]));
    const villagesById = new Map((snapshot?.villages ?? []).map((v) => [v.id, v]));
    const wardsById = new Map((snapshot?.wards ?? []).map((w) => [w.id, w]));
    return { statesById, districtsById, mandalsById, gpsById, villagesById, wardsById };
  }, [snapshot]);

  // Cascading filter option lists
  const districtOptions = useMemo(
    () =>
      (snapshot?.districts ?? []).filter(
        (d) => !stateFilter || d.state_id === stateFilter
      ),
    [snapshot?.districts, stateFilter]
  );

  const mandalOptions = useMemo(
    () =>
      (snapshot?.mandals ?? []).filter((m) => {
        if (districtFilter) return m.district_id === districtFilter;
        if (stateFilter) {
          const d = geoMaps.districtsById.get(m.district_id);
          return d?.state_id === stateFilter;
        }
        return true;
      }),
    [snapshot?.mandals, districtFilter, stateFilter, geoMaps.districtsById]
  );

  const gpOptions = useMemo(
    () =>
      (snapshot?.gramPanchayats ?? []).filter((g) => {
        if (mandalFilter) return g.mandal_id === mandalFilter;
        if (districtFilter) {
          const m = geoMaps.mandalsById.get(g.mandal_id);
          return m?.district_id === districtFilter;
        }
        if (stateFilter) {
          const m = geoMaps.mandalsById.get(g.mandal_id);
          const d = m ? geoMaps.districtsById.get(m.district_id) : undefined;
          return d?.state_id === stateFilter;
        }
        return true;
      }),
    [snapshot?.gramPanchayats, mandalFilter, districtFilter, stateFilter, geoMaps]
  );

  const villageOptions = useMemo(
    () =>
      (snapshot?.villages ?? []).filter((v) => {
        if (gpFilter) return v.gram_panchayat_id === gpFilter;
        if (mandalFilter) return v.mandal_id === mandalFilter;
        if (districtFilter) {
          const m = v.mandal_id ? geoMaps.mandalsById.get(v.mandal_id) : undefined;
          return m?.district_id === districtFilter;
        }
        if (stateFilter) {
          const m = v.mandal_id ? geoMaps.mandalsById.get(v.mandal_id) : undefined;
          const d = m ? geoMaps.districtsById.get(m.district_id) : undefined;
          return d?.state_id === stateFilter;
        }
        return true;
      }),
    [snapshot?.villages, gpFilter, mandalFilter, districtFilter, stateFilter, geoMaps]
  );

  const wardOptions = useMemo(
    () =>
      (snapshot?.wards ?? []).filter(
        (w) => !villageFilter || w.village_id === villageFilter
      ),
    [snapshot?.wards, villageFilter]
  );

  // Enrich each volunteer row
  const enrichedVolunteers = useMemo(() => {
    if (!snapshot) return [];
    const assignmentsByVolunteer = new Map<string, string[]>();
    for (const a of snapshot.wardAssignments) {
      const list = assignmentsByVolunteer.get(a.volunteer_id) ?? [];
      list.push(a.ward_id);
      assignmentsByVolunteer.set(a.volunteer_id, list);
    }

    const assistCountByVolunteer = new Map<string, number>();
    const lastAssistByVolunteer = new Map<string, string>();
    for (const a of snapshot.assistanceRows) {
      assistCountByVolunteer.set(
        a.volunteer_id,
        (assistCountByVolunteer.get(a.volunteer_id) ?? 0) + 1
      );
      const prev = lastAssistByVolunteer.get(a.volunteer_id);
      if (!prev || a.created_at > prev) {
        lastAssistByVolunteer.set(a.volunteer_id, a.created_at);
      }
    }

    const lastOutreachByVolunteer = new Map<string, string>();
    for (const o of snapshot.outreachActivities) {
      const prev = lastOutreachByVolunteer.get(o.volunteer_id);
      if (!prev || o.updated_at > prev) {
        lastOutreachByVolunteer.set(o.volunteer_id, o.updated_at);
      }
    }

    return snapshot.volunteers.map((v) => {
      const village = v.village_id ? geoMaps.villagesById.get(v.village_id) : undefined;
      const gp = village?.gram_panchayat_id
        ? geoMaps.gpsById.get(village.gram_panchayat_id)
        : undefined;
      const mandal = village?.mandal_id
        ? geoMaps.mandalsById.get(village.mandal_id)
        : undefined;
      const district = mandal ? geoMaps.districtsById.get(mandal.district_id) : undefined;
      const state = district ? geoMaps.statesById.get(district.state_id) : undefined;

      const assignedWardIds = assignmentsByVolunteer.get(v.id) ?? [];
      // Also surface legacy single ward_id if no multi-ward assignment rows exist
      const effectiveWardIds =
        assignedWardIds.length > 0
          ? assignedWardIds
          : v.ward_id
            ? [v.ward_id]
            : [];

      const assignedWardLabels = effectiveWardIds
        .map((id) => {
          const w = geoMaps.wardsById.get(id);
          if (!w) return null;
          return w.ward_name ? `${w.ward_number} (${w.ward_name})` : w.ward_number;
        })
        .filter((x): x is string => Boolean(x));

      const assistedCount = assistCountByVolunteer.get(v.id) ?? 0;
      const lastAssist = lastAssistByVolunteer.get(v.id);
      const lastOutreach = lastOutreachByVolunteer.get(v.id);
      const lastActivity =
        lastAssist && lastOutreach
          ? lastAssist > lastOutreach
            ? lastAssist
            : lastOutreach
          : lastAssist ?? lastOutreach ?? null;

      return {
        volunteer: v,
        village,
        gp,
        mandal,
        district,
        state,
        effectiveWardIds,
        assignedWardLabels,
        assistedCount,
        lastActivity,
        availability: (v.availability_status ?? 'AVAILABLE') as VolunteerAvailabilityStatus,
      };
    });
  }, [snapshot, geoMaps]);

  // 8 live summary metrics (strictly from Supabase rows)
  const summaryStats = useMemo(() => {
    const vols = enrichedVolunteers;
    const assignedVolIds = new Set(
      vols.filter((r) => r.effectiveWardIds.length > 0).map((r) => r.volunteer.id)
    );
    const activeOutreach = (snapshot?.outreachActivities ?? []).filter(
      (a) => a.status === 'ACTIVE' || a.status === 'PLANNED'
    ).length;

    return {
      total: vols.length,
      active: vols.filter((r) => r.volunteer.account_status === 'ACTIVE').length,
      pending: vols.filter((r) => r.volunteer.account_status === 'PENDING').length,
      suspended: vols.filter((r) => r.volunteer.account_status === 'SUSPENDED').length,
      available: vols.filter(
        (r) => r.volunteer.account_status === 'ACTIVE' && r.availability === 'AVAILABLE'
      ).length,
      assignedToWards: assignedVolIds.size,
      totalAssisted: snapshot?.assistanceRows.length ?? 0,
      activeOutreach,
    };
  }, [enrichedVolunteers, snapshot]);

  // Filtered & sorted directory rows
  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = enrichedVolunteers.filter((row) => {
      if (stateFilter && row.state?.id !== stateFilter) return false;
      if (districtFilter && row.district?.id !== districtFilter) return false;
      if (mandalFilter && row.mandal?.id !== mandalFilter) return false;
      if (gpFilter && row.gp?.id !== gpFilter) return false;
      if (villageFilter && row.village?.id !== villageFilter) return false;
      if (wardFilter && !row.effectiveWardIds.includes(wardFilter)) return false;
      if (accountStatusFilter && row.volunteer.account_status !== accountStatusFilter) {
        return false;
      }
      if (availabilityFilter && row.availability !== availabilityFilter) return false;
      if (q) {
        const hay = [
          row.volunteer.full_name,
          row.volunteer.email ?? '',
          row.volunteer.mobile_number ?? '',
          row.village?.village_name ?? '',
          row.gp?.panchayat_name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name':
          cmp = a.volunteer.full_name.localeCompare(b.volunteer.full_name);
          break;
        case 'accountStatus':
          cmp = a.volunteer.account_status.localeCompare(b.volunteer.account_status);
          break;
        case 'availability':
          cmp = a.availability.localeCompare(b.availability);
          break;
        case 'assistedCount':
          cmp = a.assistedCount - b.assistedCount;
          break;
        case 'lastActivity':
          cmp = (a.lastActivity ?? '').localeCompare(b.lastActivity ?? '');
          break;
        case 'registered':
        default:
          cmp = a.volunteer.created_at.localeCompare(b.volunteer.created_at);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [
    enrichedVolunteers,
    searchTerm,
    stateFilter,
    districtFilter,
    mandalFilter,
    gpFilter,
    villageFilter,
    wardFilter,
    accountStatusFilter,
    availabilityFilter,
    sortKey,
    sortDir,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    searchTerm,
    stateFilter,
    districtFilter,
    mandalFilter,
    gpFilter,
    villageFilter,
    wardFilter,
    accountStatusFilter,
    availabilityFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const pagedRows = useMemo(
    () => filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredRows, page]
  );

  // Ward coverage matrix (strictly registered wards — zero invented wards)
  const wardCoverage = useMemo(() => {
    const allowedVillageIds = new Set(villageOptions.map((v) => v.id));
    const scopedWards = (snapshot?.wards ?? []).filter((w) => {
      if (villageFilter) return w.village_id === villageFilter;
      if (gpFilter || mandalFilter || districtFilter || stateFilter) {
        return allowedVillageIds.has(w.village_id);
      }
      return true;
    });

    const volunteersByWard = new Map<string, ProfileRow[]>();
    for (const row of enrichedVolunteers) {
      if (row.volunteer.account_status !== 'ACTIVE') continue;
      for (const wid of row.effectiveWardIds) {
        const list = volunteersByWard.get(wid) ?? [];
        list.push(row.volunteer);
        volunteersByWard.set(wid, list);
      }
    }

    const rows = scopedWards.map((w) => {
      const assigned = volunteersByWard.get(w.id) ?? [];
      const village = geoMaps.villagesById.get(w.village_id);
      return {
        ward: w,
        village,
        assigned,
        isGap: assigned.length === 0,
        isMulti: assigned.length > 1,
      };
    });

    return {
      rows,
      gapCount: rows.filter((r) => r.isGap).length,
      coveredCount: rows.filter((r) => !r.isGap).length,
      multiCount: rows.filter((r) => r.isMulti).length,
    };
  }, [
    snapshot?.wards,
    villageOptions,
    villageFilter,
    gpFilter,
    mandalFilter,
    districtFilter,
    stateFilter,
    enrichedVolunteers,
    geoMaps.villagesById,
  ]);

  // Operational Activity Overview (date-filtered, zero ranking)
  const activityOverview = useMemo(() => {
    const now = new Date();
    let startIso = '';
    let endIso = new Date(now.getTime() + 86400000).toISOString();

    if (datePreset === 'custom') {
      startIso = customFrom ? new Date(`${customFrom}T00:00:00`).toISOString() : '';
      endIso = customTo ? new Date(`${customTo}T23:59:59`).toISOString() : endIso;
    } else {
      const days = datePreset === '7d' ? 7 : datePreset === '90d' ? 90 : 30;
      const s = new Date(now.getTime() - days * 86400000);
      startIso = s.toISOString();
    }

    const startDate = startIso.slice(0, 10);
    const endDate = endIso.slice(0, 10);

    const assistInRange = (snapshot?.assistanceRows ?? []).filter((a) => {
      if (startIso && a.created_at < startIso) return false;
      if (endIso && a.created_at > endIso) return false;
      return true;
    });

    const outreachInRange = (snapshot?.outreachActivities ?? []).filter((o) => {
      if (startDate && o.activity_date < startDate) return false;
      if (endDate && o.activity_date > endDate) return false;
      return true;
    });

    let verifiedOrActive = 0;
    let resolved = 0;
    let pendingFollowUps = 0;

    const villageCounts = new Map<
      string,
      { villageName: string; assisted: number; outreach: number; households: number }
    >();

    for (const a of assistInRange) {
      const c = snapshot?.assistedComplaintsById[a.complaint_id];
      if (!c) continue;
      if (c.status === 'Resolved') {
        resolved += 1;
      } else if (
        ['Submitted', 'Pending Verification', 'Clarification Required'].includes(c.status)
      ) {
        pendingFollowUps += 1;
      } else if (c.status !== 'Rejected') {
        verifiedOrActive += 1;
      }

      const vName = geoMaps.villagesById.get(c.village_id)?.village_name ?? '—';
      const entry = villageCounts.get(c.village_id) ?? {
        villageName: vName,
        assisted: 0,
        outreach: 0,
        households: 0,
      };
      entry.assisted += 1;
      villageCounts.set(c.village_id, entry);
    }

    let householdsContacted = 0;
    for (const o of outreachInRange) {
      householdsContacted += o.households_contacted || 0;
      const vName = geoMaps.villagesById.get(o.village_id)?.village_name ?? '—';
      const entry = villageCounts.get(o.village_id) ?? {
        villageName: vName,
        assisted: 0,
        outreach: 0,
        households: 0,
      };
      entry.outreach += 1;
      entry.households += o.households_contacted || 0;
      villageCounts.set(o.village_id, entry);
    }

    const byVillage = Array.from(villageCounts.values()).sort((a, b) =>
      a.villageName.localeCompare(b.villageName)
    );

    return {
      submitted: assistInRange.length,
      verifiedOrActive,
      resolved,
      pendingFollowUps,
      outreachCount: outreachInRange.length,
      householdsContacted,
      byVillage,
    };
  }, [snapshot, datePreset, customFrom, customTo, geoMaps.villagesById]);

  const selectedVolunteer = useMemo(
    () =>
      selectedVolunteerId
        ? snapshot?.volunteers.find((v) => v.id === selectedVolunteerId) ?? null
        : null,
    [snapshot?.volunteers, selectedVolunteerId]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStateFilter('');
    setDistrictFilter('');
    setMandalFilter('');
    setGpFilter('');
    setVillageFilter('');
    setWardFilter('');
    setAccountStatusFilter('');
    setAvailabilityFilter('');
  };

  const handleExportCsv = () => {
    exportVolunteersCsv(
      filteredRows.map((r) => ({
        name: r.volunteer.full_name,
        mobile: r.volunteer.mobile_number ?? '',
        email: r.volunteer.email ?? '',
        village: r.village?.village_name ?? '',
        panchayat: r.gp?.panchayat_name ?? '',
        wards: r.assignedWardLabels.join('; '),
        accountStatus: r.volunteer.account_status,
        availability: r.availability,
        registered: r.volunteer.created_at.slice(0, 10),
        assistedCount: r.assistedCount,
      }))
    );
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const tabs: Array<{ id: VolunteerTab; label: string; icon: typeof Users }> = [
    { id: 'directory', label: te ? 'వాలంటీర్ల జాబితా' : 'Directory', icon: Users },
    { id: 'coverage', label: te ? 'వార్డు కవరేజ్' : 'Ward Coverage', icon: MapPin },
    { id: 'outreach', label: te ? 'ఇంటింటి ఔట్‌రీచ్' : 'Outreach', icon: HeartHandshake },
    { id: 'activity', label: te ? 'కార్యాచరణ సారాంశం' : 'Activity Overview', icon: Activity },
    { id: 'announcements', label: te ? 'ప్రకటనలు' : 'Announcements', icon: Megaphone },
  ];

  const summaryCards = [
    { label: te ? 'మొత్తం నమోదైన వాలంటీర్లు' : 'Total Registered Volunteers', value: summaryStats.total, tone: 'text-forest-dark' },
    { label: te ? 'సక్రియ వాలంటీర్లు' : 'Active Volunteers', value: summaryStats.active, tone: 'text-success' },
    { label: te ? 'ఆమోదం పెండింగ్' : 'Pending Approval', value: summaryStats.pending, tone: 'text-warning' },
    { label: te ? 'సస్పెండ్ చేసినవి' : 'Suspended Volunteers', value: summaryStats.suspended, tone: 'text-error' },
    { label: te ? 'అందుబాటులో ఉన్నవారు' : 'Available Volunteers', value: summaryStats.available, tone: 'text-forest' },
    { label: te ? 'వార్డులు కేటాయించినవారు' : 'Assigned to Wards', value: summaryStats.assignedToWards, tone: 'text-info' },
    { label: te ? 'మొత్తం సహాయ ఫిర్యాదులు' : 'Total Assisted Complaints', value: summaryStats.totalAssisted, tone: 'text-forest-dark' },
    { label: te ? 'సక్రియ ఔట్‌రీచ్ కార్యక్రమాలు' : 'Active Outreach Activities', value: summaryStats.activeOutreach, tone: 'text-forest' },
  ];

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {te ? 'వాలంటీర్ సమన్వయం & నిర్వహణ' : 'Volunteer Coordination & Management'}
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {te
              ? 'గ్రామ వాలంటీర్ల వార్డు కేటాయింపులు, లభ్యత, ఇంటింటి ఔట్‌రీచ్ మరియు ప్రకటనలను నిర్వహించండి.'
              : 'Coordinate registered village volunteers, ward coverage, availability, outreach, and announcements using live database records.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {te ? 'రిఫ్రెష్' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {te ? 'CSV ఎగుమతి' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-xs font-semibold text-ink-white hover:bg-forest-dark"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {te ? 'వాలంటీర్ నమోదు' : 'Register Volunteer'}
          </button>
        </div>
      </div>

      {/* Notices */}
      {snapshot?.migrationPending && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            {te
              ? 'స్టెప్ 6.16 మైగ్రేషన్ ఇంకా అమలు కాలేదు. పూర్తి వార్డు కేటాయింపులు, లభ్యత చరిత్ర, ఔట్‌రీచ్ మరియు ప్రకటనల కోసం supabase/migrations/20261225_volunteer_coordination.sql ని Supabase SQL Editor లో రన్ చేయండి.'
              : 'Database migration pending: run supabase/migrations/20261225_volunteer_coordination.sql in Supabase SQL Editor to enable multi-ward assignments, availability history, outreach logging, and volunteer announcements.'}
          </span>
        </div>
      )}

      {snapshot && !snapshot.serverProvisioningConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-info/30 bg-info/10 p-3.5 text-xs text-ink">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <span>
            {te
              ? 'ఆహ్వాన-ఆధారిత వాలంటీర్ నమోదుకు సర్వర్‌లో SUPABASE_SERVICE_ROLE_KEY లేదా Edge Function అవసరం. బ్రౌజర్ signUp() భద్రతా కారణాల వల్ల నిలిపివేయబడింది.'
              : 'Invite-based volunteer registration requires SUPABASE_SERVICE_ROLE_KEY on the backend or deploying supabase/functions/admin-provision-user. Browser signUp() is intentionally disabled.'}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-xs font-medium text-error">
          {error}
        </div>
      )}

      {/* 8 Live Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-border-soft bg-surface px-4 py-3.5"
          >
            <p className="text-[11px] font-medium text-ink-secondary">{card.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${card.tone}`}>
              {loading ? '—' : card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-soft pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-forest text-ink-white'
                  : 'text-ink-secondary hover:bg-sage-pale hover:text-forest-dark'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-border-soft bg-surface py-16 text-sm text-ink-secondary">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-forest" />
          {te ? 'వాలంటీర్ రికార్డులు లోడ్ అవుతున్నాయి...' : 'Loading volunteer records...'}
        </div>
      ) : activeTab === 'directory' ? (
        <div className="space-y-4">
          {/* Search & Cascading Filters */}
          <div className="space-y-3 rounded-xl border border-border-soft bg-surface p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    te
                      ? 'పేరు, మొబైల్, ఇమెయిల్ లేదా గ్రామం ద్వారా వెతకండి...'
                      : 'Search by name, mobile, email, or village...'
                  }
                  className="w-full rounded-lg border border-border-soft bg-canvas py-2 pl-9 pr-3 text-xs text-ink outline-none focus:border-forest focus:bg-surface"
                />
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-border-soft px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-canvas"
              >
                {te ? 'ఫిల్టర్లు క్లియర్' : 'Reset Filters'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setDistrictFilter('');
                  setMandalFilter('');
                  setGpFilter('');
                  setVillageFilter('');
                  setWardFilter('');
                }}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని రాష్ట్రాలు' : 'All States'}</option>
                {(snapshot?.states ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.state_name}</option>
                ))}
              </select>

              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setMandalFilter('');
                  setGpFilter('');
                  setVillageFilter('');
                  setWardFilter('');
                }}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
                {districtOptions.map((d) => (
                  <option key={d.id} value={d.id}>{d.district_name}</option>
                ))}
              </select>

              <select
                value={mandalFilter}
                onChange={(e) => {
                  setMandalFilter(e.target.value);
                  setGpFilter('');
                  setVillageFilter('');
                  setWardFilter('');
                }}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
                {mandalOptions.map((m) => (
                  <option key={m.id} value={m.id}>{m.mandal_name}</option>
                ))}
              </select>

              <select
                value={gpFilter}
                onChange={(e) => {
                  setGpFilter(e.target.value);
                  setVillageFilter('');
                  setWardFilter('');
                }}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని పంచాయతీలు' : 'All Panchayats'}</option>
                {gpOptions.map((g) => (
                  <option key={g.id} value={g.id}>{g.panchayat_name}</option>
                ))}
              </select>

              <select
                value={villageFilter}
                onChange={(e) => {
                  setVillageFilter(e.target.value);
                  setWardFilter('');
                }}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని గ్రామాలు' : 'All Villages'}</option>
                {villageOptions.map((v) => (
                  <option key={v.id} value={v.id}>{v.village_name}</option>
                ))}
              </select>

              <select
                value={wardFilter}
                onChange={(e) => setWardFilter(e.target.value)}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని వార్డులు' : 'All Wards'}</option>
                {wardOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
                  </option>
                ))}
              </select>

              <select
                value={accountStatusFilter}
                onChange={(e) => setAccountStatusFilter(e.target.value as AccountStatus | '')}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని స్థితులు' : 'All Statuses'}</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>

              <select
                value={availabilityFilter}
                onChange={(e) =>
                  setAvailabilityFilter(e.target.value as VolunteerAvailabilityStatus | '')
                }
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
              >
                <option value="">{te ? 'అన్ని లభ్యతలు' : 'All Availability'}</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BUSY">BUSY</option>
                <option value="UNAVAILABLE">UNAVAILABLE</option>
                <option value="ON_LEAVE">ON_LEAVE</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-border-soft bg-surface">
            {filteredRows.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Users className="mx-auto h-8 w-8 text-ink-muted" />
                <p className="mt-2 text-sm font-semibold text-forest-dark">
                  {te ? 'వాలంటీర్ రికార్డులు కనుగొనబడలేదు' : 'No matching volunteers found'}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  {te
                    ? 'ఫిల్టర్లను మార్చండి లేదా సురక్షిత ఆహ్వానం ద్వారా కొత్త వాలంటీర్‌ను నమోదు చేయండి.'
                    : 'Adjust your filters or invite a verified volunteer using Register Volunteer.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border-soft text-left text-xs">
                  <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'పేరు' : 'Volunteer'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">{te ? 'మొబైల్ / ఇమెయిల్' : 'Contact'}</th>
                      <th className="px-4 py-3">{te ? 'గ్రామం / పంచాయతీ' : 'Village / GP'}</th>
                      <th className="px-4 py-3">{te ? 'వార్డు(లు)' : 'Assigned Ward(s)'}</th>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('accountStatus')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'ఖాతా స్థితి' : 'Account'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('availability')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'లభ్యత' : 'Availability'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('registered')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'నమోదు' : 'Registered'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('assistedCount')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'సహాయాలు' : 'Assisted'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button type="button" onClick={() => toggleSort('lastActivity')} className="inline-flex items-center gap-1 hover:text-forest-dark">
                          {te ? 'చివరి కార్యాచరణ' : 'Last Activity'}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 text-right">{te ? 'చర్యలు' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {pagedRows.map((row) => (
                      <tr key={row.volunteer.id} className="hover:bg-sage-pale/25">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {row.volunteer.profile_photo_url ? (
                              <img
                                src={row.volunteer.profile_photo_url}
                                alt={row.volunteer.full_name}
                                className="h-8 w-8 rounded-full border border-border-soft object-cover"
                              />
                            ) : (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-pale text-[11px] font-bold text-forest-dark">
                                {getInitials(row.volunteer.full_name)}
                              </span>
                            )}
                            <span className="font-semibold text-forest-dark">
                              {row.volunteer.full_name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          <div className="tabular-nums text-ink">{row.volunteer.mobile_number ?? '—'}</div>
                          <div className="text-[11px] text-ink-muted">{row.volunteer.email ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          <div className="font-medium text-ink">{row.village?.village_name ?? '—'}</div>
                          <div className="text-[11px] text-ink-muted">
                            {row.gp?.panchayat_name ?? (te ? 'కేటాయించబడలేదు' : 'Pending GP')}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          {row.assignedWardLabels.length > 0 ? (
                            <span className="text-ink">{row.assignedWardLabels.join(', ')}</span>
                          ) : (
                            <span className="text-ink-muted">{te ? 'కేటాయించబడలేదు' : 'Unassigned'}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${ACCOUNT_STATUS_BADGE[row.volunteer.account_status]}`}>
                            {row.volunteer.account_status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${AVAIL_STATUS_BADGE[row.availability]}`}>
                            {row.availability}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-ink-secondary">
                          {formatDate(row.volunteer.created_at)}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-forest-dark tabular-nums">
                          {row.assistedCount}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-ink-secondary">
                          {formatDate(row.lastActivity)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedVolunteerId(row.volunteer.id)}
                            className="rounded-lg border border-border-soft bg-surface px-2.5 py-1 text-[11px] font-semibold text-forest hover:bg-sage-pale"
                          >
                            {te ? 'నిర్వహించు' : 'Manage'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {filteredRows.length > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-border-soft px-4 py-3 text-xs text-ink-secondary">
                <span className="tabular-nums">
                  {te
                    ? `పేజీ ${page} / ${totalPages} (${filteredRows.length} రికార్డులు)`
                    : `Page ${page} of ${totalPages} (${filteredRows.length} total)`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center rounded-md border border-border-soft p-1 hover:bg-canvas disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center rounded-md border border-border-soft p-1 hover:bg-canvas disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'coverage' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-ink-secondary">
                {te ? 'వాలంటీర్ కవరేజ్ ఉన్న వార్డులు' : 'Covered Wards'}
              </p>
              <p className="mt-1 font-display text-xl font-bold text-success tabular-nums">
                {wardCoverage.coveredCount}
              </p>
            </div>
            <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-ink-secondary">
                {te ? 'వాలంటీర్ లేని వార్డులు (గ్యాప్)' : 'Wards With 0 Volunteers'}
              </p>
              <p className="mt-1 font-display text-xl font-bold text-error tabular-nums">
                {wardCoverage.gapCount}
              </p>
            </div>
            <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-ink-secondary">
                {te ? 'ఒకరి కంటే ఎక్కువ వాలంటీర్లు ఉన్న వార్డులు' : 'Multi-Volunteer Wards (>1)'}
              </p>
              <p className="mt-1 font-display text-xl font-bold text-info tabular-nums">
                {wardCoverage.multiCount}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border-soft bg-surface">
            {wardCoverage.rows.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-ink-secondary">
                {te
                  ? 'ఈ పరిధిలో నమోదైన వార్డులు లేవు. భూగోళ శాస్త్ర నిర్వహణలో వార్డులను జోడించండి.'
                  : 'No registered wards found in this geographic scope. Add verified wards in Geography Management first.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border-soft text-left text-xs">
                  <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    <tr>
                      <th className="px-4 py-2.5">{te ? 'గ్రామం' : 'Village'}</th>
                      <th className="px-4 py-2.5">{te ? 'వార్డు' : 'Ward'}</th>
                      <th className="px-4 py-2.5">{te ? 'కేటాయించిన వాలంటీర్లు' : 'Assigned Active Volunteers'}</th>
                      <th className="px-4 py-2.5">{te ? 'కవరేజ్ స్థితి' : 'Coverage Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {wardCoverage.rows.map((item) => (
                      <tr key={item.ward.id}>
                        <td className="px-4 py-2.5 font-medium text-ink">
                          {item.village?.village_name ?? '—'}
                        </td>
                        <td className="px-4 py-2.5 text-ink">
                          {item.ward.ward_name
                            ? `${item.ward.ward_number} — ${item.ward.ward_name}`
                            : item.ward.ward_number}
                        </td>
                        <td className="px-4 py-2.5 text-ink-secondary">
                          {item.assigned.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {item.assigned.map((vol) => (
                                <button
                                  key={vol.id}
                                  type="button"
                                  onClick={() => setSelectedVolunteerId(vol.id)}
                                  className="rounded-md border border-border-soft bg-sage-pale px-2 py-0.5 text-[11px] font-medium text-forest-dark hover:bg-forest hover:text-ink-white"
                                >
                                  {vol.full_name}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          {item.isGap ? (
                            <span className="rounded-md bg-error/15 px-2 py-0.5 text-[10px] font-semibold text-error">
                              {te ? 'కవరేజ్ లేదు (0)' : 'Uncovered (0)'}
                            </span>
                          ) : item.isMulti ? (
                            <span className="rounded-md bg-info/15 px-2 py-0.5 text-[10px] font-semibold text-info">
                              {te
                                ? `బహుళ కవరేజ్ (${item.assigned.length})`
                                : `Multi-assigned (${item.assigned.length})`}
                            </span>
                          ) : (
                            <span className="rounded-md bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                              {te ? 'కవర్ అయింది (1)' : 'Covered (1)'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'outreach' && snapshot ? (
        <VolunteerOutreachPanel
          language={language}
          migrationPending={snapshot.migrationPending}
          volunteers={snapshot.volunteers}
          villages={snapshot.villages}
          wards={snapshot.wards}
          outreachActivities={snapshot.outreachActivities}
          assistanceRows={snapshot.assistanceRows}
          complaintsById={snapshot.assistedComplaintsById}
          onSaved={() => loadData(true)}
        />
      ) : activeTab === 'activity' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-soft bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['7d', '30d', '90d', 'custom'] as DatePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDatePreset(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    datePreset === preset
                      ? 'border-forest bg-sage-pale text-forest-dark'
                      : 'border-border-soft text-ink-secondary hover:bg-canvas'
                  }`}
                >
                  {preset === '7d'
                    ? te ? 'గత 7 రోజులు' : 'Last 7 days'
                    : preset === '30d'
                      ? te ? 'గత 30 రోజులు' : 'Last 30 days'
                      : preset === '90d'
                        ? te ? 'గత 90 రోజులు' : 'Last 90 days'
                        : te ? 'కస్టమ్ తేదీలు' : 'Custom Range'}
                </button>
              ))}
              {datePreset === 'custom' && (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                  />
                  <span className="text-xs text-ink-muted">—</span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                  />
                </div>
              )}
            </div>
            <p className="text-[11px] text-ink-muted">
              {te
                ? 'కార్యాచరణ గణాంకాలు మాత్రమే — ఫిర్యాదుల సంఖ్య ఆధారంగా ర్యాంకింగ్ ఇవ్వబడదు.'
                : 'Operational totals only — volunteers are not ranked by complaint volume.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: te ? 'సహాయ నమోదులు' : 'Assisted Submitted', value: activityOverview.submitted },
              { label: te ? 'ధృవీకరణ / ప్రగతిలో' : 'Verified / In Progress', value: activityOverview.verifiedOrActive },
              { label: te ? 'పరిష్కారమైనవి' : 'Resolved', value: activityOverview.resolved },
              { label: te ? 'పెండింగ్ ఫాలో-అప్' : 'Pending Follow-Ups', value: activityOverview.pendingFollowUps },
              { label: te ? 'ఔట్‌రీచ్ కార్యక్రమాలు' : 'Outreach Activities', value: activityOverview.outreachCount },
              { label: te ? 'సంప్రదించిన కుటుంబాలు' : 'Households Contacted', value: activityOverview.householdsContacted },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border-soft bg-surface px-4 py-3">
                <p className="text-[11px] font-medium text-ink-secondary">{stat.label}</p>
                <p className="mt-1 font-display text-xl font-bold text-forest-dark tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-border-soft bg-surface">
            <div className="border-b border-border-soft px-4 py-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-forest-dark">
                {te ? 'గ్రామాల వారీగా కార్యాచరణ సారాంశం' : 'Activity Summary by Village'}
              </h3>
            </div>
            {activityOverview.byVillage.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-ink-secondary">
                {te
                  ? 'ఎంచుకున్న తేదీలలో కార్యాచరణ రికార్డులు లేవు.'
                  : 'No recorded volunteer assistance or outreach activity in this date range.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border-soft text-left text-xs">
                  <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    <tr>
                      <th className="px-4 py-2.5">{te ? 'గ్రామం' : 'Village'}</th>
                      <th className="px-4 py-2.5">{te ? 'సహాయ ఫిర్యాదులు' : 'Assisted Reports'}</th>
                      <th className="px-4 py-2.5">{te ? 'ఔట్‌రీచ్ కార్యక్రమాలు' : 'Outreach Activities'}</th>
                      <th className="px-4 py-2.5">{te ? 'సంప్రదించిన కుటుంబాలు' : 'Households Contacted'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {activityOverview.byVillage.map((v) => (
                      <tr key={v.villageName}>
                        <td className="px-4 py-2.5 font-medium text-ink">{v.villageName}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-forest-dark">{v.assisted}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-forest-dark">{v.outreach}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-forest-dark">{v.households}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'announcements' && snapshot ? (
        <VolunteerAnnouncementsPanel
          language={language}
          migrationPending={snapshot.migrationPending}
          volunteers={snapshot.volunteers}
          villages={snapshot.villages}
        />
      ) : null}

      {/* Volunteer Detail Drawer */}
      {snapshot && (
        <VolunteerDetailDrawer
          volunteer={selectedVolunteer}
          language={language}
          migrationPending={snapshot.migrationPending}
          states={snapshot.states}
          districts={snapshot.districts}
          mandals={snapshot.mandals}
          gramPanchayats={snapshot.gramPanchayats}
          villages={snapshot.villages}
          wards={snapshot.wards}
          wardAssignments={snapshot.wardAssignments}
          assistanceRows={snapshot.assistanceRows}
          complaintsById={snapshot.assistedComplaintsById}
          onClose={() => setSelectedVolunteerId(null)}
          onUpdated={() => loadData(true)}
        />
      )}

      {/* Register Volunteer Drawer (reuses Step 6.15 secure invite flow) */}
      {snapshot && (
        <RegisterUserDrawer
          open={registerOpen}
          language={language}
          isGlobalAdmin={isGlobalAdmin}
          callerVillageId={session.villageId ?? null}
          serverProvisioningConfigured={snapshot.serverProvisioningConfigured}
          villages={snapshot.villages}
          wards={snapshot.wards}
          lockedRole="VILLAGE_VOLUNTEER"
          titleOverride={te ? 'కొత్త వాలంటీర్ నమోదు' : 'Register Village Volunteer'}
          subtitleOverride={
            te
              ? 'సురక్షిత సర్వర్ ఆహ్వానం ద్వారా వాలంటీర్ ఖాతా సృష్టించబడుతుంది.'
              : 'Sends a secure invitation email via Supabase Auth with role VILLAGE_VOLUNTEER.'
          }
          onClose={() => setRegisterOpen(false)}
          onRegistered={() => loadData(true)}
        />
      )}
    </div>
  );
}
