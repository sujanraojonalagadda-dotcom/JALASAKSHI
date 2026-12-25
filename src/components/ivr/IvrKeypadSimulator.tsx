import { useEffect, useRef, useState } from 'react';
import {
  Phone,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ivrAdminService,
  type IvrSimulationPrompt,
  type IvrSimulationResponse,
} from '../../services/ivrAdminService';
import type { Language } from '../../types/app';
import type { VillageRow, WaterSupplyScheduleRow } from '../../types/database';
import { Button } from '../ui/Button';

export interface IvrKeypadSimulatorProps {
  language: Language;
  databaseReady: boolean;
  villages: VillageRow[];
  schedulesByVillage: Record<string, WaterSupplyScheduleRow[]>;
  onComplaintCreated: () => void;
}

interface TranscriptEntry {
  id: number;
  source: 'system' | 'caller';
  prompts?: IvrSimulationPrompt[];
  text?: string;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export function IvrKeypadSimulator({
  language,
  databaseReady,
  villages,
  schedulesByVillage,
  onComplaintCreated,
}: IvrKeypadSimulatorProps) {
  const isTe = language === 'te';

  const [callId, setCallId] = useState<string | null>(null);
  const [state, setState] = useState<IvrSimulationResponse | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [digitsBuffer, setDigitsBuffer] = useState('');
  const [voiceNoteText, setVoiceNoteText] = useState('');
  const [callerPhone, setCallerPhone] = useState('');
  const [saveTestComplaint, setSaveTestComplaint] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const entryIdRef = useRef(1);
  const logEndRef = useRef<HTMLDivElement>(null);

  const speakPrompts = (prompts: IvrSimulationPrompt[]) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      for (const p of prompts) {
        const utter = new SpeechSynthesisUtterance(p.text);
        utter.lang = p.lang === 'te' ? 'te-IN' : 'en-IN';
        utter.rate = 0.95;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Browser may block speech synthesis
    }
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const isCallActive = Boolean(callId && state && state.action !== 'hangup');
  const needsHashSubmit = state?.step === 'STATUS_LOOKUP';
  const isRecordStep = state?.step === 'VOICE_NOTE';

  const startCall = async () => {
    setErrorMsg(null);
    setDigitsBuffer('');
    setVoiceNoteText('');
    setTranscript([]);
    setIsBusy(true);

    const newCallId = `sim_${Date.now().toString(36)}`;
    const res = await ivrAdminService.sendSimulationTurn({
      callId: newCallId,
      digits: '',
      callerPhone: callerPhone.trim() || undefined,
      isInitialCall: true,
      saveTestComplaint: databaseReady && saveTestComplaint,
      villages,
      schedulesByVillage,
    });

    setIsBusy(false);
    if (res.error || !res.data) {
      setErrorMsg(res.error || 'Could not start simulation.');
      return;
    }

    setCallId(res.data.callId);
    setState(res.data);
    setTranscript([
      { id: entryIdRef.current++, source: 'system', prompts: res.data.prompts },
    ]);
    speakPrompts(res.data.prompts);
  };

  const endCall = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCallId(null);
    setState(null);
    setDigitsBuffer('');
  };

  const sendTurn = async (digits: string, note?: string) => {
    if (!callId || isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);

    const callerLabel =
      isRecordStep && note?.trim()
        ? `${isTe ? 'వాయిస్ వివరణ' : 'Voice note'}: ${note.trim()}`
        : `${isTe ? 'నొక్కిన కీ' : 'Pressed'}: ${digits || '#'}`;

    setTranscript((prev) => [
      ...prev,
      { id: entryIdRef.current++, source: 'caller', text: callerLabel },
    ]);

    const res = await ivrAdminService.sendSimulationTurn({
      callId,
      digits,
      callerPhone: callerPhone.trim() || undefined,
      voiceNoteText: note?.trim() || undefined,
      saveTestComplaint: databaseReady && saveTestComplaint,
      villages,
      schedulesByVillage,
    });

    setIsBusy(false);
    setDigitsBuffer('');
    if (isRecordStep) setVoiceNoteText('');

    if (res.error || !res.data) {
      setErrorMsg(res.error || 'Simulation step failed.');
      return;
    }

    setState(res.data);
    setTranscript((prev) => [
      ...prev,
      { id: entryIdRef.current++, source: 'system', prompts: res.data!.prompts },
    ]);
    speakPrompts(res.data.prompts);

    if (res.data.createdComplaint) {
      onComplaintCreated();
    }
  };

  const handleKeyPress = (key: string) => {
    if (!isCallActive || isBusy) return;

    if (needsHashSubmit) {
      if (key === '#') {
        void sendTurn(digitsBuffer);
      } else if (key !== '*') {
        setDigitsBuffer((prev) => (prev + key).slice(0, 12));
      }
      return;
    }

    if (isRecordStep) {
      if (key === '#') {
        void sendTurn('#', voiceNoteText);
      }
      return;
    }

    void sendTurn(key);
  };

  return (
    <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-forest-dark">
            {isTe ? 'కీప్యాడ్ ఫోన్ సిమ్యులేటర్ (పరీక్షా మోడ్)' : 'Keypad Phone Simulator (Test Mode)'}
          </h3>
          <p className="mt-1 text-xs text-ink-secondary">
            {isTe
              ? 'ఇది అసలు ఫోన్ కాల్ కాదు. తెలుగు / ఇంగ్లీష్ వాయిస్ మెనును ఇక్కడ పరీక్షించండి.'
              : 'Simulation only — no real phone call is placed. Test the exact Telugu / English keypad flow here.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setVoiceEnabled((v) => !v)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border-soft bg-canvas px-3 py-1.5 text-xs font-medium text-forest-dark hover:bg-sage-pale cursor-pointer"
        >
          {voiceEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{isTe ? 'వాయిస్ ఆన్' : 'Voice On'}</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>{isTe ? 'వాయిస్ మ్యూట్' : 'Voice Muted'}</span>
            </>
          )}
        </button>
      </div>

      {/* Optional test controls before call */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-md border border-border-soft bg-canvas p-3.5 text-xs">
        <div>
          <label htmlFor="sim-phone" className="block font-medium text-ink">
            {isTe ? 'కాలర్ మొబైల్ (ఐచ్ఛికం)' : 'Simulated Caller ID (optional)'}
          </label>
          <input
            id="sim-phone"
            type="tel"
            value={callerPhone}
            onChange={(e) => setCallerPhone(e.target.value)}
            placeholder="9876543210"
            disabled={isCallActive}
            className="mt-1 w-full rounded-md border border-border-soft bg-surface px-2.5 py-1.5 text-xs font-mono text-ink focus:border-forest focus:outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex items-end">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={databaseReady && saveTestComplaint}
              disabled={!databaseReady || isCallActive}
              onChange={(e) => setSaveTestComplaint(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-forest"
            />
            <span className="text-ink-secondary leading-snug">
              {databaseReady
                ? isTe
                  ? 'నిజమైన IVR పరీక్ష ఫిర్యాదును డేటాబేస్‌లో సేవ్ చేయండి'
                  : 'Save test IVR complaint to Supabase (otherwise dry-run only)'
                : isTe
                  ? 'డేటాబేస్ సేవింగ్ కోసం సర్వర్‌లో SUPABASE_SERVICE_ROLE_KEY అవసరం'
                  : 'Dry-run only (set SUPABASE_SERVICE_ROLE_KEY to test DB inserts)'}
            </span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_270px]">
        {/* Call Screen / Voice Transcript */}
        <div className="flex flex-col rounded-lg border border-border-soft bg-canvas">
          <div className="flex items-center justify-between border-b border-border-soft bg-surface px-4 py-2.5 text-xs">
            <span className="font-semibold text-forest-dark">
              {isCallActive
                ? isTe
                  ? `కాల్ కొనసాగుతోంది · ${state?.step}`
                  : `Call active · ${state?.step}`
                : isTe
                  ? 'కాల్ ప్రారంభించడానికి డయల్ నొక్కండి'
                  : 'Ready to simulate call'}
            </span>
            {state?.sessionSnapshot.complaintNumber ? (
              <span className="font-mono font-semibold text-success tabular-nums">
                {state.sessionSnapshot.complaintNumber}
              </span>
            ) : null}
          </div>

          <div className="min-h-[240px] max-h-[320px] flex-1 space-y-2.5 overflow-y-auto p-4">
            {transcript.length === 0 ? (
              <p className="text-sm text-ink-muted">
                {isTe
                  ? '"కాల్ ప్రారంభించండి" బటన్ నొక్కి తెలుగు లేదా ఇంగ్లీష్ IVR మెనును వినండి.'
                  : 'Press "Start Test Call" to step through the Telugu / English voice prompts using the keypad.'}
              </p>
            ) : (
              transcript.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-md px-3.5 py-2.5 text-sm leading-relaxed ${
                    entry.source === 'system'
                      ? 'border border-border-soft bg-surface text-ink'
                      : 'ml-auto max-w-[85%] bg-forest text-ink-white font-mono text-xs'
                  }`}
                >
                  {entry.prompts ? (
                    <div className="space-y-1">
                      {entry.prompts.map((p, idx) => (
                        <p key={idx}>{p.text}</p>
                      ))}
                    </div>
                  ) : (
                    <p>{entry.text}</p>
                  )}
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>

          {/* Optional voice note text box during VOICE_NOTE step */}
          {isRecordStep ? (
            <div className="border-t border-border-soft bg-surface p-3 space-y-2">
              <input
                type="text"
                value={voiceNoteText}
                onChange={(e) => setVoiceNoteText(e.target.value)}
                placeholder={
                  isTe
                    ? 'ఐచ్ఛిక వాయిస్ సందేశం టైప్ చేసి పంపండి...'
                    : 'Type simulated voice description (optional)...'
                }
                className="w-full rounded-md border border-border-soft bg-canvas px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy}
                onClick={() => void sendTurn('#', voiceNoteText)}
                leftIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {isTe ? 'వాయిస్ నోట్ పంపండి / దాటవేయండి (#)' : 'Finish Recording / Skip (#)'}
              </Button>
            </div>
          ) : null}

          {/* Multi-digit buffer for complaint number lookup */}
          {needsHashSubmit ? (
            <div className="flex items-center justify-between border-t border-border-soft bg-surface px-4 py-2 text-xs">
              <span className="font-mono text-forest-dark tabular-nums">
                {digitsBuffer || '______'}
              </span>
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy || !digitsBuffer}
                onClick={() => void sendTurn(digitsBuffer)}
              >
                {isTe ? 'పంపండి (#)' : 'Lookup (#)'}
              </Button>
            </div>
          ) : null}

          {/* Contextual hints */}
          {state?.hints && state.hints.length > 0 && isCallActive ? (
            <div className="flex flex-wrap gap-1.5 border-t border-border-soft bg-surface px-3 py-2.5">
              {state.hints.map((h) => (
                <span
                  key={`${h.digit}-${h.label}`}
                  className="rounded border border-border-soft bg-canvas px-2 py-1 text-[11px] text-ink-secondary"
                >
                  <strong className="font-mono text-forest-dark">{h.digit}</strong>{' '}
                  {h.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Physical-style DTMF Keypad */}
        <div className="flex flex-col justify-between rounded-lg border border-border-soft bg-canvas p-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {KEYPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                disabled={!isCallActive || isBusy}
                onClick={() => handleKeyPress(key)}
                className="flex h-12 items-center justify-center rounded-md border border-border-soft bg-surface font-mono text-lg font-semibold text-forest-dark transition-colors hover:bg-sage-pale hover:border-sage active:bg-forest active:text-ink-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                {key}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            {!isCallActive ? (
              <Button
                variant="primary"
                size="lg"
                disabled={isBusy}
                onClick={() => void startCall()}
                className="flex-1 min-h-[46px]"
                leftIcon={<Phone className="h-4 w-4" aria-hidden="true" />}
              >
                {isTe ? 'కాల్ ప్రారంభించండి' : 'Start Test Call'}
              </Button>
            ) : (
              <Button
                variant="danger"
                size="lg"
                onClick={endCall}
                className="flex-1 min-h-[46px]"
                leftIcon={<PhoneOff className="h-4 w-4" aria-hidden="true" />}
              >
                {isTe ? 'కాల్ ముగించండి' : 'End Call'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {errorMsg ? (
        <p role="alert" className="text-xs font-medium text-error">
          {errorMsg}
        </p>
      ) : null}
    </section>
  );
}
