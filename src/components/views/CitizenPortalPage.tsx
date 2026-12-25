import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  citizenOfflineQueue,
  type CitizenDraftRecord,
} from '../../services/citizenOfflineQueue';
import {
  citizenPortalService,
  type CitizenPortalData,
} from '../../services/citizenPortalService';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import { CitizenComplaintDetailView } from '../citizen/CitizenComplaintDetailView';
import { CitizenComplaintsView } from '../citizen/CitizenComplaintsView';
import { CitizenDashboardView } from '../citizen/CitizenDashboardView';
import type { CitizenComplaintFilter } from '../citizen/citizenHelpers';
import { CitizenNotificationsView } from '../citizen/CitizenNotificationsView';
import {
  CitizenPortalShell,
  type CitizenSection,
} from '../citizen/CitizenPortalShell';
import { CitizenProfileView } from '../citizen/CitizenProfileView';
import { CitizenReportWizardView } from '../citizen/CitizenReportWizardView';
import { CitizenScheduleView } from '../citizen/CitizenScheduleView';
import { Button } from '../ui/Button';
import { Toast, type ToastMessage } from '../ui/Toast';
import { useNotifications } from '../notifications/NotificationProvider';

export interface CitizenPortalPageProps {
  session: UserSession;
  section: CitizenSection;
  complaintId: string | null;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigatePath: (path: string) => void;
  onLogoutClick: () => void;
  t: TranslationDictionary;
}

const SECTION_PATHS: Record<CitizenSection, string> = {
  dashboard: '/citizen/dashboard',
  report: '/citizen/report-problem',
  complaints: '/citizen/my-complaints',
  schedule: '/citizen/schedule',
  notifications: '/citizen/notifications',
  profile: '/citizen/profile',
};

export function CitizenPortalPage({
  session,
  section,
  complaintId,
  language,
  onLanguageChange,
  onNavigatePath,
  onLogoutClick,
  t,
}: CitizenPortalPageProps) {
  const { unreadCount: liveUnreadCount } = useNotifications();
  const [data, setData] = useState<CitizenPortalData | null>(null);
  const [drafts, setDrafts] = useState<CitizenDraftRecord[]>([]);
  const [reportKey, setReportKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [complaintsFilter, setComplaintsFilter] =
    useState<CitizenComplaintFilter>('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const refreshDrafts = useCallback(async () => {
    const list = await citizenOfflineQueue.listDrafts(session.id);
    setDrafts(list);
  }, [session.id]);

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      const res = await citizenPortalService.fetchPortalData(session.id);

      setIsLoading(false);
      setIsRefreshing(false);

      if (res.error || !res.data) {
        setLoadError(res.error || t.citizenPortal.dashboard.loadErrorTitle);
        return;
      }

      setData(res.data);
    },
    [session.id, t.citizenPortal.dashboard.loadErrorTitle]
  );

  const retrySingleDraft = useCallback(
    async (draft: CitizenDraftRecord): Promise<boolean> => {
      if (!navigator.onLine) {
        showToast('info', t.citizenPortal.toasts.savedOffline);
        return false;
      }

      const res = await citizenPortalService.submitCitizenComplaint({
        clientComplaintId: draft.id,
        citizenId: session.id,
        villageId: draft.villageId,
        category: draft.category,
        description: draft.description,
        problemDate: draft.problemDate,
        problemTime: draft.problemTime,
        ward: draft.ward,
        habitation: draft.habitation,
        landmark: draft.landmark,
        latitude: draft.latitude,
        longitude: draft.longitude,
        mediaItems: draft.mediaItems,
      });

      if (res.error || !res.data) {
        await citizenOfflineQueue.saveDraft({
          ...draft,
          status: 'failed',
          errorMessage: res.error || 'Submission failed.',
        });
        await refreshDrafts();
        return false;
      }

      await citizenOfflineQueue.deleteDraft(session.id, draft.id);
      await refreshDrafts();
      return true;
    },
    [refreshDrafts, session.id, showToast, t.citizenPortal.toasts.savedOffline]
  );

  const syncPendingDrafts = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);

    const list = await citizenOfflineQueue.listDrafts(session.id);
    const toSync = list.filter(
      (d) => d.status === 'pending_sync' || d.status === 'failed'
    );

    let syncedCount = 0;
    let failedCount = 0;

    for (const draft of toSync) {
      const ok = await retrySingleDraft(draft);
      if (ok) syncedCount += 1;
      else failedCount += 1;
    }

    setIsSyncing(false);
    await refreshDrafts();

    if (syncedCount > 0) {
      showToast('success', `${t.citizenPortal.toasts.synced} (${syncedCount})`);
      await loadData(true);
    } else if (failedCount > 0) {
      showToast('error', t.citizenPortal.toasts.syncFailed);
    }
  }, [
    isSyncing,
    loadData,
    refreshDrafts,
    retrySingleDraft,
    session.id,
    showToast,
    t.citizenPortal.toasts.syncFailed,
    t.citizenPortal.toasts.synced,
  ]);

  useEffect(() => {
    void loadData(false);
    void refreshDrafts();
  }, [loadData, refreshDrafts]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void refreshDrafts();
      void syncPendingDrafts();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshDrafts, syncPendingDrafts]);

  const handleNavigateSection = (nextSection: CitizenSection) => {
    if (nextSection === 'report') {
      setReportKey((k) => k + 1);
    }
    if (nextSection === 'complaints') {
      setComplaintsFilter('all');
    }
    onNavigatePath(SECTION_PATHS[nextSection]);
  };

  const handleRetryDraft = async (draftId: string) => {
    const found = drafts.find((d) => d.id === draftId);
    if (!found) return;
    setIsSyncing(true);
    const ok = await retrySingleDraft(found);
    setIsSyncing(false);
    if (ok) {
      showToast('success', t.citizenPortal.toasts.submitted);
      await loadData(true);
    } else {
      showToast('error', t.citizenPortal.toasts.syncFailed);
    }
  };

  const handleDeleteDraft = async (draftId: string) => {
    await citizenOfflineQueue.deleteDraft(session.id, draftId);
    await refreshDrafts();
    showToast('info', t.citizenPortal.toasts.draftDeleted);
  };

  const displayName =
    data?.profile?.full_name || session.displayName || t.roles.CITIZEN.label;
  const villageDisplayName =
    data?.village?.village_name || session.villageName || null;

  const pageTitle = complaintId
    ? t.citizenPortal.complaints.title
    : section === 'dashboard'
      ? t.brandName
      : section === 'report'
        ? t.citizenPortal.report.title
        : section === 'complaints'
          ? t.citizenPortal.complaints.title
          : section === 'schedule'
            ? t.citizenPortal.schedule.title
            : section === 'notifications'
              ? t.citizenPortal.notifications.title
              : t.citizenPortal.profile.title;

  const renderContent = () => {
    if (complaintId) {
      return (
        <CitizenComplaintDetailView
          citizenId={session.id}
          complaintId={complaintId}
          onBack={() => {
            void loadData(true);
            onNavigatePath('/citizen/my-complaints');
          }}
          t={t}
        />
      );
    }

    if (isLoading && !data) {
      return (
        <div className="mx-auto max-w-[1100px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-12 w-2/3 rounded-md bg-border-soft animate-pulse" />
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-lg border border-border-soft bg-surface animate-pulse"
              />
            ))}
          </div>
          <div className="h-44 rounded-lg border border-border-soft bg-surface animate-pulse" />
        </div>
      );
    }

    if (loadError && !data) {
      return (
        <div className="mx-auto max-w-[700px] px-4 py-10 sm:px-6">
          <div className="rounded-lg border border-error/35 bg-surface p-6 text-center">
            <AlertCircle
              className="mx-auto h-7 w-7 text-error"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-display text-base font-semibold text-forest-dark">
              {t.citizenPortal.dashboard.loadErrorTitle}
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">{loadError}</p>
            <Button
              variant="outline"
              size="lg"
              className="mt-4"
              onClick={() => void loadData(false)}
            >
              {t.citizenPortal.dashboard.retry}
            </Button>
          </div>
        </div>
      );
    }

    if (!data) return null;

    if (section === 'report') {
      return (
        <CitizenReportWizardView
          key={reportKey}
          citizenId={session.id}
          defaultVillage={data.village}
          allVillages={data.allVillages}
          isOnline={isOnline}
          onDraftsChanged={() => void refreshDrafts()}
          onViewComplaint={(newComplaintId) => {
            void loadData(true);
            onNavigatePath(
              `/citizen/complaints/${encodeURIComponent(newComplaintId)}`
            );
          }}
          onGoHome={() => {
            void loadData(true);
            onNavigatePath('/citizen/dashboard');
          }}
          onSuccessToast={(msg) => showToast('success', msg)}
          onErrorToast={(msg) => showToast('error', msg)}
          t={t}
        />
      );
    }

    if (section === 'complaints') {
      return (
        <CitizenComplaintsView
          complaints={data.complaints}
          villagesById={data.villagesById}
          drafts={drafts}
          activeFilter={complaintsFilter}
          onFilterChange={setComplaintsFilter}
          isOnline={isOnline}
          isRefreshing={isRefreshing}
          onRefresh={() => void loadData(true)}
          onOpenComplaint={(id) =>
            onNavigatePath(`/citizen/complaints/${encodeURIComponent(id)}`)
          }
          onReportProblem={() => handleNavigateSection('report')}
          onRetryDraft={(id) => void handleRetryDraft(id)}
          onDeleteDraft={(id) => void handleDeleteDraft(id)}
          t={t}
        />
      );
    }

    if (section === 'schedule') {
      return (
        <CitizenScheduleView
          village={data.village}
          schedules={data.schedules}
          language={language}
          t={t}
        />
      );
    }

    if (section === 'notifications') {
      return (
        <CitizenNotificationsView
          onOpenComplaint={(id) =>
            onNavigatePath(`/citizen/complaints/${encodeURIComponent(id)}`)
          }
          language={language}
          onLanguageChange={onLanguageChange}
          t={t}
        />
      );
    }

    if (section === 'profile') {
      return (
        <CitizenProfileView
          profile={data.profile}
          village={data.village}
          fallbackName={session.displayName}
          fallbackEmail={session.identifier}
          onLogoutClick={onLogoutClick}
          t={t}
        />
      );
    }

    return (
      <CitizenDashboardView
        data={data}
        onReportProblem={() => handleNavigateSection('report')}
        onOpenComplaints={(filter = 'all') => {
          setComplaintsFilter(filter);
          onNavigatePath('/citizen/my-complaints');
        }}
        onOpenComplaint={(id) =>
          onNavigatePath(`/citizen/complaints/${encodeURIComponent(id)}`)
        }
        onOpenSchedule={() => onNavigatePath('/citizen/schedule')}
        onOpenNotifications={() => onNavigatePath('/citizen/notifications')}
        t={t}
      />
    );
  };

  return (
    <>
      <CitizenPortalShell
        activeSection={section}
        pageTitle={pageTitle}
        userName={displayName}
        villageName={villageDisplayName}
        unreadNotificationsCount={liveUnreadCount}
        isOnline={isOnline}
        language={language}
        onLanguageChange={onLanguageChange}
        onNavigateSection={handleNavigateSection}
        onLogoutClick={onLogoutClick}
        t={t}
      >
        {renderContent()}
      </CitizenPortalShell>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
