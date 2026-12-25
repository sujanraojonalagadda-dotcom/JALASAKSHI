import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  History,
  Info,
  Lock,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  User,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  AUDIT_PAGE_SIZE,
  auditLogService,
  getAuditCategoryLabel,
  getAuditEntityTypeLabel,
  getAuditResultLabel,
  getAuditRoleLabel,
  type AuditCategory,
  type AuditFilterOptions,
  type AuditLogEntry,
  type AuditLogFilters,
  type AuditSummaryCounts,
} from '../../services/auditLogService';
import type { Language } from '../../types/app';
import { AuditEventDetailDrawer } from '../audit/AuditEventDetailDrawer';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';

export interface AuditLogsPageProps {
  language: Language;
  onOpenComplaint?: (complaintId: string) => void;
}

const INITIAL_FILTERS: AuditLogFilters = {
  dateFrom: '',
  dateTo: '',
  actorId: '',
  role: '',
  category: 'ALL',
  entityType: '',
  villageId: '',
  searchEntityId: '',
  page: 1,
  pageSize: AUDIT_PAGE_SIZE,
};

const CATEGORIES: AuditCategory[] = [
  'COMPLAINT',
  'WORKER',
  'VOLUNTEER',
  'CITIZEN',
  'ADMINISTRATIVE',
  'SECURITY',
];

const ROLES = [
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
  'SYSTEM',
];

function getCategoryIcon(category: AuditCategory) {
  switch (category) {
    case 'COMPLAINT':
      return FileText;
    case 'WORKER':
      return Wrench;
    case 'VOLUNTEER':
      return Users;
    case 'CITIZEN':
      return User;
    case 'SECURITY':
      return ShieldAlert;
    default:
      return Settings;
  }
}

export function AuditLogsPage({
  language,
  onOpenComplaint,
}: AuditLogsPageProps) {
  const isTe = language === 'te';

  const [filterOptions, setFilterOptions] = useState<AuditFilterOptions>({
    villages: [],
    actors: [],
    entityTypes: [],
  });
  const [summary, setSummary] = useState<AuditSummaryCounts>({
    total: 0,
    today: 0,
    complaintChanges: 0,
    assignmentChanges: 0,
    accountChanges: 0,
    securityEvents: 0,
  });
  const [filters, setFilters] = useState<AuditLogFilters>(INITIAL_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<AuditLogEntry | null>(null);

  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);

  const loadMetaAndSummary = useCallback(async () => {
    setIsLoadingMeta(true);
    const [optionsRes, summaryRes] = await Promise.all([
      auditLogService.fetchFilterOptions(),
      auditLogService.fetchSummaryCounts(),
    ]);

    setFilterOptions(optionsRes.data);
    setSummary(summaryRes.data);
    if (summaryRes.migrationPending) {
      setMigrationPending(true);
    }
    if (optionsRes.error || summaryRes.error) {
      setError(optionsRes.error || summaryRes.error);
    }
    setIsLoadingMeta(false);
    return optionsRes.data;
  }, []);

  const loadLogs = useCallback(
    async (nextFilters: AuditLogFilters, options: AuditFilterOptions) => {
      setIsLoadingLogs(true);
      setError(null);
      const res = await auditLogService.fetchLogs(nextFilters, options);
      setRows(res.rows);
      setTotalCount(res.totalCount);
      if (res.migrationPending) {
        setMigrationPending(true);
      }
      if (res.error) {
        setError(res.error);
      }
      setIsLoadingLogs(false);
    },
    []
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const options = await loadMetaAndSummary();
      if (!active) return;
      await loadLogs(INITIAL_FILTERS, options);
    })();
    return () => {
      active = false;
    };
  }, [loadMetaAndSummary, loadLogs]);

  const handleApplyFilter = (patch: Partial<AuditLogFilters>) => {
    const next: AuditLogFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? 1,
    };
    setFilters(next);
    void loadLogs(next, filterOptions);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleApplyFilter({ searchEntityId: searchInput.trim() });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setFilters(INITIAL_FILTERS);
    void loadLogs(INITIAL_FILTERS, filterOptions);
  };

  const handleRefresh = async () => {
    const options = await loadMetaAndSummary();
    await loadLogs(filters, options);
  };

  const currentPage = filters.page ?? 1;
  const totalPages = Math.max(1, Math.ceil(totalCount / AUDIT_PAGE_SIZE));
  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * AUDIT_PAGE_SIZE + 1;
  const rangeEnd = Math.min(totalCount, currentPage * AUDIT_PAGE_SIZE);

  const hasActiveFilters = Boolean(
    filters.dateFrom ||
      filters.dateTo ||
      filters.actorId ||
      filters.role ||
      (filters.category && filters.category !== 'ALL') ||
      filters.entityType ||
      filters.villageId ||
      filters.searchEntityId
  );

  const summaryCards = [
    {
      label: isTe ? 'మొత్తం ఆడిట్ ఈవెంట్‌లు' : 'Total Audit Events',
      value: summary.total,
      icon: History,
      tone: 'text-forest bg-sage-pale',
    },
    {
      label: isTe ? 'నేటి కార్యకలాపాలు' : "Today's Activities",
      value: summary.today,
      icon: Clock,
      tone: 'text-info bg-water/20',
    },
    {
      label: isTe ? 'ఫిర్యాదు మార్పులు' : 'Complaint Changes',
      value: summary.complaintChanges,
      icon: FileText,
      tone: 'text-forest-dark bg-sage-pale',
    },
    {
      label: isTe ? 'అసైన్‌మెంట్ మార్పులు' : 'Assignment Changes',
      value: summary.assignmentChanges,
      icon: ClipboardList,
      tone: 'text-success bg-success/10',
    },
    {
      label: isTe ? 'ఖాతా మార్పులు' : 'Account Changes',
      value: summary.accountChanges,
      icon: UserCheck,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: isTe ? 'భద్రతా ఈవెంట్‌లు' : 'Security Events',
      value: summary.securityEvents,
      icon: ShieldAlert,
      tone: 'text-error bg-error/10',
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Page Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {isTe
              ? 'ఆడిట్ లాగ్స్ & సిస్టమ్ కార్యకలాపాల పర్యవేక్షణ'
              : 'Audit Logs & System Activity'}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {isTe
              ? 'మీ అధికార పరిధిలోని గ్రామాల శాశ్వత, మార్చలేని సిస్టమ్ కార్యకలాపాల రికార్డు.'
              : 'Append-only operational activity history scoped strictly to your authorised village access.'}
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          disabled={isLoadingLogs || isLoadingMeta}
          onClick={() => void handleRefresh()}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {isTe ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>

      {/* Migration pending notice (shown only if additive columns are missing in DB) */}
      {migrationPending ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-forest-dark"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            {isTe
              ? 'పూర్తి ఆడిట్ ట్రిగ్గర్లు మరియు ఫిల్టర్ల కోసం దయచేసి Supabase SQL ఎడిటర్‌లో 20261225_audit_logs_system.sql మైగ్రేషన్‌ను రన్ చేయండి.'
              : 'Run supabase/migrations/20261225_audit_logs_system.sql in Supabase SQL Editor to enable full event triggers, village scoping, before/after snapshots, and category filters.'}
          </p>
        </div>
      ) : null}

      {/* Summary Cards */}
      <section
        aria-label={isTe ? 'ఆడిట్ సారాంశం' : 'Audit summary'}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-border-soft bg-surface p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${card.tone}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tracking-tight text-forest-dark tabular-nums">
                  {isLoadingMeta ? '—' : card.value.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary leading-snug">
                  {card.label}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Filters */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 sm:p-5 space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                isTe
                  ? 'ఎంటిటీ ID (UUID) లేదా యాక్షన్ పేరుతో వెతకండి...'
                  : 'Search by entity ID (UUID) or action name...'
              }
              className="h-10 w-full rounded-md border border-border-soft bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md">
            {isTe ? 'వెతకండి' : 'Search'}
          </Button>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={handleClearFilters}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              {isTe ? 'ఫిల్టర్లు తొలగించండి' : 'Clear'}
            </Button>
          ) : null}
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <FilterField label={isTe ? 'ప్రారంభ తేదీ' : 'Date From'}>
            <input
              type="date"
              value={filters.dateFrom ?? ''}
              onChange={(e) => handleApplyFilter({ dateFrom: e.target.value })}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            />
          </FilterField>

          <FilterField label={isTe ? 'ముగింపు తేదీ' : 'Date To'}>
            <input
              type="date"
              value={filters.dateTo ?? ''}
              onChange={(e) => handleApplyFilter({ dateTo: e.target.value })}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            />
          </FilterField>

          <FilterField label={isTe ? 'వినియోగదారు' : 'User / Actor'}>
            <select
              value={filters.actorId ?? ''}
              onChange={(e) => handleApplyFilter({ actorId: e.target.value })}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            >
              <option value="">{isTe ? 'అందరూ' : 'All users'}</option>
              {filterOptions.actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.full_name || actor.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label={isTe ? 'పాత్ర' : 'Role'}>
            <select
              value={filters.role ?? ''}
              onChange={(e) => handleApplyFilter({ role: e.target.value })}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            >
              <option value="">{isTe ? 'అన్ని పాత్రలు' : 'All roles'}</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {getAuditRoleLabel(role, language)}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label={isTe ? 'వర్గం' : 'Category'}>
            <select
              value={filters.category ?? 'ALL'}
              onChange={(e) =>
                handleApplyFilter({
                  category: e.target.value as AuditCategory | 'ALL',
                })
              }
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            >
              <option value="ALL">{isTe ? 'అన్ని వర్గాలు' : 'All categories'}</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getAuditCategoryLabel(cat, language)}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label={isTe ? 'గ్రామం' : 'Village'}>
            <select
              value={filters.villageId ?? ''}
              onChange={(e) => handleApplyFilter({ villageId: e.target.value })}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            >
              <option value="">{isTe ? 'అన్ని గ్రామాలు' : 'All villages'}</option>
              {filterOptions.villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.village_name}
                </option>
              ))}
            </select>
          </FilterField>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-medium text-ink-muted">
            {isTe ? 'ఎంటిటీ రకం:' : 'Entity type:'}
          </span>
          <button
            type="button"
            onClick={() => handleApplyFilter({ entityType: '' })}
            className={`rounded border px-2.5 py-1 text-xs font-medium cursor-pointer ${
              !filters.entityType
                ? 'border-forest bg-forest text-ink-white'
                : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
            }`}
          >
            {isTe ? 'అన్నీ' : 'All'}
          </button>
          {filterOptions.entityTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleApplyFilter({ entityType: type })}
              className={`rounded border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                filters.entityType === type
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
              }`}
            >
              {getAuditEntityTypeLabel(type, language)}
            </button>
          ))}
        </div>
      </section>

      {/* Honest note when viewing Security category */}
      {filters.category === 'SECURITY' ? (
        <div className="flex items-start gap-2 rounded-md border border-border-soft bg-canvas p-3.5 text-xs text-ink-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
          <span>
            {isTe
              ? 'గమనిక: డేటాబేస్ ట్రిగ్గర్లు విఫలమైన లాగిన్ ప్రయత్నాలు లేదా రోల్‌బ్యాక్ అయిన RLS నిరాకరణలను రికార్డ్ చేయలేవు. నిజంగా రికార్డ్ చేసిన భద్రతా ఈవెంట్‌లు మాత్రమే ఇక్కడ కనిపిస్తాయి.'
              : 'Note: Failed login attempts (handled by Auth) and rolled-back RLS rejections are not automatically written to audit_logs by database triggers. Only actually persisted security events appear here.'}
          </span>
        </div>
      ) : null}

      {/* Error banner */}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-error/40 bg-error/10 p-3.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Table / Empty / Loading */}
      <section className="rounded-lg border border-border-soft bg-surface overflow-hidden">
        {isLoadingLogs ? (
          <div className="space-y-2.5 p-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-12 rounded-md bg-canvas animate-pulse"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
              <Activity className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
              {isTe ? 'ఆడిట్ రికార్డులు కనుగొనబడలేదు' : 'No audit events found'}
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              {hasActiveFilters
                ? isTe
                  ? 'ఎంచుకున్న ఫిల్టర్లకు సరిపోయే రికార్డులు లేవు.'
                  : 'No recorded audit events match your current filters.'
                : isTe
                  ? 'డేటాబేస్ కార్యకలాపాలు జరిగినప్పుడు అవి ఇక్కడ స్వయంచాలకంగా నమోదవుతాయి.'
                  : 'Genuine system and database events will appear here automatically as activity occurs.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-full divide-y divide-border-soft text-left text-xs">
                <thead className="bg-canvas text-ink-secondary">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'సమయం' : 'Timestamp'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'వినియోగదారు' : 'User / Actor'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'పాత్ర' : 'Role'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'యాక్షన్' : 'Action'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'ఎంటిటీ' : 'Entity Type'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'ఎంటిటీ ID' : 'Entity ID'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'గ్రామం' : 'Village'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'వివరణ' : 'Description'}</th>
                    <th className="px-4 py-3 font-semibold">{isTe ? 'ఫలితం' : 'Result'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft bg-surface">
                  {rows.map((entry) => {
                    const Icon = getCategoryIcon(entry.category);
                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedEvent(entry)}
                        className="cursor-pointer hover:bg-sage-pale/35 transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-ink-muted tabular-nums">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-medium text-forest-dark whitespace-nowrap">
                          {entry.actorType === 'SYSTEM'
                            ? isTe
                              ? 'సిస్టమ్'
                              : 'System'
                            : entry.actorName || (entry.actorId ? `${entry.actorId.slice(0, 8)}…` : 'Not available')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-ink-secondary">
                          {getAuditRoleLabel(entry.actorRole, language)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-mono font-medium text-forest-dark">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
                            <span>{entry.action}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-ink-secondary">
                          {getAuditEntityTypeLabel(entry.entityType, language)}
                        </td>
                        <td className="px-4 py-3 font-mono text-ink-muted whitespace-nowrap">
                          {entry.entityId ? `${entry.entityId.slice(0, 8)}…` : '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-ink-secondary">
                          {entry.villageName || (isTe ? 'అందుబాటులో లేదు' : 'Not available')}
                        </td>
                        <td className="px-4 py-3 max-w-[260px] truncate text-ink">
                          {entry.description}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <ResultBadge result={entry.result} language={language} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile/tablet card list */}
            <ul className="divide-y divide-border-soft lg:hidden">
              {rows.map((entry) => {
                const Icon = getCategoryIcon(entry.category);
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(entry)}
                      className="w-full p-4 text-left hover:bg-sage-pale/30 cursor-pointer space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                          <span className="font-mono text-xs font-semibold text-forest-dark truncate">
                            {entry.action}
                          </span>
                        </div>
                        <ResultBadge result={entry.result} language={language} />
                      </div>
                      <p className="text-xs text-ink leading-relaxed">{entry.description}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted tabular-nums">
                        <span>{formatDateTime(entry.createdAt)}</span>
                        <span>{getAuditRoleLabel(entry.actorRole, language)}</span>
                        {entry.villageName ? <span>{entry.villageName}</span> : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft bg-canvas px-4 py-3 text-xs text-ink-secondary">
              <span className="tabular-nums">
                {isTe
                  ? `${rangeStart}–${rangeEnd} / ${totalCount}`
                  : `Showing ${rangeStart}–${rangeEnd} of ${totalCount}`}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1 || isLoadingLogs}
                  onClick={() => handleApplyFilter({ page: currentPage - 1 })}
                  leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {isTe ? 'మునుపటిది' : 'Previous'}
                </Button>
                <span className="tabular-nums font-medium text-forest-dark">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages || isLoadingLogs}
                  onClick={() => handleApplyFilter({ page: currentPage + 1 })}
                  rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {isTe ? 'తర్వాత' : 'Next'}
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <p className="flex items-start gap-2 text-xs text-ink-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {isTe
            ? 'భద్రతా గమనిక: ఆడిట్ లాగ్‌లు అడ్మినిస్ట్రేటర్లకు మాత్రమే అందుబాటులో ఉంటాయి మరియు శాశ్వతంగా మార్చలేనివి.'
            : 'Security notice: Audit logs are administrator-only, scoped by authorised village access, redacted of credentials, and strictly append-only.'}
        </span>
      </p>

      <AuditEventDetailDrawer
        event={selectedEvent}
        language={language}
        onClose={() => setSelectedEvent(null)}
        onOpenComplaint={onOpenComplaint}
      />
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-ink-secondary">{label}</span>
      {children}
    </label>
  );
}

function ResultBadge({
  result,
  language,
}: {
  result: AuditLogEntry['result'];
  language: Language;
}) {
  const tone =
    result === 'SUCCESS'
      ? 'border-success/35 bg-success/10 text-success'
      : result === 'DENIED'
        ? 'border-warning/40 bg-warning/10 text-warning'
        : 'border-error/35 bg-error/10 text-error';

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      {getAuditResultLabel(result, language)}
    </span>
  );
}
