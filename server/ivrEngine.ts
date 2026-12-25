import { getIvrConfig } from './ivrConfig.ts';
import {
  formatNumberForSpeech,
  getFriendlyStatusSpeech,
  IVR_CATEGORIES,
  IVR_COPY,
  IVR_WELCOME_PROMPTS,
  type IvrLanguage,
} from './ivrPrompts.ts';
import {
  getOrCreateSession,
  resetComplaintDraft,
  saveSession,
  type IvrCallSession,
} from './ivrSessionStore.ts';
import {
  createIvrComplaint,
  fetchSchedulesForIvr,
  fetchVillagesForIvr,
  isIvrDatabaseReady,
  lookupComplaintStatusByDigits,
  type IvrScheduleItem,
  type IvrVillageItem,
} from './ivrSupabase.ts';
import type { XmlPrompt } from './ivrXml.ts';

export type IvrActionType = 'gather' | 'record' | 'dial' | 'hangup';

export interface IvrTurnResult {
  action: IvrActionType;
  step: IvrCallSession['step'];
  language: IvrLanguage;
  prompts: XmlPrompt[];
  numDigits?: number;
  finishOnKey?: string;
  dialNumber?: string;
  hints?: Array<{ digit: string; label: string }>;
  createdComplaint?: {
    id: string;
    complaint_number: string;
    submitted_at: string;
  } | null;
  simulationDryRunComplete?: boolean;
  sessionSnapshot: {
    category: string | null;
    village: string | null;
    ward: string | null;
    hasVoiceNote: boolean;
    consentConfirmed: boolean;
    complaintNumber: string | null;
  };
}

export interface ProcessTurnInput {
  callId: string;
  callerPhone: string | null;
  digits: string;
  recordingUrl?: string | null;
  voiceNoteText?: string | null;
  isInitialCall?: boolean;
  simulationDryRun?: boolean;
  /** Real village rows supplied by an authenticated Admin session when service-role key is unset. */
  fallbackVillages?: IvrVillageItem[];
  /** Real schedule rows supplied by an authenticated Admin session during dry-run testing. */
  fallbackSchedulesByVillage?: Record<string, IvrScheduleItem[]>;
}

const VILLAGES_PER_PAGE = 8;

function snapshot(session: IvrCallSession) {
  return {
    category: session.selectedCategoryDb,
    village: session.selectedVillageName,
    ward: session.selectedWardLabel,
    hasVoiceNote: Boolean(session.recordingUrl || session.voiceNoteText),
    consentConfirmed: session.consentConfirmed,
    complaintNumber: session.submittedComplaintNumber,
  };
}

function mainMenuResult(
  session: IvrCallSession,
  prefixPrompts: XmlPrompt[] = []
): IvrTurnResult {
  session.step = 'MAIN_MENU';
  saveSession(session);
  const lang = session.language;
  return {
    action: 'gather',
    step: 'MAIN_MENU',
    language: lang,
    numDigits: 1,
    prompts: [
      ...prefixPrompts,
      { lang, text: IVR_COPY.mainMenu[lang] },
    ],
    hints:
      lang === 'te'
        ? [
            { digit: '1', label: 'నీటి సమస్య ఫిర్యాదు' },
            { digit: '2', label: 'ఫిర్యాదు స్థితి' },
            { digit: '3', label: 'నీటి సరఫరా సమయాలు' },
            { digit: '4', label: 'పంచాయతీ సహాయం' },
            { digit: '5', label: 'మెను మళ్లీ వినండి' },
            { digit: '6', label: 'కాల్ ముగించండి' },
          ]
        : [
            { digit: '1', label: 'Report water problem' },
            { digit: '2', label: 'Check complaint status' },
            { digit: '3', label: 'Water supply schedule' },
            { digit: '4', label: 'Panchayat assistance' },
            { digit: '5', label: 'Repeat menu' },
            { digit: '6', label: 'End call' },
          ],
    sessionSnapshot: snapshot(session),
  };
}

function categoryMenuResult(
  session: IvrCallSession,
  prefixPrompts: XmlPrompt[] = []
): IvrTurnResult {
  session.step = 'CATEGORY';
  saveSession(session);
  const lang = session.language;
  return {
    action: 'gather',
    step: 'CATEGORY',
    language: lang,
    numDigits: 1,
    prompts: [...prefixPrompts, { lang, text: IVR_COPY.categoryMenu[lang] }],
    hints: [
      ...IVR_CATEGORIES.map((c) => ({
        digit: c.digit,
        label: lang === 'te' ? c.te : c.en,
      })),
      { digit: '0', label: lang === 'te' ? 'వెనక్కి' : 'Back' },
    ],
    sessionSnapshot: snapshot(session),
  };
}

function buildVillagePageResult(
  session: IvrCallSession,
  step: 'VILLAGE' | 'SCHEDULE_VILLAGE',
  villages: IvrVillageItem[],
  prefixPrompts: XmlPrompt[] = []
): IvrTurnResult {
  const lang = session.language;
  if (villages.length === 0) {
    return mainMenuResult(session, [
      ...prefixPrompts,
      { lang, text: IVR_COPY.noVillages[lang] },
    ]);
  }

  const totalPages = Math.max(1, Math.ceil(villages.length / VILLAGES_PER_PAGE));
  if (session.villagePage >= totalPages) session.villagePage = 0;

  const start = session.villagePage * VILLAGES_PER_PAGE;
  const pageItems = villages.slice(start, start + VILLAGES_PER_PAGE);
  const hasMore = start + VILLAGES_PER_PAGE < villages.length;

  session.step = step;
  saveSession(session);

  const lines = pageItems.map((v, i) =>
    lang === 'te'
      ? `${v.village_name} కోసం ${i + 1} నొక్కండి.`
      : `Press ${i + 1} for ${v.village_name}.`
  );

  const promptText = [
    IVR_COPY.villageHeader[lang],
    ...lines,
    hasMore ? IVR_COPY.villageNextPage[lang] : '',
    IVR_COPY.villageRepeat[lang],
  ]
    .filter(Boolean)
    .join(' ');

  return {
    action: 'gather',
    step,
    language: lang,
    numDigits: 1,
    prompts: [...prefixPrompts, { lang, text: promptText }],
    hints: [
      ...pageItems.map((v, i) => ({
        digit: String(i + 1),
        label: v.village_name,
      })),
      ...(hasMore
        ? [{ digit: '9', label: lang === 'te' ? 'మరిన్ని గ్రామాలు' : 'More villages' }]
        : []),
      { digit: '0', label: lang === 'te' ? 'మళ్లీ వినండి' : 'Repeat' },
    ],
    sessionSnapshot: snapshot(session),
  };
}

function wardOrVoiceResult(session: IvrCallSession): IvrTurnResult {
  const cfg = getIvrConfig();
  const lang = session.language;
  const wards =
    (session.selectedVillageId && cfg.wardsByVillage[session.selectedVillageId]) ||
    (session.selectedVillageName && cfg.wardsByVillage[session.selectedVillageName]) ||
    [];

  if (wards.length > 0) {
    session.step = 'WARD';
    saveSession(session);
    const wardPrompt = [
      IVR_COPY.wardHeader[lang],
      ...wards.map((w) =>
        lang === 'te'
          ? `${w.labelTe} కోసం ${w.digit} నొక్కండి.`
          : `Press ${w.digit} for ${w.labelEn}.`
      ),
    ].join(' ');
    return {
      action: 'gather',
      step: 'WARD',
      language: lang,
      numDigits: 1,
      prompts: [{ lang, text: wardPrompt }],
      hints: [
        ...wards.map((w) => ({
          digit: w.digit,
          label: lang === 'te' ? w.labelTe : w.labelEn,
        })),
        { digit: '0', label: lang === 'te' ? 'దాటవేయండి' : 'Skip' },
      ],
      sessionSnapshot: snapshot(session),
    };
  }

  return voiceNoteResult(session);
}

function voiceNoteResult(session: IvrCallSession): IvrTurnResult {
  session.step = 'VOICE_NOTE';
  saveSession(session);
  const lang = session.language;
  return {
    action: 'record',
    step: 'VOICE_NOTE',
    language: lang,
    finishOnKey: '#',
    prompts: [{ lang, text: IVR_COPY.voicePrompt[lang] }],
    hints: [{ digit: '#', label: lang === 'te' ? 'ముగించండి / దాటవేయండి' : 'Finish / Skip' }],
    sessionSnapshot: snapshot(session),
  };
}

function consentResult(session: IvrCallSession): IvrTurnResult {
  session.step = 'CONSENT';
  saveSession(session);
  const lang = session.language;
  return {
    action: 'gather',
    step: 'CONSENT',
    language: lang,
    numDigits: 1,
    prompts: [{ lang, text: IVR_COPY.consentPrompt[lang] }],
    hints: [
      { digit: '1', label: lang === 'te' ? 'అనుమతి ఇస్తున్నాను' : 'Yes, I give consent' },
      { digit: '2', label: lang === 'te' ? 'రద్దు చేయండి' : 'Cancel' },
    ],
    sessionSnapshot: snapshot(session),
  };
}

function confirmResult(session: IvrCallSession): IvrTurnResult {
  session.step = 'CONFIRM';
  saveSession(session);
  const lang = session.language;
  const catItem = IVR_CATEGORIES.find(
    (c) => c.dbValue === session.selectedCategoryDb
  );
  const catText = catItem ? catItem[lang] : session.selectedCategoryDb || '';
  const summary =
    lang === 'te'
      ? `మీరు ఎంచుకున్న సమస్య: ${catText}. గ్రామం: ${session.selectedVillageName || ''}. ${session.selectedWardLabel ? `వార్డు: ${session.selectedWardLabel}. ` : ''}${IVR_COPY.confirmSuffix.te}`
      : `You selected: ${catText}. Village: ${session.selectedVillageName || ''}. ${session.selectedWardLabel ? `Ward: ${session.selectedWardLabel}. ` : ''}${IVR_COPY.confirmSuffix.en}`;

  return {
    action: 'gather',
    step: 'CONFIRM',
    language: lang,
    numDigits: 1,
    prompts: [{ lang, text: summary }],
    hints: [
      { digit: '1', label: lang === 'te' ? 'ఫిర్యాదు నమోదు చేయండి' : 'Submit complaint' },
      { digit: '2', label: lang === 'te' ? 'రద్దు చేయండి' : 'Cancel' },
    ],
    sessionSnapshot: snapshot(session),
  };
}

export async function processIvrTurn(
  input: ProcessTurnInput
): Promise<IvrTurnResult> {
  const cfg = getIvrConfig();
  const session = getOrCreateSession(input.callId, input.callerPhone);
  const digit = input.digits.trim();

  if (input.isInitialCall || session.step === 'ENDED') {
    session.step = 'WELCOME_LANGUAGE';
    session.submittedComplaintId = null;
    session.submittedComplaintNumber = null;
    resetComplaintDraft(session);
    saveSession(session);
    return {
      action: 'gather',
      step: 'WELCOME_LANGUAGE',
      language: 'te',
      numDigits: 1,
      prompts: IVR_WELCOME_PROMPTS,
      hints: [
        { digit: '1', label: 'తెలుగు (Telugu)' },
        { digit: '2', label: 'English' },
      ],
      sessionSnapshot: snapshot(session),
    };
  }

  // Load real villages from Supabase server client when ready, else from admin's real list in simulation
  const loadVillages = async (): Promise<IvrVillageItem[]> => {
    if (isIvrDatabaseReady()) {
      const live = await fetchVillagesForIvr();
      if (live.length > 0) return live;
    }
    return input.simulationDryRun ? input.fallbackVillages ?? [] : [];
  };

  // Step: Language selection
  if (session.step === 'WELCOME_LANGUAGE') {
    if (digit === '1') {
      session.language = 'te';
      return mainMenuResult(session, [
        { lang: 'te', text: 'మీరు తెలుగు ఎంచుకున్నారు.' },
      ]);
    }
    if (digit === '2') {
      session.language = 'en';
      return mainMenuResult(session, [
        { lang: 'en', text: 'You selected English.' },
      ]);
    }
    return {
      action: 'gather',
      step: 'WELCOME_LANGUAGE',
      language: 'te',
      numDigits: 1,
      prompts: [
        { lang: 'en', text: IVR_COPY.invalidInput.en },
        ...IVR_WELCOME_PROMPTS,
      ],
      hints: [
        { digit: '1', label: 'తెలుగు (Telugu)' },
        { digit: '2', label: 'English' },
      ],
      sessionSnapshot: snapshot(session),
    };
  }

  const lang = session.language;

  // Step: Main Menu
  if (session.step === 'MAIN_MENU') {
    if (digit === '1') {
      resetComplaintDraft(session);
      return categoryMenuResult(session);
    }
    if (digit === '2') {
      session.step = 'STATUS_LOOKUP';
      saveSession(session);
      return {
        action: 'gather',
        step: 'STATUS_LOOKUP',
        language: lang,
        finishOnKey: '#',
        prompts: [{ lang, text: IVR_COPY.statusPrompt[lang] }],
        hints: [
          {
            digit: '000001#',
            label: lang === 'te' ? 'చివరి 6 అంకెలు + #' : 'Last 6 digits + #',
          },
        ],
        sessionSnapshot: snapshot(session),
      };
    }
    if (digit === '3') {
      session.villagePage = 0;
      const villages = await loadVillages();
      return buildVillagePageResult(session, 'SCHEDULE_VILLAGE', villages);
    }
    if (digit === '4') {
      if (cfg.assistancePhoneNumber) {
        session.step = 'MAIN_MENU';
        saveSession(session);
        return {
          action: 'dial',
          step: 'MAIN_MENU',
          language: lang,
          dialNumber: cfg.assistancePhoneNumber,
          prompts: [{ lang, text: IVR_COPY.assistanceConnecting[lang] }],
          sessionSnapshot: snapshot(session),
        };
      }
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.assistanceUnavailable[lang] },
      ]);
    }
    if (digit === '5') {
      return mainMenuResult(session);
    }
    if (digit === '6') {
      session.step = 'ENDED';
      saveSession(session);
      return {
        action: 'hangup',
        step: 'ENDED',
        language: lang,
        prompts: [{ lang, text: IVR_COPY.goodbye[lang] }],
        sessionSnapshot: snapshot(session),
      };
    }
    return mainMenuResult(session, [{ lang, text: IVR_COPY.invalidInput[lang] }]);
  }

  // Step: Category selection (1-8)
  if (session.step === 'CATEGORY') {
    if (digit === '0') {
      return mainMenuResult(session);
    }
    const chosen = IVR_CATEGORIES.find((c) => c.digit === digit);
    if (!chosen) {
      return categoryMenuResult(session, [
        { lang, text: IVR_COPY.invalidInput[lang] },
      ]);
    }
    session.selectedCategoryDigit = chosen.digit;
    session.selectedCategoryDb = chosen.dbValue;
    session.villagePage = 0;
    const villages = await loadVillages();
    return buildVillagePageResult(session, 'VILLAGE', villages);
  }

  // Step: Village selection (for complaint or schedule)
  if (session.step === 'VILLAGE' || session.step === 'SCHEDULE_VILLAGE') {
    const villages = await loadVillages();
    if (digit === '0') {
      return buildVillagePageResult(session, session.step, villages);
    }
    if (digit === '9') {
      session.villagePage += 1;
      return buildVillagePageResult(session, session.step, villages);
    }

    const idx = Number.parseInt(digit, 10) - 1;
    const start = session.villagePage * VILLAGES_PER_PAGE;
    const selected =
      Number.isInteger(idx) && idx >= 0 && idx < VILLAGES_PER_PAGE
        ? villages[start + idx]
        : undefined;

    if (!selected) {
      return buildVillagePageResult(session, session.step, villages, [
        { lang, text: IVR_COPY.invalidInput[lang] },
      ]);
    }

    if (session.step === 'SCHEDULE_VILLAGE') {
      let schedules: IvrScheduleItem[] = [];
      if (isIvrDatabaseReady()) {
        schedules = await fetchSchedulesForIvr(selected.id);
      } else if (input.simulationDryRun && input.fallbackSchedulesByVillage) {
        schedules = input.fallbackSchedulesByVillage[selected.id] ?? [];
      }

      if (schedules.length === 0) {
        return mainMenuResult(session, [
          { lang, text: IVR_COPY.scheduleEmpty[lang] },
        ]);
      }

      const scheduleSpeech = schedules
        .slice(0, 5)
        .map((s) => {
          const st = s.start_time.slice(0, 5);
          const et = s.end_time.slice(0, 5);
          return lang === 'te'
            ? `${s.supply_day}, ${s.supply_area}: ${st} నుండి ${et} వరకు.`
            : `${s.supply_day}, ${s.supply_area}: ${st} to ${et}.`;
        })
        .join(' ');

      const header =
        lang === 'te'
          ? `${selected.village_name} నీటి సరఫరా సమయాలు: ${scheduleSpeech}`
          : `Water supply schedule for ${selected.village_name}: ${scheduleSpeech}`;

      return mainMenuResult(session, [{ lang, text: header }]);
    }

    session.selectedVillageId = selected.id;
    session.selectedVillageName = selected.village_name;
    saveSession(session);
    return wardOrVoiceResult(session);
  }

  // Step: Optional Ward/Habitation selection
  if (session.step === 'WARD') {
    const wards =
      (session.selectedVillageId && cfg.wardsByVillage[session.selectedVillageId]) ||
      (session.selectedVillageName && cfg.wardsByVillage[session.selectedVillageName]) ||
      [];

    if (digit === '0') {
      session.selectedWardLabel = null;
      return voiceNoteResult(session);
    }

    const hit = wards.find((w) => w.digit === digit);
    if (!hit) {
      return wardOrVoiceResult(session);
    }

    session.selectedWardLabel = lang === 'te' ? hit.labelTe : hit.labelEn;
    saveSession(session);
    return voiceNoteResult(session);
  }

  // Step: Optional Voice Description
  if (session.step === 'VOICE_NOTE') {
    if (input.recordingUrl) {
      session.recordingUrl = input.recordingUrl;
    }
    if (input.voiceNoteText && input.voiceNoteText.trim()) {
      session.voiceNoteText = input.voiceNoteText.trim().slice(0, 400);
    }
    saveSession(session);
    return consentResult(session);
  }

  // Step: Explicit Consent (mandatory — never silently assumed)
  if (session.step === 'CONSENT') {
    if (digit === '1') {
      session.consentConfirmed = true;
      session.consentConfirmedAt = new Date().toISOString();
      saveSession(session);
      return confirmResult(session);
    }
    if (digit === '2') {
      resetComplaintDraft(session);
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.consentDeclined[lang] },
      ]);
    }
    return {
      action: 'gather',
      step: 'CONSENT',
      language: lang,
      numDigits: 1,
      prompts: [
        { lang, text: IVR_COPY.invalidInput[lang] },
        { lang, text: IVR_COPY.consentPrompt[lang] },
      ],
      hints: [
        { digit: '1', label: lang === 'te' ? 'అనుమతి ఇస్తున్నాను' : 'Yes, I give consent' },
        { digit: '2', label: lang === 'te' ? 'రద్దు చేయండి' : 'Cancel' },
      ],
      sessionSnapshot: snapshot(session),
    };
  }

  // Step: Final Confirm & Create Complaint in Supabase
  if (session.step === 'CONFIRM') {
    if (digit === '2') {
      resetComplaintDraft(session);
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.cancelled[lang] },
      ]);
    }
    if (digit !== '1') {
      return confirmResult(session);
    }

    if (!session.consentConfirmed || !session.consentConfirmedAt) {
      return consentResult(session);
    }

    // Dry-run simulation mode (no database insert, no fake complaint number)
    if (input.simulationDryRun) {
      session.step = 'SUBMITTED';
      saveSession(session);
      return {
        action: 'hangup',
        step: 'SUBMITTED',
        language: lang,
        simulationDryRunComplete: true,
        prompts: [
          {
            lang,
            text:
              lang === 'te'
                ? 'సిమ్యులేషన్ పూర్తయింది. అసలు ఫోన్ కాల్‌లో, పంచాయతీ డేటాబేస్ నుండి నిజమైన ఫిర్యాదు నంబర్ సృష్టించబడి రెండుసార్లు వినిపించబడుతుంది. జలసఖిని ఉపయోగించినందుకు ధన్యవాదాలు.'
                : 'Simulation complete. On a live phone call, a real complaint number would now be created in Supabase and spoken aloud twice. Thank you for testing JALASAKHI.',
          },
        ],
        sessionSnapshot: snapshot(session),
      };
    }

    // Idempotency guard against provider webhook retries
    if (session.submittedComplaintNumber) {
      const spoken = formatNumberForSpeech(session.submittedComplaintNumber, lang);
      return {
        action: 'hangup',
        step: 'SUBMITTED',
        language: lang,
        prompts: [
          {
            lang,
            text:
              lang === 'te'
                ? `మీ ఫిర్యాదు ఇప్పటికే నమోదు చేయబడింది. మీ ఫిర్యాదు నంబర్: ${spoken}. మళ్లీ చెబుతున్నాము: ${spoken}. ధన్యవాదాలు.`
                : `Your complaint is already registered. Your complaint number is ${spoken}. Repeating once: ${spoken}. Thank you.`,
          },
        ],
        sessionSnapshot: snapshot(session),
      };
    }

    if (!isIvrDatabaseReady()) {
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.dbNotConfigured[lang] },
      ]);
    }

    if (
      !session.selectedVillageId ||
      !session.selectedVillageName ||
      !session.selectedCategoryDb
    ) {
      resetComplaintDraft(session);
      return categoryMenuResult(session);
    }

    const created = await createIvrComplaint({
      callId: session.callId,
      callerPhone: session.callerPhone,
      language: lang,
      villageId: session.selectedVillageId,
      villageName: session.selectedVillageName,
      wardLabel: session.selectedWardLabel,
      categoryDbValue: session.selectedCategoryDb,
      voiceTranscriptOrNote: session.voiceNoteText,
      recordingUrl: session.recordingUrl,
      consentConfirmedAt: session.consentConfirmedAt,
    });

    if (!created) {
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.submitFailed[lang] },
      ]);
    }

    session.submittedComplaintId = created.id;
    session.submittedComplaintNumber = created.complaint_number;
    session.step = 'SUBMITTED';
    saveSession(session);

    const spokenNumber = formatNumberForSpeech(created.complaint_number, lang);
    const confirmationText =
      lang === 'te'
        ? `మీ ఫిర్యాదు నమోదు అయింది. మీ ఫిర్యాదు నంబర్: ${spokenNumber}. దయచేసి రాసుకోండి. మళ్లీ చెబుతున్నాము: ${spokenNumber}. ${IVR_COPY.goodbye.te}`
        : `Your complaint has been registered. Your complaint number is ${spokenNumber}. Please note it down. Repeating once: ${spokenNumber}. ${IVR_COPY.goodbye.en}`;

    return {
      action: 'hangup',
      step: 'SUBMITTED',
      language: lang,
      createdComplaint: created,
      prompts: [{ lang, text: confirmationText }],
      sessionSnapshot: snapshot(session),
    };
  }

  // Step: Status Lookup by Complaint Number Digits
  if (session.step === 'STATUS_LOOKUP') {
    if (!isIvrDatabaseReady()) {
      return mainMenuResult(session, [
        {
          lang,
          text: input.simulationDryRun
            ? lang === 'te'
              ? 'సిమ్యులేషన్‌లో ఫిర్యాదు స్థితి శోధన కోసం సర్వర్‌లో Supabase సర్వీస్ కీ కాన్ఫిగర్ చేయాలి.'
              : 'Live complaint status lookup requires SUPABASE_SERVICE_ROLE_KEY on the server.'
            : IVR_COPY.dbNotConfigured[lang],
        },
      ]);
    }

    const result = await lookupComplaintStatusByDigits(digit);
    if (!result) {
      return mainMenuResult(session, [
        { lang, text: IVR_COPY.statusNotFound[lang] },
      ]);
    }

    const spokenStatus = getFriendlyStatusSpeech(result.status, lang);
    const spokenNo = formatNumberForSpeech(result.complaint_number, lang);
    const statusText =
      lang === 'te'
        ? `ఫిర్యాదు నంబర్ ${spokenNo}. సమస్య: ${result.complaint_category}. ప్రస్తుత స్థితి: ${spokenStatus}`
        : `Complaint number ${spokenNo}. Problem: ${result.complaint_category}. Current status: ${spokenStatus}`;

    return mainMenuResult(session, [{ lang, text: statusText }]);
  }

  return mainMenuResult(session);
}
