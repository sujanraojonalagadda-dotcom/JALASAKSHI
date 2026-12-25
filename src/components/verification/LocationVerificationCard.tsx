import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { verificationService } from '../../services/verificationService';
import type { ComplaintRow } from '../../types/database';
import { ComplaintMapPreview } from '../complaints/ComplaintMapPreview';
import { Button } from '../ui/Button';

export interface LocationVerificationCardProps {
  complaint: ComplaintRow;
  isAdmin: boolean;
  onLocationSaved: (updated: ComplaintRow) => void;
  onError: (message: string) => void;
  t: TranslationDictionary;
}

export function LocationVerificationCard({
  complaint,
  isAdmin,
  onLocationSaved,
  onError,
  t,
}: LocationVerificationCardProps) {
  const copy = t.verificationModule.review;

  const [isEditing, setIsEditing] = useState(false);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [landmarkInput, setLandmarkInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLatInput(
      complaint.latitude !== null ? String(complaint.latitude) : ''
    );
    setLngInput(
      complaint.longitude !== null ? String(complaint.longitude) : ''
    );
    setLandmarkInput(complaint.landmark ?? '');
    setLocalError(null);
    setIsEditing(false);
  }, [complaint.id, complaint.latitude, complaint.longitude, complaint.landmark]);

  const handleSave = async () => {
    setLocalError(null);

    const latTrimmed = latInput.trim();
    const lngTrimmed = lngInput.trim();

    let latitude: number | null = null;
    let longitude: number | null = null;

    if (latTrimmed || lngTrimmed) {
      if (!latTrimmed || !lngTrimmed) {
        setLocalError(
          'Provide both latitude and longitude together, or leave both blank.'
        );
        return;
      }
      latitude = Number(latTrimmed);
      longitude = Number(lngTrimmed);
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        setLocalError('Latitude must be a valid number between -90 and 90.');
        return;
      }
      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        setLocalError('Longitude must be a valid number between -180 and 180.');
        return;
      }
    }

    setIsSaving(true);
    const result = await verificationService.updateComplaintLocation({
      complaintId: complaint.id,
      latitude,
      longitude,
      landmark: landmarkInput.trim() || null,
    });
    setIsSaving(false);

    if (result.error || !result.data) {
      onError(result.error || 'Unable to save location update.');
      return;
    }

    setIsEditing(false);
    onLocationSaved(result.data);
  };

  return (
    <div className="space-y-3">
      <ComplaintMapPreview
        latitude={complaint.latitude}
        longitude={complaint.longitude}
        landmark={complaint.landmark}
        t={t}
      />

      {isAdmin ? (
        <div className="rounded-lg border border-border-soft bg-surface px-6 py-4">
          {!isEditing ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                <span>{copy.locationOptionalHint}</span>
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
              >
                {copy.editLocation}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink">
                    {copy.latitudeLabel}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    placeholder="e.g. 16.412345"
                    className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 font-mono text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink">
                    {copy.longitudeLabel}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={lngInput}
                    onChange={(e) => setLngInput(e.target.value)}
                    placeholder="e.g. 80.512345"
                    className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 font-mono text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.landmarkLabel}
                </span>
                <input
                  type="text"
                  value={landmarkInput}
                  onChange={(e) => setLandmarkInput(e.target.value)}
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </label>

              {localError ? (
                <p className="text-xs font-medium text-error">{localError}</p>
              ) : null}

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => {
                    setLatInput(
                      complaint.latitude !== null
                        ? String(complaint.latitude)
                        : ''
                    );
                    setLngInput(
                      complaint.longitude !== null
                        ? String(complaint.longitude)
                        : ''
                    );
                    setLandmarkInput(complaint.landmark ?? '');
                    setLocalError(null);
                    setIsEditing(false);
                  }}
                >
                  {copy.cancelEdit}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => void handleSave()}
                >
                  {isSaving ? copy.savingLocation : copy.saveLocation}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
