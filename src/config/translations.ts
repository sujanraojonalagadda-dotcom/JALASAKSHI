import type { Language, NavId } from '../types/app';

export interface NavTranslation {
  label: string;
  description: string;
  plannedScope: string[];
}

export interface TranslationDictionary {
  brandName: string;
  brandSubtitle: string;
  panchayatName: string;
  systemSubtitle: string;
  groups: {
    operations: string;
    field: string;
    administration: string;
  };
  user: {
    name: string;
    role: string;
    profileMenuLabel: string;
    viewProfile: string;
    settings: string;
    logout: string;
    logoutNoticeTitle: string;
    logoutNoticeBody: string;
    dismiss: string;
  };
  header: {
    openMenu: string;
    closeMenu: string;
    searchPlaceholder: string;
    openSearch: string;
    closeSearch: string;
    searchEmptyHint: string;
    searchNoResults: string;
    languageLabel: string;
    notificationsLabel: string;
    notificationsEmptyTitle: string;
    notificationsEmptyBody: string;
  };
  overview: {
    heading: string;
    subheading: string;
    welcome: string;
    welcomeDetail: string;
    summarySectionTitle: string;
    summarySectionSubtitle: string;
    registerTitle: string;
    registerEmptyTitle: string;
    registerEmptyBody: string;
    quickNavTitle: string;
    quickNavSubtitle: string;
    openModule: string;
    stats: {
      total: { label: string; caption: string };
      pending: { label: string; caption: string };
      assigned: { label: string; caption: string };
      inProgress: { label: string; caption: string };
      resolved: { label: string; caption: string };
    };
  };
  placeholder: {
    statusLabel: string;
    noticeTitle: string;
    noticeBody: string;
    plannedTitle: string;
    backToOverview: string;
  };
  login: {
    heading: string;
    supportingText: string;
    panchayatShort: string;
    formTitle: string;
    userIdLabel: string;
    userIdPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    submitButton: string;
    signingIn: string;
    forgotPassword: string;
    forgotPasswordTitle: string;
    forgotPasswordBody: string;
    validationMissing: string;
    validationInvalidIdentifier: string;
    errorInvalidCredentials: string;
    errorEmailNotConfirmed: string;
    errorRoleMismatch: string;
    errorProfileNotFound: string;
    errorPermissionDenied: string;
    errorAccountInactive: string;
    errorNetwork: string;
    errorAuthDisabled: string;
    configMissingTitle: string;
    configMissingBody: string;
    errorUnknown: string;
    backToSelection: string;
    signingInAs: string;
    demoSectionTitle: string;
    demoSectionSubtitle: string;
    demoPasswordLabel: string;
    useAccount: string;
    authModeNotice: string;
    connectionLabel: string;
    connectionStatus: {
      checking: string;
      connected: string;
      connection_failed: string;
      configuration_missing: string;
    };
    selectionHeading: string;
    selectionSubtitle: string;
    selectionCards: {
      ADMINISTRATOR: { title: string; description: string; cta: string };
      FIELD_WORKER: { title: string; description: string; cta: string };
      VILLAGE_VOLUNTEER: { title: string; description: string; cta: string };
      CITIZEN: { title: string; description: string; cta: string };
    };
  };
  roles: {
    ADMINISTRATOR: { label: string; shortLabel: string; description: string; dashboardTitle: string };
    FIELD_WORKER: { label: string; shortLabel: string; description: string; dashboardTitle: string };
    VILLAGE_VOLUNTEER: { label: string; shortLabel: string; description: string; dashboardTitle: string };
    CITIZEN: { label: string; shortLabel: string; description: string; dashboardTitle: string };
  };
  roleModules: {
    worker: {
      overview: string;
      complaints: string;
      verification: string;
      'water-schedule': string;
    };
    volunteer: {
      overview: string;
      complaints: string;
      volunteers: string;
      'water-schedule': string;
    };
    citizen: {
      overview: string;
      complaints: string;
      'water-schedule': string;
      notifications: string;
    };
  };
  roleDashboard: {
    routeLabel: string;
    permissionsTitle: string;
    testRestrictedTitle: string;
    testRestrictedBody: string;
    placeholderBannerTitle: string;
    placeholderBannerBody: string;
  };
  accessDenied: {
    title: string;
    subtitle: string;
    currentRoleLabel: string;
    requiredRoleLabel: string;
    attemptedRouteLabel: string;
    redirectNotice: string;
    goToPermitted: string;
  };
  logoutDialog: {
    title: string;
    body: string;
    cancel: string;
    confirm: string;
  };
  adminDashboard: {
    welcomeGreeting: string;
    refresh: string;
    refreshing: string;
    notificationsButton: string;
    unreadLabel: string;
    allVillages: string;
    mandalDistrictFormat: string;
    summarySubtitleLive: string;
    lastUpdatedFormat: string;
    errorTitle: string;
    retry: string;
    loadingLabel: string;
    recentComplaints: {
      title: string;
      subtitle: string;
      emptyMessage: string;
      viewAll: string;
      viewDetails: string;
      columns: {
        number: string;
        category: string;
        village: string;
        submittedAt: string;
        reportingMethod: string;
        status: string;
        priority: string;
        action: string;
      };
    };
    verificationQueue: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyBody: string;
      openComplaint: string;
      openModule: string;
      columns: {
        id: string;
        category: string;
        submittedAt: string;
        reportingMethod: string;
        status: string;
        action: string;
      };
    };
    workerOverview: {
      title: string;
      subtitle: string;
      totalRegistered: string;
      activeWorkers: string;
      withAssignedTasks: string;
      withPendingTasks: string;
      emptyHint: string;
      manageWorkers: string;
    };
    waterSupply: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyBody: string;
      statusScheduled: string;
      manageSchedule: string;
      columns: {
        village: string;
        area: string;
        day: string;
        time: string;
        status: string;
      };
    };
    trends: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyBody: string;
      received: string;
      resolved: string;
      pending: string;
      dateLabel: string;
    };
    quickActions: {
      title: string;
      subtitle: string;
      viewAllComplaints: string;
      verifyComplaints: string;
      manageWorkers: string;
      manageVolunteers: string;
      manageWaterSupply: string;
      viewReports: string;
    };
    detailModal: {
      title: string;
      close: string;
      category: string;
      village: string;
      status: string;
      priority: string;
      reportingMethod: string;
      landmark: string;
      coordinates: string;
      submittedAt: string;
      updatedAt: string;
      description: string;
      notProvided: string;
      openVerification: string;
      openComplaints: string;
    };
    priorityLabels: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL', string>;
    reportingMethodLabels: Record<
      'WEB' | 'MOBILE' | 'VOLUNTEER_ASSISTED' | 'IVR' | 'OFFICE_DESK',
      string
    >;
  };
  complaintsModule: {
    pageTitle: string;
    pageSubtitle: string;
    refresh: string;
    refreshing: string;
    clearFilters: string;
    allVillagesOption: string;
    allOption: string;
    defaultVillageBadge: string;
    errorTitle: string;
    retry: string;
    loadingLabel: string;
    stats: {
      total: string;
      newComplaints: string;
      awaitingVerification: string;
      verified: string;
      inProgress: string;
      resolved: string;
    };
    filters: {
      searchPlaceholder: string;
      categoryLabel: string;
      statusLabel: string;
      priorityLabel: string;
      methodLabel: string;
      dateLabel: string;
      villageLabel: string;
      showingCount: string;
    };
    table: {
      title: string;
      emptyMessage: string;
      filteredEmptyTitle: string;
      filteredEmptyBody: string;
      anonymousCitizen: string;
      columns: {
        number: string;
        category: string;
        citizen: string;
        village: string;
        method: string;
        submittedDate: string;
        priority: string;
        status: string;
        action: string;
      };
      actions: {
        viewDetails: string;
        verify: string;
        assignWorker: string;
      };
      assignedBadge: string;
      pageInfo: string;
      previous: string;
      next: string;
    };
    details: {
      backToRegister: string;
      infoTitle: string;
      citizenTitle: string;
      locationTitle: string;
      evidenceTitle: string;
      timelineTitle: string;
      verificationTitle: string;
      priorityTitle: string;
      workerTitle: string;
      fields: {
        complaintNumber: string;
        category: string;
        description: string;
        submittedAt: string;
        updatedAt: string;
        reportingMethod: string;
        currentStatus: string;
        priority: string;
        citizenName: string;
        mobileNumber: string;
        email: string;
        village: string;
        landmark: string;
        coordinates: string;
        linkedDuplicate: string;
      };
      notProvided: string;
      noGpsTitle: string;
      noGpsBody: string;
      openInOsm: string;
      noEvidenceTitle: string;
      noEvidenceBody: string;
      unsafeMediaNote: string;
      openDocument: string;
      noHistory: string;
      systemActor: string;
      priorityHint: string;
      savePriority: string;
      savingPriority: string;
      verificationHint: string;
      verifyAction: string;
      clarificationAction: string;
      duplicateAction: string;
      rejectAction: string;
      remarksLabel: string;
      remarksPlaceholder: string;
      remarksRequiredHint: string;
      duplicateSelectLabel: string;
      duplicateSelectPlaceholder: string;
      noDuplicateCandidates: string;
      duplicatePreservedNote: string;
      alreadyVerifiedNote: string;
      workerSectionHint: string;
      requiresVerificationNote: string;
      currentAssignmentLabel: string;
      assignedByLabel: string;
      assignedAtLabel: string;
      assignWorkerButton: string;
      noEligibleWorkers: string;
      selectWorkerLabel: string;
      selectWorkerPlaceholder: string;
      assignmentNotesLabel: string;
      assignmentNotesPlaceholder: string;
      confirmAssignmentTitle: string;
      confirmAssignmentBody: string;
      confirmVerifyTitle: string;
      confirmVerifyBody: string;
      confirmClarificationTitle: string;
      confirmClarificationBody: string;
      confirmDuplicateTitle: string;
      confirmDuplicateBody: string;
      confirmRejectTitle: string;
      confirmRejectBody: string;
      cancel: string;
      confirm: string;
      submitting: string;
    };
    toasts: {
      priorityUpdated: string;
      verified: string;
      clarificationRequested: string;
      markedDuplicate: string;
      rejected: string;
      workerAssigned: string;
    };
    accessNotice: string;
  };
  verificationModule: {
    pageTitle: string;
    pageSubtitle: string;
    refresh: string;
    refreshing: string;
    clearFilters: string;
    allOption: string;
    errorTitle: string;
    retry: string;
    stats: {
      awaitingVerification: string;
      verifiedToday: string;
      clarificationRequired: string;
      rejected: string;
      duplicateComplaints: string;
    };
    filters: {
      categoryLabel: string;
      dateLabel: string;
      priorityLabel: string;
      methodLabel: string;
      statusLabel: string;
      awaitingPreset: string;
      allStatuses: string;
      showingCount: string;
    };
    queue: {
      title: string;
      emptyAwaitingMessage: string;
      filteredEmptyTitle: string;
      filteredEmptyBody: string;
      notLinkedCitizen: string;
      reviewButton: string;
      columns: {
        number: string;
        category: string;
        citizen: string;
        village: string;
        submittedDate: string;
        method: string;
        priority: string;
        status: string;
        action: string;
      };
    };
    review: {
      backToQueue: string;
      residentTitle: string;
      problemTitle: string;
      evidenceTitle: string;
      locationTitle: string;
      previousTitle: string;
      previousSubtitle: string;
      decisionTitle: string;
      decisionSubtitle: string;
      historyTitle: string;
      fields: {
        residentName: string;
        mobileNumber: string;
        village: string;
        registrationMethod: string;
        category: string;
        description: string;
        dateSubmitted: string;
        currentStatus: string;
        linkedOriginal: string;
      };
      notProvided: string;
      editLocation: string;
      cancelEdit: string;
      saveLocation: string;
      savingLocation: string;
      latitudeLabel: string;
      longitudeLabel: string;
      landmarkLabel: string;
      locationOptionalHint: string;
      searchSimilarPlaceholder: string;
      sameCategoryBadge: string;
      sharedKeywordsLabel: string;
      noSimilarFound: string;
      neverAutoRejectNote: string;
      selectAsOriginal: string;
      selectedOriginalBadge: string;
      remarksLabel: string;
      remarksPlaceholder: string;
      remarksClarificationHint: string;
      remarksRejectionHint: string;
      remarksErrorClarification: string;
      remarksErrorRejection: string;
      duplicateSelectLabel: string;
      duplicateSelectPlaceholder: string;
      duplicateError: string;
      duplicatePreservedNote: string;
      noDuplicateCandidates: string;
      verifyAction: string;
      clarificationAction: string;
      duplicateAction: string;
      rejectAction: string;
      alreadyDecidedNote: string;
      openComplaintsLink: string;
      noHistory: string;
      systemActor: string;
      historyColumns: {
        previousStatus: string;
        newStatus: string;
        administrator: string;
        timestamp: string;
        remarks: string;
      };
      confirmVerifyTitle: string;
      confirmVerifyBody: string;
      confirmClarificationTitle: string;
      confirmClarificationBody: string;
      confirmDuplicateTitle: string;
      confirmDuplicateBody: string;
      confirmRejectTitle: string;
      confirmRejectBody: string;
      confirm: string;
      cancel: string;
      submitting: string;
      accessDeniedNote: string;
    };
    toasts: {
      verified: string;
      clarificationSent: string;
      clarificationNoNotif: string;
      duplicateLinked: string;
      rejected: string;
      locationUpdated: string;
    };
  };
  workersModule: {
    tabs: {
      workers: string;
      assignments: string;
    };
    refresh: string;
    refreshing: string;
    clearFilters: string;
    allOption: string;
    errorTitle: string;
    retry: string;
    workersTitle: string;
    workersSubtitle: string;
    assignmentsTitle: string;
    assignmentsSubtitle: string;
    registerWorkerButton: string;
    workerStats: {
      total: string;
      active: string;
      inactive: string;
      withActive: string;
      withCompleted: string;
    };
    assignmentStats: {
      awaitingAssignment: string;
      activeAssignments: string;
      acceptedTasks: string;
      declinedTasks: string;
      completionSubmissions: string;
    };
    filters: {
      workerSearchPlaceholder: string;
      complaintSearchPlaceholder: string;
      villageLabel: string;
      accountStatusLabel: string;
      assignmentStatusLabel: string;
      assignmentDateLabel: string;
      hasActive: string;
      noActive: string;
      withCompleted: string;
    };
    directory: {
      title: string;
      emptyTitle: string;
      emptyBody: string;
      filteredEmptyTitle: string;
      viewProfile: string;
      assignTask: string;
      activeTasksLabel: string;
      columns: {
        name: string;
        mobile: string;
        email: string;
        village: string;
        accountStatus: string;
        workload: string;
        action: string;
      };
    };
    profile: {
      backToDirectory: string;
      personalInfoTitle: string;
      workloadTitle: string;
      currentAssignmentsTitle: string;
      completedAssignmentsTitle: string;
      historyTitle: string;
      noCurrentAssignments: string;
      noCompletedAssignments: string;
      noHistory: string;
      toggleActive: string;
      toggleInactive: string;
      workloadMetrics: {
        active: string;
        pendingAcceptance: string;
        accepted: string;
        inspection: string;
        repair: string;
        completionSubmitted: string;
      };
      fields: {
        fullName: string;
        role: string;
        mobile: string;
        email: string;
        village: string;
        status: string;
        createdAt: string;
      };
      notProvided: string;
    };
    registerModal: {
      title: string;
      subtitle: string;
      fullNameLabel: string;
      mobileLabel: string;
      emailLabel: string;
      passwordLabel: string;
      passwordHint: string;
      villageLabel: string;
      villagePlaceholder: string;
      statusLabel: string;
      roleFixedNote: string;
      securityNote: string;
      submit: string;
      submitting: string;
      cancel: string;
    };
    assignments: {
      awaitingQueueTitle: string;
      awaitingQueueEmpty: string;
      trackingTitle: string;
      trackingEmpty: string;
      assignButton: string;
      reassignButton: string;
      columns: {
        complaintNo: string;
        category: string;
        village: string;
        priority: string;
        workerName: string;
        assignedDate: string;
        assignmentStatus: string;
        complaintStatus: string;
        lastUpdated: string;
        action: string;
      };
    };
    assignModal: {
      assignTitle: string;
      reassignTitle: string;
      selectWorkerTitle: string;
      noEligibleWorkers: string;
      workloadSummary: string;
      instructionsLabel: string;
      instructionsPlaceholder: string;
      reasonLabel: string;
      reasonPlaceholder: string;
      previousHistoryNote: string;
      confirmAssign: string;
      confirmReassign: string;
      submitting: string;
      cancel: string;
      verifiedOnlyNote: string;
    };
    toasts: {
      workerRegistered: string;
      workerRegisteredPendingEmail: string;
      statusUpdated: string;
      assigned: string;
      assignedNoNotif: string;
      reassigned: string;
      reassignedNoNotif: string;
    };
    accessNotice: string;
  };
  workerPortal: {
    nav: {
      dashboard: string;
      tasks: string;
      history: string;
      notifications: string;
      profile: string;
      logout: string;
    };
    sync: {
      offline: string;
      pendingSync: string;
      synced: string;
      syncFailed: string;
      syncNow: string;
      onlineReady: string;
      draftSaved: string;
      queuedItems: string;
      removeItem: string;
      retryItem: string;
    };
    dashboard: {
      welcomePrefix: string;
      subtitle: string;
      villageNotAssigned: string;
      refresh: string;
      refreshing: string;
      viewAllTasks: string;
      cards: {
        newAssignments: string;
        acceptedTasks: string;
        inspectionInProgress: string;
        repairInProgress: string;
        completionSubmissions: string;
      };
      activeSectionTitle: string;
      emptyTitle: string;
      emptyBody: string;
      offlineBannerBody: string;
      loadErrorTitle: string;
      retry: string;
    };
    tasks: {
      title: string;
      subtitle: string;
      filters: {
        all: string;
        newAssignments: string;
        accepted: string;
        inspectionStarted: string;
        repairInProgress: string;
        waitingForMaterials: string;
        completionSubmitted: string;
      };
      viewDetails: string;
      emptyTitle: string;
      emptyBody: string;
      emptyFilteredBody: string;
      clearFilter: string;
      submittedLabel: string;
      assignmentLabel: string;
    };
    details: {
      backToTasks: string;
      descriptionTitle: string;
      residentTitle: string;
      residentRestrictedNote: string;
      locationTitle: string;
      openNavigation: string;
      openMap: string;
      noGpsTitle: string;
      noGpsBody: string;
      evidenceTitle: string;
      noEvidence: string;
      verificationTitle: string;
      noVerificationRemarks: string;
      instructionsTitle: string;
      noInstructions: string;
      historyTitle: string;
      noHistory: string;
      acceptDeclineTitle: string;
      acceptButton: string;
      acceptHint: string;
      declineButton: string;
      declineReasonLabel: string;
      declineReasonPlaceholder: string;
      confirmDecline: string;
      cancel: string;
      lockedOwnershipNote: string;
      workflowTitle: string;
      startInspection: string;
      inspectionRemarksLabel: string;
      inspectionRemarksPlaceholder: string;
      saveInspectionRemark: string;
      startRepair: string;
      repairRemarksLabel: string;
      repairRemarksPlaceholder: string;
      saveProgressRemark: string;
      markWaitingMaterials: string;
      materialsReasonLabel: string;
      materialsReasonPlaceholder: string;
      confirmWaitingMaterials: string;
      uploadEvidenceTitle: string;
      capturePhoto: string;
      chooseFile: string;
      addEvidenceUrlToggle: string;
      evidenceUrlPlaceholder: string;
      addEvidenceUrlButton: string;
      maxFileSizeNote: string;
      storageNote: string;
      queuedEvidenceTitle: string;
      completionTitle: string;
      completionRemarksLabel: string;
      completionRemarksPlaceholder: string;
      noPhotoAck: string;
      submitCompletion: string;
      resolutionPolicyNote: string;
      alreadySubmittedTitle: string;
      alreadySubmittedBody: string;
      reworkNotice: string;
      declinedNotice: string;
      cancelledNotice: string;
      saving: string;
    };
    history: {
      title: string;
      subtitle: string;
      filters: {
        all: string;
        completed: string;
        declined: string;
        reassigned: string;
      };
      emptyTitle: string;
      emptyBody: string;
      complaintArchivedNote: string;
      declineReasonLabel: string;
      assignedLabel: string;
      acceptedLabel: string;
      declinedLabel: string;
      completedLabel: string;
      remarksTitle: string;
    };
    notifications: {
      title: string;
      subtitle: string;
      markAllRead: string;
      markRead: string;
      readLabel: string;
      unreadLabel: string;
      emptyTitle: string;
      emptyBody: string;
      openTask: string;
      readOnlyNote: string;
    };
    profile: {
      title: string;
      subtitle: string;
      fields: {
        fullName: string;
        mobileNumber: string;
        email: string;
        role: string;
        village: string;
        accountStatus: string;
      };
      notProvided: string;
      readOnlyNotice: string;
      signOut: string;
    };
    toasts: {
      accepted: string;
      declined: string;
      statusUpdated: string;
      remarkSaved: string;
      draftSavedOffline: string;
      evidenceUploaded: string;
      evidenceQueued: string;
      evidenceUploadFailed: string;
      completionSubmitted: string;
      notificationMarkedRead: string;
      allNotificationsRead: string;
    };
  };
  volunteerPortal: {
    nav: {
      dashboard: string;
      report: string;
      reports: string;
      notifications: string;
      profile: string;
      logout: string;
    };
    sync: {
      offline: string;
      pendingSync: string;
      syncFailed: string;
      syncNow: string;
      syncing: string;
      synced: string;
      onlineReady: string;
      draftOnlyLabel: string;
      confirmedLabel: string;
      retry: string;
      deleteDraft: string;
    };
    categories: {
      NO_WATER_SUPPLY: string;
      IRREGULAR_WATER_SUPPLY: string;
      PIPELINE_LEAKAGE: string;
      CONTAMINATED_WATER: string;
      DAMAGED_PUBLIC_TAP: string;
      BOREWELL_PROBLEM: string;
      OTHER: string;
    };
    dashboard: {
      welcomePrefix: string;
      subtitle: string;
      assignedVillageLabel: string;
      villageNotAssigned: string;
      refresh: string;
      registerCta: string;
      viewReportsCta: string;
      cards: {
        totalAssisted: string;
        submittedToday: string;
        awaitingVerification: string;
        clarificationRequired: string;
      };
      recentTitle: string;
      recentSubtitle: string;
      draftsTitle: string;
      draftsSubtitle: string;
      emptyTitle: string;
      emptyBody: string;
      loadErrorTitle: string;
      retry: string;
      offlineBannerBody: string;
    };
    reportForm: {
      title: string;
      subtitle: string;
      editingDraftBanner: string;
      sections: {
        resident: string;
        location: string;
        issue: string;
        evidence: string;
        readAloud: string;
        consent: string;
      };
      fields: {
        residentName: string;
        residentNamePlaceholder: string;
        residentMobile: string;
        residentMobilePlaceholder: string;
        optionalTag: string;
        village: string;
        wardHabitation: string;
        wardHabitationPlaceholder: string;
        landmark: string;
        landmarkPlaceholder: string;
        category: string;
        selectCategory: string;
        description: string;
        descriptionPlaceholder: string;
        descriptionOptionalNote: string;
      };
      location: {
        useGps: string;
        capturing: string;
        manualMode: string;
        clearGps: string;
        gpsCaptured: string;
        gpsDenied: string;
        gpsUnavailable: string;
        manualCoordsLabel: string;
        latitudeLabel: string;
        longitudeLabel: string;
        openMap: string;
      };
      media: {
        takePhoto: string;
        choosePhoto: string;
        recordVoice: string;
        stopRecording: string;
        recordingTimerLabel: string;
        uploadAudioFile: string;
        micUnavailable: string;
        maxSizeNote: string;
        remove: string;
        photoLabel: string;
        audioLabel: string;
        storageNote: string;
        queuedBadge: string;
        uploadedBadge: string;
      };
      readAloud: {
        description: string;
        playButton: string;
        stopButton: string;
        unsupported: string;
        scriptIntro: string;
        scriptProcess: string;
      };
      consent: {
        title: string;
        statement: string;
        checkboxLabel: string;
        confirmedAtLabel: string;
        requiredError: string;
        schemaNote: string;
      };
      actions: {
        saveDraft: string;
        submit: string;
        submitting: string;
        savingDraft: string;
        registerAnother: string;
        viewSubmitted: string;
      };
      validation: {
        nameRequired: string;
        mobileInvalid: string;
        categoryRequired: string;
        villageRequired: string;
        consentRequired: string;
        duplicateBlocked: string;
      };
      success: {
        title: string;
        body: string;
        complaintNumberLabel: string;
        partialMediaWarning: string;
        serverConfirmedNote: string;
      };
      offlineSaved: {
        title: string;
        body: string;
      };
    };
    reports: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      draftsSectionTitle: string;
      submittedSectionTitle: string;
      filters: {
        all: string;
        awaiting: string;
        clarification: string;
        verified: string;
        closed: string;
      };
      labels: {
        resident: string;
        category: string;
        submittedDate: string;
        complaintStatus: string;
        verificationStatus: string;
        viewDetails: string;
        notSyncedYet: string;
        resumeDraft: string;
        retrySync: string;
      };
      verificationStates: {
        pending: string;
        clarification: string;
        verified: string;
        rejected: string;
        duplicate: string;
      };
      emptyTitle: string;
      emptyBody: string;
    };
    detail: {
      backToReports: string;
      notFoundTitle: string;
      complaintInfoTitle: string;
      residentInfoTitle: string;
      locationTitle: string;
      evidenceTitle: string;
      timelineTitle: string;
      noEvidence: string;
      noTimeline: string;
      readOnlyNotice: string;
      openInOsm: string;
      fields: {
        complaintNumber: string;
        category: string;
        description: string;
        reportingMethod: string;
        submittedAt: string;
        currentStatus: string;
        verificationStatus: string;
        priority: string;
        village: string;
        landmark: string;
        coordinates: string;
        residentName: string;
        residentMobile: string;
        assistanceType: string;
        consentNote: string;
      };
      notProvided: string;
      noGps: string;
      clarificationAlert: string;
      systemActor: string;
    };
    notifications: {
      title: string;
      subtitle: string;
      markRead: string;
      markAllRead: string;
      unreadLabel: string;
      readLabel: string;
      openComplaint: string;
      emptyTitle: string;
      emptyBody: string;
      readOnlyNote: string;
    };
    profile: {
      title: string;
      subtitle: string;
      fields: {
        fullName: string;
        mobileNumber: string;
        email: string;
        role: string;
        village: string;
        accountStatus: string;
      };
      notProvided: string;
      readOnlyNotice: string;
      signOut: string;
    };
    toasts: {
      draftSaved: string;
      draftDeleted: string;
      submittedConfirmed: string;
      queuedForSync: string;
      syncComplete: string;
      syncFailed: string;
      notificationMarkedRead: string;
      allNotificationsRead: string;
      fileTooLarge: string;
      invalidMobile: string;
    };
  };
  citizenPortal: {
    nav: {
      dashboard: string;
      report: string;
      complaints: string;
      schedule: string;
      notifications: string;
      profile: string;
      logout: string;
    };
    categories: {
      NO_WATER_SUPPLY: string;
      IRREGULAR_WATER_SUPPLY: string;
      PIPELINE_LEAKAGE: string;
      DIRTY_WATER: string;
      DAMAGED_PUBLIC_TAP: string;
      BOREWELL_PROBLEM: string;
      LOW_PRESSURE: string;
      OTHER: string;
    };
    statusLabels: {
      submitted: string;
      pendingVerification: string;
      clarificationRequired: string;
      verified: string;
      assigned: string;
      accepted: string;
      inspectionStarted: string;
      repairInProgress: string;
      waitingForMaterials: string;
      completionSubmitted: string;
      reworkRequired: string;
      resolved: string;
      rejected: string;
      duplicateLinked: string;
    };
    dashboard: {
      welcomePrefix: string;
      villageLabel: string;
      noVillage: string;
      reportCta: string;
      reportHint: string;
      myComplaints: string;
      pendingComplaints: string;
      resolvedComplaints: string;
      recentUpdatesTitle: string;
      noRecentUpdates: string;
      scheduleTitle: string;
      viewFullSchedule: string;
      noSchedule: string;
      notificationsTitle: string;
      viewAllNotifications: string;
      noNotifications: string;
      viewAllComplaints: string;
      loadErrorTitle: string;
      retry: string;
    };
    report: {
      title: string;
      stepLabel: string;
      steps: {
        problem: string;
        details: string;
        location: string;
        review: string;
      };
      step1Title: string;
      step1Hint: string;
      step2Title: string;
      step2Hint: string;
      descriptionLabel: string;
      descriptionPlaceholder: string;
      descriptionOptionalNote: string;
      dateLabel: string;
      timeLabel: string;
      photoLabel: string;
      takePhoto: string;
      choosePhoto: string;
      voiceLabel: string;
      recordVoice: string;
      stopRecording: string;
      uploadAudio: string;
      micUnavailable: string;
      remove: string;
      maxSizeNote: string;
      step3Title: string;
      step3Hint: string;
      useGps: string;
      capturingGps: string;
      gpsCaptured: string;
      gpsFailed: string;
      gpsNote: string;
      villageLabel: string;
      habitationLabel: string;
      habitationPlaceholder: string;
      wardLabel: string;
      wardPlaceholder: string;
      landmarkLabel: string;
      landmarkPlaceholder: string;
      openMap: string;
      step4Title: string;
      step4Hint: string;
      reviewCategory: string;
      reviewDescription: string;
      reviewWhen: string;
      reviewLocation: string;
      reviewEvidence: string;
      noDescriptionYet: string;
      noEvidenceYet: string;
      back: string;
      next: string;
      submit: string;
      submitting: string;
      selectProblemError: string;
      selectVillageError: string;
      fileTooLarge: string;
      offlineSavedTitle: string;
      offlineSavedBody: string;
      success: {
        titleEn: string;
        titleTe: string;
        body: string;
        numberLabel: string;
        dateLabel: string;
        statusLabel: string;
        pendingStatusValue: string;
        partialMediaNote: string;
        viewComplaint: string;
        goHome: string;
      };
    };
    complaints: {
      title: string;
      subtitle: string;
      filters: {
        all: string;
        pending: string;
        inProgress: string;
        resolved: string;
      };
      labels: {
        submitted: string;
        updated: string;
        village: string;
        viewDetails: string;
        savedOffline: string;
        retryNow: string;
        deleteSaved: string;
      };
      emptyTitle: string;
      emptyBody: string;
      reportCta: string;
    };
    detail: {
      back: string;
      notFound: string;
      progressTitle: string;
      stages: {
        submitted: string;
        awaitingVerification: string;
        verified: string;
        assigned: string;
        inProgress: string;
        completionSubmitted: string;
        resolved: string;
      };
      exceptionTitles: {
        clarification: string;
        rejected: string;
        duplicate: string;
        waitingMaterials: string;
        rework: string;
      };
      summaryTitle: string;
      locationTitle: string;
      evidenceTitle: string;
      updatesTitle: string;
      expectedDateNote: string;
      noEvidence: string;
      noUpdates: string;
      noGps: string;
      openMap: string;
      privacyNote: string;
      fields: {
        number: string;
        problem: string;
        description: string;
        submitted: string;
        status: string;
        village: string;
        location: string;
      };
    };
    schedule: {
      title: string;
      subtitle: string;
      villageLabel: string;
      dayLabel: string;
      areaLabel: string;
      timeLabel: string;
      manualNote: string;
      emptyTitle: string;
      emptyBody: string;
    };
    notifications: {
      title: string;
      subtitle: string;
      markRead: string;
      markAllRead: string;
      unread: string;
      read: string;
      viewComplaint: string;
      emptyTitle: string;
      emptyBody: string;
    };
    profile: {
      title: string;
      subtitle: string;
      fields: {
        fullName: string;
        mobileNumber: string;
        email: string;
        village: string;
        role: string;
      };
      notProvided: string;
      readOnlyNote: string;
      signOut: string;
    };
    toasts: {
      submitted: string;
      savedOffline: string;
      synced: string;
      syncFailed: string;
      notificationRead: string;
      allNotificationsRead: string;
      draftDeleted: string;
    };
  };
  nav: Record<NavId, NavTranslation>;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    brandName: 'JALASAKHI',
    brandSubtitle: 'Rural Water Management',
    panchayatName: 'Praturu Gram Panchayat, Andhra Pradesh',
    systemSubtitle: 'Rural Water Complaint & Management System',
    groups: {
      operations: 'Operations',
      field: 'Field & Supply',
      administration: 'Records & System',
    },
    user: {
      name: 'Administrator',
      role: 'Panchayat Official',
      profileMenuLabel: 'Account menu',
      viewProfile: 'Official Details',
      settings: 'Settings',
      logout: 'Logout',
      logoutNoticeTitle: 'Session controls unavailable',
      logoutNoticeBody:
        'Authentication has not been configured in this foundation step. Sign-out will become active once user access is connected.',
      dismiss: 'Close',
    },
    header: {
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      searchPlaceholder: 'Search modules...',
      openSearch: 'Search navigation',
      closeSearch: 'Close search',
      searchEmptyHint: 'Type a module name to jump directly.',
      searchNoResults: 'No matching section found.',
      languageLabel: 'Select language',
      notificationsLabel: 'Notifications',
      notificationsEmptyTitle: 'No notifications',
      notificationsEmptyBody:
        'There are no complaint alerts or system notices yet.',
    },
    overview: {
      heading: 'JALASAKHI',
      subheading: 'Panchayat Management',
      welcome: 'Welcome to the JALASAKHI management system.',
      welcomeDetail:
        'Official workspace foundation for Praturu Gram Panchayat, Andhra Pradesh. Live complaint records, verification workflows, and supply schedules will appear here once data services are connected.',
      summarySectionTitle: 'Complaint Summary',
      summarySectionSubtitle: 'Live count register initialized at zero',
      registerTitle: 'Recent Complaints Register',
      registerEmptyTitle: 'No complaint records available',
      registerEmptyBody:
        'This register is intentionally empty during the initial setup phase. Submitted water complaints for Praturu Gram Panchayat will be listed here once intake and database storage are enabled.',
      quickNavTitle: 'Workspace Modules',
      quickNavSubtitle: 'Navigate to any prepared section',
      openModule: 'Open',
      stats: {
        total: {
          label: 'Total Complaints',
          caption: 'All registered water issues',
        },
        pending: {
          label: 'Pending Verification',
          caption: 'Awaiting official review',
        },
        assigned: {
          label: 'Verified / Assigned',
          caption: 'Verified and allocated to field staff',
        },
        inProgress: {
          label: 'In Progress',
          caption: 'Active repair work underway',
        },
        resolved: {
          label: 'Resolved',
          caption: 'Completed and closed cases',
        },
      },
    },
    placeholder: {
      statusLabel: 'Awaiting Setup',
      noticeTitle: 'Module placeholder ready',
      noticeBody:
        'This section is part of the initial JALASAKHI application shell. No backend connection, authentication, or sample records have been attached yet.',
      plannedTitle: 'Intended module scope',
      backToOverview: 'Return to Overview',
    },
    login: {
      heading: 'JALASAKHI',
      supportingText: 'Rural Water Complaint & Management System',
      panchayatShort: 'Praturu Gram Panchayat',
      formTitle: 'Login to your account.',
      userIdLabel: 'Email Address or Mobile Number',
      userIdPlaceholder: 'Enter registered email or mobile number',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      submitButton: 'Login',
      signingIn: 'Signing in...',
      forgotPassword: 'Forgot Password',
      forgotPasswordTitle: 'Password recovery',
      forgotPasswordBody:
        'Please contact the Praturu Gram Panchayat Administrator to reset your Supabase account password.',
      validationMissing: 'Please enter both your email address (or mobile number) and password.',
      validationInvalidIdentifier:
        'Enter a valid email address or 10-digit Indian mobile number.',
      errorInvalidCredentials:
        'Invalid credentials. Please check your email address or mobile number and password.',
      errorEmailNotConfirmed:
        'Your email is not confirmed yet in Supabase Auth. Confirm the user in Supabase Dashboard → Authentication → Users.',
      errorRoleMismatch:
        'Role mismatch: this account belongs to {actualRole}, not {selectedRole}. Please go back and select the correct user type.',
      errorProfileNotFound:
        'No profile record was found for this authenticated user in public.profiles. Contact the Panchayat Administrator.',
      errorPermissionDenied:
        'Database permission denied for public.profiles. Run the required GRANT statements for the authenticated role in Supabase SQL Editor.',
      errorAccountInactive:
        'This account is not active. Please contact the Panchayat Administrator.',
      errorNetwork:
        'Network error. Unable to reach Supabase right now. Check your internet connection and try again.',
      errorAuthDisabled:
        'Supabase authentication is not configured yet.',
      configMissingTitle: 'Supabase Configuration Missing',
      configMissingBody:
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment to enable real authentication. Sign-in is disabled until configured.',
      errorUnknown: 'Unable to sign in right now. Please try again.',
      backToSelection: 'Back to user type selection',
      signingInAs: 'Selected Role',
      demoSectionTitle: 'Demonstration Accounts',
      demoSectionSubtitle: 'Development preview only — not production authentication.',
      demoPasswordLabel: 'Shared demo password',
      useAccount: 'Fill',
      authModeNotice:
        'Temporary demonstration session active. Supabase Auth will replace this adapter in production.',
      connectionLabel: 'Database',
      connectionStatus: {
        checking: 'Checking connection...',
        connected: 'Connected',
        connection_failed: 'Connection Failed',
        configuration_missing: 'Configuration Missing',
      },
      selectionHeading: 'Welcome to JALASAKHI',
      selectionSubtitle: 'Please select how you want to access the platform.',
      selectionCards: {
        ADMINISTRATOR: {
          title: 'Panchayat Administrator',
          description: 'Manage village water complaints and services.',
          cta: 'Continue as Administrator',
        },
        FIELD_WORKER: {
          title: 'Field Worker',
          description: 'View assigned complaints and update repair progress.',
          cta: 'Continue as Field Worker',
        },
        VILLAGE_VOLUNTEER: {
          title: 'Village Volunteer',
          description: 'Help villagers register and track water complaints.',
          cta: 'Continue as Volunteer',
        },
        CITIZEN: {
          title: 'Citizen',
          description: 'Report water problems and track complaint progress.',
          cta: 'Continue as Citizen',
        },
      },
    },
    roles: {
      ADMINISTRATOR: {
        label: 'Administrator',
        shortLabel: 'Panchayat Official',
        description: 'Full access to all Praturu Gram Panchayat management modules.',
        dashboardTitle: 'Administrator Dashboard',
      },
      FIELD_WORKER: {
        label: 'Field Worker',
        shortLabel: 'Maintenance Staff',
        description: 'Access only to assigned complaints, inspection, repair progress and task history.',
        dashboardTitle: 'Field Worker Dashboard',
      },
      VILLAGE_VOLUNTEER: {
        label: 'Village Volunteer',
        shortLabel: 'Ward Volunteer',
        description: 'Access to assisted complaint registration, submitted complaints and awareness activities.',
        dashboardTitle: 'Village Volunteer Dashboard',
      },
      CITIZEN: {
        label: 'Citizen',
        shortLabel: 'Village Resident',
        description: 'Access to personal complaints, complaint tracking, water supply schedule and hygiene information.',
        dashboardTitle: 'Citizen Dashboard',
      },
    },
    roleModules: {
      worker: {
        overview: 'Dashboard',
        complaints: 'Assigned Complaints',
        verification: 'Inspection & Progress',
        'water-schedule': 'Task History',
      },
      volunteer: {
        overview: 'Dashboard',
        complaints: 'Assisted Registration',
        volunteers: 'Awareness Activities',
        'water-schedule': 'Submitted Complaints',
      },
      citizen: {
        overview: 'Dashboard',
        complaints: 'My Complaints',
        'water-schedule': 'Water Schedule',
        notifications: 'Hygiene Information',
      },
    },
    roleDashboard: {
      routeLabel: 'Active Route',
      permissionsTitle: 'Permitted Access Scope',
      testRestrictedTitle: 'Verify Role Access Control',
      testRestrictedBody:
        'Select another role route below to confirm unauthorised navigation is blocked and redirected.',
      placeholderBannerTitle: 'Role dashboard placeholder ready',
      placeholderBannerBody:
        'Full role-specific workflows and database records will be built in upcoming steps.',
    },
    accessDenied: {
      title: 'Access Denied',
      subtitle:
        'Your current account role does not have permission to open this restricted page.',
      currentRoleLabel: 'Signed-in role',
      requiredRoleLabel: 'Required role',
      attemptedRouteLabel: 'Blocked route',
      redirectNotice: 'Redirecting to your permitted dashboard in {seconds}s...',
      goToPermitted: 'Go to Permitted Dashboard',
    },
    logoutDialog: {
      title: 'Confirm Logout',
      body: 'Are you sure you want to end your current JALASAKHI session and return to the login page?',
      cancel: 'Cancel',
      confirm: 'Logout',
    },
    adminDashboard: {
      welcomeGreeting: 'Welcome back,',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      notificationsButton: 'Notifications',
      unreadLabel: 'unread',
      allVillages: 'All Registered Villages',
      mandalDistrictFormat: '{mandal} Mandal · {district} District',
      summarySubtitleLive: 'Live complaint counts from database',
      lastUpdatedFormat: 'Updated {time}',
      errorTitle: 'Unable to load dashboard data',
      retry: 'Retry',
      loadingLabel: 'Loading live records...',
      recentComplaints: {
        title: 'Complaint Overview',
        subtitle: 'Most recently submitted complaints',
        emptyMessage: 'No complaints have been registered yet.',
        viewAll: 'View All',
        viewDetails: 'View details',
        columns: {
          number: 'Complaint No.',
          category: 'Category',
          village: 'Village',
          submittedAt: 'Submitted',
          reportingMethod: 'Method',
          status: 'Status',
          priority: 'Priority',
          action: 'Action',
        },
      },
      verificationQueue: {
        title: 'Verification Queue',
        subtitle: 'Complaints awaiting official review in the Verification module',
        emptyTitle: 'Verification queue is clear',
        emptyBody: 'No complaints are currently waiting for verification.',
        openComplaint: 'Open complaint',
        openModule: 'Open Verification',
        columns: {
          id: 'Complaint ID',
          category: 'Category',
          submittedAt: 'Submitted',
          reportingMethod: 'Method',
          status: 'Verification Status',
          action: 'Action',
        },
      },
      workerOverview: {
        title: 'Worker Overview',
        subtitle: 'Registered field staff and current task distribution',
        totalRegistered: 'Total registered field workers',
        activeWorkers: 'Active workers',
        withAssignedTasks: 'Workers with assigned tasks',
        withPendingTasks: 'Workers with pending tasks',
        emptyHint: 'No field worker accounts are registered for this village yet.',
        manageWorkers: 'Manage Workers',
      },
      waterSupply: {
        title: 'Water Supply Overview',
        subtitle: 'Published supply schedules for your Panchayat',
        emptyTitle: 'No supply schedules published',
        emptyBody: 'Add village pumping and distribution timings in Water Schedule management.',
        statusScheduled: 'Scheduled',
        manageSchedule: 'Manage Schedule',
        columns: {
          village: 'Village',
          area: 'Supply Area',
          day: 'Day',
          time: 'Time',
          status: 'Status',
        },
      },
      trends: {
        title: 'Complaint Trends',
        subtitle: 'Complaints received, resolved, and pending by submission date',
        emptyTitle: 'No trend data available yet',
        emptyBody: 'Submission trends will appear here once complaints are recorded in the database.',
        received: 'Received',
        resolved: 'Resolved',
        pending: 'Pending',
        dateLabel: 'Submission Date',
      },
      quickActions: {
        title: 'Quick Actions',
        subtitle: 'Direct access to management modules',
        viewAllComplaints: 'View All Complaints',
        verifyComplaints: 'Verify Complaints',
        manageWorkers: 'Manage Workers',
        manageVolunteers: 'Manage Volunteers',
        manageWaterSupply: 'Manage Water Supply',
        viewReports: 'View Reports',
      },
      detailModal: {
        title: 'Complaint Details',
        close: 'Close',
        category: 'Category',
        village: 'Village',
        status: 'Current Status',
        priority: 'Priority',
        reportingMethod: 'Reporting Method',
        landmark: 'Landmark',
        coordinates: 'Coordinates',
        submittedAt: 'Submitted At',
        updatedAt: 'Last Updated',
        description: 'Description',
        notProvided: 'Not provided',
        openVerification: 'Open in Verification',
        openComplaints: 'Open Complaints Module',
      },
      priorityLabels: {
        LOW: 'Low',
        MEDIUM: 'Medium',
        HIGH: 'High',
        CRITICAL: 'Critical',
      },
      reportingMethodLabels: {
        WEB: 'Web',
        MOBILE: 'Mobile',
        VOLUNTEER_ASSISTED: 'Volunteer',
        IVR: 'IVR',
        OFFICE_DESK: 'Office Desk',
      },
    },
    complaintsModule: {
      pageTitle: 'Complaint Management',
      pageSubtitle: 'Review, verify, prioritize, and assign village water complaints',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      clearFilters: 'Clear Filters',
      allVillagesOption: 'All Villages',
      allOption: 'All',
      defaultVillageBadge: 'Initial scope: your assigned village',
      errorTitle: 'Unable to load complaint records',
      retry: 'Retry',
      loadingLabel: 'Loading complaints from database...',
      stats: {
        total: 'Total Complaints',
        newComplaints: 'New Complaints',
        awaitingVerification: 'Awaiting Verification',
        verified: 'Verified',
        inProgress: 'In Progress',
        resolved: 'Resolved',
      },
      filters: {
        searchPlaceholder: 'Search by complaint number or citizen name...',
        categoryLabel: 'Category',
        statusLabel: 'Status',
        priorityLabel: 'Priority',
        methodLabel: 'Reporting Method',
        dateLabel: 'Submission Date',
        villageLabel: 'Village',
        showingCount: 'Showing {count} of {total} complaints',
      },
      table: {
        title: 'Complaint Register',
        emptyMessage: 'No complaints have been registered yet.',
        filteredEmptyTitle: 'No matching complaints found',
        filteredEmptyBody: 'Try adjusting or clearing your active search and filter criteria.',
        anonymousCitizen: 'Not linked',
        columns: {
          number: 'Complaint No.',
          category: 'Category',
          citizen: 'Citizen Name',
          village: 'Village',
          method: 'Method',
          submittedDate: 'Submission Date',
          priority: 'Priority',
          status: 'Current Status',
          action: 'Action',
        },
        actions: {
          viewDetails: 'View Details',
          verify: 'Verify',
          assignWorker: 'Assign Worker',
        },
        assignedBadge: 'Assigned',
        pageInfo: 'Page {page} of {totalPages}',
        previous: 'Previous',
        next: 'Next',
      },
      details: {
        backToRegister: 'Back to Complaint Register',
        infoTitle: 'Complaint Information',
        citizenTitle: 'Citizen Information',
        locationTitle: 'Location & Map Preview',
        evidenceTitle: 'Evidence & Attachments',
        timelineTitle: 'Complaint Timeline',
        verificationTitle: 'Verification Workflow',
        priorityTitle: 'Priority Management',
        workerTitle: 'Field Worker Assignment',
        fields: {
          complaintNumber: 'Complaint Number',
          category: 'Category',
          description: 'Description',
          submittedAt: 'Submission Date',
          updatedAt: 'Last Updated',
          reportingMethod: 'Reporting Method',
          currentStatus: 'Current Status',
          priority: 'Priority',
          citizenName: 'Citizen Name',
          mobileNumber: 'Mobile Number',
          email: 'Email',
          village: 'Village',
          landmark: 'Landmark',
          coordinates: 'GPS Coordinates',
          linkedDuplicate: 'Linked Original Complaint',
        },
        notProvided: 'Not provided',
        noGpsTitle: 'GPS coordinates unavailable',
        noGpsBody: 'Location coordinates were not supplied. Complaints remain valid without GPS data.',
        openInOsm: 'Open in OpenStreetMap',
        noEvidenceTitle: 'No evidence attached',
        noEvidenceBody: 'No photographs, audio recordings, videos, or documents are linked to this complaint.',
        unsafeMediaNote: 'Media link could not be displayed safely.',
        openDocument: 'Open original file',
        noHistory: 'No status history records are available yet.',
        systemActor: 'System',
        priorityHint: 'Officials make the final priority decision for operational dispatch.',
        savePriority: 'Update Priority',
        savingPriority: 'Updating...',
        verificationHint: 'Only authorised Panchayat administrators can verify, request clarification, link duplicates, or reject complaints.',
        verifyAction: 'Verify Complaint',
        clarificationAction: 'Request Clarification',
        duplicateAction: 'Mark as Duplicate',
        rejectAction: 'Reject Complaint',
        remarksLabel: 'Official Remarks',
        remarksPlaceholder: 'Enter verification notes or reason for this action...',
        remarksRequiredHint: 'Remarks are required when requesting clarification or rejecting a complaint.',
        duplicateSelectLabel: 'Original Complaint Record',
        duplicateSelectPlaceholder: 'Select the original complaint...',
        noDuplicateCandidates: 'No other complaint records are available to link.',
        duplicatePreservedNote: 'Duplicate complaint records are preserved and never deleted.',
        alreadyVerifiedNote: 'This complaint is already past the initial verification stage.',
        workerSectionHint: 'Assign an active field worker only after verification. Duplicate active assignments are blocked.',
        requiresVerificationNote: 'Verify this complaint first before assigning a field worker.',
        currentAssignmentLabel: 'Active Assignment',
        assignedByLabel: 'Assigned by',
        assignedAtLabel: 'Assigned on',
        assignWorkerButton: 'Assign Worker',
        noEligibleWorkers: 'No active field workers are registered in the database yet.',
        selectWorkerLabel: 'Select Field Worker',
        selectWorkerPlaceholder: 'Choose an active field worker...',
        assignmentNotesLabel: 'Assignment Note (Optional)',
        assignmentNotesPlaceholder: 'Add inspection instructions or landmark notes...',
        confirmAssignmentTitle: 'Confirm Worker Assignment',
        confirmAssignmentBody: 'Assign {worker} to complaint {number}? Status will move from Verified to Assigned.',
        confirmVerifyTitle: 'Confirm Verification',
        confirmVerifyBody: 'Mark complaint {number} as Verified so it becomes eligible for field worker assignment?',
        confirmClarificationTitle: 'Request Clarification',
        confirmClarificationBody: 'Change complaint {number} to Clarification Required and record your remarks in the timeline?',
        confirmDuplicateTitle: 'Mark as Duplicate',
        confirmDuplicateBody: 'Link complaint {number} as a duplicate of {target}? This record will remain preserved for traceability.',
        confirmRejectTitle: 'Confirm Rejection',
        confirmRejectBody: 'Reject complaint {number} and record your official remarks in the timeline?',
        cancel: 'Cancel',
        confirm: 'Confirm',
        submitting: 'Saving...',
      },
      toasts: {
        priorityUpdated: 'Complaint priority updated.',
        verified: 'Complaint verified successfully.',
        clarificationRequested: 'Clarification requested and logged in timeline.',
        markedDuplicate: 'Complaint marked as duplicate and linked.',
        rejected: 'Complaint rejected and logged in timeline.',
        workerAssigned: 'Field worker assigned successfully.',
      },
      accessNotice: 'Administrator privileges are required to perform verification or worker assignment actions.',
    },
    verificationModule: {
      pageTitle: 'Complaint Verification Workspace',
      pageSubtitle: 'Review submitted complaints, inspect evidence, check duplicates, and record official decisions',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      clearFilters: 'Clear Filters',
      allOption: 'All',
      errorTitle: 'Unable to load verification queue',
      retry: 'Retry',
      stats: {
        awaitingVerification: 'Awaiting Verification',
        verifiedToday: 'Verified Today',
        clarificationRequired: 'Clarification Required',
        rejected: 'Rejected',
        duplicateComplaints: 'Duplicate Complaints',
      },
      filters: {
        categoryLabel: 'Category',
        dateLabel: 'Submission Date',
        priorityLabel: 'Priority',
        methodLabel: 'Reporting Method',
        statusLabel: 'Status',
        awaitingPreset: 'Awaiting Queue',
        allStatuses: 'All Statuses',
        showingCount: 'Showing {count} complaints',
      },
      queue: {
        title: 'Verification Queue',
        emptyAwaitingMessage: 'All caught up! There are currently no complaints awaiting verification.',
        filteredEmptyTitle: 'No complaints match your filters',
        filteredEmptyBody: 'Adjust or clear your active filter criteria to see other complaints.',
        notLinkedCitizen: 'Not linked',
        reviewButton: 'Review',
        columns: {
          number: 'Complaint No.',
          category: 'Category',
          citizen: 'Citizen Name',
          village: 'Village',
          submittedDate: 'Submission Date',
          method: 'Reporting Method',
          priority: 'Priority',
          status: 'Verification Status',
          action: 'Action',
        },
      },
      review: {
        backToQueue: 'Back to Verification Queue',
        residentTitle: 'Resident Details',
        problemTitle: 'Problem Details',
        evidenceTitle: 'Evidence Review',
        locationTitle: 'Location Verification',
        previousTitle: 'Previous Complaints (Same Village)',
        previousSubtitle: 'Search and compare similar records before making a decision',
        decisionTitle: 'Official Decision Panel',
        decisionSubtitle: 'Every decision is recorded with your administrator ID and timestamp.',
        historyTitle: 'Verification History',
        fields: {
          residentName: 'Resident Name',
          mobileNumber: 'Mobile Number',
          village: 'Village',
          registrationMethod: 'Registration Method',
          category: 'Complaint Category',
          description: 'Description',
          dateSubmitted: 'Date Submitted',
          currentStatus: 'Current Status',
          linkedOriginal: 'Linked Original Complaint',
        },
        notProvided: 'Not provided',
        editLocation: 'Review / Edit Location',
        cancelEdit: 'Cancel',
        saveLocation: 'Save Location',
        savingLocation: 'Saving...',
        latitudeLabel: 'Latitude (-90 to 90)',
        longitudeLabel: 'Longitude (-180 to 180)',
        landmarkLabel: 'Landmark',
        locationOptionalHint: 'GPS coordinates are optional. Leave both latitude and longitude empty if unavailable.',
        searchSimilarPlaceholder: 'Search same-village complaints by number, category, or description...',
        sameCategoryBadge: 'Same Category',
        sharedKeywordsLabel: 'Shared terms:',
        noSimilarFound: 'No previous complaints found for this village matching your search.',
        neverAutoRejectNote: 'Similarity is shown for official review only. Complaints are never automatically rejected.',
        selectAsOriginal: 'Use as Original',
        selectedOriginalBadge: 'Selected Original',
        remarksLabel: 'Verification Remarks / Reason',
        remarksPlaceholder: 'Enter verification remarks, clarification message, or rejection reason...',
        remarksClarificationHint: 'A clarification message is required before changing status to Clarification Required.',
        remarksRejectionHint: 'A rejection reason is required before rejecting a complaint.',
        remarksErrorClarification: 'Please enter a clarification message for the citizen.',
        remarksErrorRejection: 'Please provide a reason for rejecting this complaint.',
        duplicateSelectLabel: 'Original Complaint (Required for Duplicate)',
        duplicateSelectPlaceholder: 'Select the original complaint record...',
        duplicateError: 'Select an original complaint record before marking as duplicate.',
        duplicatePreservedNote: 'Both the original and duplicate complaint records are preserved in the database for traceability.',
        noDuplicateCandidates: 'No other complaints are available to link as the original record.',
        verifyAction: 'Verify',
        clarificationAction: 'Request Clarification',
        duplicateAction: 'Mark as Duplicate',
        rejectAction: 'Reject',
        alreadyDecidedNote: 'This complaint has already passed initial verification. Open it in Complaints Management to view assignments or later updates.',
        openComplaintsLink: 'Open in Complaints Management',
        noHistory: 'No verification history records yet.',
        systemActor: 'System',
        historyColumns: {
          previousStatus: 'Previous Status',
          newStatus: 'New Status',
          administrator: 'Administrator',
          timestamp: 'Timestamp',
          remarks: 'Remarks',
        },
        confirmVerifyTitle: 'Confirm Verification',
        confirmVerifyBody: 'Verify complaint {number}? Its status will change to Verified and it will become eligible for worker assignment.',
        confirmClarificationTitle: 'Confirm Clarification Request',
        confirmClarificationBody: 'Change complaint {number} to Clarification Required and record your message in the history and notifications?',
        confirmDuplicateTitle: 'Confirm Duplicate Link',
        confirmDuplicateBody: 'Link complaint {number} as a duplicate of {target}? Both records will be preserved.',
        confirmRejectTitle: 'Final Confirmation — Reject Complaint',
        confirmRejectBody: 'Reject complaint {number} with your recorded reason? The complete audit trail will be preserved.',
        confirm: 'Confirm',
        cancel: 'Cancel',
        submitting: 'Recording decision...',
        accessDeniedNote: 'Only authorised Panchayat administrators can perform verification decisions.',
      },
      toasts: {
        verified: 'Complaint verified and ready for worker assignment.',
        clarificationSent: 'Clarification requested and citizen notified.',
        clarificationNoNotif: 'Clarification requested. Citizen notification could not be sent right now.',
        duplicateLinked: 'Complaint linked as duplicate. Both records remain preserved.',
        rejected: 'Complaint rejected and audit trail preserved.',
        locationUpdated: 'Location information updated successfully.',
      },
    },
    workersModule: {
      tabs: {
        workers: 'Field Workers',
        assignments: 'Complaint Assignments',
      },
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      clearFilters: 'Clear Filters',
      allOption: 'All',
      errorTitle: 'Unable to load worker and assignment records',
      retry: 'Retry',
      workersTitle: 'Field Worker Management',
      workersSubtitle: 'Register field staff, review account status, and monitor real task workloads',
      assignmentsTitle: 'Complaint Assignment & Tracking',
      assignmentsSubtitle: 'Assign verified complaints, track worker progress, and reassign while preserving history',
      registerWorkerButton: 'Register Field Worker',
      workerStats: {
        total: 'Total Field Workers',
        active: 'Active Workers',
        inactive: 'Inactive Workers',
        withActive: 'With Active Assignments',
        withCompleted: 'With Completed Submissions',
      },
      assignmentStats: {
        awaitingAssignment: 'Verified Awaiting Assignment',
        activeAssignments: 'Active Assignments',
        acceptedTasks: 'Accepted Tasks',
        declinedTasks: 'Declined Tasks',
        completionSubmissions: 'Completion Submissions',
      },
      filters: {
        workerSearchPlaceholder: 'Search worker name, email, or mobile...',
        complaintSearchPlaceholder: 'Search by complaint number or worker name...',
        villageLabel: 'Village',
        accountStatusLabel: 'Account Status',
        assignmentStatusLabel: 'Assignment Status',
        assignmentDateLabel: 'Assignment Date',
        hasActive: 'Has Active Tasks',
        noActive: 'No Active Tasks',
        withCompleted: 'Has Completed Submissions',
      },
      directory: {
        title: 'Worker Directory',
        emptyTitle: 'No field workers registered yet',
        emptyBody: 'Register field workers using the button above to start assigning verified water complaints.',
        filteredEmptyTitle: 'No workers match the active filters',
        viewProfile: 'View Profile',
        assignTask: 'Assign',
        activeTasksLabel: 'active',
        columns: {
          name: 'Worker Name',
          mobile: 'Mobile Number',
          email: 'Email',
          village: 'Village',
          accountStatus: 'Account Status',
          workload: 'Current Workload',
          action: 'Action',
        },
      },
      profile: {
        backToDirectory: 'Back to Worker Directory',
        personalInfoTitle: 'Personal & Contact Details',
        workloadTitle: 'Live Workload Breakdown',
        currentAssignmentsTitle: 'Current Assignments',
        completedAssignmentsTitle: 'Completed Submissions',
        historyTitle: 'Assignment History',
        noCurrentAssignments: 'No active assignments currently assigned to this worker.',
        noCompletedAssignments: 'No completed submissions recorded yet.',
        noHistory: 'No assignment history recorded for this worker yet.',
        toggleActive: 'Set Active',
        toggleInactive: 'Set Inactive',
        workloadMetrics: {
          active: 'Active Assignments',
          pendingAcceptance: 'Pending Acceptance',
          accepted: 'Accepted Tasks',
          inspection: 'Inspection In Progress',
          repair: 'Repair In Progress',
          completionSubmitted: 'Completion Submitted',
        },
        fields: {
          fullName: 'Full Name',
          role: 'Assigned Role',
          mobile: 'Mobile Number',
          email: 'Email Address',
          village: 'Assigned Village',
          status: 'Account Status',
          createdAt: 'Registered On',
        },
        notProvided: 'Not provided',
      },
      registerModal: {
        title: 'Register Field Worker',
        subtitle: 'Creates a Supabase Auth account and matching public.profiles record with role FIELD_WORKER.',
        fullNameLabel: 'Full Name',
        mobileLabel: 'Mobile Number',
        emailLabel: 'Email Address',
        passwordLabel: 'Initial Password',
        passwordHint: 'Minimum 8 characters. Share securely with the worker.',
        villageLabel: 'Assigned Village',
        villagePlaceholder: 'Select village...',
        statusLabel: 'Account Status',
        roleFixedNote: 'Role is locked to FIELD_WORKER and cannot be changed by the user.',
        securityNote: 'Uses an isolated signup client so your administrator session remains active without exposing service-role keys.',
        submit: 'Register Worker',
        submitting: 'Registering...',
        cancel: 'Cancel',
      },
      assignments: {
        awaitingQueueTitle: 'Verified Complaints Awaiting Assignment',
        awaitingQueueEmpty: 'No verified complaints are currently awaiting worker assignment.',
        trackingTitle: 'Assignment Tracking',
        trackingEmpty: 'No worker assignment records exist yet.',
        assignButton: 'Assign Worker',
        reassignButton: 'Reassign',
        columns: {
          complaintNo: 'Complaint No.',
          category: 'Category',
          village: 'Village',
          priority: 'Priority',
          workerName: 'Worker Name',
          assignedDate: 'Assignment Date',
          assignmentStatus: 'Assignment Status',
          complaintStatus: 'Complaint Status',
          lastUpdated: 'Last Updated',
          action: 'Action',
        },
      },
      assignModal: {
        assignTitle: 'Assign Field Worker',
        reassignTitle: 'Reassign Complaint',
        selectWorkerTitle: 'Select Eligible Field Worker (Compare Workloads)',
        noEligibleWorkers: 'No active field workers are registered yet. Register a worker first.',
        workloadSummary: '{active} active · {pending} pending · {accepted} accepted',
        instructionsLabel: 'Assignment Instructions',
        instructionsPlaceholder: 'Add inspection instructions, safety notes, or landmark directions...',
        reasonLabel: 'Reason for Reassignment (Required)',
        reasonPlaceholder: 'Explain why this complaint is being reassigned...',
        previousHistoryNote: 'The previous assignment record will be preserved in assignment history (never deleted).',
        confirmAssign: 'Confirm Assignment',
        confirmReassign: 'Confirm Reassignment',
        submitting: 'Saving...',
        cancel: 'Cancel',
        verifiedOnlyNote: 'Only verified complaints can receive an initial worker assignment.',
      },
      toasts: {
        workerRegistered: 'Field worker registered successfully.',
        workerRegisteredPendingEmail: 'Field worker registered. Status set to PENDING until email confirmation completes in Supabase Auth.',
        statusUpdated: 'Worker account status updated.',
        assigned: 'Complaint assigned to field worker and notification sent.',
        assignedNoNotif: 'Complaint assigned. Worker notification could not be sent right now.',
        reassigned: 'Complaint reassigned and previous history preserved.',
        reassignedNoNotif: 'Complaint reassigned. Worker notification could not be sent right now.',
      },
      accessNotice: 'Only Panchayat administrators can register field workers or manage assignments.',
    },
    nav: {
      overview: {
        label: 'Overview',
        description:
          'Central summary of water complaints and daily operations for Praturu Gram Panchayat.',
        plannedScope: [
          'Live complaint status counts across all wards',
          'Pending verification and active repair snapshots',
          'Quick navigation to operational registers',
        ],
      },
      complaints: {
        label: 'Complaints',
        description:
          'Unified register for drinking water, pipeline leakage, borewell, and drainage complaints.',
        plannedScope: [
          'Ward-wise complaint intake and tracking numbers',
          'Filtering by status, water source, and reporting date',
          'Detailed complaint records with citizen contact info',
        ],
      },
      verification: {
        label: 'Verification',
        description:
          'Review queue for Panchayat officials to validate newly submitted water complaints.',
        plannedScope: [
          'Initial screening of incoming citizen reports',
          'Priority classification and duplicate checks',
          'Approval before assigning to field personnel',
        ],
      },
      'map-view': {
        label: 'Map View',
        description:
          'Interactive geographical overview of water complaints, infrastructure, and registered ward boundaries.',
        plannedScope: [
          'Live water complaint markers and density clusters',
          'Overhead tanks, handpumps, borewells, and pipelines',
          'Cascading State-to-Ward geographical filtering',
        ],
      },
      workers: {
        label: 'Workers',
        description:
          'Directory and work allocation register for linemen, plumbers, and maintenance staff.',
        plannedScope: [
          'Staff contact directory and assigned wards',
          'Active repair workload tracking',
          'Completion logs for assigned field tasks',
        ],
      },
      volunteers: {
        label: 'Volunteers',
        description:
          'Village volunteer coordination for citizen outreach and field verification support.',
        plannedScope: [
          'Ward-level volunteer roster and availability',
          'Household feedback and issue follow-up support',
          'Water supply communication assistance',
        ],
      },
      'water-schedule': {
        label: 'Water Schedule',
        description:
          'Published pumping and drinking water distribution timings by ward and habitation.',
        plannedScope: [
          'Morning and evening supply slots per ward',
          'Planned maintenance and shutdown notices',
          'Tank cleaning and chlorination schedules',
        ],
      },
      analytics: {
        label: 'Analytics',
        description:
          'Operational insights into complaint volume, resolution timelines, and recurring faults.',
        plannedScope: [
          'Complaint trends by ward and issue category',
          'Average verification and repair turnaround time',
          'Seasonal water disruption comparisons',
        ],
      },
      reports: {
        label: 'Reports',
        description:
          'Structured administrative reports prepared for Gram Panchayat review and records.',
        plannedScope: [
          'Monthly and quarterly complaint registers',
          'Ward performance and resolution summaries',
          'Printable official documentation formats',
        ],
      },
      notifications: {
        label: 'Notifications',
        description:
          'System alerts for incoming complaints, delayed repairs, and supply interruptions.',
        plannedScope: [
          'Escalation alerts for overdue field tasks',
          'New verification queue announcements',
          'Scheduled water supply change advisories',
        ],
      },
      'audit-logs': {
        label: 'Audit Logs',
        description:
          'Chronological record of administrative updates, status changes, and official actions.',
        plannedScope: [
          'Timestamped status transition history',
          'User action records for accountability',
          'Configuration and schedule change logs',
        ],
      },
      ivr: {
        label: 'IVR Phone System',
        description:
          'Keypad phone complaint reporting, telephony webhook status, and call flow tester.',
        plannedScope: [
          'Telugu and English DTMF voice menu',
          'Telephony provider webhook integration',
          'Interactive keypad simulator for admins',
        ],
      },
      geography: {
        label: 'Villages & Panchayats',
        description:
          'Manage State, District, Mandal, Gram Panchayat, Village/Habitation, and Ward hierarchy.',
        plannedScope: [
          'Multi-level geographical hierarchy tree',
          'Gram Panchayat and habitation linking',
          'Ward records and active/inactive lifecycle',
        ],
      },
      users: {
        label: 'Users & Roles',
        description:
          'Secure user directory, invite-based registration, role assignments, and account lifecycle.',
        plannedScope: [
          'Global and village-scoped administrator permissions',
          'Approve, suspend, reactivate, and deactivate accounts',
          'Audit logs and notifications for account changes',
        ],
      },
      settings: {
        label: 'Settings',
        description:
          'Administrative configuration for JALASAKHI preferences, wards, and access rules.',
        plannedScope: [
          'Gram Panchayat profile and ward definitions',
          'Default language and display preferences',
          'Notification thresholds and escalation rules',
        ],
      },
    },
    workerPortal: {
      nav: {
        dashboard: 'Home',
        tasks: 'My Tasks',
        history: 'History',
        notifications: 'Alerts',
        profile: 'Profile',
        logout: 'Sign Out',
      },
      sync: {
        offline: 'Offline',
        pendingSync: 'Pending sync',
        synced: 'Synced',
        syncFailed: 'Sync failed',
        syncNow: 'Sync Now',
        onlineReady: 'Online',
        draftSaved: 'Draft saved locally on this device',
        queuedItems: 'Evidence upload queue',
        removeItem: 'Remove',
        retryItem: 'Retry Upload',
      },
      dashboard: {
        welcomePrefix: 'Welcome,',
        subtitle: 'Assigned field tasks and repair updates',
        villageNotAssigned: 'Village not assigned yet',
        refresh: 'Refresh',
        refreshing: 'Refreshing...',
        viewAllTasks: 'View All Tasks',
        cards: {
          newAssignments: 'New Assignments',
          acceptedTasks: 'Accepted Tasks',
          inspectionInProgress: 'Inspection In Progress',
          repairInProgress: 'Repair In Progress',
          completionSubmissions: 'Completion Submitted',
        },
        activeSectionTitle: 'Your Active Tasks',
        emptyTitle: 'No tasks assigned yet',
        emptyBody:
          'When the Panchayat Administrator assigns a verified water complaint to you, it will appear here.',
        offlineBannerBody:
          'You are currently offline. Inspection remarks and selected photos will stay queued on this device until your connection returns.',
        loadErrorTitle: 'Could not load worker data',
        retry: 'Try Again',
      },
      tasks: {
        title: 'My Assigned Tasks',
        subtitle: 'Tap any task to inspect location, upload evidence, and update progress.',
        filters: {
          all: 'All Tasks',
          newAssignments: 'New',
          accepted: 'Accepted',
          inspectionStarted: 'Inspection',
          repairInProgress: 'Repair',
          waitingForMaterials: 'Waiting Materials',
          completionSubmitted: 'Submitted',
        },
        viewDetails: 'View Details',
        emptyTitle: 'No tasks assigned yet',
        emptyBody:
          'You have no active complaints assigned to your account right now.',
        emptyFilteredBody:
          'No tasks match the selected status filter.',
        clearFilter: 'Show All Tasks',
        submittedLabel: 'Submitted',
        assignmentLabel: 'Assignment',
      },
      details: {
        backToTasks: 'Back to Tasks',
        descriptionTitle: 'Complaint Description',
        residentTitle: 'Resident Contact',
        residentRestrictedNote:
          'Resident personal contact details are protected by Gram Panchayat privacy policy and are only visible to authorised administrators.',
        locationTitle: 'Location & Navigation',
        openNavigation: 'Open Directions',
        openMap: 'View on OpenStreetMap',
        noGpsTitle: 'GPS coordinates not recorded',
        noGpsBody:
          'Use the landmark and village details above to locate the site.',
        evidenceTitle: 'Photos & Evidence',
        noEvidence: 'No evidence uploaded yet.',
        verificationTitle: 'Verification Remarks',
        noVerificationRemarks: 'No verification remarks recorded.',
        instructionsTitle: 'Assignment Instructions',
        noInstructions: 'No special instructions attached.',
        historyTitle: 'Work Timeline & Remarks',
        noHistory: 'No remarks logged yet.',
        acceptDeclineTitle: 'Respond to Assignment',
        acceptButton: 'Accept Assignment',
        acceptHint: 'Accepting starts your task workflow and records the timestamp.',
        declineButton: 'Decline Assignment',
        declineReasonLabel: 'Reason for declining (required)',
        declineReasonPlaceholder:
          'Explain why you cannot take this task (e.g., already on emergency repair, out of village)...',
        confirmDecline: 'Confirm Decline',
        cancel: 'Cancel',
        lockedOwnershipNote:
          'Only assignment response status can be updated. Complaint link, assigned worker, and timestamps are locked by database policy.',
        workflowTitle: 'Field Work Progress',
        startInspection: 'Start Inspection',
        inspectionRemarksLabel: 'Inspection Findings & Remarks',
        inspectionRemarksPlaceholder:
          'Describe the leak/fault found, pipe size, valve state, or site observations...',
        saveInspectionRemark: 'Save Inspection Remarks',
        startRepair: 'Start Repair',
        repairRemarksLabel: 'Repair Progress / Findings',
        repairRemarksPlaceholder:
          'Record repair work done, parts replaced, or current progress...',
        saveProgressRemark: 'Save Progress Update',
        markWaitingMaterials: 'Mark Waiting for Materials',
        materialsReasonLabel: 'Materials needed / Delay reason (required)',
        materialsReasonPlaceholder:
          'List required pipes, joints, valves, or reason for delay...',
        confirmWaitingMaterials: 'Save Waiting Status',
        uploadEvidenceTitle: 'Capture & Upload Evidence',
        capturePhoto: 'Take Photo',
        chooseFile: 'Choose File',
        addEvidenceUrlToggle: 'Add existing evidence link instead',
        evidenceUrlPlaceholder: 'https://...',
        addEvidenceUrlButton: 'Save Link',
        maxFileSizeNote: 'Images, audio, video, or PDF up to 10 MB.',
        storageNote:
          'Uploads are confirmed only after Supabase Storage and complaint_media both succeed. Failed uploads stay safely queued on this device.',
        queuedEvidenceTitle: 'Local Evidence Queue',
        completionTitle: 'Submit Work Completion',
        completionRemarksLabel: 'Completion Remarks (required)',
        completionRemarksPlaceholder:
          'Summarize the repair completed, water flow verified, and site condition...',
        noPhotoAck:
          'No after-repair photograph is applicable for this task.',
        submitCompletion: 'Submit Completion',
        resolutionPolicyNote:
          'Workers cannot mark complaints as Resolved. Only the Panchayat Administrator approves final resolution after reviewing your submitted evidence.',
        alreadySubmittedTitle: 'Completion Submitted',
        alreadySubmittedBody:
          'This task is awaiting Panchayat Administrator review and final resolution approval.',
        reworkNotice:
          'Administrator requested rework on this complaint. Review the latest remarks below and continue repair.',
        declinedNotice:
          'You declined this assignment. Closed assignments cannot be reopened.',
        cancelledNotice:
          'This assignment was reassigned by the administrator.',
        saving: 'Saving...',
      },
      history: {
        title: 'Task History',
        subtitle: 'Completed submissions, declined tasks, and reassigned records.',
        filters: {
          all: 'All',
          completed: 'Completed',
          declined: 'Declined',
          reassigned: 'Reassigned',
        },
        emptyTitle: 'No history records yet',
        emptyBody:
          'Your completed submissions, declined assignments, and reassigned tasks will appear here.',
        complaintArchivedNote:
          'Complaint details are restricted after decline or reassignment.',
        declineReasonLabel: 'Reason / Note',
        assignedLabel: 'Assigned',
        acceptedLabel: 'Accepted',
        declinedLabel: 'Declined',
        completedLabel: 'Submitted',
        remarksTitle: 'Previous Remarks',
      },
      notifications: {
        title: 'Notifications',
        subtitle: 'Alerts addressed to your field worker account.',
        markAllRead: 'Mark All Read',
        markRead: 'Mark Read',
        readLabel: 'Read',
        unreadLabel: 'Unread',
        emptyTitle: 'No notifications yet',
        emptyBody:
          'Assignment updates and instructions from the Panchayat Administrator will appear here.',
        openTask: 'Open Task',
        readOnlyNote:
          'Notification titles, messages, and recipients are locked and cannot be edited.',
      },
      profile: {
        title: 'Worker Profile',
        subtitle: 'Your registered field worker account details.',
        fields: {
          fullName: 'Full Name',
          mobileNumber: 'Mobile Number',
          email: 'Email Address',
          role: 'Role',
          village: 'Assigned Village',
          accountStatus: 'Account Status',
        },
        notProvided: 'Not provided',
        readOnlyNotice:
          'Role, village assignment, and account status are managed by the Panchayat Administrator and cannot be edited here.',
        signOut: 'Sign Out',
      },
      toasts: {
        accepted: 'Assignment accepted.',
        declined: 'Assignment declined and returned to the administrator.',
        statusUpdated: 'Task workflow status updated.',
        remarkSaved: 'Remarks saved to complaint history.',
        draftSavedOffline: 'Offline — remarks saved locally as a draft.',
        evidenceUploaded: 'Evidence uploaded and confirmed by server.',
        evidenceQueued: 'Offline — evidence added to pending sync queue.',
        evidenceUploadFailed: 'Upload failed — item kept in local queue for retry.',
        completionSubmitted:
          'Completion submitted for Panchayat Administrator review.',
        notificationMarkedRead: 'Notification marked as read.',
        allNotificationsRead: 'All notifications marked as read.',
      },
    },
    volunteerPortal: {
      nav: {
        dashboard: 'Dashboard',
        report: 'Report',
        reports: 'My Reports',
        notifications: 'Alerts',
        profile: 'Profile',
        logout: 'Sign Out',
      },
      sync: {
        offline: 'Offline Mode',
        pendingSync: 'Pending sync',
        syncFailed: 'Sync failed',
        syncNow: 'Sync Now',
        syncing: 'Syncing...',
        synced: 'Synced to server',
        onlineReady: 'Connected to Gram Panchayat',
        draftOnlyLabel: 'Local draft — not submitted yet',
        confirmedLabel: 'Confirmed on server',
        retry: 'Retry Submission',
        deleteDraft: 'Delete Draft',
      },
      categories: {
        NO_WATER_SUPPLY: 'No water supply',
        IRREGULAR_WATER_SUPPLY: 'Irregular water supply',
        PIPELINE_LEAKAGE: 'Pipeline leakage',
        CONTAMINATED_WATER: 'Contaminated-looking water',
        DAMAGED_PUBLIC_TAP: 'Damaged public tap',
        BOREWELL_PROBLEM: 'Borewell problem',
        OTHER: 'Other',
      },
      dashboard: {
        welcomePrefix: 'Welcome',
        subtitle:
          'Assist village residents with registering drinking water complaints and track Panchayat progress.',
        assignedVillageLabel: 'Assigned Village',
        villageNotAssigned: 'Village not assigned',
        refresh: 'Refresh',
        registerCta: 'Register Assisted Complaint',
        viewReportsCta: 'View Assisted Reports',
        cards: {
          totalAssisted: 'Assisted Complaints',
          submittedToday: 'Submitted Today',
          awaitingVerification: 'Awaiting Verification',
          clarificationRequired: 'Clarification Required',
        },
        recentTitle: 'Recent Assisted Reports',
        recentSubtitle: 'Latest complaints registered by you for residents.',
        draftsTitle: 'Saved Local Drafts',
        draftsSubtitle:
          'These entries are saved only on this device and do not have a complaint number yet.',
        emptyTitle: 'No assisted complaints yet',
        emptyBody:
          'When you help a resident register a water complaint, it will appear here with its live Panchayat verification status.',
        loadErrorTitle: 'Could not load volunteer portal data',
        retry: 'Retry',
        offlineBannerBody:
          'You can save complaint drafts offline and submit them when internet returns.',
      },
      reportForm: {
        title: 'Assisted Complaint Registration',
        subtitle:
          'Fill in the resident details carefully, read them aloud, and obtain resident consent before submitting.',
        editingDraftBanner:
          'Editing a locally saved draft. No complaint number exists until the server confirms submission.',
        sections: {
          resident: 'Resident Details',
          location: 'Location Details',
          issue: 'Water Issue Details',
          evidence: 'Photo & Voice Evidence (Optional)',
          readAloud: 'Read Details Aloud to Resident',
          consent: 'Resident Consent (Required)',
        },
        fields: {
          residentName: 'Resident Name',
          residentNamePlaceholder: 'Enter full name of the resident',
          residentMobile: 'Resident Mobile Number',
          residentMobilePlaceholder: '10-digit mobile number',
          optionalTag: 'Optional',
          village: 'Village',
          wardHabitation: 'Ward / Habitation',
          wardHabitationPlaceholder: 'e.g., Ward 3, SC Colony',
          landmark: 'Nearby Landmark / Street',
          landmarkPlaceholder: 'e.g., Near Panchayat water tank',
          category: 'Complaint Category',
          selectCategory: 'Choose a water problem',
          description: 'Description',
          descriptionPlaceholder: 'Describe what the resident is facing...',
          descriptionOptionalNote:
            'Optional. If left blank, a plain note is recorded for the required description field.',
        },
        location: {
          useGps: 'Capture GPS Location',
          capturing: 'Getting location...',
          manualMode: 'Enter Manually',
          clearGps: 'Clear GPS',
          gpsCaptured: 'GPS coordinates captured',
          gpsDenied:
            'Location permission was denied. Please enter the ward or landmark manually.',
          gpsUnavailable:
            'GPS is not available on this device. Please describe the location manually.',
          manualCoordsLabel: 'Optional Coordinates',
          latitudeLabel: 'Latitude',
          longitudeLabel: 'Longitude',
          openMap: 'Preview on OpenStreetMap',
        },
        media: {
          takePhoto: 'Take Photo',
          choosePhoto: 'Choose Photo',
          recordVoice: 'Record Voice',
          stopRecording: 'Stop Recording',
          recordingTimerLabel: 'Recording',
          uploadAudioFile: 'Upload Audio',
          micUnavailable:
            'Microphone recording is unavailable or blocked. You can upload an audio file instead.',
          maxSizeNote: 'Photos or audio files up to 10 MB each.',
          remove: 'Remove',
          photoLabel: 'Photo',
          audioLabel: 'Voice Note',
          storageNote:
            'If Storage is unavailable or offline, files stay queued locally for retry without losing the complaint draft.',
          queuedBadge: 'Queued locally',
          uploadedBadge: 'Uploaded',
        },
        readAloud: {
          description:
            'Play a simple spoken summary so the resident can verify their details and understand the registration process.',
          playButton: 'Read Aloud',
          stopButton: 'Stop Reading',
          unsupported:
            'Voice readout is not supported on this browser. Please read the summary above directly to the resident.',
          scriptIntro: 'Please confirm the water complaint details I am registering for you.',
          scriptProcess:
            'After you give consent, this report is sent to the Gram Panchayat for verification. A field worker may inspect the location after verification.',
        },
        consent: {
          title: 'Ask the resident for permission before submitting',
          statement:
            'I confirm that I have explained these complaint details and registration steps to the resident, and the resident has given permission to register this complaint and share the provided information with the Gram Panchayat.',
          checkboxLabel: 'Resident has given explicit consent to submit this complaint',
          confirmedAtLabel: 'Consent confirmed at',
          requiredError: 'You cannot submit a complaint without resident consent.',
          schemaNote:
            'Note: Dedicated consent_confirmed and consent_timestamp columns are not yet in the database schema, so consent is recorded via assistance_type ("VOLUNTEER_ASSISTED_WITH_CONSENT") and confirmed before submission.',
        },
        actions: {
          saveDraft: 'Save Draft Locally',
          submit: 'Submit Complaint',
          submitting: 'Submitting to server...',
          savingDraft: 'Saving draft...',
          registerAnother: 'Register Another Complaint',
          viewSubmitted: 'View Complaint Status',
        },
        validation: {
          nameRequired: 'Please enter the resident name.',
          mobileInvalid: 'Enter a valid 10-digit mobile number or leave it blank.',
          categoryRequired: 'Please choose a complaint category.',
          villageRequired: 'Assigned village is required to register a complaint.',
          consentRequired: 'Confirm resident consent before submitting.',
          duplicateBlocked:
            'This complaint is already submitted or currently being submitted.',
        },
        success: {
          title: 'Complaint Registered with Gram Panchayat',
          body: 'Supabase has confirmed the complaint record and linked your volunteer assistance.',
          complaintNumberLabel: 'Official Complaint Number',
          partialMediaWarning:
            'Some photo or audio files could not upload yet and remain in your local retry queue.',
          serverConfirmedNote: 'Confirmed by server database.',
        },
        offlineSaved: {
          title: 'Saved Locally as Draft (Not Yet Submitted)',
          body: 'No complaint number has been issued yet. Reconnect to the internet and tap Retry Submission to send this report to the Gram Panchayat.',
        },
      },
      reports: {
        title: 'My Assisted Reports',
        subtitle:
          'Track complaints you registered on behalf of residents in your village.',
        searchPlaceholder: 'Search by complaint number, resident, or category...',
        draftsSectionTitle: 'Local Drafts & Pending Sync',
        submittedSectionTitle: 'Server-Confirmed Assisted Reports',
        filters: {
          all: 'All',
          awaiting: 'Awaiting Verification',
          clarification: 'Clarification',
          verified: 'Verified & Active',
          closed: 'Resolved / Closed',
        },
        labels: {
          resident: 'Resident',
          category: 'Category',
          submittedDate: 'Submitted',
          complaintStatus: 'Status',
          verificationStatus: 'Verification',
          viewDetails: 'View Details',
          notSyncedYet: 'No complaint number yet (local only)',
          resumeDraft: 'Open / Edit',
          retrySync: 'Retry Now',
        },
        verificationStates: {
          pending: 'Pending Verification',
          clarification: 'Clarification Required',
          verified: 'Verified',
          rejected: 'Rejected',
          duplicate: 'Duplicate Linked',
        },
        emptyTitle: 'No matching assisted reports',
        emptyBody:
          'Try a different filter or register a new complaint on behalf of a resident.',
      },
      detail: {
        backToReports: 'Back to My Reports',
        notFoundTitle: 'Report not available',
        complaintInfoTitle: 'Complaint Summary',
        residentInfoTitle: 'Resident & Assistance Record',
        locationTitle: 'Reported Location',
        evidenceTitle: 'Submitted Photos & Audio',
        timelineTitle: 'Status History & Updates',
        noEvidence: 'No photo or audio evidence was attached to this complaint.',
        noTimeline: 'No status updates recorded yet.',
        readOnlyNotice:
          'Volunteers can only view authorized complaint progress. Verification, priority changes, worker assignment, and resolution are handled exclusively by the Panchayat Administrator.',
        openInOsm: 'Open in OpenStreetMap',
        fields: {
          complaintNumber: 'Complaint Number',
          category: 'Category',
          description: 'Description',
          reportingMethod: 'Reporting Method',
          submittedAt: 'Submitted Date',
          currentStatus: 'Current Status',
          verificationStatus: 'Verification Status',
          priority: 'Priority',
          village: 'Village',
          landmark: 'Ward / Landmark',
          coordinates: 'GPS Coordinates',
          residentName: 'Resident Name',
          residentMobile: 'Resident Mobile',
          assistanceType: 'Assistance Record',
          consentNote: 'Consent Note',
        },
        notProvided: 'Not provided',
        noGps: 'No GPS coordinates were captured for this complaint.',
        clarificationAlert:
          'The Panchayat requested clarification on this complaint. Review the remarks below and assist the resident as needed.',
        systemActor: 'Gram Panchayat',
      },
      notifications: {
        title: 'Notifications',
        subtitle: 'Updates about complaints you registered for residents.',
        markRead: 'Mark as Read',
        markAllRead: 'Mark All Read',
        unreadLabel: 'Unread',
        readLabel: 'Read',
        openComplaint: 'View Complaint',
        emptyTitle: 'No notifications yet',
        emptyBody:
          'You will receive notifications when the Gram Panchayat verifies, requests clarification on, or updates complaints you assisted with.',
        readOnlyNote:
          'Notification message content is read-only. You can only mark your own notifications as read.',
      },
      profile: {
        title: 'Volunteer Profile',
        subtitle: 'Your registered Village Volunteer account details.',
        fields: {
          fullName: 'Full Name',
          mobileNumber: 'Mobile Number',
          email: 'Email Address',
          role: 'Role',
          village: 'Assigned Village',
          accountStatus: 'Account Status',
        },
        notProvided: 'Not provided',
        readOnlyNotice:
          'Your name, mobile number, role, assigned village, and account status are managed by the Gram Panchayat Administrator and cannot be changed here.',
        signOut: 'Sign Out',
      },
      toasts: {
        draftSaved: 'Draft saved locally on this device (not submitted to server).',
        draftDeleted: 'Local draft deleted.',
        submittedConfirmed: 'Complaint submitted and confirmed by Gram Panchayat.',
        queuedForSync: 'Offline — complaint saved locally for retry.',
        syncComplete: 'Pending complaint submitted to server.',
        syncFailed: 'Submission failed — kept safely in your local drafts.',
        notificationMarkedRead: 'Notification marked as read.',
        allNotificationsRead: 'All notifications marked as read.',
        fileTooLarge: 'File is larger than 10 MB. Please choose a smaller file.',
        invalidMobile: 'Enter a valid 10-digit mobile number or leave blank.',
      },
    },
    citizenPortal: {
      nav: {
        dashboard: 'Home',
        report: 'Report',
        complaints: 'My Complaints',
        schedule: 'Schedule',
        notifications: 'Updates',
        profile: 'Profile',
        logout: 'Sign Out',
      },
      categories: {
        NO_WATER_SUPPLY: 'No Water Supply',
        IRREGULAR_WATER_SUPPLY: 'Irregular Water Supply',
        PIPELINE_LEAKAGE: 'Pipeline Leakage',
        DIRTY_WATER: 'Dirty or Discoloured Water',
        DAMAGED_PUBLIC_TAP: 'Damaged Public Tap',
        BOREWELL_PROBLEM: 'Borewell Problem',
        LOW_PRESSURE: 'Low Water Pressure',
        OTHER: 'Other Water Problem',
      },
      statusLabels: {
        submitted: 'Pending Verification',
        pendingVerification: 'Pending Verification',
        clarificationRequired: 'Clarification Required',
        verified: 'Verified',
        assigned: 'Worker Assigned',
        accepted: 'Worker Assigned',
        inspectionStarted: 'Work in Progress',
        repairInProgress: 'Work in Progress',
        waitingForMaterials: 'Waiting for Materials',
        completionSubmitted: 'Completion Submitted',
        reworkRequired: 'Rework Required',
        resolved: 'Resolved',
        rejected: 'Rejected',
        duplicateLinked: 'Duplicate Linked',
      },
      dashboard: {
        welcomePrefix: 'Welcome',
        villageLabel: 'Village',
        noVillage: 'Not assigned yet',
        reportCta: 'Report a Water Problem',
        reportHint: 'Simple 4-step form with optional photo or voice note.',
        myComplaints: 'My Complaints',
        pendingComplaints: 'Pending Complaints',
        resolvedComplaints: 'Resolved Complaints',
        recentUpdatesTitle: 'Recent Complaint Updates',
        noRecentUpdates: 'No updates yet. When the Panchayat reviews your complaints, updates appear here.',
        scheduleTitle: 'Water Supply Schedule',
        viewFullSchedule: 'View Schedule',
        noSchedule: 'No water supply schedule has been added for your village yet.',
        notificationsTitle: 'Notifications',
        viewAllNotifications: 'View All',
        noNotifications: 'No new notifications.',
        viewAllComplaints: 'View All',
        loadErrorTitle: 'Could not load your dashboard',
        retry: 'Try Again',
      },
      report: {
        title: 'Report a Water Problem',
        stepLabel: 'Step',
        steps: {
          problem: 'Problem',
          details: 'Details',
          location: 'Location',
          review: 'Submit',
        },
        step1Title: 'What water problem are you facing?',
        step1Hint: 'Tap one picture card below.',
        step2Title: 'Tell us about the problem',
        step2Hint: 'All fields on this page are optional. You can also record your voice or add a photo.',
        descriptionLabel: 'Short Description (Optional)',
        descriptionPlaceholder: 'Example: No water in our tap since morning...',
        descriptionOptionalNote: 'You can skip typing and still submit your complaint.',
        dateLabel: 'Date Noticed (Optional)',
        timeLabel: 'Approx. Time (Optional)',
        photoLabel: 'Photo (Optional)',
        takePhoto: 'Take Photo',
        choosePhoto: 'Choose Photo',
        voiceLabel: 'Voice Recording (Optional)',
        recordVoice: 'Record Voice',
        stopRecording: 'Stop Recording',
        uploadAudio: 'Upload Audio',
        micUnavailable: 'Microphone is unavailable. You can upload an audio file or continue without voice.',
        remove: 'Remove',
        maxSizeNote: 'Each photo or audio file can be up to 10 MB.',
        step3Title: 'Where is the problem?',
        step3Hint: 'You can use GPS or simply select your village and enter your ward or nearby place.',
        useGps: 'Find My Location (GPS)',
        capturingGps: 'Finding location...',
        gpsCaptured: 'Location found',
        gpsFailed: 'Could not get GPS location. You can still enter the location manually below.',
        gpsNote: 'GPS only helps officials find the spot. It does not prove water quality or supply status.',
        villageLabel: 'Village',
        habitationLabel: 'Habitation / Area (Optional)',
        habitationPlaceholder: 'e.g., Main Colony, East Street',
        wardLabel: 'Ward Number (Optional)',
        wardPlaceholder: 'e.g., Ward 2',
        landmarkLabel: 'Nearby Landmark (Optional)',
        landmarkPlaceholder: 'e.g., Near Panchayat tank or temple',
        openMap: 'Open in OpenStreetMap',
        step4Title: 'Check your details and submit',
        step4Hint: 'Tap Submit Complaint to send this report to your Gram Panchayat.',
        reviewCategory: 'Problem',
        reviewDescription: 'Details',
        reviewWhen: 'Date & Time',
        reviewLocation: 'Location',
        reviewEvidence: 'Photos / Voice',
        noDescriptionYet: 'No typed description added.',
        noEvidenceYet: 'No photo or voice attached.',
        back: 'Back',
        next: 'Next',
        submit: 'Submit Complaint',
        submitting: 'Submitting...',
        selectProblemError: 'Please tap one water problem to continue.',
        selectVillageError: 'Please choose your village.',
        fileTooLarge: 'File is larger than 10 MB. Please choose a smaller file.',
        offlineSavedTitle: 'Saved on your phone (not sent yet)',
        offlineSavedBody: 'No internet right now. Your complaint will show a complaint number only after it reaches the Gram Panchayat.',
        success: {
          titleEn: 'Complaint Submitted Successfully',
          titleTe: 'ఫిర్యాదు విజయవంతంగా నమోదు అయింది',
          body: 'Your Gram Panchayat has received your water problem report.',
          numberLabel: 'Complaint Number',
          dateLabel: 'Submission Date',
          statusLabel: 'Current Status',
          pendingStatusValue: 'Pending Verification',
          partialMediaNote: 'Your complaint is registered. Some photo or voice files could not upload yet.',
          viewComplaint: 'Track This Complaint',
          goHome: 'Back to Home',
        },
      },
      complaints: {
        title: 'My Complaints',
        subtitle: 'Only your own water complaints appear here.',
        filters: {
          all: 'All',
          pending: 'Pending',
          inProgress: 'In Progress',
          resolved: 'Resolved',
        },
        labels: {
          submitted: 'Submitted',
          updated: 'Last Updated',
          village: 'Village',
          viewDetails: 'View Details',
          savedOffline: 'Saved offline — not sent yet',
          retryNow: 'Send Now',
          deleteSaved: 'Delete',
        },
        emptyTitle: 'No complaints found',
        emptyBody: 'If you have a water problem, report it in a few simple steps.',
        reportCta: 'Report a Water Problem',
      },
      detail: {
        back: 'Back to My Complaints',
        notFound: 'This complaint could not be found or is not yours.',
        progressTitle: 'Complaint Progress',
        stages: {
          submitted: 'Complaint Submitted',
          awaitingVerification: 'Awaiting Verification',
          verified: 'Verified',
          assigned: 'Worker Assigned',
          inProgress: 'Work in Progress',
          completionSubmitted: 'Completion Submitted',
          resolved: 'Resolved',
        },
        exceptionTitles: {
          clarification: 'Clarification Required: The Panchayat asked for more information.',
          rejected: 'Rejected: The Panchayat closed this complaint after review.',
          duplicate: 'Duplicate Linked: This complaint is linked to an earlier report for the same issue.',
          waitingMaterials: 'Waiting for Materials: Repair materials are being arranged.',
          rework: 'Rework Required: Additional repair work is being done before final closure.',
        },
        summaryTitle: 'Complaint Details',
        locationTitle: 'Location',
        evidenceTitle: 'Photos & Voice Notes',
        updatesTitle: 'Recorded Updates',
        expectedDateNote: 'Expected resolution date is not set yet by the Panchayat.',
        noEvidence: 'No photos or voice notes were attached.',
        noUpdates: 'No updates recorded yet.',
        noGps: 'No GPS map point was added.',
        openMap: 'Open in OpenStreetMap',
        privacyNote: 'Only official citizen-visible updates are shown here.',
        fields: {
          number: 'Complaint Number',
          problem: 'Problem',
          description: 'Description',
          submitted: 'Submitted On',
          status: 'Status',
          village: 'Village',
          location: 'Location Details',
        },
      },
      schedule: {
        title: 'Water Supply Schedule',
        subtitle: 'Manually maintained timings from your Gram Panchayat.',
        villageLabel: 'Village',
        dayLabel: 'Day',
        areaLabel: 'Area / Street',
        timeLabel: 'Supply Time',
        manualNote: 'Timings are updated manually by your Gram Panchayat and may change during repairs.',
        emptyTitle: 'No schedule available yet',
        emptyBody: 'Your Gram Panchayat has not posted water supply timings for your village yet.',
      },
      notifications: {
        title: 'Notifications',
        subtitle: 'Updates about your water complaints.',
        markRead: 'Mark Read',
        markAllRead: 'Mark All Read',
        unread: 'Unread',
        read: 'Read',
        viewComplaint: 'View Complaint',
        emptyTitle: 'No notifications yet',
        emptyBody: 'You will see messages here when your complaint status changes.',
      },
      profile: {
        title: 'My Profile',
        subtitle: 'Your registered citizen details.',
        fields: {
          fullName: 'Full Name',
          mobileNumber: 'Mobile Number',
          email: 'Email',
          village: 'Village',
          role: 'Account Type',
        },
        notProvided: 'Not provided',
        readOnlyNote: 'Contact your Gram Panchayat if your name, mobile number, or village needs to be updated.',
        signOut: 'Sign Out',
      },
      toasts: {
        submitted: 'Your complaint has been registered.',
        savedOffline: 'Saved on your device. Send when internet is back.',
        synced: 'Saved complaint sent to Gram Panchayat.',
        syncFailed: 'Could not send yet. Please try again.',
        notificationRead: 'Marked as read.',
        allNotificationsRead: 'All notifications marked as read.',
        draftDeleted: 'Saved draft removed.',
      },
    },
  },
  te: {
    brandName: 'జలసఖి',
    brandSubtitle: 'గ్రామీణ నీటి నిర్వహణ',
    panchayatName: 'ప్రతూరు గ్రామ పంచాయతీ, ఆంధ్రప్రదేశ్',
    systemSubtitle: 'గ్రామీణ నీటి ఫిర్యాదులు & నిర్వహణ వ్యవస్థ',
    groups: {
      operations: 'కార్యకలాపాలు',
      field: 'క్షేత్ర స్థాయి & సరఫరా',
      administration: 'రికార్డులు & వ్యవస్థ',
    },
    user: {
      name: 'నిర్వాహకుడు',
      role: 'పంచాయతీ అధికారి',
      profileMenuLabel: 'ఖాతా మెనూ',
      viewProfile: 'అధికారి వివరాలు',
      settings: 'సెట్టింగ్‌లు',
      logout: 'లాగ్ అవుట్',
      logoutNoticeTitle: 'లాగ్ అవుట్ ఇంకా ప్రారంభించబడలేదు',
      logoutNoticeBody:
        'ఈ ప్రాథమిక దశలో లాగిన్ వ్యవస్థను జోడించలేదు. ఖాతా అనుసంధానం చేసిన తర్వాత లాగ్ అవుట్ పనిచేస్తుంది.',
      dismiss: 'మూసివేయి',
    },
    header: {
      openMenu: 'నావిగేషన్ మెనూ తెరవండి',
      closeMenu: 'నావిగేషన్ మెనూ మూసివేయండి',
      searchPlaceholder: 'విభాగాలను వెతకండి...',
      openSearch: 'శోధన తెరవండి',
      closeSearch: 'శోధన మూసివేయండి',
      searchEmptyHint: 'నేరుగా వెళ్లేందుకు విభాగం పేరు టైప్ చేయండి.',
      searchNoResults: 'సరిపోయే విభాగం కనుగొనబడలేదు.',
      languageLabel: 'భాషను ఎంచుకోండి',
      notificationsLabel: 'ప్రకటనలు',
      notificationsEmptyTitle: 'ప్రకటనలు లేవు',
      notificationsEmptyBody:
        'ఇప్పటివరకు ఎలాంటి ఫిర్యాదు హెచ్చరికలు లేదా వ్యవస్థ ప్రకటనలు లేవు.',
    },
    overview: {
      heading: 'జలసఖి',
      subheading: 'పంచాయతీ నిర్వహణ',
      welcome: 'జలసఖి నిర్వహణ వ్యవస్థకు స్వాగతం.',
      welcomeDetail:
        'ప్రతూరు గ్రామ పంచాయతీ, ఆంధ్రప్రదేశ్ కోసం అధికారిక వేదిక. డేటా సేవలు అనుసంధానించిన తర్వాత ప్రత్యక్ష ఫిర్యాదులు, ధృవీకరణ ప్రక్రియలు మరియు నీటి సరఫరా సమయాలు ఇక్కడ కనిపిస్తాయి.',
      summarySectionTitle: 'ఫిర్యాదుల సారాంశం',
      summarySectionSubtitle: 'ప్రారంభ విలువలు సున్నా వద్ద సెట్ చేయబడ్డాయి',
      registerTitle: 'తాజా ఫిర్యాదుల రిజిస్టర్',
      registerEmptyTitle: 'ఫిర్యాదు రికార్డులు అందుబాటులో లేవు',
      registerEmptyBody:
        'ప్రారంభ దశలో ఈ రిజిస్టర్ ఖాళీగా ఉంచబడింది. డేటాబేస్ అనుసంధానించిన తర్వాత ప్రతూరు గ్రామ పంచాయతీ నీటి ఫిర్యాదులు ఇక్కడ నమోదవుతాయి.',
      quickNavTitle: 'కార్యాలయ విభాగాలు',
      quickNavSubtitle: 'సిద్ధం చేసిన విభాగానికి నేరుగా వెళ్లండి',
      openModule: 'తెరవండి',
      stats: {
        total: {
          label: 'మొత్తం ఫిర్యాదులు',
          caption: 'నమోదైన అన్ని నీటి సమస్యలు',
        },
        pending: {
          label: 'ధృవీకరణ పెండింగ్‌లో',
          caption: 'అధికారి పరిశీలన కోసం వేచి ఉన్నవి',
        },
        assigned: {
          label: 'ధృవీకరించిన / కేటాయించినవి',
          caption: 'ధృవీకరించి క్షేత్ర సిబ్బందికి అప్పగించినవి',
        },
        inProgress: {
          label: 'పురోగతిలో ఉన్నవి',
          caption: 'ప్రస్తుతం మరమ్మతులు జరుగుతున్నాయి',
        },
        resolved: {
          label: 'పరిష్కరించబడినవి',
          caption: 'పూర్తయి మూసివేయబడిన కేసులు',
        },
      },
    },
    placeholder: {
      statusLabel: 'సెటప్ కోసం వేచి ఉంది',
      noticeTitle: 'విభాగం ప్రాథమిక రూపం సిద్ధంగా ఉంది',
      noticeBody:
        'ఈ విభాగం జలసఖి ప్రారంభ నిర్మాణంలో భాగం. ఇంకా బ్యాకెండ్ కనెక్షన్, లాగిన్ లేదా నమూనా రికార్డులు జోడించబడలేదు.',
      plannedTitle: 'ప్రతిపాదిత విభాగ పరిధి',
      backToOverview: 'అవలోకనానికి తిరిగి వెళ్లండి',
    },
    login: {
      heading: 'జలసఖి',
      supportingText: 'గ్రామీణ నీటి ఫిర్యాదులు & నిర్వహణ వ్యవస్థ',
      panchayatShort: 'ప్రతూరు గ్రామ పంచాయతీ',
      formTitle: 'మీ ఖాతాలో లాగిన్ అవ్వండి.',
      userIdLabel: 'ఇమెయిల్ చిరునామా లేదా మొబైల్ నంబర్',
      userIdPlaceholder: 'నమోదిత ఇమెయిల్ లేదా మొబైల్ నంబర్ నమోదు చేయండి',
      passwordLabel: 'పాస్‌వర్డ్',
      passwordPlaceholder: 'పాస్‌వర్డ్ నమోదు చేయండి',
      showPassword: 'పాస్‌వర్డ్ చూపించు',
      hidePassword: 'పాస్‌వర్డ్ దాచు',
      submitButton: 'లాగిన్',
      signingIn: 'లాగిన్ అవుతోంది...',
      forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా',
      forgotPasswordTitle: 'పాస్‌వర్డ్ పునరుద్ధరణ',
      forgotPasswordBody:
        'మీ Supabase ఖాతా పాస్‌వర్డ్ రీసెట్ కోసం దయచేసి ప్రతూరు గ్రామ పంచాయతీ నిర్వాహకుడిని సంప్రదించండి.',
      validationMissing: 'దయచేసి ఇమెయిల్ చిరునామా (లేదా మొబైల్ నంబర్) మరియు పాస్‌వర్డ్ రెండింటినీ నమోదు చేయండి.',
      validationInvalidIdentifier:
        'చెల్లుబాటు అయ్యే ఇమెయిల్ చిరునామా లేదా 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
      errorInvalidCredentials:
        'తప్పు వివరాలు. దయచేసి మీ ఇమెయిల్ లేదా మొబైల్ నంబర్ మరియు పాస్‌వర్డ్‌ను తనిఖీ చేయండి.',
      errorEmailNotConfirmed:
        'మీ ఇమెయిల్ ఇంకా Supabase Auth లో నిర్ధారించబడలేదు. Supabase Dashboard → Authentication → Users లో నిర్ధారించండి.',
      errorRoleMismatch:
        'పాత్ర సరిపోలలేదు: ఈ ఖాతా {actualRole} పాత్రకు చెందినది, {selectedRole} పాత్రకు కాదు. దయచేసి వెనక్కి వెళ్లి సరైన వినియోగదారు రకాన్ని ఎంచుకోండి.',
      errorProfileNotFound:
        'ఈ వినియోగదారుకు public.profiles లో ప్రొఫైల్ రికార్డు కనుగొనబడలేదు. దయచేసి పంచాయతీ నిర్వాహకుడిని సంప్రదించండి.',
      errorPermissionDenied:
        'public.profiles పై డేటాబేస్ అనుమతి నిరాకరించబడింది. Supabase SQL Editor లో authenticated పాత్రకు GRANT అనుమతులను రన్ చేయండి.',
      errorAccountInactive:
        'ఈ ఖాతా ప్రస్తుతం క్రియారహితంగా ఉంది. దయచేసి పంచాయతీ నిర్వాహకుడిని సంప్రదించండి.',
      errorNetwork:
        'నెట్‌వర్క్ లోపం. ప్రస్తుతం Supabase సేవను సంప్రదించడం సాధ్యం కాలేదు. మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేయండి.',
      errorAuthDisabled:
        'Supabase లాగిన్ సేవ ఇంకా కాన్ఫిగర్ చేయబడలేదు.',
      configMissingTitle: 'Supabase కాన్ఫిగరేషన్ లేదు',
      configMissingBody:
        'అసలు లాగిన్ ప్రారంభించడానికి VITE_SUPABASE_URL మరియు VITE_SUPABASE_ANON_KEY లను సెటప్ చేయండి. అప్పటి వరకు లాగిన్ నిలిపివేయబడింది.',
      errorUnknown: 'ప్రస్తుతం లాగిన్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.',
      backToSelection: 'వినియోగదారు ఎంపికకు తిరిగి వెళ్లండి',
      signingInAs: 'ఎంచుకున్న పాత్ర',
      demoSectionTitle: 'డెమో ఖాతాలు',
      demoSectionSubtitle: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే — ఇది అసలు లాగిన్ వ్యవస్థ కాదు.',
      demoPasswordLabel: 'ఉమ్మడి డెమో పాస్‌వర్డ్',
      useAccount: 'నింపు',
      authModeNotice:
        'తాత్కాలిక డెమో సెషన్ సక్రియంగా ఉంది. ప్రొడక్షన్‌లో Supabase Auth దీనిని భర్తీ చేస్తుంది.',
      connectionLabel: 'డేటాబేస్',
      connectionStatus: {
        checking: 'కనెక్షన్ తనిఖీ చేస్తోంది...',
        connected: 'కనెక్ట్ చేయబడింది',
        connection_failed: 'కనెక్షన్ విఫలమైంది',
        configuration_missing: 'కాన్ఫిగరేషన్ లేదు',
      },
      selectionHeading: 'జలసఖికి స్వాగతం',
      selectionSubtitle: 'మీరు ప్లాట్‌ఫారమ్‌ను ఎలా ఉపయోగించాలనుకుంటున్నారో ఎంచుకోండి.',
      selectionCards: {
        ADMINISTRATOR: {
          title: 'పంచాయతీ నిర్వాహకుడు',
          description: 'గ్రామ నీటి ఫిర్యాదులు మరియు సేవలను నిర్వహించండి.',
          cta: 'నిర్వాహకుడిగా కొనసాగండి',
        },
        FIELD_WORKER: {
          title: 'క్షేత్ర కార్మికుడు',
          description: 'కేటాయించిన ఫిర్యాదులను చూసి మరమ్మతు పురోగతిని నవీకరించండి.',
          cta: 'క్షేత్ర కార్మికుడిగా కొనసాగండి',
        },
        VILLAGE_VOLUNTEER: {
          title: 'గ్రామ వాలంటీర్',
          description: 'గ్రామస్థుల నీటి ఫిర్యాదులను నమోదు చేసి ట్రాక్ చేయడంలో సహాయపడండి.',
          cta: 'వాలంటీర్‌గా కొనసాగండి',
        },
        CITIZEN: {
          title: 'పౌరుడు',
          description: 'నీటి సమస్యలను నివేదించి ఫిర్యాదు పురోగతిని ట్రాక్ చేయండి.',
          cta: 'పౌరుడిగా కొనసాగండి',
        },
      },
    },
    roles: {
      ADMINISTRATOR: {
        label: 'నిర్వాహకుడు',
        shortLabel: 'పంచాయతీ అధికారి',
        description: 'ప్రతూరు గ్రామ పంచాయతీ నిర్వహణ విభాగాలన్నింటికీ పూర్తి అనుమతి.',
        dashboardTitle: 'నిర్వాహక డ్యాష్‌బోర్డ్',
      },
      FIELD_WORKER: {
        label: 'క్షేత్ర కార్మికుడు',
        shortLabel: 'నిర్వహణ సిబ్బంది',
        description: 'కేటాయించిన ఫిర్యాదులు, తనిఖీ, మరమ్మతు పురోగతి మరియు పని చరిత్రకు మాత్రమే అనుమతి.',
        dashboardTitle: 'క్షేత్ర కార్మికుడి డ్యాష్‌బోర్డ్',
      },
      VILLAGE_VOLUNTEER: {
        label: 'గ్రామ వాలంటీర్',
        shortLabel: 'వార్డు వాలంటీర్',
        description: 'సహాయక ఫిర్యాదు నమోదు, సమర్పించిన ఫిర్యాదులు మరియు అవగాహన కార్యక్రమాలకు అనుమతి.',
        dashboardTitle: 'గ్రామ వాలంటీర్ డ్యాష్‌బోర్డ్',
      },
      CITIZEN: {
        label: 'పౌరుడు',
        shortLabel: 'గ్రామ నివాసి',
        description: 'వ్యక్తిగత ఫిర్యాదులు, ఫిర్యాదు స్థితి, నీటి సరఫరా షెడ్యూల్ మరియు పరిశుభ్రత సమాచారం.',
        dashboardTitle: 'పౌరుల డ్యాష్‌బోర్డ్',
      },
    },
    roleModules: {
      worker: {
        overview: 'డ్యాష్‌బోర్డ్',
        complaints: 'కేటాయించిన ఫిర్యాదులు',
        verification: 'తనిఖీ & పురోగతి',
        'water-schedule': 'పని చరిత్ర',
      },
      volunteer: {
        overview: 'డ్యాష్‌బోర్డ్',
        complaints: 'సహాయక నమోదు',
        volunteers: 'అవగాహన కార్యక్రమాలు',
        'water-schedule': 'సమర్పించిన ఫిర్యాదులు',
      },
      citizen: {
        overview: 'డ్యాష్‌బోర్డ్',
        complaints: 'నా ఫిర్యాదులు',
        'water-schedule': 'నీటి షెడ్యూల్',
        notifications: 'పరిశుభ్రత సమాచారం',
      },
    },
    roleDashboard: {
      routeLabel: 'ప్రస్తుత మార్గం',
      permissionsTitle: 'అనుమతించబడిన పరిధి',
      testRestrictedTitle: 'పాత్ర అనుమతి నియంత్రణ పరీక్ష',
      testRestrictedBody:
        'అనుమతి లేని నావిగేషన్ నిరోధించబడి తిరిగి మళ్లించబడుతుందో నిర్ధారించడానికి వేరే పాత్ర మార్గాన్ని ఎంచుకోండి.',
      placeholderBannerTitle: 'పాత్ర డ్యాష్‌బోర్డ్ ప్రాథమిక రూపం సిద్ధంగా ఉంది',
      placeholderBannerBody:
        'పూర్తి స్థాయి వర్క్‌ఫ్లోలు మరియు డేటాబేస్ రికార్డులు తదుపరి దశలలో నిర్మించబడతాయి.',
    },
    accessDenied: {
      title: 'అనుమతి నిరాకరించబడింది',
      subtitle:
        'ఈ పరిమిత పేజీని తెరవడానికి మీ ప్రస్తుత ఖాతా పాత్రకు అనుమతి లేదు.',
      currentRoleLabel: 'ప్రస్తుత పాత్ర',
      requiredRoleLabel: 'అవసరమైన పాత్ర',
      attemptedRouteLabel: 'నిరోధించిన మార్గం',
      redirectNotice: '{seconds} సెకన్లలో మీ డ్యాష్‌బోర్డ్‌కు మళ్లించబడుతోంది...',
      goToPermitted: 'అనుమతించిన డ్యాష్‌బోర్డ్‌కు వెళ్లండి',
    },
    logoutDialog: {
      title: 'లాగ్ అవుట్ నిర్ధారించండి',
      body: 'మీరు ప్రస్తుత జలసఖి సెషన్‌ను ముగించి లాగిన్ పేజీకి తిరిగి వెళ్లాలనుకుంటున్నారా?',
      cancel: 'రద్దు చేయండి',
      confirm: 'లాగ్ అవుట్',
    },
    adminDashboard: {
      welcomeGreeting: 'తిరిగి స్వాగతం,',
      refresh: 'రిఫ్రెష్',
      refreshing: 'రిఫ్రెష్ అవుతోంది...',
      notificationsButton: 'ప్రకటనలు',
      unreadLabel: 'చదవనివి',
      allVillages: 'అన్ని నమోదిత గ్రామాలు',
      mandalDistrictFormat: '{mandal} మండలం · {district} జిల్లా',
      summarySubtitleLive: 'డేటాబేస్ నుండి ప్రత్యక్ష ఫిర్యాదుల సంఖ్యలు',
      lastUpdatedFormat: '{time}కి నవీకరించబడింది',
      errorTitle: 'డ్యాష్‌బోర్డ్ డేటాను లోడ్ చేయడం సాధ్యం కాలేదు',
      retry: 'మళ్లీ ప్రయత్నించండి',
      loadingLabel: 'ప్రత్యక్ష రికార్డులు లోడ్ అవుతున్నాయి...',
      recentComplaints: {
        title: 'ఫిర్యాదుల అవలోకనం',
        subtitle: 'ఇటీవల నమోదైన ఫిర్యాదులు',
        emptyMessage: 'No complaints have been registered yet.',
        viewAll: 'అన్నీ చూడండి',
        viewDetails: 'వివరాలు చూడండి',
        columns: {
          number: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          village: 'గ్రామం',
          submittedAt: 'సమర్పించిన తేదీ',
          reportingMethod: 'విధానం',
          status: 'స్థితి',
          priority: 'ప్రాధాన్యత',
          action: 'చర్య',
        },
      },
      verificationQueue: {
        title: 'ధృవీకరణ క్యూ',
        subtitle: 'ధృవీకరణ విభాగంలో అధికారిక సమీక్ష కోసం వేచి ఉన్న ఫిర్యాదులు',
        emptyTitle: 'ధృవీకరణ క్యూ ఖాళీగా ఉంది',
        emptyBody: 'ప్రస్తుతం ధృవీకరణ కోసం వేచి ఉన్న ఫిర్యాదులు ఏవీ లేవు.',
        openComplaint: 'ఫిర్యాదును తెరవండి',
        openModule: 'ధృవీకరణ తెరవండి',
        columns: {
          id: 'ఫిర్యాదు ID',
          category: 'వర్గం',
          submittedAt: 'సమర్పించిన తేదీ',
          reportingMethod: 'విధానం',
          status: 'ధృవీకరణ స్థితి',
          action: 'చర్య',
        },
      },
      workerOverview: {
        title: 'కార్మికుల అవలోకనం',
        subtitle: 'నమోదిత క్షేత్ర సిబ్బంది మరియు ప్రస్తుత పని కేటాయింపు',
        totalRegistered: 'మొత్తం నమోదిత క్షేత్ర కార్మికులు',
        activeWorkers: 'క్రియాశీల కార్మికులు',
        withAssignedTasks: 'పనులు కేటాయించిన కార్మికులు',
        withPendingTasks: 'పెండింగ్ పనులు ఉన్న కార్మికులు',
        emptyHint: 'ఈ గ్రామానికి ఇంకా క్షేత్ర కార్మికుల ఖాతాలు నమోదు కాలేదు.',
        manageWorkers: 'కార్మికులను నిర్వహించండి',
      },
      waterSupply: {
        title: 'నీటి సరఫరా అవలోకనం',
        subtitle: 'మీ పంచాయతీ కోసం ప్రచురించబడిన నీటి సరఫరా షెడ్యూల్‌లు',
        emptyTitle: 'సరఫరా షెడ్యూల్‌లు లేవు',
        emptyBody: 'నీటి షెడ్యూల్ విభాగంలో గ్రామ పంపింగ్ మరియు సరఫరా సమయాలను జోడించండి.',
        statusScheduled: 'షెడ్యూల్ చేయబడింది',
        manageSchedule: 'షెడ్యూల్ నిర్వహించండి',
        columns: {
          village: 'గ్రామం',
          area: 'సరఫరా ప్రాంతం',
          day: 'రోజు',
          time: 'సమయం',
          status: 'స్థితి',
        },
      },
      trends: {
        title: 'ఫిర్యాదుల ధోరణి',
        subtitle: 'తేదీ వారీగా అందిన, పరిష్కరించిన మరియు పెండింగ్ ఫిర్యాదులు',
        emptyTitle: 'ధోరణి డేటా ఇంకా అందుబాటులో లేదు',
        emptyBody: 'డేటాబేస్‌లో ఫిర్యాదులు నమోదైన తర్వాత సమర్పణ ధోరణి ఇక్కడ కనిపిస్తుంది.',
        received: 'అందినవి',
        resolved: 'పరిష్కరించినవి',
        pending: 'పెండింగ్',
        dateLabel: 'సమర్పణ తేదీ',
      },
      quickActions: {
        title: 'త్వరిత చర్యలు',
        subtitle: 'నిర్వహణ విభాగాలకు నేరుగా వెళ్లండి',
        viewAllComplaints: 'అన్ని ఫిర్యాదులు చూడండి',
        verifyComplaints: 'ఫిర్యాదులు ధృవీకరించండి',
        manageWorkers: 'కార్మికులను నిర్వహించండి',
        manageVolunteers: 'వాలంటీర్లను నిర్వహించండి',
        manageWaterSupply: 'నీటి సరఫరా నిర్వహించండి',
        viewReports: 'నివేదికలు చూడండి',
      },
      detailModal: {
        title: 'ఫిర్యాదు వివరాలు',
        close: 'మూసివేయి',
        category: 'వర్గం',
        village: 'గ్రామం',
        status: 'ప్రస్తుత స్థితి',
        priority: 'ప్రాధాన్యత',
        reportingMethod: 'నివేదన విధానం',
        landmark: 'గుర్తు (ల్యాండ్‌మార్క్)',
        coordinates: 'అక్షాంశం / రేఖాంశం',
        submittedAt: 'సమర్పించిన సమయం',
        updatedAt: 'చివరి నవీకరణ',
        description: 'వివరణ',
        notProvided: 'ఇవ్వబడలేదు',
        openVerification: 'ధృవీకరణలో తెరవండి',
        openComplaints: 'ఫిర్యాదుల విభాగం తెరవండి',
      },
      priorityLabels: {
        LOW: 'తక్కువ',
        MEDIUM: 'మధ్యస్థం',
        HIGH: 'ఎక్కువ',
        CRITICAL: 'అత్యవసరం',
      },
      reportingMethodLabels: {
        WEB: 'వెబ్',
        MOBILE: 'మొబైల్',
        VOLUNTEER_ASSISTED: 'వాలంటీర్',
        IVR: 'IVR',
        OFFICE_DESK: 'కార్యాలయం',
      },
    },
    complaintsModule: {
      pageTitle: 'ఫిర్యాదుల నిర్వహణ',
      pageSubtitle: 'గ్రామ నీటి ఫిర్యాదులను సమీక్షించండి, ధృవీకరించండి మరియు సిబ్బందికి కేటాయించండి',
      refresh: 'రిఫ్రెష్',
      refreshing: 'రిఫ్రెష్ అవుతోంది...',
      clearFilters: 'ఫిల్టర్లను క్లియర్ చేయండి',
      allVillagesOption: 'అన్ని గ్రామాలు',
      allOption: 'అన్నీ',
      defaultVillageBadge: 'ప్రారంభ పరిధి: మీ గ్రామం',
      errorTitle: 'ఫిర్యాదు రికార్డులను లోడ్ చేయడం సాధ్యం కాలేదు',
      retry: 'మళ్లీ ప్రయత్నించండి',
      loadingLabel: 'డేటాబేస్ నుండి ఫిర్యాదులు లోడ్ అవుతున్నాయి...',
      stats: {
        total: 'మొత్తం ఫిర్యాదులు',
        newComplaints: 'కొత్త ఫిర్యాదులు',
        awaitingVerification: 'ధృవీకరణ వేచి ఉన్నవి',
        verified: 'ధృవీకరించబడినవి',
        inProgress: 'పురోగతిలో ఉన్నవి',
        resolved: 'పరిష్కరించబడినవి',
      },
      filters: {
        searchPlaceholder: 'ఫిర్యాదు సంఖ్య లేదా పౌరుడి పేరు ద్వారా వెతకండి...',
        categoryLabel: 'వర్గం',
        statusLabel: 'స్థితి',
        priorityLabel: 'ప్రాధాన్యత',
        methodLabel: 'నివేదన విధానం',
        dateLabel: 'సమర్పించిన తేదీ',
        villageLabel: 'గ్రామం',
        showingCount: 'మొత్తం {total}లో {count} ఫిర్యాదులు చూపుతోంది',
      },
      table: {
        title: 'ఫిర్యాదుల రిజిస్టర్',
        emptyMessage: 'No complaints have been registered yet.',
        filteredEmptyTitle: 'సరిపోయే ఫిర్యాదులు కనుగొనబడలేదు',
        filteredEmptyBody: 'మీ శోధన లేదా ఫిల్టర్లను మార్చి మళ్లీ ప్రయత్నించండి.',
        anonymousCitizen: 'జతచేయబడలేదు',
        columns: {
          number: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          citizen: 'పౌరుడి పేరు',
          village: 'గ్రామం',
          method: 'విధానం',
          submittedDate: 'సమర్పించిన తేదీ',
          priority: 'ప్రాధాన్యత',
          status: 'ప్రస్తుత స్థితి',
          action: 'చర్య',
        },
        actions: {
          viewDetails: 'వివరాలు చూడండి',
          verify: 'ధృవీకరించండి',
          assignWorker: 'కార్మికుడిని కేటాయించండి',
        },
        assignedBadge: 'కేటాయించబడింది',
        pageInfo: 'పేజీ {page} / {totalPages}',
        previous: 'మునుపటి',
        next: 'తరువాత',
      },
      details: {
        backToRegister: 'ఫిర్యాదుల రిజిస్టర్‌కు తిరిగి వెళ్లండి',
        infoTitle: 'ఫిర్యాదు వివరాలు',
        citizenTitle: 'పౌరుడి వివరాలు',
        locationTitle: 'స్థానం & మ్యాప్ ప్రివ్యూ',
        evidenceTitle: 'ఆధారాలు & ఫైళ్లు',
        timelineTitle: 'ఫిర్యాదు కాలక్రమం',
        verificationTitle: 'ధృవీకరణ ప్రక్రియ',
        priorityTitle: 'ప్రాధాన్యత నిర్వహణ',
        workerTitle: 'క్షేత్ర కార్మికుడి కేటాయింపు',
        fields: {
          complaintNumber: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          description: 'వివరణ',
          submittedAt: 'సమర్పించిన తేదీ',
          updatedAt: 'చివరి నవీకరణ',
          reportingMethod: 'నివేదన విధానం',
          currentStatus: 'ప్రస్తుత స్థితి',
          priority: 'ప్రాధాన్యత',
          citizenName: 'పౌరుడి పేరు',
          mobileNumber: 'మొబైల్ నంబర్',
          email: 'ఇమెయిల్',
          village: 'గ్రామం',
          landmark: 'గుర్తు (ల్యాండ్‌మార్క్)',
          coordinates: 'GPS కోఆర్డినేట్లు',
          linkedDuplicate: 'అసలు ఫిర్యాదు సంఖ్య',
        },
        notProvided: 'ఇవ్వబడలేదు',
        noGpsTitle: 'GPS వివరాలు అందుబాటులో లేవు',
        noGpsBody: 'GPS కోఆర్డినేట్లు అందించబడలేదు. GPS లేకున్నా ఫిర్యాదు చెల్లుబాటు అవుతుంది.',
        openInOsm: 'OpenStreetMapలో తెరవండి',
        noEvidenceTitle: 'ఆధారాలు జతచేయబడలేదు',
        noEvidenceBody: 'ఈ ఫిర్యాదుకు ఫోటోలు, ఆడియో, వీడియో లేదా పత్రాలు అందుబాటులో లేవు.',
        unsafeMediaNote: 'ఈ మీడియా లింక్‌ను సురక్షితంగా చూపలేకపోయాము.',
        openDocument: 'అసలు ఫైల్ తెరవండి',
        noHistory: 'స్థితి మార్పుల చరిత్ర ఇంకా అందుబాటులో లేదు.',
        systemActor: 'వ్యవస్థ',
        priorityHint: 'తుది ప్రాధాన్యత నిర్ణయం అధికారులే తీసుకుంటారు.',
        savePriority: 'ప్రాధాన్యత నవీకరించండి',
        savingPriority: 'నవీకరిస్తోంది...',
        verificationHint: 'అధికారిక పంచాయతీ నిర్వాహకులు మాత్రమే ఫిర్యాదులను ధృవీకరించగలరు లేదా తిరస్కరించగలరు.',
        verifyAction: 'ఫిర్యాదు ధృవీకరించండి',
        clarificationAction: 'వివరణ కోరండి',
        duplicateAction: 'నకిలీగా గుర్తించండి',
        rejectAction: 'తిరస్కరించండి',
        remarksLabel: 'అధికారిక వ్యాఖ్యలు',
        remarksPlaceholder: 'ధృవీకరణ గమనికలు లేదా కారణాన్ని నమోదు చేయండి...',
        remarksRequiredHint: 'వివరణ కోరేటప్పుడు లేదా తిరస్కరించేటప్పుడు వ్యాఖ్యలు తప్పనిసరి.',
        duplicateSelectLabel: 'అసలు ఫిర్యాదు రికార్డు',
        duplicateSelectPlaceholder: 'అసలు ఫిర్యాదును ఎంచుకోండి...',
        noDuplicateCandidates: 'జతచేయడానికి ఇతర ఫిర్యాదులు అందుబాటులో లేవు.',
        duplicatePreservedNote: 'నకిలీ ఫిర్యాదు రికార్డులు తొలగించబడవు, ట్రాకింగ్ కోసం భద్రపరచబడతాయి.',
        alreadyVerifiedNote: 'ఈ ఫిర్యాదు ప్రాథమిక ధృవీకరణ దశను దాటింది.',
        workerSectionHint: 'ధృవీకరణ తర్వాత మాత్రమే క్రియాశీల క్షేత్ర కార్మికుడిని కేటాయించండి.',
        requiresVerificationNote: 'కార్మికుడిని కేటాయించే ముందు ఫిర్యాదును ధృవీకరించండి.',
        currentAssignmentLabel: 'ప్రస్తుత కేటాయింపు',
        assignedByLabel: 'కేటాయించిన వారు',
        assignedAtLabel: 'కేటాయించిన తేదీ',
        assignWorkerButton: 'కార్మికుడిని కేటాయించండి',
        noEligibleWorkers: 'డేటాబేస్‌లో క్రియాశీల క్షేత్ర కార్మికులు ఇంకా నమోదు కాలేదు.',
        selectWorkerLabel: 'క్షేత్ర కార్మికుడిని ఎంచుకోండి',
        selectWorkerPlaceholder: 'క్రియాశీల క్షేత్ర కార్మికుడిని ఎంచుకోండి...',
        assignmentNotesLabel: 'కేటాయింపు గమనిక (ఐచ్ఛికం)',
        assignmentNotesPlaceholder: 'తనిఖీ సూచనలు లేదా గుర్తు వివరాలను నమోదు చేయండి...',
        confirmAssignmentTitle: 'కార్మికుడి కేటాయింపును నిర్ధారించండి',
        confirmAssignmentBody: '{number} ఫిర్యాదుకు {worker}ను కేటాయించాలా? స్థితి ధృవీకరించబడింది నుండి కేటాయించబడిందిగా మారుతుంది.',
        confirmVerifyTitle: 'ధృవీకరణను నిర్ధారించండి',
        confirmVerifyBody: '{number} ఫిర్యాదును ధృవీకరించబడిందిగా గుర్తించాలా?',
        confirmClarificationTitle: 'వివరణ అభ్యర్థనను నిర్ధారించండి',
        confirmClarificationBody: '{number} ఫిర్యాదును వివరణ అవసరం స్థితికి మార్చాలా?',
        confirmDuplicateTitle: 'నకిలీగా గుర్తించాలా',
        confirmDuplicateBody: '{number} ఫిర్యాదును {target}కు నకిలీగా జతచేయాలా? ఈ రికార్డు భద్రపరచబడుతుంది.',
        confirmRejectTitle: 'తిరస్కరణను నిర్ధారించండి',
        confirmRejectBody: '{number} ఫిర్యాదును తిరస్కరించి వ్యాఖ్యలను నమోదు చేయాలా?',
        cancel: 'రద్దు చేయండి',
        confirm: 'నిర్ధారించండి',
        submitting: 'సేవ్ అవుతోంది...',
      },
      toasts: {
        priorityUpdated: 'ఫిర్యాదు ప్రాధాన్యత నవీకరించబడింది.',
        verified: 'ఫిర్యాదు విజయవంతంగా ధృవీకరించబడింది.',
        clarificationRequested: 'వివరణ అభ్యర్థన కాలక్రమంలో నమోదు చేయబడింది.',
        markedDuplicate: 'ఫిర్యాదు నకిలీగా గుర్తించబడి జతచేయబడింది.',
        rejected: 'ఫిర్యాదు తిరస్కరించబడి కాలక్రమంలో నమోదు చేయబడింది.',
        workerAssigned: 'క్షేత్ర కార్మికుడు విజయవంతంగా కేటాయించబడ్డారు.',
      },
      accessNotice: 'ధృవీకరణ లేదా కార్మికుల కేటాయింపు చర్యలకు నిర్వాహక అనుమతులు అవసరం.',
    },
    verificationModule: {
      pageTitle: 'ఫిర్యాదు ధృవీకరణ కార్యాలయం',
      pageSubtitle: 'వచ్చిన ఫిర్యాదులను పరిశీలించి, ఆధారాలను సమీక్షించి అధికారిక నిర్ణయం నమోదు చేయండి',
      refresh: 'రిఫ్రెష్',
      refreshing: 'రిఫ్రెష్ అవుతోంది...',
      clearFilters: 'ఫిల్టర్లను క్లియర్ చేయండి',
      allOption: 'అన్నీ',
      errorTitle: 'ధృవీకరణ క్యూను లోడ్ చేయడం సాధ్యం కాలేదు',
      retry: 'మళ్లీ ప్రయత్నించండి',
      stats: {
        awaitingVerification: 'ధృవీకరణ వేచి ఉన్నవి',
        verifiedToday: 'ఈరోజు ధృవీకరించినవి',
        clarificationRequired: 'వివరణ అవసరం',
        rejected: 'తిరస్కరించబడినవి',
        duplicateComplaints: 'నకిలీ ఫిర్యాదులు',
      },
      filters: {
        categoryLabel: 'వర్గం',
        dateLabel: 'సమర్పించిన తేదీ',
        priorityLabel: 'ప్రాధాన్యత',
        methodLabel: 'నివేదన విధానం',
        statusLabel: 'స్థితి',
        awaitingPreset: 'ధృవీకరణ క్యూ',
        allStatuses: 'అన్ని స్థితులు',
        showingCount: '{count} ఫిర్యాదులు చూపుతోంది',
      },
      queue: {
        title: 'ధృవీకరణ క్యూ',
        emptyAwaitingMessage: 'All caught up! There are currently no complaints awaiting verification.',
        filteredEmptyTitle: 'మీ ఫిల్టర్లకు సరిపోయే ఫిర్యాదులు లేవు',
        filteredEmptyBody: 'ఇతర ఫిర్యాదులను చూడటానికి ఫిల్టర్లను మార్చండి లేదా క్లియర్ చేయండి.',
        notLinkedCitizen: 'జతచేయబడలేదు',
        reviewButton: 'సమీక్షించండి',
        columns: {
          number: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          citizen: 'పౌరుడి పేరు',
          village: 'గ్రామం',
          submittedDate: 'సమర్పించిన తేదీ',
          method: 'నివేదన విధానం',
          priority: 'ప్రాధాన్యత',
          status: 'ధృవీకరణ స్థితి',
          action: 'చర్య',
        },
      },
      review: {
        backToQueue: 'ధృవీకరణ క్యూకు తిరిగి వెళ్లండి',
        residentTitle: 'నివాసి వివరాలు',
        problemTitle: 'సమస్య వివరాలు',
        evidenceTitle: 'ఆధారాల సమీక్ష',
        locationTitle: 'స్థాన ధృవీకరణ',
        previousTitle: 'మునుపటి ఫిర్యాదులు (అదే గ్రామం)',
        previousSubtitle: 'నిర్ణయం తీసుకునే ముందు సారూప్య ఫిర్యాదులను సరిపోల్చండి',
        decisionTitle: 'అధికారిక నిర్ణయ ప్యానెల్',
        decisionSubtitle: 'ప్రతి నిర్ణయం మీ నిర్వాహక ID మరియు సమయంతో నమోదు చేయబడుతుంది.',
        historyTitle: 'ధృవీకరణ చరిత్ర',
        fields: {
          residentName: 'నివాసి పేరు',
          mobileNumber: 'మొబైల్ నంబర్',
          village: 'గ్రామం',
          registrationMethod: 'నమోదు విధానం',
          category: 'ఫిర్యాదు వర్గం',
          description: 'వివరణ',
          dateSubmitted: 'సమర్పించిన తేదీ',
          currentStatus: 'ప్రస్తుత స్థితి',
          linkedOriginal: 'జతచేసిన అసలు ఫిర్యాదు',
        },
        notProvided: 'ఇవ్వబడలేదు',
        editLocation: 'స్థానాన్ని సవరించండి',
        cancelEdit: 'రద్దు చేయండి',
        saveLocation: 'స్థానాన్ని సేవ్ చేయండి',
        savingLocation: 'సేవ్ అవుతోంది...',
        latitudeLabel: 'అక్షాంశం (-90 నుండి 90)',
        longitudeLabel: 'రేఖాంశం (-180 నుండి 180)',
        landmarkLabel: 'గుర్తు (ల్యాండ్‌మార్క్)',
        locationOptionalHint: 'GPS వివరాలు ఐచ్ఛికం. అందుబాటులో లేకపోతే ఖాళీగా ఉంచవచ్చు.',
        searchSimilarPlaceholder: 'సంఖ్య, వర్గం లేదా వివరణ ద్వారా వెతకండి...',
        sameCategoryBadge: 'అదే వర్గం',
        sharedKeywordsLabel: 'సరిపోలే పదాలు:',
        noSimilarFound: 'ఈ గ్రామానికి సరిపోయే మునుపటి ఫిర్యాదులు ఏవీ లేవు.',
        neverAutoRejectNote: 'సారూప్యత సమీక్ష కోసం మాత్రమే. ఫిర్యాదులు స్వయంచాలకంగా తిరస్కరించబడవు.',
        selectAsOriginal: 'అసలు రికార్డుగా ఎంచుకోండి',
        selectedOriginalBadge: 'ఎంచుకున్న అసలు రికార్డు',
        remarksLabel: 'ధృవీకరణ వ్యాఖ్యలు / కారణం',
        remarksPlaceholder: 'ధృవీకరణ గమనికలు, వివరణ సందేశం లేదా తిరస్కరణ కారణం నమోదు చేయండి...',
        remarksClarificationHint: 'వివరణ కోరే ముందు సందేశం తప్పనిసరి.',
        remarksRejectionHint: 'తిరస్కరించే ముందు కారణం తప్పనిసరి.',
        remarksErrorClarification: 'దయచేసి పౌరుడికి వివరణ సందేశం నమోదు చేయండి.',
        remarksErrorRejection: 'దయచేసి తిరస్కరణకు కారణం నమోదు చేయండి.',
        duplicateSelectLabel: 'అసలు ఫిర్యాదు (నకిలీకి తప్పనిసరి)',
        duplicateSelectPlaceholder: 'అసలు ఫిర్యాదు రికార్డును ఎంచుకోండి...',
        duplicateError: 'నకిలీగా గుర్తించే ముందు అసలు ఫిర్యాదును ఎంచుకోండి.',
        duplicatePreservedNote: 'అసలు మరియు నకిలీ రెండు రికార్డులూ డేటాబేస్‌లో భద్రపరచబడతాయి.',
        noDuplicateCandidates: 'అసలు రికార్డుగా ఎంచుకోవడానికి ఇతర ఫిర్యాదులు లేవు.',
        verifyAction: 'ధృవీకరించండి',
        clarificationAction: 'వివరణ కోరండి',
        duplicateAction: 'నకిలీగా గుర్తించండి',
        rejectAction: 'తిరస్కరించండి',
        alreadyDecidedNote: 'ఈ ఫిర్యాదు ప్రాథమిక ధృవీకరణ దశను దాటింది.',
        openComplaintsLink: 'ఫిర్యాదుల నిర్వహణలో తెరవండి',
        noHistory: 'ధృవీకరణ చరిత్ర రికార్డులు ఇంకా లేవు.',
        systemActor: 'వ్యవస్థ',
        historyColumns: {
          previousStatus: 'మునుపటి స్థితి',
          newStatus: 'కొత్త స్థితి',
          administrator: 'నిర్వాహకుడు',
          timestamp: 'సమయం',
          remarks: 'వ్యాఖ్యలు',
        },
        confirmVerifyTitle: 'ధృవీకరణ నిర్ధారించండి',
        confirmVerifyBody: '{number} ఫిర్యాదును ధృవీకరించబడిందిగా మార్చాలా?',
        confirmClarificationTitle: 'వివరణ అభ్యర్థన నిర్ధారించండి',
        confirmClarificationBody: '{number} ఫిర్యాదును వివరణ అవసరం స్థితికి మార్చాలా?',
        confirmDuplicateTitle: 'నకిలీ జతచేయడం నిర్ధారించండి',
        confirmDuplicateBody: '{number} ఫిర్యాదును {target}కు నకిలీగా జతచేయాలా?',
        confirmRejectTitle: 'తుది నిర్ధారణ — తిరస్కరించండి',
        confirmRejectBody: '{number} ఫిర్యాదును తిరస్కరించాలా? పూర్తి ఆడిట్ రికార్డు భద్రపరచబడుతుంది.',
        confirm: 'నిర్ధారించండి',
        cancel: 'రద్దు చేయండి',
        submitting: 'నమోదు అవుతోంది...',
        accessDeniedNote: 'అధికారిక పంచాయతీ నిర్వాహకులు మాత్రమే ధృవీకరణ నిర్ణయాలు తీసుకోగలరు.',
      },
      toasts: {
        verified: 'ఫిర్యాదు ధృవీకరించబడింది మరియు కార్మికుడి కేటాయింపుకు సిద్ధంగా ఉంది.',
        clarificationSent: 'వివరణ కోరబడింది మరియు పౌరుడికి తెలియజేయబడింది.',
        clarificationNoNotif: 'వివరణ కోరబడింది. ప్రస్తుతం ప్రకటన పంపలేకపోయాము.',
        duplicateLinked: 'ఫిర్యాదు నకిలీగా జతచేయబడింది. రెండు రికార్డులూ భద్రపరచబడ్డాయి.',
        rejected: 'ఫిర్యాదు తిరస్కరించబడింది మరియు ఆడిట్ రికార్డు భద్రపరచబడింది.',
        locationUpdated: 'స్థాన వివరాలు నవీకరించబడ్డాయి.',
      },
    },
    workersModule: {
      tabs: {
        workers: 'క్షేత్ర కార్మికులు',
        assignments: 'ఫిర్యాదు కేటాయింపులు',
      },
      refresh: 'రిఫ్రెష్',
      refreshing: 'రిఫ్రెష్ అవుతోంది...',
      clearFilters: 'ఫిల్టర్లను క్లియర్ చేయండి',
      allOption: 'అన్నీ',
      errorTitle: 'కార్మికులు మరియు కేటాయింపు రికార్డులను లోడ్ చేయడం సాధ్యం కాలేదు',
      retry: 'మళ్లీ ప్రయత్నించండి',
      workersTitle: 'క్షేత్ర కార్మికుల నిర్వహణ',
      workersSubtitle: 'క్షేత్ర సిబ్బందిని నమోదు చేసి, పనిభారం మరియు ఖాతా స్థితిని పర్యవేక్షించండి',
      assignmentsTitle: 'ఫిర్యాదు కేటాయింపు & ట్రాకింగ్',
      assignmentsSubtitle: 'ధృవీకరించిన ఫిర్యాదులను కేటాయించి, చరిత్రను భద్రపరుస్తూ పునఃకేటాయించండి',
      registerWorkerButton: 'క్షేత్ర కార్మికుడిని నమోదు చేయండి',
      workerStats: {
        total: 'మొత్తం క్షేత్ర కార్మికులు',
        active: 'క్రియాశీల కార్మికులు',
        inactive: 'క్రియారహిత కార్మికులు',
        withActive: 'క్రియాశీల పనులు ఉన్నవారు',
        withCompleted: 'పూర్తి సమర్పణలు ఉన్నవారు',
      },
      assignmentStats: {
        awaitingAssignment: 'కేటాయింపు వేచి ఉన్న ధృవీకరించినవి',
        activeAssignments: 'క్రియాశీల కేటాయింపులు',
        acceptedTasks: 'అంగీకరించిన పనులు',
        declinedTasks: 'తిరస్కరించిన పనులు',
        completionSubmissions: 'పూర్తి సమర్పణలు',
      },
      filters: {
        workerSearchPlaceholder: 'కార్మికుడి పేరు, ఇమెయిల్ లేదా మొబైల్ ద్వారా వెతకండి...',
        complaintSearchPlaceholder: 'ఫిర్యాదు సంఖ్య లేదా కార్మికుడి పేరు ద్వారా వెతకండి...',
        villageLabel: 'గ్రామం',
        accountStatusLabel: 'ఖాతా స్థితి',
        assignmentStatusLabel: 'కేటాయింపు స్థితి',
        assignmentDateLabel: 'కేటాయింపు తేదీ',
        hasActive: 'క్రియాశీల పనులు ఉన్నవారు',
        noActive: 'క్రియాశీల పనులు లేనివారు',
        withCompleted: 'పూర్తి సమర్పణలు ఉన్నవారు',
      },
      directory: {
        title: 'కార్మికుల జాబితా',
        emptyTitle: 'ఇంకా క్షేత్ర కార్మికులు నమోదు కాలేదు',
        emptyBody: 'ధృవీకరించిన ఫిర్యాదులను కేటాయించడానికి పై బటన్ ద్వారా కార్మికులను నమోదు చేయండి.',
        filteredEmptyTitle: 'ఫిల్టర్లకు సరిపోయే కార్మికులు లేరు',
        viewProfile: 'ప్రొఫైల్ చూడండి',
        assignTask: 'కేటాయించండి',
        activeTasksLabel: 'క్రియాశీలం',
        columns: {
          name: 'కార్మికుడి పేరు',
          mobile: 'మొబైల్ నంబర్',
          email: 'ఇమెయిల్',
          village: 'గ్రామం',
          accountStatus: 'ఖాతా స్థితి',
          workload: 'ప్రస్తుత పనిభారం',
          action: 'చర్య',
        },
      },
      profile: {
        backToDirectory: 'కార్మికుల జాబితాకు తిరిగి వెళ్లండి',
        personalInfoTitle: 'వ్యక్తిగత & సంప్రదింపు వివరాలు',
        workloadTitle: 'ప్రత్యక్ష పనిభారం వివరాలు',
        currentAssignmentsTitle: 'ప్రస్తుత కేటాయింపులు',
        completedAssignmentsTitle: 'పూర్తి సమర్పణలు',
        historyTitle: 'కేటాయింపు చరిత్ర',
        noCurrentAssignments: 'ఈ కార్మికుడికి ప్రస్తుతం క్రియాశీల పనులు లేవు.',
        noCompletedAssignments: 'ఇంకా పూర్తి సమర్పణలు నమోదు కాలేదు.',
        noHistory: 'కేటాయింపు చరిత్ర ఇంకా లేదు.',
        toggleActive: 'క్రియాశీలం చేయండి',
        toggleInactive: 'క్రియారహితం చేయండి',
        workloadMetrics: {
          active: 'క్రియాశీల కేటాయింపులు',
          pendingAcceptance: 'అంగీకారం వేచి ఉన్నవి',
          accepted: 'అంగీకరించిన పనులు',
          inspection: 'తనిఖీ జరుగుతున్నవి',
          repair: 'మరమ్మతు జరుగుతున్నవి',
          completionSubmitted: 'పూర్తి సమర్పించినవి',
        },
        fields: {
          fullName: 'పూర్తి పేరు',
          role: 'పాత్ర',
          mobile: 'మొబైల్ నంబర్',
          email: 'ఇమెయిల్ చిరునామా',
          village: 'కేటాయించిన గ్రామం',
          status: 'ఖాతా స్థితి',
          createdAt: 'నమోదు తేదీ',
        },
        notProvided: 'ఇవ్వబడలేదు',
      },
      registerModal: {
        title: 'క్షేత్ర కార్మికుడిని నమోదు చేయండి',
        subtitle: 'FIELD_WORKER పాత్రతో Supabase Auth ఖాతా మరియు public.profiles రికార్డును సృష్టిస్తుంది.',
        fullNameLabel: 'పూర్తి పేరు',
        mobileLabel: 'మొబైల్ నంబర్',
        emailLabel: 'ఇమెయిల్ చిరునామా',
        passwordLabel: 'ప్రారంభ పాస్‌వర్డ్',
        passwordHint: 'కనీసం 8 అక్షరాలు ఉండాలి.',
        villageLabel: 'కేటాయించిన గ్రామం',
        villagePlaceholder: 'గ్రామాన్ని ఎంచుకోండి...',
        statusLabel: 'ఖాతా స్థితి',
        roleFixedNote: 'పాత్ర FIELD_WORKERగా స్థిరంగా ఉంటుంది.',
        securityNote: 'మీ నిర్వాహక సెషన్ సురక్షితంగా ఉండేందుకు ప్రత్యేక సైన్-అప్ క్లయింట్ ఉపయోగించబడుతుంది.',
        submit: 'కార్మికుడిని నమోదు చేయండి',
        submitting: 'నమోదు అవుతోంది...',
        cancel: 'రద్దు చేయండి',
      },
      assignments: {
        awaitingQueueTitle: 'కేటాయింపు వేచి ఉన్న ధృవీకరించిన ఫిర్యాదులు',
        awaitingQueueEmpty: 'కేటాయింపు కోసం వేచి ఉన్న ధృవీకరించిన ఫిర్యాదులు ఏవీ లేవు.',
        trackingTitle: 'కేటాయింపు ట్రాకింగ్',
        trackingEmpty: 'ఇంకా కార్మికుల కేటాయింపు రికార్డులు లేవు.',
        assignButton: 'కార్మికుడిని కేటాయించండి',
        reassignButton: 'పునఃకేటాయించండి',
        columns: {
          complaintNo: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          village: 'గ్రామం',
          priority: 'ప్రాధాన్యత',
          workerName: 'కార్మికుడి పేరు',
          assignedDate: 'కేటాయింపు తేదీ',
          assignmentStatus: 'కేటాయింపు స్థితి',
          complaintStatus: 'ఫిర్యాదు స్థితి',
          lastUpdated: 'చివరి నవీకరణ',
          action: 'చర్య',
        },
      },
      assignModal: {
        assignTitle: 'క్షేత్ర కార్మికుడిని కేటాయించండి',
        reassignTitle: 'ఫిర్యాదును పునఃకేటాయించండి',
        selectWorkerTitle: 'అర్హత గల కార్మికుడిని ఎంచుకోండి (పనిభారాన్ని సరిపోల్చండి)',
        noEligibleWorkers: 'ఇంకా క్రియాశీల క్షేత్ర కార్మికులు నమోదు కాలేదు.',
        workloadSummary: '{active} క్రియాశీలం · {pending} పెండింగ్ · {accepted} అంగీకరించినవి',
        instructionsLabel: 'కేటాయింపు సూచనలు',
        instructionsPlaceholder: 'తనిఖీ సూచనలు లేదా గుర్తు వివరాలను నమోదు చేయండి...',
        reasonLabel: 'పునఃకేటాయింపు కారణం (తప్పనిసరి)',
        reasonPlaceholder: 'పునఃకేటాయింపు కారణాన్ని వివరించండి...',
        previousHistoryNote: 'మునుపటి కేటాయింపు రికార్డు చరిత్రలో భద్రపరచబడుతుంది.',
        confirmAssign: 'కేటాయింపు నిర్ధారించండి',
        confirmReassign: 'పునఃకేటాయింపు నిర్ధారించండి',
        submitting: 'సేవ్ అవుతోంది...',
        cancel: 'రద్దు చేయండి',
        verifiedOnlyNote: 'ధృవీకరించిన ఫిర్యాదులను మాత్రమే మొదట కేటాయించగలరు.',
      },
      toasts: {
        workerRegistered: 'క్షేత్ర కార్మికుడు విజయవంతంగా నమోదు చేయబడ్డారు.',
        workerRegisteredPendingEmail: 'కార్మికుడు నమోదు చేయబడ్డారు. ఇమెయిల్ నిర్ధారణ పూర్తయ్యే వరకు స్థితి PENDINGగా ఉంటుంది.',
        statusUpdated: 'కార్మికుడి ఖాతా స్థితి నవీకరించబడింది.',
        assigned: 'ఫిర్యాదు కేటాయించబడింది మరియు ప్రకటన పంపబడింది.',
        assignedNoNotif: 'ఫిర్యాదు కేటాయించబడింది. ప్రస్తుతం ప్రకటన పంపలేకపోయాము.',
        reassigned: 'ఫిర్యాదు పునఃకేటాయించబడింది మరియు పాత చరిత్ర భద్రపరచబడింది.',
        reassignedNoNotif: 'ఫిర్యాదు పునఃకేటాయించబడింది. ప్రస్తుతం ప్రకటన పంపలేకపోయాము.',
      },
      accessNotice: 'కార్మికులను నమోదు చేయడం మరియు కేటాయింపులు నిర్వహించడం నిర్వాహకులకు మాత్రమే అనుమతించబడుతుంది.',
    },
    nav: {
      overview: {
        label: 'అవలోకనం',
        description:
          'ప్రతూరు గ్రామ పంచాయతీ నీటి ఫిర్యాదులు మరియు రోజువారీ కార్యకలాపాల కేంద్ర సారాంశం.',
        plannedScope: [
          'వార్డుల వారీగా ప్రత్యక్ష ఫిర్యాదుల సంఖ్య',
          'ధృవీకరణ పెండింగ్ మరియు మరమ్మతు స్థితి',
          'ప్రధాన రిజిస్టర్లకు త్వరిత నావిగేషన్',
        ],
      },
      complaints: {
        label: 'ఫిర్యాదులు',
        description:
          'తాగునీరు, పైప్‌లైన్ లీకేజీలు, బోరుబావులు మరియు నీటి సరఫరా ఫిర్యాదుల రిజిస్టర్.',
        plannedScope: [
          'వార్డు వారీ ఫిర్యాదు నమోదు మరియు ట్రాకింగ్ సంఖ్యలు',
          'స్థితి, నీటి వనరు మరియు తేదీ ఆధారంగా ఫిల్టర్ చేయడం',
          'పౌరుల సంప్రదింపు వివరాలతో పూర్తి ఫిర్యాదు రికార్డులు',
        ],
      },
      verification: {
        label: 'ధృవీకరణ',
        description:
          'కొత్తగా అందిన నీటి ఫిర్యాదులను పంచాయతీ అధికారులు పరిశీలించే విభాగం.',
        plannedScope: [
          'వచ్చిన పౌరుల ఫిర్యాదుల ప్రాథమిక పరిశీలన',
          'ప్రాధాన్యత నిర్ధారణ మరియు నకిలీ తనిఖీలు',
          'క్షేత్ర సిబ్బందికి కేటాయించే ముందు ఆమోదం',
        ],
      },
      'map-view': {
        label: 'మ్యాప్ వ్యూ',
        description:
          'నీటి ఫిర్యాదులు, వసతులు మరియు నమోదు చేసిన వార్డు సరిహద్దుల ఇంటరాక్టివ్ భౌగోళిక వీక్షణ.',
        plannedScope: [
          'ప్రత్యక్ష నీటి ఫిర్యాదు మార్కర్లు మరియు సమూహాలు',
          'ఓవర్‌హెడ్ ట్యాంకులు, హ్యాండ్‌పంపులు, బోర్‌వెల్స్ మరియు పైప్‌లైన్లు',
          'రాష్ట్రం నుండి వార్డు వరకు వడపోత సౌకర్యం',
        ],
      },
      workers: {
        label: 'కార్మికులు',
        description:
          'లైన్‌మెన్‌లు, ప్లంబర్లు మరియు నిర్వహణ సిబ్బంది వివరాలు & పని కేటాయింపు.',
        plannedScope: [
          'సిబ్బంది సంప్రదింపు వివరాలు మరియు కేటాయించిన వార్డులు',
          'ప్రస్తుత మరమ్మతు పనుల పర్యవేక్షణ',
          'పూర్తయిన క్షేత్ర పనుల లాగ్‌లు',
        ],
      },
      volunteers: {
        label: 'వాలంటీర్లు',
        description:
          'పౌరుల సమన్వయం మరియు క్షేత్ర ధృవీకరణకు గ్రామ వాలంటీర్ల సహకారం.',
        plannedScope: [
          'వార్డు స్థాయి వాలంటీర్ల జాబితా మరియు లభ్యత',
          'ఇంటింటి సమన్వయం మరియు ఫిర్యాదుల ఫాలో-అప్',
          'నీటి సరఫరా సమాచారం అందించడంలో సహాయం',
        ],
      },
      'water-schedule': {
        label: 'నీటి షెడ్యూల్',
        description:
          'వార్డులు మరియు ఆవాసాల వారీగా తాగునీటి పంపింగ్ మరియు సరఫరా సమయాలు.',
        plannedScope: [
          'వార్డు వారీ ఉదయం మరియు సాయంత్రం సరఫరా సమయాలు',
          'నిర్వహణ మరియు సరఫరా నిలిపివేత ప్రకటనలు',
          'ట్యాంక్ శుభ్రపరచడం మరియు క్లోరినేషన్ షెడ్యూల్‌లు',
        ],
      },
      analytics: {
        label: 'విశ్లేషణలు',
        description:
          'ఫిర్యాదుల సంఖ్య, పరిష్కార సమయాలు మరియు పునరావృత సమస్యల విశ్లేషణ.',
        plannedScope: [
          'వార్డు మరియు సమస్య వర్గం వారీ ఫిర్యాదుల ధోరణి',
          'సగటు ధృవీకరణ మరియు మరమ్మతు సమయం',
          'కాలానుగుణ నీటి అంతరాయ పోలికలు',
        ],
      },
      reports: {
        label: 'నివేదికలు',
        description:
          'గ్రామ పంచాయతీ సమీక్ష మరియు రికార్డుల కోసం సిద్ధం చేసే అధికారిక నివేదికలు.',
        plannedScope: [
          'నెలవారీ మరియు త్రైమాసిక ఫిర్యాదుల రిజిస్టర్లు',
          'వార్డు పనితీరు మరియు పరిష్కార సారాంశాలు',
          'ప్రింట్ చేయదగిన అధికారిక పత్ర నమూనాలు',
        ],
      },
      notifications: {
        label: 'ప్రకటనలు',
        description:
          'కొత్త ఫిర్యాదులు, ఆలస్యమైన మరమ్మతులు మరియు సరఫరా అంతరాయాల హెచ్చరికలు.',
        plannedScope: [
          'గడువు దాటిన పనులకు హెచ్చరికలు',
          'కొత్త ధృవీకరణ క్యూ ప్రకటనలు',
          'నీటి సరఫరా మార్పు సమాచారం',
        ],
      },
      'audit-logs': {
        label: 'ఆడిట్ లాగ్‌లు',
        description:
          'అధికారిక మార్పులు, స్థితి నవీకరణలు మరియు చర్యల క్రమానుగత రికార్డు.',
        plannedScope: [
          'సమయంతో కూడిన స్థితి మార్పుల చరిత్ర',
          'జవాబుదారీతనం కోసం వినియోగదారు చర్యల రికార్డులు',
          'షెడ్యూల్ మరియు సెట్టింగ్ మార్పుల లాగ్‌లు',
        ],
      },
      ivr: {
        label: 'IVR ఫోన్ వ్యవస్థ',
        description:
          'కీప్యాడ్ ఫోన్ ఫిర్యాదు నమోదు, టెలిఫోనీ స్థితి మరియు కాల్ ఫ్లో పరీక్ష.',
        plannedScope: [
          'తెలుగు మరియు ఇంగ్లీష్ DTMF వాయిస్ మెను',
          'టెలిఫోనీ ప్రొవైడర్ వెబ్‌హుక్ అనుసంధానం',
          'అడ్మిన్‌ల కోసం కీప్యాడ్ సిమ్యులేటర్',
        ],
      },
      geography: {
        label: 'గ్రామాలు & పంచాయతీలు',
        description:
          'రాష్ట్రం, జిల్లా, మండలం, గ్రామ పంచాయతీ, గ్రామం/ఆవాసం మరియు వార్డు శ్రేణి నిర్వహణ.',
        plannedScope: [
          'బహుళ-స్థాయి భౌగోళిక శ్రేణి వృక్షం',
          'గ్రామ పంచాయతీ మరియు ఆవాస అనుసంధానం',
          'వార్డు వివరాలు మరియు యాక్టివ్/ఇనాక్టివ్ స్థితి',
        ],
      },
      users: {
        label: 'వినియోగదారులు & పాత్రలు',
        description:
          'సురక్షిత వినియోగదారు జాబితా, ఆహ్వాన నమోదు, పాత్ర కేటాయింపు మరియు ఖాతా స్థితి నిర్వహణ.',
        plannedScope: [
          'గ్లోబల్ మరియు గ్రామ-పరిధి అడ్మినిస్ట్రేటర్ అనుమతులు',
          'ఖాతాలను ఆమోదించు, సస్పెండ్ మరియు డియాక్టివేట్ చేయడం',
          'ఖాతా మార్పుల ఆడిట్ మరియు నోటిఫికేషన్లు',
        ],
      },
      settings: {
        label: 'సెట్టింగ్‌లు',
        description:
          'జలసఖి ప్రాధాన్యతలు, వార్డు వివరాలు మరియు యాక్సెస్ నియమాల నిర్వహణ.',
        plannedScope: [
          'గ్రామ పంచాయతీ ప్రొఫైల్ మరియు వార్డుల నిర్వచనం',
          'డిఫాల్ట్ భాష మరియు ప్రదర్శన ప్రాధాన్యతలు',
          'నోటిఫికేషన్ పరిమితులు మరియు ఎస్కలేషన్ నియమాలు',
        ],
      },
    },
    workerPortal: {
      nav: {
        dashboard: 'హోమ్',
        tasks: 'నా పనులు',
        history: 'చరిత్ర',
        notifications: 'సూచనలు',
        profile: 'ప్రొఫైల్',
        logout: 'లాగ్ అవుట్',
      },
      sync: {
        offline: 'ఆఫ్‌లైన్',
        pendingSync: 'సింక్ పెండింగ్',
        synced: 'సింక్ అయింది',
        syncFailed: 'సింక్ విఫలమైంది',
        syncNow: 'ఇప్పుడే సింక్ చేయండి',
        onlineReady: 'ఆన్‌లైన్',
        draftSaved: 'డ్రాఫ్ట్ ఈ పరికరంలో సేవ్ చేయబడింది',
        queuedItems: 'ఆధారాల అప్‌లోడ్ క్యూ',
        removeItem: 'తొలగించు',
        retryItem: 'మళ్లీ అప్‌లోడ్ చేయండి',
      },
      dashboard: {
        welcomePrefix: 'స్వాగతం,',
        subtitle: 'కేటాయించిన క్షేత్ర పనులు మరియు మరమ్మత్తు వివరాలు',
        villageNotAssigned: 'గ్రామం ఇంకా కేటాయించబడలేదు',
        refresh: 'రిఫ్రెష్',
        refreshing: 'రిఫ్రెష్ అవుతోంది...',
        viewAllTasks: 'అన్ని పనులు చూడండి',
        cards: {
          newAssignments: 'కొత్త కేటాయింపులు',
          acceptedTasks: 'అంగీకరించిన పనులు',
          inspectionInProgress: 'తనిఖీ జరుగుతోంది',
          repairInProgress: 'మరమ్మత్తు జరుగుతోంది',
          completionSubmissions: 'పూర్తి నివేదికలు',
        },
        activeSectionTitle: 'మీ ప్రస్తుత పనులు',
        emptyTitle: 'ఇంకా పనులు కేటాయించబడలేదు',
        emptyBody:
          'పంచాయతీ నిర్వాహకుడు ధృవీకరించిన ఫిర్యాదును మీకు కేటాయించినప్పుడు అది ఇక్కడ కనిపిస్తుంది.',
        offlineBannerBody:
          'మీరు ప్రస్తుతం ఆఫ్‌లైన్‌లో ఉన్నారు. గమనికలు మరియు ఫోటోలు నెట్‌వర్క్ వచ్చే వరకు ఈ పరికరంలో సేవ్ చేయబడతాయి.',
        loadErrorTitle: 'పనుల వివరాలను లోడ్ చేయలేకపోయాము',
        retry: 'మళ్లీ ప్రయత్నించండి',
      },
      tasks: {
        title: 'నాకు కేటాయించిన పనులు',
        subtitle: 'స్థలం చూడడానికి, ఫోటోలు అప్‌లోడ్ చేయడానికి మరియు స్థితి మార్చడానికి పనిపై నొక్కండి.',
        filters: {
          all: 'అన్ని పనులు',
          newAssignments: 'కొత్తవి',
          accepted: 'అంగీకరించినవి',
          inspectionStarted: 'తనిఖీ',
          repairInProgress: 'మరమ్మత్తు',
          waitingForMaterials: 'సామగ్రి కోసం వేచి ఉంది',
          completionSubmitted: 'సమర్పించినవి',
        },
        viewDetails: 'వివరాలు చూడండి',
        emptyTitle: 'ఇంకా పనులు కేటాయించబడలేదు',
        emptyBody: 'ప్రస్తుతం మీ ఖాతాకు ఎటువంటి క్రియాశీల పనులు కేటాయించబడలేదు.',
        emptyFilteredBody: 'ఎంచుకున్న ఫిల్టర్‌కు సరిపోయే పనులు లేవు.',
        clearFilter: 'అన్ని పనులు చూపించు',
        submittedLabel: 'నమోదు తేదీ',
        assignmentLabel: 'కేటాయింపు',
      },
      details: {
        backToTasks: 'పనుల జాబితాకు వెళ్లండి',
        descriptionTitle: 'ఫిర్యాదు వివరణ',
        residentTitle: 'నివాసి సంప్రదింపు వివరాలు',
        residentRestrictedNote:
          'నివాసి వ్యక్తిగత ఫోన్ నంబర్ మరియు వివరాలు గోప్యతా నియమాల ప్రకారం నిర్వాహకులకు మాత్రమే అందుబాటులో ఉంటాయి.',
        locationTitle: 'స్థలం & నావిగేషన్',
        openNavigation: 'మార్గదర్శకత్వం తెరవండి',
        openMap: 'OpenStreetMap లో చూడండి',
        noGpsTitle: 'GPS కోఆర్డినేట్‌లు నమోదు కాలేదు',
        noGpsBody: 'స్థలాన్ని గుర్తించడానికి పై గుర్తు మరియు గ్రామ వివరాలను ఉపయోగించండి.',
        evidenceTitle: 'ఫోటోలు & ఆధారాలు',
        noEvidence: 'ఇంకా ఎటువంటి ఆధారాలు అప్‌లోడ్ చేయబడలేదు.',
        verificationTitle: 'ధృవీకరణ గమనికలు',
        noVerificationRemarks: 'ధృవీకరణ గమనికలు లేవు.',
        instructionsTitle: 'కేటాయింపు సూచనలు',
        noInstructions: 'ప్రత్యేక సూచనలు ఏవీ లేవు.',
        historyTitle: 'పని కాలక్రమం & గమనికలు',
        noHistory: 'ఇంకా గమనికలు నమోదు కాలేదు.',
        acceptDeclineTitle: 'కేటాయింపుకు స్పందించండి',
        acceptButton: 'పనిని అంగీకరించండి',
        acceptHint: 'అంగీకరించడంతో పని ప్రక్రియ ప్రారంభమవుతుంది.',
        declineButton: 'తిరస్కరించండి',
        declineReasonLabel: 'తిరస్కరించడానికి కారణం (తప్పనిసరి)',
        declineReasonPlaceholder: 'ఈ పనిని తీసుకోలేకపోవడానికి కారణం రాయండి...',
        confirmDecline: 'తిరస్కరణ నిర్ధారించండి',
        cancel: 'రద్దు చేయండి',
        lockedOwnershipNote:
          'కేటాయింపు స్పందన స్థితిని మాత్రమే మార్చగలరు. ఫిర్యాదు లింక్, కార్మికుడు మరియు సమయాలు సురక్షితంగా లాక్ చేయబడ్డాయి.',
        workflowTitle: 'క్షేత్ర పని పురోగతి',
        startInspection: 'తనిఖీ ప్రారంభించండి',
        inspectionRemarksLabel: 'తనిఖీ పరిశీలనలు & గమనికలు',
        inspectionRemarksPlaceholder:
          'పైప్ లీకేజ్, వాల్వ్ స్థితి లేదా క్షేత్ర పరిశీలనలు రాయండి...',
        saveInspectionRemark: 'తనిఖీ గమనిక సేవ్ చేయండి',
        startRepair: 'మరమ్మత్తు ప్రారంభించండి',
        repairRemarksLabel: 'మరమ్మత్తు పురోగతి గమనికలు',
        repairRemarksPlaceholder:
          'చేసిన మరమ్మత్తు, మార్చిన భాగాలు లేదా పురోగతి రాయండి...',
        saveProgressRemark: 'పురోగతి గమనిక సేవ్ చేయండి',
        markWaitingMaterials: 'సామగ్రి కోసం వేచి ఉన్నట్లు గుర్తించండి',
        materialsReasonLabel: 'అవసరమైన సామగ్రి / ఆలస్యానికి కారణం (తప్పనిసరి)',
        materialsReasonPlaceholder: 'అవసరమైన పైపులు, జాయింట్లు లేదా కారణం రాయండి...',
        confirmWaitingMaterials: 'స్థితి సేవ్ చేయండి',
        uploadEvidenceTitle: 'ఫోటో తీయండి & అప్‌లోడ్ చేయండి',
        capturePhoto: 'ఫోటో తీయండి',
        chooseFile: 'ఫైల్ ఎంచుకోండి',
        addEvidenceUrlToggle: 'ఇప్పటికే ఉన్న ఆధారపు లింక్ జోడించండి',
        evidenceUrlPlaceholder: 'https://...',
        addEvidenceUrlButton: 'లింక్ సేవ్ చేయండి',
        maxFileSizeNote: 'ఫోటో, ఆడియో, వీడియో లేదా PDF (గరిష్ఠంగా 10 MB).',
        storageNote:
          'సర్వర్ నిర్ధారించిన తర్వాతే అప్‌లోడ్ పూర్తయినట్లు చూపబడుతుంది. విఫలమైన ఫైళ్లు ఈ పరికరంలో భద్రంగా ఉంటాయి.',
        queuedEvidenceTitle: 'స్థానిక ఆధారాల క్యూ',
        completionTitle: 'పని పూర్తి నివేదిక సమర్పించండి',
        completionRemarksLabel: 'పూర్తి గమనికలు (తప్పనిసరి)',
        completionRemarksPlaceholder:
          'పూర్తయిన మరమ్మత్తు మరియు నీటి సరఫరా పరిశీలన వివరాలు రాయండి...',
        noPhotoAck: 'ఈ పనికి మరమ్మత్తు అనంతర ఫోటో అవసరం లేదు.',
        submitCompletion: 'పూర్తి నివేదిక సమర్పించండి',
        resolutionPolicyNote:
          'కార్మికులు ఫిర్యాదును పరిష్కరించబడింది (Resolved) గా గుర్తించలేరు. ఆధారాలను పరిశీలించి పంచాయతీ నిర్వాహకుడు మాత్రమే ఆమోదిస్తారు.',
        alreadySubmittedTitle: 'పూర్తి నివేదిక సమర్పించబడింది',
        alreadySubmittedBody:
          'ఈ పని పంచాయతీ నిర్వాహకుడి తుది పరిశీలన కోసం వేచి ఉంది.',
        reworkNotice:
          'నిర్వాహకుడు మళ్లీ మరమ్మత్తు కోరారు. క్రింది గమనికలను చూసి పనిని కొనసాగించండి.',
        declinedNotice:
          'మీరు ఈ కేటాయింపును తిరస్కరించారు. మూసివేసిన కేటాయింపును మళ్లీ తెరవలేరు.',
        cancelledNotice: 'ఈ కేటాయింపును నిర్వాహకుడు వేరొకరికి మార్చారు.',
        saving: 'సేవ్ అవుతోంది...',
      },
      history: {
        title: 'పనుల చరిత్ర',
        subtitle: 'పూర్తయిన నివేదికలు, తిరస్కరించిన మరియు మార్చిన కేటాయింపులు.',
        filters: {
          all: 'అన్నీ',
          completed: 'పూర్తయినవి',
          declined: 'తిరస్కరించినవి',
          reassigned: 'మార్చినవి',
        },
        emptyTitle: 'చరిత్ర రికార్డులు ఇంకా లేవు',
        emptyBody: 'పూర్తయిన, తిరస్కరించిన మరియు మార్చిన పనులు ఇక్కడ కనిపిస్తాయి.',
        complaintArchivedNote: 'తిరస్కరించిన లేదా మార్చిన తర్వాత ఫిర్యాదు వివరాలు పరిమితం చేయబడ్డాయి.',
        declineReasonLabel: 'కారణం / గమనిక',
        assignedLabel: 'కేటాయించినది',
        acceptedLabel: 'అంగీకరించినది',
        declinedLabel: 'తిరస్కరించినది',
        completedLabel: 'సమర్పించినది',
        remarksTitle: 'మునుపటి గమనికలు',
      },
      notifications: {
        title: 'నోటిఫికేషన్‌లు',
        subtitle: 'మీ కార్మికుడి ఖాతాకు వచ్చిన అధికారిక సూచనలు.',
        markAllRead: 'అన్నీ చదివినట్లు గుర్తించండి',
        markRead: 'చదివినట్లు గుర్తించండి',
        readLabel: 'చదివినవి',
        unreadLabel: 'కొత్తవి',
        emptyTitle: 'నోటిఫికేషన్‌లు ఇంకా లేవు',
        emptyBody: 'పంచాయతీ నిర్వాహకుడు పంపే కేటాయింపు సూచనలు ఇక్కడ కనిపిస్తాయి.',
        openTask: 'పని తెరవండి',
        readOnlyNote: 'నోటిఫికేషన్ శీర్షిక, సందేశం మరియు స్వీకర్తను మార్చలేరు.',
      },
      profile: {
        title: 'కార్మికుడి ప్రొఫైల్',
        subtitle: 'మీ నమోదిత క్షేత్ర కార్మికుడి ఖాతా వివరాలు.',
        fields: {
          fullName: 'పూర్తి పేరు',
          mobileNumber: 'మొబైల్ నంబర్',
          email: 'ఈమెయిల్ చిరునామా',
          role: 'పాత్ర',
          village: 'కేటాయించిన గ్రామం',
          accountStatus: 'ఖాతా స్థితి',
        },
        notProvided: 'అందించబడలేదు',
        readOnlyNotice:
          'పాత్ర, గ్రామం మరియు ఖాతా స్థితిని పంచాయతీ నిర్వాహకుడు మాత్రమే మార్చగలరు.',
        signOut: 'లాగ్ అవుట్',
      },
      toasts: {
        accepted: 'కేటాయింపు అంగీకరించబడింది.',
        declined: 'కేటాయింపు తిరస్కరించబడి నిర్వాహకునికి పంపబడింది.',
        statusUpdated: 'పని స్థితి నవీకరించబడింది.',
        remarkSaved: 'గమనిక ఫిర్యాదు చరిత్రలో సేవ్ చేయబడింది.',
        draftSavedOffline: 'ఆఫ్‌లైన్ — గమనిక డ్రాఫ్ట్‌గా ఈ పరికరంలో సేవ్ చేయబడింది.',
        evidenceUploaded: 'ఆధారం సర్వర్‌కు విజయవంతంగా అప్‌లోడ్ అయింది.',
        evidenceQueued: 'ఆఫ్‌లైన్ — ఆధారం సింక్ క్యూలో చేర్చబడింది.',
        evidenceUploadFailed: 'అప్‌లోడ్ విఫలమైంది — మళ్లీ ప్రయత్నించడానికి క్యూలో ఉంచబడింది.',
        completionSubmitted: 'పూర్తి నివేదిక నిర్వాహకుడి సమీక్షకు పంపబడింది.',
        notificationMarkedRead: 'నోటిఫికేషన్ చదివినట్లు గుర్తించబడింది.',
        allNotificationsRead: 'అన్ని నోటిఫికేషన్‌లు చదివినట్లు గుర్తించబడ్డాయి.',
      },
    },
    volunteerPortal: {
      nav: {
        dashboard: 'డ్యాష్‌బోర్డ్',
        report: 'నమోదు',
        reports: 'నా ఫిర్యాదులు',
        notifications: 'సూచనలు',
        profile: 'ప్రొఫైల్',
        logout: 'లాగ్ అవుట్',
      },
      sync: {
        offline: 'ఆఫ్‌లైన్ మోడ్',
        pendingSync: 'సింక్ పెండింగ్',
        syncFailed: 'సింక్ విఫలమైంది',
        syncNow: 'ఇప్పుడు సింక్ చేయండి',
        syncing: 'సింక్ అవుతోంది...',
        synced: 'సర్వర్‌కు పంపబడింది',
        onlineReady: 'గ్రామ పంచాయతీకి కనెక్ట్ అయింది',
        draftOnlyLabel: 'స్థానిక డ్రాఫ్ట్ — ఇంకా పంపబడలేదు',
        confirmedLabel: 'సర్వర్‌లో నిర్ధారించబడింది',
        retry: 'మళ్లీ పంపండి',
        deleteDraft: 'డ్రాఫ్ట్ తొలగించండి',
      },
      categories: {
        NO_WATER_SUPPLY: 'నీటి సరఫరా లేదు',
        IRREGULAR_WATER_SUPPLY: 'క్రమరహిత నీటి సరఫరా',
        PIPELINE_LEAKAGE: 'పైపులైన్ లీకేజీ',
        CONTAMINATED_WATER: 'కలుషితమైనట్లు కనిపిస్తున్న నీరు',
        DAMAGED_PUBLIC_TAP: 'దెబ్బతిన్న పబ్లిక్ ట్యాప్',
        BOREWELL_PROBLEM: 'బోర్‌వెల్ సమస్య',
        OTHER: 'ఇతర సమస్య',
      },
      dashboard: {
        welcomePrefix: 'స్వాగతం',
        subtitle:
          'గ్రామస్తులకు త్రాగునీటి ఫిర్యాదులను నమోదు చేయడంలో సహాయం చేయండి మరియు పంచాయతీ పురోగతిని ట్రాక్ చేయండి.',
        assignedVillageLabel: 'కేటాయించిన గ్రామం',
        villageNotAssigned: 'గ్రామం కేటాయించబడలేదు',
        refresh: 'రిఫ్రెష్',
        registerCta: 'సహాయ ఫిర్యాదు నమోదు చేయండి',
        viewReportsCta: 'నా సహాయ ఫిర్యాదులు చూడండి',
        cards: {
          totalAssisted: 'సహాయ ఫిర్యాదులు',
          submittedToday: 'ఈరోజు సమర్పించినవి',
          awaitingVerification: 'ధృవీకరణ కోసం వేచి ఉన్నవి',
          clarificationRequired: 'వివరణ అవసరమైనవి',
        },
        recentTitle: 'ఇటీవలి సహాయ ఫిర్యాదులు',
        recentSubtitle: 'మీరు గ్రామస్తుల తరపున నమోదు చేసిన తాజా ఫిర్యాదులు.',
        draftsTitle: 'స్థానికంగా సేవ్ చేసిన డ్రాఫ్ట్‌లు',
        draftsSubtitle:
          'ఇవి ఈ పరికరంలో మాత్రమే సేవ్ అయ్యాయి. వీటికి ఇంకా ఫిర్యాదు సంఖ్య రాలేదు.',
        emptyTitle: 'ఇంకా సహాయ ఫిర్యాదులు లేవు',
        emptyBody:
          'మీరు గ్రామస్తుల కోసం నీటి ఫిర్యాదును నమోదు చేసినప్పుడు, అది ఇక్కడ దాని ధృవీకరణ స్థితితో కనిపిస్తుంది.',
        loadErrorTitle: 'వాలంటీర్ డేటా లోడ్ కాలేదు',
        retry: 'మళ్లీ ప్రయత్నించండి',
        offlineBannerBody:
          'ఇంటర్నెట్ లేనప్పుడు ఫిర్యాదును డ్రాఫ్ట్‌గా సేవ్ చేసి, తర్వాత పంపవచ్చు.',
      },
      reportForm: {
        title: 'సహాయ ఫిర్యాదు నమోదు',
        subtitle:
          'గ్రామస్తుల వివరాలను జాగ్రత్తగా నమోదు చేసి, గట్టిగా చదివి వినిపించి, వారి సమ్మతి పొందిన తర్వాతే సమర్పించండి.',
        editingDraftBanner:
          'మీరు స్థానిక డ్రాఫ్ట్‌ను సవరిస్తున్నారు. సర్వర్ నిర్ధారించే వరకు ఫిర్యాదు సంఖ్య రాదు.',
        sections: {
          resident: 'గ్రామస్తుడి వివరాలు',
          location: 'ప్రాంతం వివరాలు',
          issue: 'నీటి సమస్య వివరాలు',
          evidence: 'ఫోటో & వాయిస్ ఆధారాలు (ఐచ్ఛికం)',
          readAloud: 'గ్రామస్తుడికి చదివి వినిపించండి',
          consent: 'గ్రామస్తుడి సమ్మతి (తప్పనిసరి)',
        },
        fields: {
          residentName: 'గ్రామస్తుడి పేరు',
          residentNamePlaceholder: 'గ్రామస్తుడి పూర్తి పేరు నమోదు చేయండి',
          residentMobile: 'మొబైల్ నంబర్',
          residentMobilePlaceholder: '10 అంకెల మొబైల్ నంబర్',
          optionalTag: 'ఐచ్ఛికం',
          village: 'గ్రామం',
          wardHabitation: 'వార్డు / ఆవాసం',
          wardHabitationPlaceholder: 'ఉదా: వార్డు 3, ఎస్సీ కాలనీ',
          landmark: 'దగ్గరి గుర్తు / వీధి',
          landmarkPlaceholder: 'ఉదా: పంచాయతీ వాటర్ ట్యాంక్ దగ్గర',
          category: 'ఫిర్యాదు వర్గం',
          selectCategory: 'నీటి సమస్యను ఎంచుకోండి',
          description: 'వివరణ',
          descriptionPlaceholder: 'సమస్యను క్లుప్తంగా వివరించండి...',
          descriptionOptionalNote:
            'ఐచ్ఛికం. ఖాళీగా ఉంచితే సాధారణ గమనిక నమోదు చేయబడుతుంది.',
        },
        location: {
          useGps: 'GPS స్థానం తీసుకోండి',
          capturing: 'స్థానం గుర్తిస్తున్నాము...',
          manualMode: 'మాన్యువల్‌గా నమోదు చేయండి',
          clearGps: 'GPS క్లియర్ చేయండి',
          gpsCaptured: 'GPS స్థానం సేవ్ చేయబడింది',
          gpsDenied:
            'స్థానం అనుమతి నిరాకరించబడింది. దయచేసి వార్డు లేదా గుర్తును నమోదు చేయండి.',
          gpsUnavailable:
            'ఈ పరికరంలో GPS అందుబాటులో లేదు. స్థలాన్ని మాన్యువల్‌గా నమోదు చేయండి.',
          manualCoordsLabel: 'ఐచ్ఛిక కోఆర్డినేట్‌లు',
          latitudeLabel: 'అక్షాంశం (Latitude)',
          longitudeLabel: 'రేఖాంశం (Longitude)',
          openMap: 'OpenStreetMapలో చూడండి',
        },
        media: {
          takePhoto: 'ఫోటో తీయండి',
          choosePhoto: 'ఫోటో ఎంచుకోండి',
          recordVoice: 'వాయిస్ రికార్డ్ చేయండి',
          stopRecording: 'రికార్డింగ్ ఆపండి',
          recordingTimerLabel: 'రికార్డింగ్',
          uploadAudioFile: 'ఆడియో అప్‌లోడ్ చేయండి',
          micUnavailable:
            'మైక్రోఫోన్ అందుబాటులో లేదు లేదా నిరోధించబడింది. బదులుగా ఆడియో ఫైల్ అప్‌లోడ్ చేయవచ్చు.',
          maxSizeNote: 'ప్రతి ఫోటో లేదా ఆడియో ఫైల్ గరిష్ఠంగా 10 MB.',
          remove: 'తొలగించండి',
          photoLabel: 'ఫోటో',
          audioLabel: 'వాయిస్ నోట్',
          storageNote:
            'స్టోరేజ్ లేకపోతే లేదా ఆఫ్‌లైన్‌లో ఉంటే, ఫైల్ స్థానికంగా క్యూలో ఉంచబడుతుంది.',
          queuedBadge: 'స్థానికంగా క్యూలో ఉంది',
          uploadedBadge: 'అప్‌లోడ్ అయింది',
        },
        readAloud: {
          description:
            'గ్రామస్తుడు తమ వివరాలను సరిచూసుకునేందుకు మరియు ప్రక్రియను అర్థం చేసుకునేందుకు చదివి వినిపించండి.',
          playButton: 'చదివి వినిపించు',
          stopButton: 'ఆపండి',
          unsupported:
            'ఈ బ్రౌజర్‌లో వాయిస్ రీడ్‌అవుట్ అందుబాటులో లేదు. దయచేసి పై వివరాలను గ్రామస్తుడికి నేరుగా చదివి వినిపించండి.',
          scriptIntro:
            'దయచేసి నేను మీ తరపున నమోదు చేస్తున్న నీటి ఫిర్యాదు వివరాలను నిర్ధారించండి.',
          scriptProcess:
            'మీ సమ్మతి తర్వాత, ఈ ఫిర్యాదు గ్రామ పంచాయతీ ధృవీకరణకు పంపబడుతుంది. ధృవీకరణ తర్వాత క్షేత్ర కార్మికుడు స్థలాన్ని పరిశీలిస్తారు.',
        },
        consent: {
          title: 'సమర్పించే ముందు గ్రామస్తుడి అనుమతి అడగండి',
          statement:
            'నేను ఈ ఫిర్యాదు వివరాలను మరియు నమోదు ప్రక్రియను గ్రామస్తుడికి వివరించానని, ఈ ఫిర్యాదును నమోదు చేసి అందించిన సమాచారాన్ని గ్రామ పంచాయతీతో పంచుకోవడానికి గ్రామస్తుడు సమ్మతి ఇచ్చారని నిర్ధారిస్తున్నాను.',
          checkboxLabel: 'ఈ ఫిర్యాదును సమర్పించడానికి గ్రామస్తుడు స్పష్టమైన సమ్మతి ఇచ్చారు',
          confirmedAtLabel: 'సమ్మతి నిర్ధారణ సమయం',
          requiredError: 'గ్రామస్తుడి సమ్మతి లేకుండా ఫిర్యాదును సమర్పించలేరు.',
          schemaNote:
            'గమనిక: డేటాబేస్‌లో ప్రత్యేక సమ్మతి కాలమ్‌లు ఇంకా లేవు. సమ్మతి నిర్ధారణ తర్వాత assistance_type ("VOLUNTEER_ASSISTED_WITH_CONSENT") ద్వారా నమోదు అవుతుంది.',
        },
        actions: {
          saveDraft: 'డ్రాఫ్ట్‌గా సేవ్ చేయండి',
          submit: 'ఫిర్యాదు సమర్పించండి',
          submitting: 'సర్వర్‌కు పంపబడుతోంది...',
          savingDraft: 'సేవ్ అవుతోంది...',
          registerAnother: 'మరో ఫిర్యాదు నమోదు చేయండి',
          viewSubmitted: 'ఫిర్యాదు స్థితి చూడండి',
        },
        validation: {
          nameRequired: 'దయచేసి గ్రామస్తుడి పేరు నమోదు చేయండి.',
          mobileInvalid: 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి లేదా ఖాళీగా ఉంచండి.',
          categoryRequired: 'దయచేసి నీటి సమస్య వర్గాన్ని ఎంచుకోండి.',
          villageRequired: 'ఫిర్యాదు నమోదు చేయడానికి కేటాయించిన గ్రామం అవసరం.',
          consentRequired: 'సమర్పించే ముందు గ్రామస్తుడి సమ్మతిని నిర్ధారించండి.',
          duplicateBlocked:
            'ఈ ఫిర్యాదు ఇప్పటికే సమర్పించబడింది లేదా సమర్పించబడుతోంది.',
        },
        success: {
          title: 'ఫిర్యాదు గ్రామ పంచాయతీలో నమోదు అయింది',
          body: 'సుపాబేస్ సర్వర్ ఫిర్యాదును నిర్ధారించి మీ వాలంటీర్ సహాయంతో జతచేసింది.',
          complaintNumberLabel: 'అధికారిక ఫిర్యాదు సంఖ్య',
          partialMediaWarning:
            'కొన్ని ఫోటో లేదా ఆడియో ఫైల్‌లు అప్‌లోడ్ కాలేదు. అవి స్థానిక క్యూలో ఉంచబడ్డాయి.',
          serverConfirmedNote: 'సర్వర్ డేటాబేస్ ద్వారా నిర్ధారించబడింది.',
        },
        offlineSaved: {
          title: 'డ్రాఫ్ట్‌గా మాత్రమే సేవ్ చేయబడింది (ఇంకా పంపబడలేదు)',
          body: 'ఇంకా ఫిర్యాదు సంఖ్య జారీ కాలేదు. ఇంటర్నెట్ వచ్చిన తర్వాత "మళ్లీ పంపండి" పై నొక్కండి.',
        },
      },
      reports: {
        title: 'నా సహాయ ఫిర్యాదులు',
        subtitle:
          'మీ గ్రామంలో గ్రామస్తుల తరపున మీరు నమోదు చేసిన ఫిర్యాదులను ట్రాక్ చేయండి.',
        searchPlaceholder: 'ఫిర్యాదు సంఖ్య, పేరు లేదా వర్గం ద్వారా వెతకండి...',
        draftsSectionTitle: 'స్థానిక డ్రాఫ్ట్‌లు & పెండింగ్ సింక్',
        submittedSectionTitle: 'సర్వర్ నిర్ధారించిన సహాయ ఫిర్యాదులు',
        filters: {
          all: 'అన్నీ',
          awaiting: 'ధృవీకరణలో',
          clarification: 'వివరణ అవసరం',
          verified: 'ధృవీకరించబడినవి',
          closed: 'పరిష్కరించినవి / ముగిసినవి',
        },
        labels: {
          resident: 'గ్రామస్తుడు',
          category: 'వర్గం',
          submittedDate: 'సమర్పించిన తేదీ',
          complaintStatus: 'స్థితి',
          verificationStatus: 'ధృవీకరణ',
          viewDetails: 'వివరాలు చూడండి',
          notSyncedYet: 'ఇంకా ఫిర్యాదు సంఖ్య లేదు (స్థానికం)',
          resumeDraft: 'తెరవండి / సవరించండి',
          retrySync: 'మళ్లీ పంపండి',
        },
        verificationStates: {
          pending: 'ధృవీకరణ పెండింగ్',
          clarification: 'వివరణ అవసరం',
          verified: 'ధృవీకరించబడింది',
          rejected: 'తిరస్కరించబడింది',
          duplicate: 'నకిలీగా జతచేయబడింది',
        },
        emptyTitle: 'సహాయ ఫిర్యాదులు కనుగొనబడలేదు',
        emptyBody:
          'వేరే ఫిల్టర్‌ను ఎంచుకోండి లేదా గ్రామస్తుడి తరపున కొత్త ఫిర్యాదు నమోదు చేయండి.',
      },
      detail: {
        backToReports: 'నా ఫిర్యాదులకు తిరిగి వెళ్ళండి',
        notFoundTitle: 'ఫిర్యాదు అందుబాటులో లేదు',
        complaintInfoTitle: 'ఫిర్యాదు సారాంశం',
        residentInfoTitle: 'గ్రామస్తుడు & సహాయ రికార్డు',
        locationTitle: 'నమోదైన ప్రాంతం',
        evidenceTitle: 'సమర్పించిన ఫోటోలు & ఆడియో',
        timelineTitle: 'స్థితి చరిత్ర & నవీకరణలు',
        noEvidence: 'ఈ ఫిర్యాదుకు ఫోటో లేదా ఆడియో ఆధారాలు జతచేయబడలేదు.',
        noTimeline: 'ఇంకా స్థితి నవీకరణలు నమోదు కాలేదు.',
        readOnlyNotice:
          'వాలంటీర్లు కేవలం ఫిర్యాదు పురోగతిని మాత్రమే చూడగలరు. ధృవీకరణ, ప్రాధాన్యత మార్పు, కార్మికుడి కేటాయింపు మరియు పరిష్కారం పంచాయతీ నిర్వాహకుడి అధికార పరిధిలో ఉంటాయి.',
        openInOsm: 'OpenStreetMapలో చూడండి',
        fields: {
          complaintNumber: 'ఫిర్యాదు సంఖ్య',
          category: 'వర్గం',
          description: 'వివరణ',
          reportingMethod: 'నమోదు విధానం',
          submittedAt: 'సమర్పించిన తేదీ',
          currentStatus: 'ప్రస్తుత స్థితి',
          verificationStatus: 'ధృవీకరణ స్థితి',
          priority: 'ప్రాధాన్యత',
          village: 'గ్రామం',
          landmark: 'వార్డు / గుర్తు',
          coordinates: 'GPS కోఆర్డినేట్‌లు',
          residentName: 'గ్రామస్తుడి పేరు',
          residentMobile: 'మొబైల్ నంబర్',
          assistanceType: 'సహాయ రికార్డు',
          consentNote: 'సమ్మతి గమనిక',
        },
        notProvided: 'అందించబడలేదు',
        noGps: 'ఈ ఫిర్యాదుకు GPS కోఆర్డినేట్‌లు నమోదు కాలేదు.',
        clarificationAlert:
          'పంచాయతీ ఈ ఫిర్యాదుపై వివరణ కోరింది. క్రింది గమనికలను చూసి గ్రామస్తుడికి సహాయం చేయండి.',
        systemActor: 'గ్రామ పంచాయతీ',
      },
      notifications: {
        title: 'నోటిఫికేషన్‌లు',
        subtitle: 'మీరు నమోదు చేసిన ఫిర్యాదులకు సంబంధించిన నవీకరణలు.',
        markRead: 'చదివినట్లు గుర్తించు',
        markAllRead: 'అన్నీ చదివినట్లు గుర్తించు',
        unreadLabel: 'చదవనిది',
        readLabel: 'చదివినది',
        openComplaint: 'ఫిర్యాదు చూడండి',
        emptyTitle: 'ఇంకా నోటిఫికేషన్‌లు లేవు',
        emptyBody:
          'పంచాయతీ మీ సహాయ ఫిర్యాదులను ధృవీకరించినప్పుడు లేదా వివరణ కోరినప్పుడు మీకు ఇక్కడ సూచనలు వస్తాయి.',
        readOnlyNote:
          'నోటిఫికేషన్ సందేశం మార్చలేరు. మీరు కేవలం చదివినట్లు గుర్తించగలరు.',
      },
      profile: {
        title: 'వాలంటీర్ ప్రొఫైల్',
        subtitle: 'మీ నమోదిత గ్రామ వాలంటీర్ ఖాతా వివరాలు.',
        fields: {
          fullName: 'పూర్తి పేరు',
          mobileNumber: 'మొబైల్ నంబర్',
          email: 'ఈమెయిల్ చిరునామా',
          role: 'పాత్ర',
          village: 'కేటాయించిన గ్రామం',
          accountStatus: 'ఖాతా స్థితి',
        },
        notProvided: 'అందించబడలేదు',
        readOnlyNotice:
          'మీ పేరు, మొబైల్ నంబర్, పాత్ర, గ్రామం మరియు ఖాతా స్థితిని పంచాయతీ నిర్వాహకుడు మాత్రమే మార్చగలరు.',
        signOut: 'లాగ్ అవుట్',
      },
      toasts: {
        draftSaved: 'డ్రాఫ్ట్ ఈ పరికరంలో సేవ్ చేయబడింది (సర్వర్‌కు పంపబడలేదు).',
        draftDeleted: 'స్థానిక డ్రాఫ్ట్ తొలగించబడింది.',
        submittedConfirmed: 'ఫిర్యాదు సమర్పించబడి పంచాయతీ ద్వారా నిర్ధారించబడింది.',
        queuedForSync: 'ఆఫ్‌లైన్ — మళ్లీ పంపడానికి స్థానికంగా సేవ్ చేయబడింది.',
        syncComplete: 'పెండింగ్ ఫిర్యాదు సర్వర్‌కు పంపబడింది.',
        syncFailed: 'సమర్పణ విఫలమైంది — స్థానిక డ్రాఫ్ట్‌లలో సురక్షితంగా ఉంది.',
        notificationMarkedRead: 'నోటిఫికేషన్ చదివినట్లు గుర్తించబడింది.',
        allNotificationsRead: 'అన్ని నోటిఫికేషన్‌లు చదివినట్లు గుర్తించబడ్డాయి.',
        fileTooLarge: 'ఫైల్ 10 MB కంటే పెద్దది. దయచేసి చిన్న ఫైల్‌ను ఎంచుకోండి.',
        invalidMobile: 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి లేదా ఖాళీగా ఉంచండి.',
      },
    },
    citizenPortal: {
      nav: {
        dashboard: 'హోమ్',
        report: 'ఫిర్యాదు',
        complaints: 'నా ఫిర్యాదులు',
        schedule: 'సమయాలు',
        notifications: 'సూచనలు',
        profile: 'ప్రొఫైల్',
        logout: 'లాగ్ అవుట్',
      },
      categories: {
        NO_WATER_SUPPLY: 'నీటి సరఫరా లేదు',
        IRREGULAR_WATER_SUPPLY: 'క్రమరహిత నీటి సరఫరా',
        PIPELINE_LEAKAGE: 'పైపులైన్ లీకేజీ',
        DIRTY_WATER: 'మురికి లేదా రంగు మారిన నీరు',
        DAMAGED_PUBLIC_TAP: 'దెబ్బతిన్న పబ్లిక్ ట్యాప్',
        BOREWELL_PROBLEM: 'బోర్‌వెల్ సమస్య',
        LOW_PRESSURE: 'నీటి పీడనం తక్కువగా ఉంది',
        OTHER: 'ఇతర నీటి సమస్య',
      },
      statusLabels: {
        submitted: 'ధృవీకరణ పెండింగ్',
        pendingVerification: 'ధృవీకరణ పెండింగ్',
        clarificationRequired: 'వివరణ అవసరం',
        verified: 'ధృవీకరించబడింది',
        assigned: 'కార్మికుడు కేటాయించబడ్డారు',
        accepted: 'కార్మికుడు కేటాయించబడ్డారు',
        inspectionStarted: 'పని జరుగుతోంది',
        repairInProgress: 'పని జరుగుతోంది',
        waitingForMaterials: 'సామాగ్రి కోసం వేచి ఉంది',
        completionSubmitted: 'పని పూర్తయింది (సమీక్షలో)',
        reworkRequired: 'మళ్లీ పని అవసరం',
        resolved: 'పరిష్కరించబడింది',
        rejected: 'తిరస్కరించబడింది',
        duplicateLinked: 'నకిలీగా జతచేయబడింది',
      },
      dashboard: {
        welcomePrefix: 'స్వాగతం',
        villageLabel: 'గ్రామం',
        noVillage: 'ఇంకా కేటాయించబడలేదు',
        reportCta: 'నీటి సమస్యను తెలియజేయండి',
        reportHint: 'ఫోటో లేదా వాయిస్‌తో సులభమైన 4 దశలు.',
        myComplaints: 'నా ఫిర్యాదులు',
        pendingComplaints: 'పెండింగ్ ఫిర్యాదులు',
        resolvedComplaints: 'పరిష్కరించినవి',
        recentUpdatesTitle: 'ఇటీవలి ఫిర్యాదు నవీకరణలు',
        noRecentUpdates: 'ఇంకా నవీకరణలు లేవు. పంచాయతీ సమీక్షించినప్పుడు ఇక్కడ కనిపిస్తాయి.',
        scheduleTitle: 'నీటి సరఫరా సమయాలు',
        viewFullSchedule: 'పూర్తి వివరాలు',
        noSchedule: 'మీ గ్రామానికి ఇంకా నీటి సరఫరా సమయాలు నమోదు కాలేదు.',
        notificationsTitle: 'నోటిఫికేషన్‌లు',
        viewAllNotifications: 'అన్నీ చూడండి',
        noNotifications: 'కొత్త నోటిఫికేషన్‌లు లేవు.',
        viewAllComplaints: 'అన్నీ చూడండి',
        loadErrorTitle: 'మీ డ్యాష్‌బోర్డ్ లోడ్ కాలేదు',
        retry: 'మళ్లీ ప్రయత్నించండి',
      },
      report: {
        title: 'నీటి సమస్యను తెలియజేయండి',
        stepLabel: 'దశ',
        steps: {
          problem: 'సమస్య',
          details: 'వివరాలు',
          location: 'ప్రాంతం',
          review: 'సమర్పణ',
        },
        step1Title: 'మీకు ఏ నీటి సమస్య ఉంది?',
        step1Hint: 'క్రింది చిత్రాలలో ఒకదాన్ని నొక్కండి.',
        step2Title: 'సమస్య గురించి చెప్పండి',
        step2Hint: 'ఈ పేజీలోని అన్నీ ఐచ్ఛికం. వాయిస్ రికార్డ్ చేయవచ్చు లేదా ఫోటో తీయవచ్చు.',
        descriptionLabel: 'చిన్న వివరణ (ఐచ్ఛికం)',
        descriptionPlaceholder: 'ఉదా: ఉదయం నుండి మా కుళాయిలో నీరు రావడం లేదు...',
        descriptionOptionalNote: 'టైప్ చేయకుండానే ఫిర్యాదును పంపవచ్చు.',
        dateLabel: 'సమస్య కనిపించిన తేదీ (ఐచ్ఛికం)',
        timeLabel: 'సుమారు సమయం (ఐచ్ఛికం)',
        photoLabel: 'ఫోటో (ఐచ్ఛికం)',
        takePhoto: 'ఫోటో తీయండి',
        choosePhoto: 'ఫోటో ఎంచుకోండి',
        voiceLabel: 'వాయిస్ రికార్డింగ్ (ఐచ్ఛికం)',
        recordVoice: 'వాయిస్ రికార్డ్ చేయండి',
        stopRecording: 'ఆపండి',
        uploadAudio: 'ఆడియో అప్‌లోడ్',
        micUnavailable: 'మైక్రోఫోన్ అందుబాటులో లేదు. ఆడియో ఫైల్ అప్‌లోడ్ చేయవచ్చు లేదా వదిలేయవచ్చు.',
        remove: 'తొలగించండి',
        maxSizeNote: 'ప్రతి ఫోటో లేదా ఆడియో ఫైల్ గరిష్ఠంగా 10 MB.',
        step3Title: 'సమస్య ఎక్కడ ఉంది?',
        step3Hint: 'GPS ఉపయోగించవచ్చు లేదా మీ గ్రామం మరియు వార్డును నమోదు చేయవచ్చు.',
        useGps: 'నా స్థానాన్ని గుర్తించండి (GPS)',
        capturingGps: 'స్థానం గుర్తిస్తున్నాము...',
        gpsCaptured: 'స్థానం గుర్తించబడింది',
        gpsFailed: 'GPS పొందలేకపోయాము. క్రింద మాన్యువల్‌గా నమోదు చేయండి.',
        gpsNote: 'GPS కేవలం స్థలాన్ని కనుగొనడానికి మాత్రమే. అది నీటి నాణ్యతను నిరూపించదు.',
        villageLabel: 'గ్రామం',
        habitationLabel: 'ఆవాసం / వీధి (ఐచ్ఛికం)',
        habitationPlaceholder: 'ఉదా: మెయిన్ కాలనీ, తూర్పు వీధి',
        wardLabel: 'వార్డు నంబర్ (ఐచ్ఛికం)',
        wardPlaceholder: 'ఉదా: వార్డు 2',
        landmarkLabel: 'దగ్గరి గుర్తు (ఐచ్ఛికం)',
        landmarkPlaceholder: 'ఉదా: పంచాయతీ ట్యాంక్ లేదా ఆలయం దగ్గర',
        openMap: 'OpenStreetMapలో చూడండి',
        step4Title: 'వివరాలను సరిచూసి సమర్పించండి',
        step4Hint: 'మీ గ్రామ పంచాయతీకి పంపడానికి "ఫిర్యాదు సమర్పించండి" నొక్కండి.',
        reviewCategory: 'సమస్య',
        reviewDescription: 'వివరణ',
        reviewWhen: 'తేదీ & సమయం',
        reviewLocation: 'ప్రాంతం',
        reviewEvidence: 'ఫోటోలు / వాయిస్',
        noDescriptionYet: 'వివరణ టైప్ చేయలేదు.',
        noEvidenceYet: 'ఫోటో లేదా వాయిస్ జతచేయలేదు.',
        back: 'వెనుకకు',
        next: 'తరువాత',
        submit: 'ఫిర్యాదు సమర్పించండి',
        submitting: 'పంపుతున్నాము...',
        selectProblemError: 'కొనసాగడానికి ఒక నీటి సమస్యను ఎంచుకోండి.',
        selectVillageError: 'దయచేసి మీ గ్రామాన్ని ఎంచుకోండి.',
        fileTooLarge: 'ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫైల్‌ను ఎంచుకోండి.',
        offlineSavedTitle: 'మీ ఫోన్‌లో సేవ్ అయింది (ఇంకా పంపబడలేదు)',
        offlineSavedBody: 'ఇంటర్నెట్ లేదు. ఫిర్యాదు గ్రామ పంచాయతీకి చేరిన తర్వాతే ఫిర్యాదు సంఖ్య వస్తుంది.',
        success: {
          titleEn: 'Complaint Submitted Successfully',
          titleTe: 'ఫిర్యాదు విజయవంతంగా నమోదు అయింది',
          body: 'మీ గ్రామ పంచాయతీకి మీ నీటి సమస్య ఫిర్యాదు చేరింది.',
          numberLabel: 'ఫిర్యాదు సంఖ్య',
          dateLabel: 'సమర్పించిన తేదీ',
          statusLabel: 'ప్రస్తుత స్థితి',
          pendingStatusValue: 'ధృవీకరణ పెండింగ్ (Pending Verification)',
          partialMediaNote: 'ఫిర్యాదు నమోదైంది. కొన్ని ఫోటో లేదా వాయిస్ ఫైల్‌లు ఇంకా అప్‌లోడ్ కాలేదు.',
          viewComplaint: 'ఫిర్యాదును ట్రాక్ చేయండి',
          goHome: 'హోమ్‌కు వెళ్ళండి',
        },
      },
      complaints: {
        title: 'నా ఫిర్యాదులు',
        subtitle: 'ఇక్కడ మీ స్వంత నీటి ఫిర్యాదులు మాత్రమే కనిపిస్తాయి.',
        filters: {
          all: 'అన్నీ',
          pending: 'పెండింగ్',
          inProgress: 'పురోగతిలో',
          resolved: 'పరిష్కరించినవి',
        },
        labels: {
          submitted: 'సమర్పించిన తేదీ',
          updated: 'చివరి మార్పు',
          village: 'గ్రామం',
          viewDetails: 'వివరాలు చూడండి',
          savedOffline: 'ఆఫ్‌లైన్‌లో సేవ్ అయింది — పంపలేదు',
          retryNow: 'ఇప్పుడు పంపండి',
          deleteSaved: 'తొలగించండి',
        },
        emptyTitle: 'ఫిర్యాదులు లేవు',
        emptyBody: 'నీటి సమస్య ఉంటే సులభంగా ఫిర్యాదు చేయండి.',
        reportCta: 'నీటి సమస్యను తెలియజేయండి',
      },
      detail: {
        back: 'నా ఫిర్యాదులకు వెళ్ళండి',
        notFound: 'ఈ ఫిర్యాదు కనుగొనబడలేదు లేదా మీకు అనుమతి లేదు.',
        progressTitle: 'ఫిర్యాదు పురోగతి',
        stages: {
          submitted: 'ఫిర్యాదు నమోదు',
          awaitingVerification: 'ధృవీకరణ కోసం వేచి ఉంది',
          verified: 'ధృవీకరించబడింది',
          assigned: 'కార్మికుడు కేటాయించబడ్డారు',
          inProgress: 'పని జరుగుతోంది',
          completionSubmitted: 'పని పూర్తయింది (సమీక్షలో)',
          resolved: 'పరిష్కరించబడింది',
        },
        exceptionTitles: {
          clarification: 'వివరణ అవసరం: పంచాయతీ అదనపు సమాచారం కోరింది.',
          rejected: 'తిరస్కరించబడింది: సమీక్ష తర్వాత పంచాయతీ దీనిని మూసివేసింది.',
          duplicate: 'నకిలీగా జతచేయబడింది: ఈ సమస్యపై మునుపటి ఫిర్యాదుకు జతచేయబడింది.',
          waitingMaterials: 'సామాగ్రి కోసం వేచి ఉంది: మరమ్మత్తు సామాగ్రి ఏర్పాటు అవుతోంది.',
          rework: 'మళ్లీ పని అవసరం: తుది మూసివేతకు ముందు అదనపు పని జరుగుతోంది.',
        },
        summaryTitle: 'ఫిర్యాదు వివరాలు',
        locationTitle: 'ప్రాంతం',
        evidenceTitle: 'ఫోటోలు & వాయిస్ నోట్లు',
        updatesTitle: 'నమోదైన నవీకరణలు',
        expectedDateNote: 'ఆశించిన పరిష్కార తేదీని పంచాయతీ ఇంకా నమోదు చేయలేదు.',
        noEvidence: 'ఫోటోలు లేదా వాయిస్ నోట్లు జతచేయబడలేదు.',
        noUpdates: 'ఇంకా నవీకరణలు నమోదు కాలేదు.',
        noGps: 'GPS పాయింట్ జతచేయబడలేదు.',
        openMap: 'OpenStreetMapలో చూడండి',
        privacyNote: 'ఇక్కడ పౌరులకు ఉద్దేశించిన అధికారిక నవీకరణలు మాత్రమే చూపబడతాయి.',
        fields: {
          number: 'ఫిర్యాదు సంఖ్య',
          problem: 'సమస్య',
          description: 'వివరణ',
          submitted: 'సమర్పించిన తేదీ',
          status: 'స్థితి',
          village: 'గ్రామం',
          location: 'ప్రాంతం వివరాలు',
        },
      },
      schedule: {
        title: 'నీటి సరఫరా సమయాలు',
        subtitle: 'మీ గ్రామ పంచాయతీ నమోదు చేసిన సమయాలు.',
        villageLabel: 'గ్రామం',
        dayLabel: 'రోజు',
        areaLabel: 'ప్రాంతం / వీధి',
        timeLabel: 'సరఫరా సమయం',
        manualNote: 'ఈ సమయాలు పంచాయతీ ద్వారా నవీకరించబడతాయి మరియు మరమ్మత్తుల సమయంలో మారవచ్చు.',
        emptyTitle: 'సమయాలు అందుబాటులో లేవు',
        emptyBody: 'మీ గ్రామానికి పంచాయతీ ఇంకా నీటి సరఫరా సమయాలను నమోదు చేయలేదు.',
      },
      notifications: {
        title: 'నోటిఫికేషన్‌లు',
        subtitle: 'మీ నీటి ఫిర్యాదుల గురించిన సమాచారం.',
        markRead: 'చదివినట్లు గుర్తించు',
        markAllRead: 'అన్నీ చదివినట్లు గుర్తించు',
        unread: 'చదవనిది',
        read: 'చదివినది',
        viewComplaint: 'ఫిర్యాదు చూడండి',
        emptyTitle: 'ఇంకా నోటిఫికేషన్‌లు లేవు',
        emptyBody: 'మీ ఫిర్యాదు స్థితి మారినప్పుడు ఇక్కడ సందేశాలు వస్తాయి.',
      },
      profile: {
        title: 'నా ప్రొఫైల్',
        subtitle: 'మీ నమోదిత పౌర వివరాలు.',
        fields: {
          fullName: 'పూర్తి పేరు',
          mobileNumber: 'మొబైల్ నంబర్',
          email: 'ఈమెయిల్',
          village: 'గ్రామం',
          role: 'ఖాతా రకం',
        },
        notProvided: 'అందించబడలేదు',
        readOnlyNote: 'మీ పేరు, మొబైల్ నంబర్ లేదా గ్రామం మార్చాలంటే గ్రామ పంచాయతీని సంప్రదించండి.',
        signOut: 'లాగ్ అవుట్',
      },
      toasts: {
        submitted: 'మీ ఫిర్యాదు నమోదు అయింది.',
        savedOffline: 'మీ ఫోన్‌లో సేవ్ అయింది. ఇంటర్నెట్ వచ్చినప్పుడు పంపండి.',
        synced: 'సేవ్ చేసిన ఫిర్యాదు పంచాయతీకి పంపబడింది.',
        syncFailed: 'ఇంకా పంపలేకపోయాము. మళ్లీ ప్రయత్నించండి.',
        notificationRead: 'చదివినట్లు గుర్తించబడింది.',
        allNotificationsRead: 'అన్ని నోటిఫికేషన్‌లు చదివినట్లు గుర్తించబడ్డాయి.',
        draftDeleted: 'సేవ్ చేసిన డ్రాఫ్ట్ తొలగించబడింది.',
      },
    },
  },
};
