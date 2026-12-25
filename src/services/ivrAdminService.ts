import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { VillageRow, WaterSupplyScheduleRow } from '../types/database';

export interface IvrStatusPayload {
  provider: 'none' | 'twilio' | 'exotel' | 'generic';
  providerConfigured: boolean;
  liveCallsReady: boolean;
  officialPhoneNumberConfigured: boolean;
  officialPhoneNumberMasked: string | null;
  assistanceConfigured: boolean;
  databaseReady: boolean;
  systemMediaProfileConfigured: boolean;
  wardsConfiguredCount: number;
  webhooks: {
    twilioVoice: string;
    twilioHandle: string;
    twilioRecording: string;
    exotelVoice: string;
    genericJson: string;
  };
  missingRequirements: string[];
}

export interface IvrComplaintSummary {
  id: string;
  complaint_number: string;
  complaint_category: string;
  status: string;
  description: string;
  landmark: string | null;
  submitted_at: string;
  village_name: string | null;
}

export interface IvrSimulationPrompt {
  lang: 'en' | 'te';
  text: string;
}

export interface IvrSimulationResponse {
  callId: string;
  simulationMode: boolean;
  action: 'gather' | 'record' | 'dial' | 'hangup';
  step: string;
  language: 'en' | 'te';
  prompts: IvrSimulationPrompt[];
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

async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token ?? null;
}

export const ivrAdminService = {
  async fetchStatus(): Promise<{ data: IvrStatusPayload | null; error: string | null }> {
    const token = await getAccessToken();
    if (!token) return { data: null, error: 'Please sign in as an Administrator.' };

    try {
      const res = await fetch('/api/ivr/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { data: null, error: body.error || 'Unable to load IVR status.' };
      }
      return { data: (await res.json()) as IvrStatusPayload, error: null };
    } catch {
      return { data: null, error: 'Unable to reach IVR backend service.' };
    }
  },

  /**
   * Loads real villages and schedules using the Admin's authenticated RLS session
   * so dry-run simulation uses real Panchayat records without exposing service keys.
   */
  async fetchRealContextForSimulation(): Promise<{
    villages: VillageRow[];
    schedulesByVillage: Record<string, WaterSupplyScheduleRow[]>;
    ivrComplaints: IvrComplaintSummary[];
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return { villages: [], schedulesByVillage: {}, ivrComplaints: [] };
    }

    const [villagesRes, schedulesRes, complaintsRes] = await Promise.all([
      supabase
        .from('villages')
        .select('*')
        .order('village_name', { ascending: true })
        .limit(40),
      supabase
        .from('water_supply_schedules')
        .select('*')
        .order('supply_day', { ascending: true }),
      supabase
        .from('complaints')
        .select('id, complaint_number, complaint_category, status, description, landmark, submitted_at, village_id')
        .eq('reporting_method', 'IVR')
        .order('submitted_at', { ascending: false })
        .limit(25),
    ]);

    const villages = villagesRes.data ?? [];
    const villageMap = new Map(villages.map((v) => [v.id, v.village_name]));

    const schedulesByVillage: Record<string, WaterSupplyScheduleRow[]> = {};
    for (const s of schedulesRes.data ?? []) {
      const list = schedulesByVillage[s.village_id] ?? [];
      list.push(s);
      schedulesByVillage[s.village_id] = list;
    }

    const ivrComplaints: IvrComplaintSummary[] = (complaintsRes.data ?? []).map(
      (c) => ({
        id: c.id,
        complaint_number: c.complaint_number,
        complaint_category: c.complaint_category,
        status: c.status,
        description: c.description,
        landmark: c.landmark,
        submitted_at: c.submitted_at,
        village_name: villageMap.get(c.village_id) ?? null,
      })
    );

    return { villages, schedulesByVillage, ivrComplaints };
  },

  async sendSimulationTurn(params: {
    callId: string;
    digits: string;
    callerPhone?: string;
    voiceNoteText?: string;
    isInitialCall?: boolean;
    saveTestComplaint?: boolean;
    villages?: VillageRow[];
    schedulesByVillage?: Record<string, WaterSupplyScheduleRow[]>;
  }): Promise<{ data: IvrSimulationResponse | null; error: string | null }> {
    const token = await getAccessToken();
    if (!token) return { data: null, error: 'Please sign in as an Administrator.' };

    try {
      const res = await fetch('/api/ivr/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(params),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { data: null, error: body.error || 'Simulation step failed.' };
      }
      return { data: (await res.json()) as IvrSimulationResponse, error: null };
    } catch {
      return { data: null, error: 'Unable to reach IVR simulator API.' };
    }
  },
};
