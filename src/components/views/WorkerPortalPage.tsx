import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { workerOfflineQueue } from '../../services/workerOfflineQueue';
import {
  workerPortalService,
  type WorkerPortalData,
} from '../../services/workerPortalService';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Toast, type ToastMessage } from '../ui/Toast';
import { useNotifications } from '../notifications/NotificationProvider';
import { WorkerDashboardView } from '../worker/WorkerDashboardView';
import { WorkerHistoryView } from '../worker/WorkerHistoryView';
import { WorkerNotificationsView } from '../worker/WorkerNotificationsView';
import {
  WorkerPortalShell,
  type WorkerSection,
} from '../worker/WorkerPortalShell';
import { WorkerProfileView } from '../worker/WorkerProfileView';
import { WorkerTaskDetailView } from '../worker/WorkerTaskDetailView';
import { WorkerTasksView } from '../worker/WorkerTasksView';
import type { WorkerTaskFilter } from '../worker/workerHelpers';

export interface WorkerPortalPageProps {
  session: UserSession;
  section: WorkerSection;
  taskId: string | null;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigatePath: (path: string) => void;
  onLogoutClick: () => void;
  t: TranslationDictionary;
}

const SECTION_PATHS: Record<WorkerSection, string> = {
  dashboard: '/worker/dashboard',
  tasks: '/worker/tasks',
  history: '/worker/history',
  notifications: '/worker/notifications',
  profile: '/worker/profile',
};

export function WorkerPortalPage({
  session,
  section,
  taskId,
  language,
  onLanguageChange,
  onNavigatePath,
  onLogoutClick,
  t,
}: WorkerPortalPageProps) {
  const { unreadCount: liveUnreadCount } = useNotifications();
  const [data, setData] = useState<WorkerPortalData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState<WorkerTaskFilter>('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Offline / sync state
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [failedSyncCount, setFailedSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const refreshQueueCounts = useCallback(async () => {
    const [evidenceItems, drafts] = await Promise.all([
      workerOfflineQueue.listEvidenceForWorker(session.id),
      workerOfflineQueue.listDraftsForWorker(session.id),
    ]);

    const pendingEvidence = evidenceItems.filter(
      (i) => i.status === 'pending' || i.status === 'syncing'
    ).length;
    const failedEvidence = evidenceItems.filter((i) => i.status === 'failed').length;
    const pendingDrafts = drafts.filter((d) => d.text.trim().length > 0).length;

    setPendingSyncCount(pendingEvidence + pendingDrafts);
    setFailedSyncCount(failedEvidence);
  }, [session.id]);

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      const result = await workerPortalService.fetchPortalData(session.id);

      setIsLoading(false);
      setIsRefreshing(false);

      if (result.error || !result.data) {
        setLoadError(
          result.error || t.workerPortal.dashboard.loadErrorTitle
        );
        return;
      }

      setData(result.data);
    },
    [session.id, t.workerPortal.dashboard.loadErrorTitle]
  );

  const syncPendingEvidence = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);

    const items = await workerOfflineQueue.listEvidenceForWorker(session.id);
    const toSync = items.filter(
      (i) => i.status === 'pending' || i.status === 'failed'
    );

    let syncedCount = 0;
    let failedCount = 0;

    for (const item of toSync) {
      await workerOfflineQueue.updateEvidenceItem(item.id, {
        status: 'syncing',
        errorMessage: null,
      });

      const res = await workerPortalService.uploadEvidenceFile({
        complaintId: item.complaintId,
        workerId: session.id,
        file: item.blob,
        fileName: item.fileName,
        mimeType: item.mimeType,
        mediaType: item.mediaType,
      });

      if (res.error || !res.data) {
        await workerOfflineQueue.updateEvidenceItem(item.id, {
          status: 'failed',
          errorMessage: res.error || 'Upload failed.',
        });
        failedCount += 1;
      } else {
        await workerOfflineQueue.updateEvidenceItem(item.id, {
          status: 'synced',
          errorMessage: null,
          syncedAt: new Date().toISOString(),
        });
        syncedCount += 1;
      }
    }

    setIsSyncing(false);
    await refreshQueueCounts();

    if (syncedCount > 0) {
      showToast('success', `${t.workerPortal.sync.synced}: ${syncedCount}`);
      await loadData(true);
    } else if (failedCount > 0) {
      showToast('error', t.workerPortal.toasts.evidenceUploadFailed);
    }
  }, [isSyncing, loadData, refreshQueueCounts, session.id, showToast, t]);

  useEffect(() => {
    void loadData(false);
    void refreshQueueCounts();
  }, [loadData, refreshQueueCounts]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void refreshQueueCounts();
      void syncPendingEvidence();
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
  }, [refreshQueueCounts, syncPendingEvidence]);

  const handleNavigateSection = (nextSection: WorkerSection) => {
    if (nextSection === 'tasks') {
      setTaskFilter('all');
    }
    onNavigatePath(SECTION_PATHS[nextSection]);
  };

  const handleOpenTasksWithFilter = (filter: WorkerTaskFilter = 'all') => {
    setTaskFilter(filter);
    onNavigatePath('/worker/tasks');
  };

  const handleOpenTask = (complaintId: string) => {
    onNavigatePath(`/worker/tasks/${encodeURIComponent(complaintId)}`);
  };

  const pageTitle = taskId
    ? t.workerPortal.tasks.title
    : section === 'dashboard'
      ? t.brandName
      : section === 'tasks'
        ? t.workerPortal.tasks.title
        : section === 'history'
          ? t.workerPortal.history.title
          : section === 'notifications'
            ? t.workerPortal.notifications.title
            : t.workerPortal.profile.title;

  const workerDisplayName =
    data?.profile?.full_name || session.displayName || t.roles.FIELD_WORKER.label;
  const villageDisplayName =
    data?.village?.village_name || session.villageName || null;

  const renderContent = () => {
    if (taskId) {
      return (
        <WorkerTaskDetailView
          workerId={session.id}
          workerName={workerDisplayName}
          taskId={taskId}
          isOnline={isOnline}
          onBack={() => {
            void loadData(true);
            onNavigatePath('/worker/tasks');
          }}
          onQueueChanged={() => void refreshQueueCounts()}
          onSuccess={(msg) => showToast('success', msg)}
          onError={(msg) => showToast('error', msg)}
          t={t}
        />
      );
    }

    if (isLoading && !data) {
      return (
        <div className="mx-auto max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-12 w-2/3 rounded-md bg-border-soft animate-pulse" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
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
              {t.workerPortal.dashboard.loadErrorTitle}
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">{loadError}</p>
            <Button
              variant="outline"
              size="lg"
              className="mt-4"
              onClick={() => void loadData(false)}
            >
              {t.workerPortal.dashboard.retry}
            </Button>
          </div>
        </div>
      );
    }

    if (!data) return null;

    if (section === 'tasks') {
      return (
        <WorkerTasksView
          tasks={data.activeTasks}
          activeFilter={taskFilter}
          onFilterChange={setTaskFilter}
          onOpenTask={handleOpenTask}
          isRefreshing={isRefreshing}
          onRefresh={() => void loadData(true)}
          t={t}
        />
      );
    }

    if (section === 'history') {
      return (
        <WorkerHistoryView
          historyTasks={data.historyTasks}
          historyRemarksByComplaint={data.historyRemarksByComplaint}
          onOpenTask={handleOpenTask}
          t={t}
        />
      );
    }

    if (section === 'notifications') {
      return (
        <WorkerNotificationsView
          onOpenComplaint={handleOpenTask}
          language={language}
          onLanguageChange={onLanguageChange}
          t={t}
        />
      );
    }

    if (section === 'profile') {
      return (
        <WorkerProfileView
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
      <WorkerDashboardView
        data={data}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadData(true)}
        onOpenTasks={handleOpenTasksWithFilter}
        onOpenTask={handleOpenTask}
        t={t}
      />
    );
  };

  return (
    <>
      <WorkerPortalShell
        activeSection={section}
        pageTitle={pageTitle}
        userName={workerDisplayName}
        villageName={villageDisplayName}
        unreadNotificationsCount={liveUnreadCount}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        failedSyncCount={failedSyncCount}
        isSyncing={isSyncing}
        onSyncNow={() => void syncPendingEvidence()}
        language={language}
        onLanguageChange={onLanguageChange}
        onNavigateSection={handleNavigateSection}
        onLogoutClick={onLogoutClick}
        t={t}
      >
        {renderContent()}
      </WorkerPortalShell>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
