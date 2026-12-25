/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './components/auth/AuthProvider';
import { LogoutConfirmDialog } from './components/auth/LogoutConfirmDialog';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleGuard } from './components/auth/RoleGuard';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ComplaintsManagementPage } from './components/views/ComplaintsManagementPage';
import { LoginPage } from './components/views/LoginPage';
import { OverviewPage } from './components/views/OverviewPage';
import { RoleDashboardPage } from './components/views/RoleDashboardPage';
import { SectionPlaceholder } from './components/views/SectionPlaceholder';
import { VerificationWorkspacePage } from './components/views/VerificationWorkspacePage';
import { WorkersAssignmentsPage } from './components/views/WorkersAssignmentsPage';
import { WorkerPortalPage } from './components/views/WorkerPortalPage';
import { VolunteerPortalPage } from './components/views/VolunteerPortalPage';
import { CitizenPortalPage } from './components/views/CitizenPortalPage';
import { IvrSystemPage } from './components/views/IvrSystemPage';
import { AnalyticsDashboardPage } from './components/views/AnalyticsDashboardPage';
import { ReportsDashboardPage } from './components/views/ReportsDashboardPage';
import { AuditLogsPage } from './components/views/AuditLogsPage';
import { WaterScheduleManagementPage } from './components/views/WaterScheduleManagementPage';
import { GeographyManagementPage } from './components/views/GeographyManagementPage';
import { GisMapPage } from './components/views/GisMapPage';
import { UserManagementPage } from './components/views/UserManagementPage';
import { VolunteerManagementPage } from './components/views/VolunteerManagementPage';
import { ApplicationSettingsPage } from './components/views/ApplicationSettingsPage';
import { NotificationCentre } from './components/notifications/NotificationCentre';
import { NotificationProvider } from './components/notifications/NotificationProvider';
import type { WorkerSection } from './components/worker/WorkerPortalShell';
import type { VolunteerSection } from './components/volunteer/VolunteerPortalShell';
import type { CitizenSection } from './components/citizen/CitizenPortalShell';
import { TRANSLATIONS } from './config/translations';
import type { Language, NavId } from './types/app';
import {
  getRoleFromPath,
  parseRoleFromSearch,
  ROLE_ALLOWED_NAV,
  ROLE_DEFAULT_ROUTES,
  type UserRole,
  type UserSession,
} from './types/auth';

const LANGUAGE_STORAGE_KEY = 'jalasakhi_language';

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'te' ? 'te' : 'en';
  } catch {
    return 'en';
  }
}

function getInitialPath(): string {
  const path = window.location.pathname;
  if (!path || path === '/') {
    return '/login';
  }
  return path;
}

function getRoleNavLabelOverrides(
  role: UserRole,
  t: (typeof TRANSLATIONS)['en']
): Partial<Record<NavId, string>> | undefined {
  switch (role) {
    case 'FIELD_WORKER':
      return t.roleModules.worker;
    case 'VILLAGE_VOLUNTEER':
      return t.roleModules.volunteer;
    case 'CITIZEN':
      return t.roleModules.citizen;
    default:
      return undefined;
  }
}

function parseAdminComplaintRoute(path: string): {
  isComplaintsRoute: boolean;
  complaintId: string | null;
} {
  if (path === '/admin/complaints' || path === '/admin/complaints/') {
    return { isComplaintsRoute: true, complaintId: null };
  }
  if (path.startsWith('/admin/complaints/')) {
    const rawId = path.slice('/admin/complaints/'.length).split('/')[0];
    return {
      isComplaintsRoute: true,
      complaintId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  return { isComplaintsRoute: false, complaintId: null };
}

function parseAdminVerificationRoute(path: string): {
  isVerificationRoute: boolean;
  complaintId: string | null;
} {
  if (path === '/admin/verification' || path === '/admin/verification/') {
    return { isVerificationRoute: true, complaintId: null };
  }
  if (path.startsWith('/admin/verification/')) {
    const rawId = path.slice('/admin/verification/'.length).split('/')[0];
    return {
      isVerificationRoute: true,
      complaintId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  return { isVerificationRoute: false, complaintId: null };
}

function parseAdminWorkersRoute(path: string): {
  isWorkersOrAssignments: boolean;
  tab: 'workers' | 'assignments';
  workerId: string | null;
} {
  if (path === '/admin/assignments' || path === '/admin/assignments/') {
    return {
      isWorkersOrAssignments: true,
      tab: 'assignments',
      workerId: null,
    };
  }
  if (path === '/admin/workers' || path === '/admin/workers/') {
    return {
      isWorkersOrAssignments: true,
      tab: 'workers',
      workerId: null,
    };
  }
  if (path.startsWith('/admin/workers/')) {
    const rawId = path.slice('/admin/workers/'.length).split('/')[0];
    return {
      isWorkersOrAssignments: true,
      tab: 'workers',
      workerId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  return {
    isWorkersOrAssignments: false,
    tab: 'workers',
    workerId: null,
  };
}

function parseWorkerRoute(path: string): {
  isWorkerRoute: boolean;
  section: WorkerSection;
  taskId: string | null;
} {
  if (path === '/worker/tasks' || path === '/worker/tasks/') {
    return { isWorkerRoute: true, section: 'tasks', taskId: null };
  }
  if (path.startsWith('/worker/tasks/')) {
    const rawId = path.slice('/worker/tasks/'.length).split('/')[0];
    return {
      isWorkerRoute: true,
      section: 'tasks',
      taskId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  if (path === '/worker/history' || path === '/worker/history/') {
    return { isWorkerRoute: true, section: 'history', taskId: null };
  }
  if (path === '/worker/notifications' || path === '/worker/notifications/') {
    return { isWorkerRoute: true, section: 'notifications', taskId: null };
  }
  if (path === '/worker/profile' || path === '/worker/profile/') {
    return { isWorkerRoute: true, section: 'profile', taskId: null };
  }
  if (path === '/worker' || path === '/worker/' || path === '/worker/dashboard' || path === '/worker/dashboard/') {
    return { isWorkerRoute: true, section: 'dashboard', taskId: null };
  }
  return { isWorkerRoute: false, section: 'dashboard', taskId: null };
}

function parseVolunteerRoute(path: string): {
  isVolunteerRoute: boolean;
  section: VolunteerSection;
  complaintId: string | null;
} {
  if (
    path === '/volunteer/report-complaint' ||
    path === '/volunteer/report-complaint/'
  ) {
    return { isVolunteerRoute: true, section: 'report', complaintId: null };
  }
  if (
    path === '/volunteer/assisted-reports' ||
    path === '/volunteer/assisted-reports/'
  ) {
    return { isVolunteerRoute: true, section: 'reports', complaintId: null };
  }
  if (path.startsWith('/volunteer/complaints/')) {
    const rawId = path.slice('/volunteer/complaints/'.length).split('/')[0];
    return {
      isVolunteerRoute: true,
      section: 'reports',
      complaintId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  if (
    path === '/volunteer/notifications' ||
    path === '/volunteer/notifications/'
  ) {
    return {
      isVolunteerRoute: true,
      section: 'notifications',
      complaintId: null,
    };
  }
  if (path === '/volunteer/profile' || path === '/volunteer/profile/') {
    return { isVolunteerRoute: true, section: 'profile', complaintId: null };
  }
  if (
    path === '/volunteer' ||
    path === '/volunteer/' ||
    path === '/volunteer/dashboard' ||
    path === '/volunteer/dashboard/'
  ) {
    return { isVolunteerRoute: true, section: 'dashboard', complaintId: null };
  }
  return { isVolunteerRoute: false, section: 'dashboard', complaintId: null };
}

function parseCitizenRoute(path: string): {
  isCitizenRoute: boolean;
  section: CitizenSection;
  complaintId: string | null;
} {
  if (
    path === '/citizen/report-problem' ||
    path === '/citizen/report-problem/'
  ) {
    return { isCitizenRoute: true, section: 'report', complaintId: null };
  }
  if (
    path === '/citizen/my-complaints' ||
    path === '/citizen/my-complaints/'
  ) {
    return { isCitizenRoute: true, section: 'complaints', complaintId: null };
  }
  if (path.startsWith('/citizen/complaints/')) {
    const rawId = path.slice('/citizen/complaints/'.length).split('/')[0];
    return {
      isCitizenRoute: true,
      section: 'complaints',
      complaintId: rawId ? decodeURIComponent(rawId) : null,
    };
  }
  if (path === '/citizen/schedule' || path === '/citizen/schedule/') {
    return { isCitizenRoute: true, section: 'schedule', complaintId: null };
  }
  if (
    path === '/citizen/notifications' ||
    path === '/citizen/notifications/'
  ) {
    return {
      isCitizenRoute: true,
      section: 'notifications',
      complaintId: null,
    };
  }
  if (path === '/citizen/profile' || path === '/citizen/profile/') {
    return { isCitizenRoute: true, section: 'profile', complaintId: null };
  }
  if (
    path === '/citizen' ||
    path === '/citizen/' ||
    path === '/citizen/dashboard' ||
    path === '/citizen/dashboard/'
  ) {
    return { isCitizenRoute: true, section: 'dashboard', complaintId: null };
  }
  return { isCitizenRoute: false, section: 'dashboard', complaintId: null };
}

function AppRouter() {
  const { session, isAuthenticated, isLoading, signOut } = useAuth();

  const [pathname, setPathname] = useState<string>(getInitialPath);
  const [search, setSearch] = useState<string>(() => window.location.search || '');
  const [activeNav, setActiveNav] = useState<NavId>(() => {
    const initialPath = getInitialPath();
    if (parseAdminComplaintRoute(initialPath).isComplaintsRoute) {
      return 'complaints';
    }
    if (parseAdminVerificationRoute(initialPath).isVerificationRoute) {
      return 'verification';
    }
    if (parseAdminWorkersRoute(initialPath).isWorkersOrAssignments) {
      return 'workers';
    }
    if (initialPath === '/admin/ivr' || initialPath === '/admin/ivr/') {
      return 'ivr';
    }
    if (
      initialPath === '/admin/analytics' ||
      initialPath === '/admin/analytics/'
    ) {
      return 'analytics';
    }
    if (initialPath === '/admin/reports' || initialPath === '/admin/reports/') {
      return 'reports';
    }
    if (
      initialPath === '/admin/notifications' ||
      initialPath === '/admin/notifications/'
    ) {
      return 'notifications';
    }
    if (
      initialPath === '/admin/settings' ||
      initialPath === '/admin/settings/'
    ) {
      return 'settings';
    }
    if (
      initialPath === '/admin/audit-logs' ||
      initialPath === '/admin/audit-logs/'
    ) {
      return 'audit-logs';
    }
    if (
      initialPath === '/admin/water-schedule' ||
      initialPath === '/admin/water-schedule/'
    ) {
      return 'water-schedule';
    }
    if (
      initialPath === '/admin/geography' ||
      initialPath === '/admin/geography/'
    ) {
      return 'geography';
    }
    if (
      initialPath === '/admin/map' ||
      initialPath === '/admin/map/'
    ) {
      return 'map-view';
    }
    if (
      initialPath === '/admin/users' ||
      initialPath === '/admin/users/'
    ) {
      return 'users';
    }
    if (
      initialPath === '/admin/volunteers' ||
      initialPath === '/admin/volunteers/'
    ) {
      return 'volunteers';
    }
    return 'overview';
  });
  const [language, setLanguage] = useState<Language>(getInitialLanguage);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    document.documentElement.lang = language === 'te' ? 'te' : 'en';
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors in restricted contexts
    }
  }, [language]);

  useEffect(() => {
    const handlePopState = () => {
      const nextPath = window.location.pathname || '/login';
      setPathname(nextPath);
      setSearch(window.location.search || '');
      if (parseAdminComplaintRoute(nextPath).isComplaintsRoute) {
        setActiveNav('complaints');
      } else if (parseAdminVerificationRoute(nextPath).isVerificationRoute) {
        setActiveNav('verification');
      } else if (parseAdminWorkersRoute(nextPath).isWorkersOrAssignments) {
        setActiveNav('workers');
      } else if (nextPath === '/admin/ivr' || nextPath === '/admin/ivr/') {
        setActiveNav('ivr');
      } else if (
        nextPath === '/admin/analytics' ||
        nextPath === '/admin/analytics/'
      ) {
        setActiveNav('analytics');
      } else if (
        nextPath === '/admin/reports' ||
        nextPath === '/admin/reports/'
      ) {
        setActiveNav('reports');
      } else if (
        nextPath === '/admin/notifications' ||
        nextPath === '/admin/notifications/'
      ) {
        setActiveNav('notifications');
      } else if (
        nextPath === '/admin/settings' ||
        nextPath === '/admin/settings/'
      ) {
        setActiveNav('settings');
      } else if (
        nextPath === '/admin/audit-logs' ||
        nextPath === '/admin/audit-logs/'
      ) {
        setActiveNav('audit-logs');
      } else if (
        nextPath === '/admin/water-schedule' ||
        nextPath === '/admin/water-schedule/'
      ) {
        setActiveNav('water-schedule');
      } else if (
        nextPath === '/admin/geography' ||
        nextPath === '/admin/geography/'
      ) {
        setActiveNav('geography');
      } else if (
        nextPath === '/admin/map' ||
        nextPath === '/admin/map/'
      ) {
        setActiveNav('map-view');
      } else if (
        nextPath === '/admin/users' ||
        nextPath === '/admin/users/'
      ) {
        setActiveNav('users');
      } else if (
        nextPath === '/admin/volunteers' ||
        nextPath === '/admin/volunteers/'
      ) {
        setActiveNav('volunteers');
      } else if (nextPath === '/admin/dashboard') {
        setActiveNav('overview');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextUrl: string, replace = false) => {
    const [rawPath, rawQuery] = nextUrl.split('?');
    const nextPath = rawPath || '/login';
    const nextSearch = rawQuery ? `?${rawQuery}` : '';
    const fullUrl = `${nextPath}${nextSearch}`;

    setPathname(nextPath);
    setSearch(nextSearch);
    setSidebarOpen(false);
    if (parseAdminComplaintRoute(nextPath).isComplaintsRoute) {
      setActiveNav('complaints');
    } else if (parseAdminVerificationRoute(nextPath).isVerificationRoute) {
      setActiveNav('verification');
    } else if (parseAdminWorkersRoute(nextPath).isWorkersOrAssignments) {
      setActiveNav('workers');
    } else if (nextPath === '/admin/ivr' || nextPath === '/admin/ivr/') {
      setActiveNav('ivr');
    } else if (
      nextPath === '/admin/analytics' ||
      nextPath === '/admin/analytics/'
    ) {
      setActiveNav('analytics');
    } else if (nextPath === '/admin/reports' || nextPath === '/admin/reports/') {
      setActiveNav('reports');
    } else if (
      nextPath === '/admin/notifications' ||
      nextPath === '/admin/notifications/'
    ) {
      setActiveNav('notifications');
    } else if (
      nextPath === '/admin/settings' ||
      nextPath === '/admin/settings/'
    ) {
      setActiveNav('settings');
    } else if (
      nextPath === '/admin/audit-logs' ||
      nextPath === '/admin/audit-logs/'
    ) {
      setActiveNav('audit-logs');
    } else if (
      nextPath === '/admin/water-schedule' ||
      nextPath === '/admin/water-schedule/'
    ) {
      setActiveNav('water-schedule');
    } else if (
      nextPath === '/admin/geography' ||
      nextPath === '/admin/geography/'
    ) {
      setActiveNav('geography');
    } else if (
      nextPath === '/admin/map' ||
      nextPath === '/admin/map/'
    ) {
      setActiveNav('map-view');
    } else if (
      nextPath === '/admin/users' ||
      nextPath === '/admin/users/'
    ) {
      setActiveNav('users');
    } else if (
      nextPath === '/admin/volunteers' ||
      nextPath === '/admin/volunteers/'
    ) {
      setActiveNav('volunteers');
    } else if (nextPath === '/admin/dashboard') {
      setActiveNav('overview');
    }
    try {
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (replace) {
        window.history.replaceState({}, '', fullUrl);
      } else if (currentFull !== fullUrl) {
        window.history.pushState({}, '', fullUrl);
      }
    } catch {
      // Ignore history errors in restricted iframe environments
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Redirect authenticated users visiting '/' or '/login' to their permitted dashboard.
  useEffect(() => {
    if (isAuthenticated && session && (pathname === '/' || pathname === '/login')) {
      setActiveNav('overview');
      navigate(ROLE_DEFAULT_ROUTES[session.role], true);
    }
  }, [isAuthenticated, session, pathname, navigate]);

  const handleLoginSuccess = useCallback(
    (nextSession: UserSession) => {
      setActiveNav('overview');
      navigate(ROLE_DEFAULT_ROUTES[nextSession.role], true);
    },
    [navigate]
  );

  const handleConfirmLogout = useCallback(async () => {
    await signOut();
    setLogoutDialogOpen(false);
    setActiveNav('overview');
    navigate('/login', true);
  }, [signOut, navigate]);

  const handleSelectNav = useCallback(
    (nav: NavId) => {
      setActiveNav(nav);
      if (session?.role === 'ADMINISTRATOR') {
        if (nav === 'complaints') {
          navigate('/admin/complaints');
          return;
        }
        if (nav === 'verification') {
          navigate('/admin/verification');
          return;
        }
        if (nav === 'workers') {
          navigate('/admin/workers');
          return;
        }
        if (nav === 'ivr') {
          navigate('/admin/ivr');
          return;
        }
        if (nav === 'analytics') {
          navigate('/admin/analytics');
          return;
        }
        if (nav === 'reports') {
          navigate('/admin/reports');
          return;
        }
        if (nav === 'notifications') {
          navigate('/admin/notifications');
          return;
        }
        if (nav === 'settings') {
          navigate('/admin/settings');
          return;
        }
        if (nav === 'audit-logs') {
          navigate('/admin/audit-logs');
          return;
        }
        if (nav === 'water-schedule') {
          navigate('/admin/water-schedule');
          return;
        }
        if (nav === 'geography') {
          navigate('/admin/geography');
          return;
        }
        if (nav === 'map-view') {
          navigate('/admin/map');
          return;
        }
        if (nav === 'users') {
          navigate('/admin/users');
          return;
        }
        if (nav === 'volunteers') {
          navigate('/admin/volunteers');
          return;
        }
        if (nav === 'overview') {
          navigate('/admin/dashboard');
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [session?.role, navigate]
  );

  const handleUnauthenticated = useCallback(() => {
    navigate('/login', true);
  }, [navigate]);

  // Public Login route: User Type Selection -> Role-filtered Login Form
  if (pathname === '/login' || pathname === '/') {
    if (isAuthenticated && session) {
      return null;
    }
    const selectedRole = parseRoleFromSearch(search);
    return (
      <LoginPage
        selectedRole={selectedRole}
        onSelectRole={(role) => navigate(`/login?role=${role}`)}
        onBackToSelection={() => navigate('/login')}
        language={language}
        onLanguageChange={setLanguage}
        onLoginSuccess={handleLoginSuccess}
        t={t}
      />
    );
  }

  // Protected role routes
  const requiredRole = getRoleFromPath(pathname);
  const allowedRoles: UserRole[] = requiredRole
    ? [requiredRole]
    : ['ADMINISTRATOR'];

  const renderAuthenticatedShell = () => {
    if (!session) return null;

    if (session.role === 'FIELD_WORKER') {
      const workerRoute = parseWorkerRoute(pathname);
      return (
        <>
          <WorkerPortalPage
            session={session}
            section={workerRoute.section}
            taskId={workerRoute.taskId}
            language={language}
            onLanguageChange={setLanguage}
            onNavigatePath={(path) => navigate(path)}
            onLogoutClick={() => setLogoutDialogOpen(true)}
            t={t}
          />
          <LogoutConfirmDialog
            isOpen={logoutDialogOpen}
            isLoading={isLoading}
            onCancel={() => setLogoutDialogOpen(false)}
            onConfirm={handleConfirmLogout}
            t={t}
          />
        </>
      );
    }

    if (session.role === 'VILLAGE_VOLUNTEER') {
      const volunteerRoute = parseVolunteerRoute(pathname);
      return (
        <>
          <VolunteerPortalPage
            session={session}
            section={volunteerRoute.section}
            complaintId={volunteerRoute.complaintId}
            language={language}
            onLanguageChange={setLanguage}
            onNavigatePath={(path) => navigate(path)}
            onLogoutClick={() => setLogoutDialogOpen(true)}
            t={t}
          />
          <LogoutConfirmDialog
            isOpen={logoutDialogOpen}
            isLoading={isLoading}
            onCancel={() => setLogoutDialogOpen(false)}
            onConfirm={handleConfirmLogout}
            t={t}
          />
        </>
      );
    }

    if (session.role === 'CITIZEN') {
      const citizenRoute = parseCitizenRoute(pathname);
      return (
        <>
          <CitizenPortalPage
            session={session}
            section={citizenRoute.section}
            complaintId={citizenRoute.complaintId}
            language={language}
            onLanguageChange={setLanguage}
            onNavigatePath={(path) => navigate(path)}
            onLogoutClick={() => setLogoutDialogOpen(true)}
            t={t}
          />
          <LogoutConfirmDialog
            isOpen={logoutDialogOpen}
            isLoading={isLoading}
            onCancel={() => setLogoutDialogOpen(false)}
            onConfirm={handleConfirmLogout}
            t={t}
          />
        </>
      );
    }

    const allowedNavIds = ROLE_ALLOWED_NAV[session.role];
    const navLabelOverrides = getRoleNavLabelOverrides(session.role, t);
    const canAccessSettings = allowedNavIds.includes('settings');
    const roleMeta = t.roles[session.role];
    const isAdmin = session.role === 'ADMINISTRATOR';

    const pageTitleOverride =
      !isAdmin && activeNav === 'overview' ? roleMeta.dashboardTitle : undefined;

    return (
      <div className="flex min-h-screen bg-canvas text-ink">
        <Sidebar
          activeNav={activeNav}
          allowedNavIds={allowedNavIds}
          navLabelOverrides={navLabelOverrides}
          userName={session.displayName || roleMeta.label}
          userRoleLabel={roleMeta.shortLabel}
          canAccessSettings={canAccessSettings}
          onSelectNav={handleSelectNav}
          onLogoutClick={() => setLogoutDialogOpen(true)}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          t={t}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            activeNav={activeNav}
            pageTitleOverride={pageTitleOverride}
            allowedNavIds={allowedNavIds}
            navLabelOverrides={navLabelOverrides}
            userName={session.displayName || roleMeta.label}
            userRoleLabel={roleMeta.shortLabel}
            currentRole={session.role}
            canAccessSettings={canAccessSettings}
            language={language}
            onLanguageChange={setLanguage}
            onSelectNav={handleSelectNav}
            onNavigatePath={(path) => navigate(path)}
            onOpenSidebar={() => setSidebarOpen(true)}
            onLogoutClick={() => setLogoutDialogOpen(true)}
            t={t}
          />

          <main className="flex-1">
            {activeNav === 'overview' ? (
              isAdmin ? (
                <OverviewPage
                  session={session}
                  onSelectNav={handleSelectNav}
                  t={t}
                />
              ) : (
                <RoleDashboardPage
                  session={session}
                  onNavigatePath={(path) => navigate(path)}
                  onRequestLogout={() => setLogoutDialogOpen(true)}
                  t={t}
                />
              )
            ) : activeNav === 'complaints' && isAdmin ? (
              <ComplaintsManagementPage
                session={session}
                initialComplaintId={
                  parseAdminComplaintRoute(pathname).complaintId
                }
                onComplaintRouteChange={(complaintId) => {
                  if (complaintId) {
                    navigate(
                      `/admin/complaints/${encodeURIComponent(complaintId)}`
                    );
                  } else {
                    navigate('/admin/complaints');
                  }
                }}
                t={t}
              />
            ) : activeNav === 'verification' && isAdmin ? (
              <VerificationWorkspacePage
                session={session}
                initialComplaintId={
                  parseAdminVerificationRoute(pathname).complaintId
                }
                onReviewRouteChange={(complaintId) => {
                  if (complaintId) {
                    navigate(
                      `/admin/verification/${encodeURIComponent(complaintId)}`
                    );
                  } else {
                    navigate('/admin/verification');
                  }
                }}
                onOpenComplaintInManagement={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
                t={t}
              />
            ) : activeNav === 'workers' && isAdmin ? (
              <WorkersAssignmentsPage
                session={session}
                activeTab={parseAdminWorkersRoute(pathname).tab}
                initialWorkerId={parseAdminWorkersRoute(pathname).workerId}
                onTabChange={(tab) =>
                  navigate(
                    tab === 'assignments'
                      ? '/admin/assignments'
                      : '/admin/workers'
                  )
                }
                onWorkerRouteChange={(workerId) => {
                  if (workerId) {
                    navigate(`/admin/workers/${encodeURIComponent(workerId)}`);
                  } else {
                    navigate('/admin/workers');
                  }
                }}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
                t={t}
              />
            ) : activeNav === 'ivr' && isAdmin ? (
              <IvrSystemPage
                language={language}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
              />
            ) : activeNav === 'analytics' && isAdmin ? (
              <AnalyticsDashboardPage
                language={language}
                onOpenReports={() => {
                  setActiveNav('reports');
                  navigate('/admin/reports');
                }}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
              />
            ) : activeNav === 'reports' && isAdmin ? (
              <ReportsDashboardPage
                language={language}
                onBackToAnalytics={() => {
                  setActiveNav('analytics');
                  navigate('/admin/analytics');
                }}
              />
            ) : activeNav === 'notifications' && isAdmin ? (
              <NotificationCentre
                language={language}
                onLanguageChange={setLanguage}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
              />
            ) : activeNav === 'settings' && isAdmin ? (
              <ApplicationSettingsPage
                session={session}
                language={language}
                onLanguageChange={setLanguage}
                onNavigateGeography={() => {
                  setActiveNav('geography');
                  navigate('/admin/geography');
                }}
              />
            ) : activeNav === 'audit-logs' && isAdmin ? (
              <AuditLogsPage
                language={language}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
              />
            ) : activeNav === 'water-schedule' && isAdmin ? (
              <WaterScheduleManagementPage language={language} />
            ) : activeNav === 'geography' && isAdmin ? (
              <GeographyManagementPage language={language} />
            ) : activeNav === 'map-view' && isAdmin ? (
              <GisMapPage
                session={session}
                language={language}
                onOpenComplaint={(complaintId) => {
                  setActiveNav('complaints');
                  navigate(
                    `/admin/complaints/${encodeURIComponent(complaintId)}`
                  );
                }}
              />
            ) : activeNav === 'users' && isAdmin ? (
              <UserManagementPage session={session} language={language} />
            ) : activeNav === 'volunteers' && isAdmin ? (
              <VolunteerManagementPage session={session} language={language} />
            ) : (
              <SectionPlaceholder
                navId={activeNav}
                titleOverride={navLabelOverrides?.[activeNav]}
                onBackToOverview={() => handleSelectNav('overview')}
                t={t}
              />
            )}
          </main>

          <footer className="border-t border-border-soft bg-surface px-4 py-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-1 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
              <span>
                {t.brandName} · {t.systemSubtitle}
              </span>
              <span>
                {session.panchayat || t.panchayatName} · {roleMeta.label}
              </span>
            </div>
          </footer>
        </div>

        <LogoutConfirmDialog
          isOpen={logoutDialogOpen}
          isLoading={isLoading}
          onCancel={() => setLogoutDialogOpen(false)}
          onConfirm={handleConfirmLogout}
          t={t}
        />
      </div>
    );
  };

  return (
    <ProtectedRoute onUnauthenticated={handleUnauthenticated}>
      <RoleGuard
        allowedRoles={allowedRoles}
        attemptedPath={pathname}
        onRedirect={(target) => {
          setActiveNav('overview');
          navigate(target, true);
        }}
        t={t}
      >
        <NotificationProvider
          userId={isAuthenticated && session ? session.id : null}
        >
          {renderAuthenticatedShell()}
        </NotificationProvider>
      </RoleGuard>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
