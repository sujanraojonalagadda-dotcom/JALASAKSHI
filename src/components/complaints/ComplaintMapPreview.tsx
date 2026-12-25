import { ExternalLink, MapPinOff } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';

export interface ComplaintMapPreviewProps {
  latitude: number | null;
  longitude: number | null;
  landmark: string | null;
  t: TranslationDictionary;
}

export function ComplaintMapPreview({
  latitude,
  longitude,
  landmark,
  t,
}: ComplaintMapPreviewProps) {
  const copy = t.complaintsModule.details;
  const hasCoordinates =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  if (!hasCoordinates) {
    return (
      <section
        className="rounded-lg border border-border-soft bg-surface"
        aria-labelledby="complaint-location-heading"
      >
        <div className="border-b border-border-soft px-6 py-4">
          <h3
            id="complaint-location-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.locationTitle}
          </h3>
        </div>
        <div className="p-6">
          <div className="mb-4 text-sm">
            <span className="text-xs font-medium text-ink-muted block">
              {copy.fields.landmark}
            </span>
            <span className="mt-1 block text-ink">
              {landmark || copy.notProvided}
            </span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border-soft bg-canvas/50 px-5 py-8 text-center">
            <MapPinOff
              className="h-5 w-5 text-ink-secondary"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-medium text-forest-dark">
              {copy.noGpsTitle}
            </p>
            <p className="mt-1 max-w-sm text-xs text-ink-secondary leading-relaxed">
              {copy.noGpsBody}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const delta = 0.004;
  const bbox = [
    Math.max(-180, longitude - delta).toFixed(6),
    Math.max(-90, latitude - delta).toFixed(6),
    Math.min(180, longitude + delta).toFixed(6),
    Math.min(90, latitude + delta).toFixed(6),
  ].join('%2C');

  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;
  const externalUrl = `https://www.openstreetmap.org/?mlat=${latitude.toFixed(6)}&mlon=${longitude.toFixed(6)}#map=16/${latitude.toFixed(6)}/${longitude.toFixed(6)}`;

  return (
    <section
      className="rounded-lg border border-border-soft bg-surface"
      aria-labelledby="complaint-location-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft px-6 py-4">
        <h3
          id="complaint-location-heading"
          className="font-display text-base font-semibold text-forest-dark"
        >
          {copy.locationTitle}
        </h3>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-info hover:underline whitespace-nowrap"
        >
          <span>{copy.openInOsm}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="p-6 space-y-4">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.landmark}
            </dt>
            <dd className="mt-1 text-ink">{landmark || copy.notProvided}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.coordinates}
            </dt>
            <dd className="mt-1 font-mono text-xs text-forest-dark tabular-nums">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </dd>
          </div>
        </dl>

        <div className="overflow-hidden rounded-md border border-border-soft bg-canvas">
          <iframe
            title="OpenStreetMap location preview"
            src={embedUrl}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
            className="h-64 w-full border-0"
          />
        </div>
      </div>
    </section>
  );
}
