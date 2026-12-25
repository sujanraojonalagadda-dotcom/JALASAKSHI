import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  HardHat,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import type {
  AccountStatus,
  DbUserRole,
  ProfileRow,
} from '../../types/database';
import {
  fetchUserDirectorySnapshot,
  type UserDirectorySnapshot,
} from '../../services/userManagementService';
import { RegisterUserDrawer } from '../users/RegisterUserDrawer';
import { UserDetailDrawer } from '../users/UserDetailDrawer';

interface UserManagementPageProps {
  session: UserSession;
  language: Language;
}

type SortField = 'full_name' | 'role' | 'account_status' | 'created_at';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 10;

const ROLE_ICON: Record<DbUserRole, typeof ShieldCheck> = {
  ADMINISTRATOR: ShieldCheck,
  FIELD_WORKER: HardHat,
  VILLAGE_VOLUNTEER: Users,
  CITIZEN: UserRound,
};

const STATUS_BADGE: Record<AccountStatus, string> = {
  ACTIVE: 'bg-success/15 text-success',
  PENDING: 'bg-warning/15 text-warning',
  SUSPENDED: 'bg-error/15 text-error',
  INACTIVE: 'bg-pending/20 text-ink-secondary',
};

export function UserManagementPage({
  session,
  language,
}: UserManagementPageProps) {
  const te = language === 'te';

  const [snapshot, setSnapshot] = useState<UserDirectorySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [mandalId, setMandalId] = useState('');
  const [gpId, setGpId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [wardId, setWardId] = useState('');

  // Sorting & Pagination
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);

  // Drawers
  const [registerOpen, setRegisterOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const isGlobalAdmin = session.role === 'ADMINISTRATOR' && session.villageId === null;

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    const res = await fetchUserDirectorySnapshot();
    if (res.error || !res.data) {
      setError(res.error ?? 'Failed to load user directory.');
    } else {
      setSnapshot(res.data);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Geography lookups
  const districtsForState = useMemo(() => {
    const list = snapshot?.districts ?? [];
    return stateId ? list.filter((d) => d.state_id === stateId) : list;
  }, [snapshot?.districts, stateId]);

  const mandalsForDistrict = useMemo(() => {
    const list = snapshot?.mandals ?? [];
    if (districtId) return list.filter((m) => m.district_id === districtId);
    if (stateId) {
      const ids = new Set(districtsForState.map((d) => d.id));
      return list.filter((m) => ids.has(m.district_id));
    }
    return list;
  }, [snapshot?.mandals, districtId, stateId, districtsForState]);

  const gpsForMandal = useMemo(() => {
    const list = snapshot?.gramPanchayats ?? [];
    if (mandalId) return list.filter((g) => g.mandal_id === mandalId);
    if (districtId || stateId) {
      const ids = new Set(mandalsForDistrict.map((m) => m.id));
      return list.filter((g) => ids.has(g.mandal_id));
    }
    return list;
  }, [snapshot?.gramPanchayats, mandalId, districtId, stateId, mandalsForDistrict]);

  const villagesById = useMemo(() => {
    const m = new Map<string, NonNullable<UserDirectorySnapshot['villages']>[number]>();
    for (const v of snapshot?.villages ?? []) m.set(v.id, v);
    return m;
  }, [snapshot?.villages]);

  const gpsById = useMemo(() => {
    const m = new Map<string, NonNullable<UserDirectorySnapshot['gramPanchayats']>[number]>();
    for (const g of snapshot?.gramPanchayats ?? []) m.set(g.id, g);
    return m;
  }, [snapshot?.gramPanchayats]);

  const allowedVillageIds = useMemo(() => {
    if (!stateId && !districtId && !mandalId && !gpId && !villageId) return null;
    const mandalIds = new Set(mandalsForDistrict.map((m) => m.id));
    const matches = (snapshot?.villages ?? []).filter((v) => {
      if (stateId || districtId) {
        if (!v.mandal_id || !mandalIds.has(v.mandal_id)) return false;
      }
      if (mandalId && v.mandal_id !== mandalId) return false;
      if (gpId && v.gram_panchayat_id !== gpId) return false;
      if (villageId && v.id !== villageId) return false;
      return true;
    });
    return new Set(matches.map((v) => v.id));
  }, [snapshot?.villages, stateId, districtId, mandalId, gpId, villageId, mandalsForDistrict]);

  const wardsForFilter = useMemo(() => {
    const list = snapshot?.wards ?? [];
    if (villageId) return list.filter((w) => w.village_id === villageId);
    if (allowedVillageIds) return list.filter((w) => allowedVillageIds.has(w.village_id));
    return list;
  }, [snapshot?.wards, villageId, allowedVillageIds]);

  // Live summary stats from actual DB rows
  const stats = useMemo(() => {
    const users = snapshot?.users ?? [];
    return {
      total: users.length,
      admins: users.filter((u) => u.role === 'ADMINISTRATOR').length,
      workers: users.filter((u) => u.role === 'FIELD_WORKER').length,
      volunteers: users.filter((u) => u.role === 'VILLAGE_VOLUNTEER').length,
      citizens: users.filter((u) => u.role === 'CITIZEN').length,
      pending: users.filter((u) => u.account_status === 'PENDING').length,
      suspended: users.filter((u) => u.account_status === 'SUSPENDED').length,
      inactive: users.filter((u) => u.account_status === 'INACTIVE').length,
    };
  }, [snapshot?.users]);

  // Filtered + Sorted list
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (snapshot?.users ?? []).filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (statusFilter && u.account_status !== statusFilter) return false;
      if (allowedVillageIds) {
        if (!u.village_id || !allowedVillageIds.has(u.village_id)) return false;
      }
      if (wardId && u.ward_id !== wardId) return false;
      if (q) {
        const hay = `${u.full_name} ${u.email ?? ''} ${u.mobile_number ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const av = String(a[sortField] ?? '').toLowerCase();
      const bv = String(b[sortField] ?? '').toLowerCase();
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [snapshot?.users, search, roleFilter, statusFilter, allowedVillageIds, wardId, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = useMemo(
    () => filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredUsers, safePage]
  );

  const selectedUser: ProfileRow | null = useMemo(
    () => snapshot?.users.find((u) => u.id === selectedUserId) ?? null,
    [snapshot?.users, selectedUserId]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const roleLabel = (role: DbUserRole) => {
    switch (role) {
      case 'ADMINISTRATOR':
        return te ? 'అడ్మినిస్ట్రేటర్' : 'Administrator';
      case 'FIELD_WORKER':
        return te ? 'ఫీల్డ్ వర్కర్' : 'Field Worker';
      case 'VILLAGE_VOLUNTEER':
        return te ? 'గ్రామ వాలంటీర్' : 'Village Volunteer';
      case 'CITIZEN':
        return te ? 'పౌరుడు' : 'Citizen';
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {te ? 'వినియోగదారుల & పాత్రల నిర్వహణ' : 'User & Role Management'}
          </h2>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {isGlobalAdmin
              ? te
                ? 'గ్లోబల్ పరిధి — అన్ని గ్రామాలు మరియు ఖాతాల నిర్వహణ'
                : 'Global Administrator Scope — manage all villages, roles, and accounts'
              : te
                ? `గ్రామ పరిధి — ${session.villageName ?? ''}`
                : `Village Administrator Scope — ${session.villageName ?? ''}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-sm font-semibold text-ink-white transition hover:bg-forest-dark"
          >
            <UserPlus className="h-4 w-4" />
            {te ? 'వినియోగదారు నమోదు' : 'Register User'}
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

      {/* Notices */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {snapshot?.migrationPending && (
        <div className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-xs text-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            {te
              ? 'వార్డు కేటాయింపు, అడ్మిన్ గమనికలు మరియు కఠినమైన RLS రక్షణలను ప్రారంభించడానికి supabase/migrations/20261225_user_role_management.sql ను Supabase SQL Editorలో అమలు చేయండి.'
              : 'Run supabase/migrations/20261225_user_role_management.sql in Supabase SQL Editor to enable ward assignments, suspension reasons, and tightened multi-village RLS.'}
          </span>
        </div>
      )}

      {/* 8 Live Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: te ? 'మొత్తం' : 'Total Users', value: stats.total },
          { label: te ? 'అడ్మిన్లు' : 'Admins', value: stats.admins },
          { label: te ? 'కార్మికులు' : 'Field Workers', value: stats.workers },
          { label: te ? 'వాలంటీర్లు' : 'Volunteers', value: stats.volunteers },
          { label: te ? 'పౌరులు' : 'Citizens', value: stats.citizens },
          { label: te ? 'పెండింగ్' : 'Pending', value: stats.pending },
          { label: te ? 'సస్పెండ్' : 'Suspended', value: stats.suspended },
          { label: te ? 'ఇనాక్టివ్' : 'Inactive', value: stats.inactive },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-border-soft bg-surface px-3.5 py-3"
          >
            <p className="truncate text-[11px] font-medium text-ink-secondary">
              {card.label}
            </p>
            <p className="mt-1 font-display text-xl font-bold text-forest-dark tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <section className="space-y-3 rounded-xl border border-border-soft bg-surface p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={
                te ? 'పేరు, ఇమెయిల్ లేదా మొబైల్ ద్వారా వెతకండి...' : 'Search by name, email, or mobile...'
              }
              className="w-full rounded-lg border border-border-soft bg-canvas py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs font-medium text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని పాత్రలు' : 'All Roles'}</option>
            <option value="ADMINISTRATOR">{te ? 'అడ్మినిస్ట్రేటర్' : 'Administrator'}</option>
            <option value="FIELD_WORKER">{te ? 'ఫీల్డ్ వర్కర్' : 'Field Worker'}</option>
            <option value="VILLAGE_VOLUNTEER">{te ? 'గ్రామ వాలంటీర్' : 'Village Volunteer'}</option>
            <option value="CITIZEN">{te ? 'పౌరుడు' : 'Citizen'}</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs font-medium text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని స్థితులు' : 'All Statuses'}</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PENDING">PENDING</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
          <select
            value={stateId}
            onChange={(e) => {
              setStateId(e.target.value);
              setDistrictId('');
              setMandalId('');
              setGpId('');
              setVillageId('');
              setWardId('');
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని రాష్ట్రాలు' : 'All States'}</option>
            {(snapshot?.states ?? []).map((s) => (
              <option key={s.id} value={s.id}>{s.state_name}</option>
            ))}
          </select>
          <select
            value={districtId}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setMandalId('');
              setGpId('');
              setVillageId('');
              setWardId('');
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
            {districtsForState.map((d) => (
              <option key={d.id} value={d.id}>{d.district_name}</option>
            ))}
          </select>
          <select
            value={mandalId}
            onChange={(e) => {
              setMandalId(e.target.value);
              setGpId('');
              setVillageId('');
              setWardId('');
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
            {mandalsForDistrict.map((m) => (
              <option key={m.id} value={m.id}>{m.mandal_name}</option>
            ))}
          </select>
          <select
            value={gpId}
            onChange={(e) => {
              setGpId(e.target.value);
              setVillageId('');
              setWardId('');
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని పంచాయతీలు' : 'All Gram Panchayats'}</option>
            {gpsForMandal.map((g) => (
              <option key={g.id} value={g.id}>{g.panchayat_name}</option>
            ))}
          </select>
          <select
            value={villageId}
            onChange={(e) => {
              setVillageId(e.target.value);
              setWardId('');
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని గ్రామాలు' : 'All Villages'}</option>
            {(snapshot?.villages ?? []).map((v) => (
              <option key={v.id} value={v.id}>{v.village_name}</option>
            ))}
          </select>
          <select
            value={wardId}
            onChange={(e) => {
              setWardId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'అన్ని వార్డులు' : 'All Wards'}</option>
            {wardsForFilter.map((w) => (
              <option key={w.id} value={w.id}>
                {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* User Directory Table */}
      <section className="overflow-hidden rounded-xl border border-border-soft bg-surface">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-secondary">
            <Loader2 className="h-5 w-5 animate-spin text-forest" />
            {te ? 'వినియోగదారులు లోడ్ అవుతున్నారు...' : 'Loading users...'}
          </div>
        ) : pagedUsers.length === 0 ? (
          <div className="py-16 text-center text-sm text-ink-secondary">
            {te
              ? 'ప్రస్తుత ఫిల్టర్‌లకు సరిపోయే వినియోగదారులు ఎవరూ లేరు.'
              : 'No user accounts match the current filters.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-soft text-left text-xs">
              <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('full_name')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      {te ? 'పూర్తి పేరు' : 'Full Name'}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">{te ? 'మొబైల్' : 'Mobile'}</th>
                  <th className="px-4 py-3">{te ? 'ఇమెయిల్' : 'Email'}</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('role')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      {te ? 'పాత్ర' : 'Role'}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">{te ? 'గ్రామం' : 'Village'}</th>
                  <th className="px-4 py-3">{te ? 'గ్రామ పంచాయతీ' : 'Gram Panchayat'}</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('account_status')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      {te ? 'స్థితి' : 'Status'}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('created_at')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      {te ? 'నమోదు తేదీ' : 'Registered'}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">{te ? 'చర్యలు' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {pagedUsers.map((u) => {
                  const Icon = ROLE_ICON[u.role];
                  const village = u.village_id ? villagesById.get(u.village_id) : undefined;
                  const gp = village?.gram_panchayat_id
                    ? gpsById.get(village.gram_panchayat_id)
                    : undefined;
                  return (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedUserId(u.id)}
                      className="cursor-pointer transition hover:bg-sage-pale/40"
                    >
                      <td className="px-4 py-3 font-semibold text-ink">{u.full_name}</td>
                      <td className="px-4 py-3 font-mono text-ink-secondary">{u.mobile_number ?? '—'}</td>
                      <td className="px-4 py-3 text-ink-secondary">{u.email ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-medium text-forest-dark">
                          <Icon className="h-3.5 w-3.5 text-forest" />
                          {roleLabel(u.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {village?.village_name ??
                          (u.role === 'ADMINISTRATOR' && u.village_id === null
                            ? te
                              ? 'గ్లోబల్'
                              : 'Global'
                            : '—')}
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {gp?.panchayat_name ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[u.account_status]}`}>
                          {u.account_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink-secondary tabular-nums">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUserId(u.id);
                          }}
                          className="rounded-md border border-border-soft bg-canvas px-2.5 py-1 text-[11px] font-semibold text-forest hover:bg-sage-pale"
                        >
                          {te ? 'వివరాలు' : 'Manage'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && filteredUsers.length > 0 && (
          <div className="flex items-center justify-between border-t border-border-soft px-4 py-3 text-xs text-ink-secondary">
            <span className="tabular-nums">
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredUsers.length)} / {filteredUsers.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-border-soft p-1 hover:bg-sage-pale disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-border-soft p-1 hover:bg-sage-pale disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Register Drawer */}
      <RegisterUserDrawer
        open={registerOpen}
        language={language}
        isGlobalAdmin={isGlobalAdmin}
        callerVillageId={session.villageId}
        serverProvisioningConfigured={Boolean(snapshot?.serverProvisioningConfigured)}
        villages={snapshot?.villages ?? []}
        wards={snapshot?.wards ?? []}
        onClose={() => setRegisterOpen(false)}
        onRegistered={() => loadData(true)}
      />

      {/* Detail / Manage Drawer */}
      <UserDetailDrawer
        user={selectedUser}
        language={language}
        isGlobalAdmin={isGlobalAdmin}
        callerUserId={session.id}
        callerVillageId={session.villageId}
        migrationPending={Boolean(snapshot?.migrationPending)}
        villages={snapshot?.villages ?? []}
        gramPanchayats={snapshot?.gramPanchayats ?? []}
        wards={snapshot?.wards ?? []}
        onClose={() => setSelectedUserId(null)}
        onUpdated={() => loadData(true)}
      />
    </div>
  );
}
