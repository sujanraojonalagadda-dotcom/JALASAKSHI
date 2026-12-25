export type IvrLanguage = 'te' | 'en';

export interface IvrCategoryItem {
  digit: string;
  dbValue: string;
  en: string;
  te: string;
}

export const IVR_CATEGORIES: readonly IvrCategoryItem[] = [
  { digit: '1', dbValue: 'No Water Supply', en: 'No water supply', te: 'నీటి సరఫరా లేదు' },
  { digit: '2', dbValue: 'Irregular Water Supply', en: 'Irregular water supply', te: 'క్రమం తప్పిన నీటి సరఫరా' },
  { digit: '3', dbValue: 'Pipeline Leakage', en: 'Pipeline leakage', te: 'పైప్‌లైన్ లీకేజీ' },
  { digit: '4', dbValue: 'Dirty or Discoloured Water', en: 'Dirty or discoloured water', te: 'మురికి లేదా రంగు మారిన నీరు' },
  { digit: '5', dbValue: 'Damaged Public Tap', en: 'Damaged public tap', te: 'దెబ్బతిన్న పబ్లిక్ కుళాయి' },
  { digit: '6', dbValue: 'Borewell Problem', en: 'Borewell problem', te: 'బోర్‌వెల్ సమస్య' },
  { digit: '7', dbValue: 'Low Water Pressure', en: 'Low water pressure', te: 'తక్కువ నీటి ఒత్తిడి' },
  { digit: '8', dbValue: 'Other Water Problem', en: 'Other problem', te: 'ఇతర నీటి సమస్య' },
];

export const IVR_WELCOME_PROMPTS = [
  { lang: 'en' as const, text: 'Welcome to JALASAKHI.' },
  { lang: 'te' as const, text: 'తెలుగు కోసం 1 నొక్కండి.' },
  { lang: 'en' as const, text: 'Press 2 for English.' },
];

export function formatNumberForSpeech(value: string, lang: IvrLanguage): string {
  const digits = value.replace(/[^0-9A-Za-z]/g, '').split('');
  return lang === 'te' ? digits.join(' , ') : digits.join(' ');
}

export function getVoiceLocale(lang: IvrLanguage): string {
  return lang === 'te' ? 'te-IN' : 'en-IN';
}

export function getFriendlyStatusSpeech(status: string, lang: IvrLanguage): string {
  const map: Record<string, { en: string; te: string }> = {
    Submitted: {
      en: 'Submitted and pending Panchayat verification.',
      te: 'నమోదు అయింది. పంచాయతీ పరిశీలన కోసం వేచి ఉంది.',
    },
    'Pending Verification': {
      en: 'Pending Panchayat verification.',
      te: 'పంచాయతీ పరిశీలన కోసం వేచి ఉంది.',
    },
    'Clarification Required': {
      en: 'More information is needed by the Panchayat.',
      te: 'పంచాయతీకి అదనపు సమాచారం అవసరం.',
    },
    Verified: {
      en: 'Verified by the Gram Panchayat.',
      te: 'గ్రామ పంచాయతీ ద్వారా ధృవీకరించబడింది.',
    },
    Assigned: {
      en: 'Assigned to a field worker.',
      te: 'ఫీల్డ్ వర్కర్‌కు కేటాయించబడింది.',
    },
    Accepted: {
      en: 'Accepted by the field worker.',
      te: 'ఫీల్డ్ వర్కర్ ఈ పనిని స్వీకరించారు.',
    },
    'Inspection Started': {
      en: 'Inspection has started.',
      te: 'పరిశీలన ప్రారంభమైంది.',
    },
    'Repair In Progress': {
      en: 'Repair work is currently in progress.',
      te: 'మరమ్మత్తు పని కొనసాగుతోంది.',
    },
    'Waiting for Materials': {
      en: 'Waiting for repair materials.',
      te: 'మరమ్మత్తు సామగ్రి కోసం వేచి ఉంది.',
    },
    'Completion Submitted': {
      en: 'Work is finished and waiting for final approval.',
      te: 'పని పూర్తయింది. తుది ఆమోదం కోసం వేచి ఉంది.',
    },
    'Rework Required': {
      en: 'Additional repair work has been requested.',
      te: 'అదనపు మరమ్మత్తు పని కోరబడింది.',
    },
    Resolved: {
      en: 'Resolved and closed.',
      te: 'సమస్య పరిష్కరించబడింది.',
    },
    Rejected: {
      en: 'This complaint was closed without approval.',
      te: 'ఈ ఫిర్యాదు ఆమోదం లేకుండా మూసివేయబడింది.',
    },
    'Duplicate Linked': {
      en: 'Linked with an existing complaint for the same problem.',
      te: 'ఇదే సమస్యపై ఉన్న పాత ఫిర్యాదుకు జత చేయబడింది.',
    },
  };
  const hit = map[status];
  if (hit) return hit[lang];
  return status;
}

export const IVR_COPY = {
  invalidInput: {
    te: 'తప్పుడు సంఖ్య నొక్కారు. దయచేసి మళ్లీ ప్రయత్నించండి.',
    en: 'Invalid choice. Please try again.',
  },
  mainMenu: {
    te: 'నీటి సమస్యపై ఫిర్యాదు చేయడానికి 1 నొక్కండి. ఫిర్యాదు స్థితి తెలుసుకోవడానికి 2 నొక్కండి. నీటి సరఫరా సమయాలు వినడానికి 3 నొక్కండి. పంచాయతీ సహాయం కోసం 4 నొక్కండి. మళ్లీ వినడానికి 5 నొక్కండి. కాల్ ముగించడానికి 6 నొక్కండి.',
    en: 'Press 1 to report a water problem. Press 2 to check complaint status. Press 3 to listen to the water supply schedule. Press 4 to speak to Panchayat assistance. Press 5 to repeat this menu. Press 6 to end the call.',
  },
  categoryMenu: {
    te: 'నీటి సమస్యను ఎంచుకోండి. నీటి సరఫరా లేదు కోసం 1. క్రమం తప్పిన నీటి సరఫరా కోసం 2. పైప్‌లైన్ లీకేజీ కోసం 3. మురికి లేదా రంగు మారిన నీరు కోసం 4. దెబ్బతిన్న పబ్లిక్ కుళాయి కోసం 5. బోర్‌వెల్ సమస్య కోసం 6. తక్కువ నీటి ఒత్తిడి కోసం 7. ఇతర సమస్య కోసం 8 నొక్కండి. వెనక్కి వెళ్లడానికి 0 నొక్కండి.',
    en: 'Select the water problem. Press 1 for no water supply. Press 2 for irregular water supply. Press 3 for pipeline leakage. Press 4 for dirty or discoloured water. Press 5 for damaged public tap. Press 6 for borewell problem. Press 7 for low water pressure. Press 8 for other problem. Press 0 to go back.',
  },
  villageHeader: {
    te: 'మీ గ్రామాన్ని ఎంచుకోండి.',
    en: 'Please select your village.',
  },
  villageNextPage: {
    te: 'తరువాతి గ్రామాల కోసం 9 నొక్కండి.',
    en: 'Press 9 for more villages.',
  },
  villageRepeat: {
    te: 'మళ్లీ వినడానికి 0 నొక్కండి.',
    en: 'Press 0 to repeat.',
  },
  noVillages: {
    te: 'ప్రస్తుతం గ్రామాలు అందుబాటులో లేవు. దయచేసి పంచాయతీ కార్యాలయాన్ని సంప్రదించండి.',
    en: 'No villages are configured yet. Please contact the Panchayat office.',
  },
  wardHeader: {
    te: 'మీ వార్డు లేదా ఆవాసాన్ని ఎంచుకోండి. దాటవేయడానికి 0 నొక్కండి.',
    en: 'Please select your ward or habitation. Press 0 to skip.',
  },
  voicePrompt: {
    te: 'బీప్ శబ్దం తర్వాత మీ సమస్యను చిన్నగా చెప్పండి. పూర్తయ్యాక హ్యాష్ కీ నొక్కండి. చెప్పకుండా కొనసాగడానికి హ్యాష్ నొక్కండి.',
    en: 'After the beep, briefly describe the problem. Press the hash key when finished, or press hash to skip.',
  },
  consentPrompt: {
    te: 'మీ ఫిర్యాదును నమోదు చేసి, ఈ వివరాలను గ్రామ పంచాయతీతో పంచుకోవడానికి మీరు అనుమతి ఇస్తున్నారా? అనుమతి కోసం 1 నొక్కండి. రద్దు చేయడానికి 2 నొక్కండి.',
    en: 'Do you give permission to register this complaint and share these details with the Gram Panchayat? Press 1 to give consent and continue. Press 2 to cancel.',
  },
  consentDeclined: {
    te: 'మీ అనుమతి లేకుండా ఫిర్యాదు నమోదు చేయబడదు. ప్రధాన మెనుకు తిరిగి వెళ్తున్నాము.',
    en: 'Without your permission, no complaint will be registered. Returning to the main menu.',
  },
  confirmSuffix: {
    te: 'ఫిర్యాదును నమోదు చేయడానికి 1 నొక్కండి. రద్దు చేయడానికి 2 నొక్కండి.',
    en: 'Press 1 to submit this complaint. Press 2 to cancel.',
  },
  submitFailed: {
    te: 'క్షమించండి, ప్రస్తుతం ఫిర్యాదును సేవ్ చేయలేకపోయాము. దయచేసి కొంత సేపటి తర్వాత మళ్లీ కాల్ చేయండి.',
    en: 'Sorry, we could not save your complaint right now. Please call again later.',
  },
  dbNotConfigured: {
    te: 'ప్రస్తుతం ఈ సేవ నిర్వహణలో ఉంది. దయచేసి కొంత సేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    en: 'This service is not connected to the complaint database yet. Please try again later.',
  },
  statusPrompt: {
    te: 'మీ ఫిర్యాదు నంబర్ లోని చివరి 6 అంకెలు నొక్కి హ్యాష్ నొక్కండి.',
    en: 'Please enter the last 6 digits of your complaint number, then press the hash key.',
  },
  statusNotFound: {
    te: 'ఆ సంఖ్యతో ఫిర్యాదు కనుగొనబడలేదు. దయచేసి సంఖ్యను సరిచూసుకోండి.',
    en: 'No complaint was found with that number. Please check the digits and try again.',
  },
  scheduleEmpty: {
    te: 'ఈ గ్రామానికి నీటి సరఫరా సమయాలు ఇంకా నమోదు చేయబడలేదు.',
    en: 'No water supply schedule has been published for this village yet.',
  },
  assistanceUnavailable: {
    te: 'ప్రస్తుతం పంచాయతీ సహాయ ఫోన్ లైన్ అందుబాటులో లేదు. ప్రధాన మెనుకు తిరిగి వెళ్తున్నాము.',
    en: 'Panchayat assistance phone line is not configured right now. Returning to the main menu.',
  },
  assistanceConnecting: {
    te: 'మిమ్మల్ని గ్రామ పంచాయతీ సహాయానికి కలుపుతున్నాము.',
    en: 'Connecting you to Gram Panchayat assistance.',
  },
  goodbye: {
    te: 'జలసఖికి కాల్ చేసినందుకు ధన్యవాదాలు. నమస్కారం.',
    en: 'Thank you for calling JALASAKHI. Goodbye.',
  },
  cancelled: {
    te: 'ఫిర్యాదు రద్దు చేయబడింది. ప్రధాన మెనుకు తిరిగి వెళ్తున్నాము.',
    en: 'Complaint cancelled. Returning to the main menu.',
  },
};
