import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  volunteerOfflineQueue,
  type VolunteerComplaintDraft,
} from '../../services/volunteerOfflineQueue';
import {
  volunteerPortalService,
  type VolunteerPortalData,
} from '../../services/volunteerPortalService';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Toast, type ToastMessage } from '../ui/Toast';
import { useNotifications } from '../notifications/NotificationProvider';
import {
  VolunteerAssistedReportsView,
  type VolunteerReportsFilter,
} from '../volunteer/VolunteerAssistedReportsView';
import { VolunteerComplaintDetailView } from '../volunteer/VolunteerComplaintDetailView';
import { VolunteerDashboardView } from '../volunteer/VolunteerDashboardView';
import { VolunteerNotificationsView } from '../volunteer/VolunteerNotificationsView';
import {
  VolunteerPortalShell,
  type VolunteerSection,
} from '../volunteer/VolunteerPortalShell';
import { VolunteerProfileView } from '../volunteer/VolunteerProfileView';
import { VolunteerReportFormView } from '../volunteer/VolunteerReportFormView';

export interface VolunteerPortalPageProps {
  session: UserSession;
  section: VolunteerSection;
  complaintId: string | null;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigatePath: (path: string) => void;
  onLogoutClick: () => void;
  t: TranslationDictionary;
}

const SECTION_PATHS: Record<VolunteerSection, string> = {
  dashboard: '/volunteer/dashboard',
  report: '/volunteer/report-complaint',
  reports: '/volunteer/assisted-reports',
  notifications: '/volunteer/notifications',
  profile: '/volunteer/profile',
};

export function VolunteerPortalPage({
  session,
  section,
  complaintId,
  language,
  onLanguageChange,
  onNavigatePath,
  onLogoutClick,
  t,
}: VolunteerPortalPageProps) {
  const { unreadCount: liveUnreadCount } = useNotifications();
  const [data, setData] = useState<VolunteerPortalData | null>(null);
  const [drafts, setDrafts] = useState<VolunteerComplaintDraft[]>([]);
  const [editingDraft, setEditingDraft] =
    useState<VolunteerComplaintDraft | null>(null);
  const [formKey, setFormKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reportsFilter, setReportsFilter] =
    useState<VolunteerReportsFilter>('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const refreshDrafts = useCallback(async () => {
    const list = await volunteerOfflineQueue.listDraftsForVolunteer(session.id);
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

      const res = await volunteerPortalService.fetchPortalData(session.id);

      setIsLoading(false);
      setIsRefreshing(false);

      if (res.error || !res.data) {
        setLoadError(res.error || t.volunteerPortal.dashboard.loadErrorTitle);
        return;
      }

      setData(res.data);
    },
    [session.id, t.volunteerPortal.dashboard.loadErrorTitle]
  );

  const retrySingleDraft = useCallback(
    async (draft: VolunteerComplaintDraft): Promise<boolean> => {
      if (!navigator.onLine) {
        showToast('info', t.volunteerPortal.toasts.queuedForSync);
        return false;
      }
      if (!draft.consentConfirmed || !draft.consentConfirmedAt) {
        showToast(
          'error',
          t.volunteerPortal.reportForm.validation.consentRequired
        );
        return false;
      }

      await volunteerOfflineQueue.saveDraft({
        ...draft,
        status: 'syncing',
        errorMessage: null,
      });
      await refreshDrafts();

      const res = await volunteerPortalService.submitAssistedComplaint({
        clientComplaintId: draft.clientComplaintId,
        complaintRowCreated: draft.complaintRowCreated,
        assistanceLinkCreated: draft.assistanceLinkCreated,
        volunteerId: session.id,
        villageId: draft.villageId,
        residentName: draft.residentName,
        residentMobile: draft.residentMobile,
        wardHabitation: draft.wardHabitation,
        landmark: draft.landmark,
        category: draft.category,
        description: draft.description,
        latitude: draft.latitude,
        longitude: draft.longitude,
        consentConfirmed: draft.consentConfirmed,
        consentConfirmedAt: draft.consentConfirmedAt,
        mediaItems: draft.mediaItems,
      });

      if (res.error || !res.data) {
        await volunteerOfflineQueue.saveDraft({
          ...draft,
          complaintRowCreated:
            res.complaintRowCreated ?? draft.complaintRowCreated,
          assistanceLinkCreated:
            res.assistanceLinkCreated ?? draft.assistanceLinkCreated,
          status: 'failed',
          errorMessage: res.error || 'Submission failed.',
        });
        await refreshDrafts();
        return false;
      }

      await volunteerOfflineQueue.deleteDraft(session.id, draft.id);
      await refreshDrafts();
      return true;
    },
    [refreshDrafts, session.id, showToast, t]
  );

  const syncPendingDrafts = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);

    const list = await volunteerOfflineQueue.listDraftsForVolunteer(session.id);
    const toSync = list.filter(
      (d) =>
        (d.status === 'pending_sync' || d.status === 'failed') &&
        d.consentConfirmed &&
        d.consentConfirmedAt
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
      showToast('success', `${t.volunteerPortal.toasts.syncComplete} (${syncedCount})`);
      await loadData(true);
    } else if (failedCount > 0) {
      showToast('error', t.volunteerPortal.toasts.syncFailed);
    }
  }, [isSyncing, loadData, refreshDrafts, retrySingleDraft, session.id, showToast, t]);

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

  const handleNavigateSection = (nextSection: VolunteerSection) => {
    if (nextSection === 'report') {
      setEditingDraft(null);
      setFormKey((k) => k + 1);
    }
    if (nextSection === 'reports') {
      setReportsFilter('all');
    }
    onNavigatePath(SECTION_PATHS[nextSection]);
  };

  const handleResumeDraft = async (draftId: string) => {
    const found = await volunteerOfflineQueue.getDraft(session.id, draftId);
    if (!found) return;
    setEditingDraft(found);
    setFormKey((k) => k + 1);
    onNavigatePath('/volunteer/report-complaint');
  };

  const handleRetryDraftById = async (draftId: string) => {
    const found = await volunteerOfflineQueue.getDraft(session.id, draftId);
    if (!found) return;
    setIsSyncing(true);
    const ok = await retrySingleDraft(found);
    setIsSyncing(false);
    if (ok) {
      showToast('success', t.volunteerPortal.toasts.submittedConfirmed);
      await loadData(true);
    } else {
      showToast('error', t.volunteerPortal.toasts.syncFailed);
    }
  };

  const handleDeleteDraft = async (draftId: string) => {
    await volunteerOfflineQueue.deleteDraft(session.id, draftId);
    await refreshDrafts();
    showToast('info', t.volunteerPortal.toasts.draftDeleted);
  };

  const pendingSyncCount = drafts.filter(
    (d) => d.status === 'draft' || d.status === 'pending_sync' || d.status === 'syncing'
  ).length;
  const failedSyncCount = drafts.filter((d) => d.status === 'failed').length;

  const displayName =
    data?.profile?.full_name ||
    session.displayName ||
    t.roles.VILLAGE_VOLUNTEER.label;
  const villageDisplayName =
    data?.village?.village_name || session.villageName || null;

  const pageTitle = complaintId
    ? t.volunteerPortal.reports.title
    : section === 'dashboard'
      ? t.brandName
      : section === 'report'
        ? t.volunteerPortal.reportForm.title
        : section === 'reports'
          ? t.volunteerPortal.reports.title
          : section === 'notifications'
            ? t.volunteerPortal.notifications.title
            : t.volunteerPortal.profile.title;

  const renderContent = () => {
    if (complaintId) {
      return (
        <VolunteerComplaintDetailView
          volunteerId={session.id}
          complaintId={complaintId}
          onBack={() => {
            void loadData(true);
            onNavigatePath('/volunteer/assisted-reports');
          }}
          t={t}
        />
      );
    }

    if (isLoading && !data) {
      return (
        <div className="mx-auto max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-12 w-2/3 rounded-md bg-border-soft animate-pulse" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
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
            <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold text-forest-dark">
              {t.volunteerPortal.dashboard.loadErrorTitle}
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">{loadError}</p>
            <Button
              variant="outline"
              size="lg"
              className="mt-4"
              onClick={() => void loadData(false)}
            >
              {t.volunteerPortal.dashboard.retry}
            </Button>
          </div>
        </div>
      );
    }

    if (!data) return null;

    if (section === 'report') {
      return (
        <VolunteerReportFormView
          key={formKey}
          volunteerId={session.id}
          assignedVillage={data.village}
          allVillages={Object.values(data.villagesById)}
          initialDraft={editingDraft}
          language={language}
          isOnline={isOnline}
          onDraftsChanged={() => void refreshDrafts()}
          onSubmissionConfirmed={(newComplaintId) => {
            void loadData(true);
            setEditingDraft(null);
            onNavigatePath(
              `/volunteer/complaints/${encodeURIComponent(newComplaintId)}`
            );
          }}
          onSuccessToast={(msg) => showToast('success', msg)}
          onErrorToast={(msg) => showToast('error', msg)}
          t={t}
        />
      );
    }

    if (section === 'reports') {
      return (
        <VolunteerAssistedReportsView
          records={data.records}
          drafts={drafts}
          activeFilter={reportsFilter}
          onFilterChange={setReportsFilter}
          isOnline={isOnline}
          isRefreshing={isRefreshing}
          onRefresh={() => void loadData(true)}
          onOpenComplaint={(id) =>
            onNavigatePath(`/volunteer/complaints/${encodeURIComponent(id)}`)
          }
          onResumeDraft={(id) => void handleResumeDraft(id)}
          onRetryDraft={(id) => void handleRetryDraftById(id)}
          onDeleteDraft={(id) => void handleDeleteDraft(id)}
          t={t}
        />
      );
    }

    if (section === 'notifications') {
      return (
        <VolunteerNotificationsView
          onOpenComplaint={(id) =>
            onNavigatePath(`/volunteer/complaints/${encodeURIComponent(id)}`)
          }
          language={language}
          onLanguageChange={onLanguageChange}
          t={t}
        />
      );
    }

    if (section === 'profile') {
      return (
        <VolunteerProfileView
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
      <VolunteerDashboardView
        data={data}
        drafts={drafts}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadData(true)}
        onRegisterNew={() => handleNavigateSection('report')}
        onOpenReports={(filter = 'all') => {
          setReportsFilter(filter);
          onNavigatePath('/volunteer/assisted-reports');
        }}
        onOpenComplaint={(id) =>
          onNavigatePath(`/volunteer/complaints/${encodeURIComponent(id)}`)
        }
        onResumeDraft={(id) => void handleResumeDraft(id)}
        t={t}
      />
    );
  };

  return (
    <>
      <VolunteerPortalShell
        activeSection={section}
        pageTitle={pageTitle}
        userName={displayName}
        villageName={villageDisplayName}
        unreadNotificationsCount={liveUnreadCount}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        failedSyncCount={failedSyncCount}
        isSyncing={isSyncing}
        onSyncNow={() => void syncPendingDrafts()}
        language={language}
        onLanguageChange={onLanguageChange}
        onNavigateSection={handleNavigateSection}
        onLogoutClick={onLogoutClick}
        t={t}
      >
        {renderContent()}
      </VolunteerPortalShell>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
