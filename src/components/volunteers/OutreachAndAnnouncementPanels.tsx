import { useState, type FormEvent } from 'react';
import { Loader2, Megaphone, Plus } from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  OutreachActivityStatus,
  ProfileRow,
  VillageRow,
  VolunteerAssistanceRow,
  VolunteerOutreachActivityRow,
  WardRow,
} from '../../types/database';
import {
  saveOutreachActivity,
  sendVolunteerAnnouncement,
  type AssistedComplaintLite,
} from '../../services/volunteerAdminService';

interface OutreachPanelProps {
  language: Language;
  migrationPending: boolean;
  volunteers: ProfileRow[];
  villages: VillageRow[];
  wards: WardRow[];
  outreachActivities: VolunteerOutreachActivityRow[];
  assistanceRows: VolunteerAssistanceRow[];
  complaintsById: Record<string, AssistedComplaintLite>;
  onSaved: () => Promise<void>;
}

export function VolunteerOutreachPanel({
  language,
  migrationPending,
  volunteers,
  villages,
  wards,
  outreachActivities,
  assistanceRows,
  complaintsById,
  onSaved,
}: OutreachPanelProps) {
  const te = language === 'te';

  const [volunteerId, setVolunteerId] = useState('');
  const [title, setTitle] = useState('');
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [households, setHouseholds] = useState('0');
  const [wardId, setWardId] = useState('');
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [status, setStatus] = useState<OutreachActivityStatus>('PLANNED');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const selectedVolunteer = volunteers.find((v) => v.id === volunteerId);
  const villageWards = selectedVolunteer?.village_id
    ? wards.filter((w) => w.village_id === selectedVolunteer.village_id)
    : [];

  const totalHouseholds = outreachActivities.reduce(
    (sum, a) => sum + (a.households_contacted || 0),
    0
  );
  const unresolvedAssisted = assistanceRows.filter((a) => {
    const c = complaintsById[a.complaint_id];
    return c && c.status !== 'Resolved' && c.status !== 'Rejected';
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedVolunteer?.village_id) {
      setFeedback({ type: 'err', msg: te ? 'వాలంటీర్‌ను ఎంచుకోండి.' : 'Select a volunteer assigned to a village.' });
      return;
    }
    setFeedback(null);
    setSaving(true);
    const res = await saveOutreachActivity({
      volunteerId: selectedVolunteer.id,
      villageId: selectedVolunteer.village_id,
      wardId: wardId || null,
      activityTitle: title,
      activityDate,
      householdsContacted: Number(households) || 0,
      followUpRequired,
      followUpNotes: followUpNotes || null,
      status,
      remarks: remarks || null,
    });
    setSaving(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setTitle('');
    setHouseholds('0');
    setFollowUpNotes('');
    setRemarks('');
    setFeedback({ type: 'ok', msg: te ? 'ఔట్‌రీచ్ కార్యాచరణ నమోదైంది.' : 'Outreach activity recorded.' });
    await onSaved();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
          <p className="text-[11px] font-medium text-ink-secondary">{te ? 'సంప్రదించిన కుటుంబాలు' : 'Households Contacted'}</p>
          <p className="mt-1 font-display text-xl font-bold text-forest-dark tabular-nums">{totalHouseholds}</p>
        </div>
        <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
          <p className="text-[11px] font-medium text-ink-secondary">{te ? 'నమోదైన ఔట్‌రీచ్ కార్యక్రమాలు' : 'Recorded Outreach Activities'}</p>
          <p className="mt-1 font-display text-xl font-bold text-forest-dark tabular-nums">{outreachActivities.length}</p>
        </div>
        <div className="rounded-xl border border-border-soft bg-surface px-4 py-3">
          <p className="text-[11px] font-medium text-ink-secondary">{te ? 'ఫాలో-అప్ అవసరమైన ఫిర్యాదులు' : 'Unresolved Assisted Issues'}</p>
          <p className="mt-1 font-display text-xl font-bold text-warning tabular-nums">{unresolvedAssisted.length}</p>
        </div>
      </div>

      {/* Record new outreach activity */}
      <form onSubmit={handleCreate} className="space-y-3 rounded-xl border border-border-soft bg-surface p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-forest-dark">
          <Plus className="h-4 w-4 text-forest" />
          {te ? 'కొత్త ఔట్‌రీచ్ కార్యాచరణ నమోదు' : 'Record Household Outreach Activity'}
        </h3>
        {feedback && (
          <div className={`rounded-lg px-3 py-2 text-xs ${feedback.type === 'ok' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
            {feedback.msg}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            required
            disabled={migrationPending}
            value={volunteerId}
            onChange={(e) => {
              setVolunteerId(e.target.value);
              setWardId('');
            }}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'వాలంటీర్ ఎంచుకోండి' : 'Select volunteer'}</option>
            {volunteers.filter((v) => v.account_status === 'ACTIVE').map((v) => (
              <option key={v.id} value={v.id}>{v.full_name}</option>
            ))}
          </select>
          <input
            type="text"
            required
            disabled={migrationPending}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={te ? 'కార్యాచరణ పేరు' : 'Activity title'}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest sm:col-span-2"
          />
          <input
            type="date"
            disabled={migrationPending}
            value={activityDate}
            onChange={(e) => setActivityDate(e.target.value)}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          />
          <input
            type="number"
            min={0}
            disabled={migrationPending}
            value={households}
            onChange={(e) => setHouseholds(e.target.value)}
            placeholder={te ? 'కుటుంబాల సంఖ్య' : 'Households contacted'}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          />
          <select
            disabled={migrationPending}
            value={status}
            onChange={(e) => setStatus(e.target.value as OutreachActivityStatus)}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="PLANNED">PLANNED</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <select
            disabled={migrationPending}
            value={wardId}
            onChange={(e) => setWardId(e.target.value)}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          >
            <option value="">{te ? 'వార్డు (ఐచ్ఛికం)' : 'Ward (optional)'}</option>
            {villageWards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
              </option>
            ))}
          </select>
          <input
            type="text"
            disabled={migrationPending}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={te ? 'గమనికలు (ఐచ్ఛికం)' : 'Remarks (optional)'}
            className="rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest sm:col-span-2"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={followUpRequired}
              onChange={(e) => setFollowUpRequired(e.target.checked)}
              className="rounded border-border-soft text-forest"
            />
            {te ? 'ఫాలో-అప్ అవసరం' : 'Follow-up required'}
          </label>
          <button
            type="submit"
            disabled={migrationPending || saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-ink-white disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {te ? 'నమోదు చేయి' : 'Save Outreach'}
          </button>
        </div>
        {followUpRequired && (
          <input
            type="text"
            value={followUpNotes}
            onChange={(e) => setFollowUpNotes(e.target.value)}
            placeholder={te ? 'ఫాలో-అప్ వివరాలు...' : 'Follow-up notes...'}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-forest"
          />
        )}
      </form>

      {/* Recorded outreach list */}
      <div className="overflow-hidden rounded-xl border border-border-soft bg-surface">
        {outreachActivities.length === 0 ? (
          <p className="py-10 text-center text-xs text-ink-secondary">
            {te ? 'ఇంకా ఔట్‌రీచ్ కార్యక్రమాలు నమోదు కాలేదు.' : 'No outreach activities recorded yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-soft text-left text-xs">
              <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">{te ? 'కార్యాచరణ' : 'Activity'}</th>
                  <th className="px-4 py-2.5">{te ? 'వాలంటీర్' : 'Volunteer'}</th>
                  <th className="px-4 py-2.5">{te ? 'గ్రామం' : 'Village'}</th>
                  <th className="px-4 py-2.5">{te ? 'తేదీ' : 'Date'}</th>
                  <th className="px-4 py-2.5">{te ? 'కుటుంబాలు' : 'Households'}</th>
                  <th className="px-4 py-2.5">{te ? 'స్థితి' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {outreachActivities.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 font-medium text-ink">
                      {a.activity_title}
                      {a.follow_up_required && (
                        <span className="ml-2 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">
                          Follow-up
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-ink-secondary">
                      {volunteers.find((v) => v.id === a.volunteer_id)?.full_name ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-ink-secondary">
                      {villages.find((v) => v.id === a.village_id)?.village_name ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-ink-secondary">{a.activity_date}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-forest-dark tabular-nums">
                      {a.households_contacted}
                    </td>
                    <td className="px-4 py-2.5 text-ink-secondary">{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface AnnouncementsPanelProps {
  language: Language;
  migrationPending: boolean;
  volunteers: ProfileRow[];
  villages: VillageRow[];
}

export function VolunteerAnnouncementsPanel({
  language,
  migrationPending,
  volunteers,
  villages,
}: AnnouncementsPanelProps) {
  const te = language === 'te';

  const [mode, setMode] = useState<'village' | 'selected'>('village');
  const [villageId, setVillageId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const activeVolunteers = volunteers.filter((v) => v.account_status === 'ACTIVE');

  const toggleVolunteer = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (mode === 'village' && !villageId) {
      setFeedback({ type: 'err', msg: te ? 'గ్రామాన్ని ఎంచుకోండి.' : 'Select a village.' });
      return;
    }
    if (mode === 'selected' && selectedIds.length === 0) {
      setFeedback({ type: 'err', msg: te ? 'కనీసం ఒక వాలంటీర్‌ను ఎంచుకోండి.' : 'Select at least one volunteer.' });
      return;
    }

    setSending(true);
    const res = await sendVolunteerAnnouncement({
      recipientIds: mode === 'selected' ? selectedIds : null,
      villageId: mode === 'village' ? villageId : null,
      title,
      message,
    });
    setSending(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setTitle('');
    setMessage('');
    setSelectedIds([]);
    setFeedback({
      type: 'ok',
      msg: te
        ? `${res.data ?? 0} వాలంటీర్లకు ప్రకటన పంపబడింది.`
        : `Announcement delivered via Notifications to ${res.data ?? 0} active volunteer(s).`,
    });
  };

  return (
    <form onSubmit={handleSend} className="max-w-2xl space-y-4 rounded-xl border border-border-soft bg-surface p-5">
      <div>
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-forest-dark">
          <Megaphone className="h-4 w-4 text-forest" />
          {te ? 'వాలంటీర్ ప్రకటన & రిమైండర్ పంపండి' : 'Send Volunteer Announcement'}
        </h3>
        <p className="mt-0.5 text-xs text-ink-secondary">
          {te
            ? 'ఇన్-యాప్ నోటిఫికేషన్‌లను మాత్రమే ఉపయోగిస్తుంది (SMS/IVR కాదు).'
            : 'Uses existing public.notifications with deduplication and immutable audit logging.'}
        </p>
      </div>

      {feedback && (
        <div className={`rounded-lg px-3 py-2 text-xs ${feedback.type === 'ok' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
          {feedback.msg}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('village')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${mode === 'village' ? 'border-forest bg-sage-pale text-forest-dark' : 'border-border-soft text-ink-secondary'}`}
        >
          {te ? 'గ్రామ స్థాయి' : 'Village-wide'}
        </button>
        <button
          type="button"
          onClick={() => setMode('selected')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${mode === 'selected' ? 'border-forest bg-sage-pale text-forest-dark' : 'border-border-soft text-ink-secondary'}`}
        >
          {te ? 'ఎంచుకున్న వాలంటీర్లు' : 'Selected Volunteers'}
        </button>
      </div>

      {mode === 'village' ? (
        <select
          value={villageId}
          onChange={(e) => setVillageId(e.target.value)}
          className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest"
        >
          <option value="">{te ? 'గ్రామం ఎంచుకోండి' : 'Select village'}</option>
          {villages.map((v) => (
            <option key={v.id} value={v.id}>{v.village_name}</option>
          ))}
        </select>
      ) : (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-border-soft bg-canvas p-2.5">
          {activeVolunteers.length === 0 ? (
            <p className="text-xs text-ink-muted">{te ? 'సక్రియ వాలంటీర్లు లేరు.' : 'No active volunteers found.'}</p>
          ) : (
            activeVolunteers.map((v) => (
              <label key={v.id} className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-surface">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(v.id)}
                  onChange={() => toggleVolunteer(v.id)}
                  className="rounded border-border-soft text-forest"
                />
                <span className="font-medium text-ink">{v.full_name}</span>
                <span className="text-ink-muted">{v.email ?? v.mobile_number ?? ''}</span>
              </label>
            ))
          )}
        </div>
      )}

      <input
        type="text"
        required
        maxLength={180}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={te ? 'ప్రకటన శీర్షిక' : 'Announcement title'}
        className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
      />
      <textarea
        required
        rows={3}
        maxLength={1000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={te ? 'సందేశం లేదా ఫాలో-అప్ రిమైండర్...' : 'Message or follow-up reminder...'}
        className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
      />

      <button
        type="submit"
        disabled={migrationPending || sending}
        className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-ink-white hover:bg-forest-dark disabled:opacity-50"
      >
        {sending && <Loader2 className="h-4 w-4 animate-spin" />}
        {te ? 'ప్రకటన పంపు' : 'Send Announcement'}
      </button>
    </form>
  );
}
