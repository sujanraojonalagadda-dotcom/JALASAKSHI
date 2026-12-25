import L from 'leaflet';
import type { Language } from '../../types/app';
import type {
  ComplaintStatus,
  InfrastructureStatus,
  InfrastructureType,
} from '../../types/database';

export interface StatusVisualMeta {
  key: string;
  labelEn: string;
  labelTe: string;
  colorVar: string;
  badgeClass: string;
}

export const COMPLAINT_MARKER_LEGEND: StatusVisualMeta[] = [
  {
    key: 'pending',
    labelEn: 'Pending Verification',
    labelTe: 'ధృవీకరణ పెండింగ్',
    colorVar: 'var(--color-status-pending)',
    badgeClass: 'bg-pending/15 text-ink-secondary',
  },
  {
    key: 'verified',
    labelEn: 'Verified',
    labelTe: 'ధృవీకరించబడింది',
    colorVar: 'var(--color-status-info)',
    badgeClass: 'bg-info/15 text-info',
  },
  {
    key: 'assigned',
    labelEn: 'Assigned',
    labelTe: 'కేటాయించబడింది',
    colorVar: 'var(--color-water-blue)',
    badgeClass: 'bg-water/25 text-forest-dark',
  },
  {
    key: 'in-progress',
    labelEn: 'In Progress',
    labelTe: 'పురోగతిలో ఉంది',
    colorVar: 'var(--color-status-warning)',
    badgeClass: 'bg-warning/15 text-warning',
  },
  {
    key: 'waiting',
    labelEn: 'Waiting for Materials',
    labelTe: 'సామగ్రి కోసం నిరీక్షణ',
    colorVar: 'var(--color-status-warning)',
    badgeClass: 'bg-warning/20 text-ink',
  },
  {
    key: 'completion',
    labelEn: 'Completion Submitted',
    labelTe: 'పూర్తి అయినట్లు సమర్పించారు',
    colorVar: 'var(--color-deep-forest)',
    badgeClass: 'bg-forest/15 text-forest-dark',
  },
  {
    key: 'resolved',
    labelEn: 'Resolved',
    labelTe: 'పరిష్కరించబడింది',
    colorVar: 'var(--color-status-success)',
    badgeClass: 'bg-success/15 text-success',
  },
  {
    key: 'rejected',
    labelEn: 'Rejected',
    labelTe: 'తిరస్కరించబడింది',
    colorVar: 'var(--color-status-error)',
    badgeClass: 'bg-error/15 text-error',
  },
];

export function getComplaintStatusVisual(status: ComplaintStatus): StatusVisualMeta {
  switch (status) {
    case 'Submitted':
    case 'Pending Verification':
    case 'Clarification Required':
    case 'Duplicate Linked':
      return COMPLAINT_MARKER_LEGEND[0];
    case 'Verified':
      return COMPLAINT_MARKER_LEGEND[1];
    case 'Assigned':
      return COMPLAINT_MARKER_LEGEND[2];
    case 'Accepted':
    case 'Inspection Started':
    case 'Repair In Progress':
    case 'Rework Required':
      return COMPLAINT_MARKER_LEGEND[3];
    case 'Waiting for Materials':
      return COMPLAINT_MARKER_LEGEND[4];
    case 'Completion Submitted':
      return COMPLAINT_MARKER_LEGEND[5];
    case 'Resolved':
      return COMPLAINT_MARKER_LEGEND[6];
    case 'Rejected':
      return COMPLAINT_MARKER_LEGEND[7];
    default:
      return COMPLAINT_MARKER_LEGEND[0];
  }
}

export const INFRASTRUCTURE_TYPE_META: Record<
  InfrastructureType,
  { labelEn: string; labelTe: string; glyph: string }
> = {
  OVERHEAD_TANK: {
    labelEn: 'Overhead Water Tank',
    labelTe: 'ఓవర్‌హెడ్ నీటి ట్యాంక్',
    glyph: 'T',
  },
  HANDPUMP: {
    labelEn: 'Handpump',
    labelTe: 'చేతి పంపు',
    glyph: 'H',
  },
  BOREWELL: {
    labelEn: 'Borewell',
    labelTe: 'బోర్‌వెల్',
    glyph: 'B',
  },
  DISTRIBUTION_POINT: {
    labelEn: 'Water Distribution Point',
    labelTe: 'నీటి పంపిణీ కేంద్రం',
    glyph: 'D',
  },
  TREATMENT_FACILITY: {
    labelEn: 'Water Treatment Facility',
    labelTe: 'నీటి శుద్ధి కేంద్రం',
    glyph: 'W',
  },
  PIPELINE: {
    labelEn: 'Pipeline',
    labelTe: 'పైప్‌లైన్',
    glyph: 'P',
  },
};

export const INFRASTRUCTURE_STATUS_META: Record<
  InfrastructureStatus,
  { labelEn: string; labelTe: string; colorVar: string; badgeClass: string }
> = {
  FUNCTIONAL: {
    labelEn: 'Functional',
    labelTe: 'పని చేస్తోంది',
    colorVar: 'var(--color-status-success)',
    badgeClass: 'bg-success/15 text-success',
  },
  NON_FUNCTIONAL: {
    labelEn: 'Non-Functional',
    labelTe: 'పని చేయడం లేదు',
    colorVar: 'var(--color-status-error)',
    badgeClass: 'bg-error/15 text-error',
  },
  UNDER_MAINTENANCE: {
    labelEn: 'Under Maintenance',
    labelTe: 'మరమ్మతులో ఉంది',
    colorVar: 'var(--color-status-warning)',
    badgeClass: 'bg-warning/15 text-warning',
  },
  UNKNOWN: {
    labelEn: 'Unknown',
    labelTe: 'తెలియదు',
    colorVar: 'var(--color-status-pending)',
    badgeClass: 'bg-pending/15 text-ink-secondary',
  },
};

export function createComplaintDivIcon(
  status: ComplaintStatus,
  selected: boolean
): L.DivIcon {
  const visual = getComplaintStatusVisual(status);
  const size = selected ? 26 : 18;
  const ring = selected ? 'box-shadow:0 0 0 4px color-mix(in srgb, var(--color-deep-forest) 28%, transparent);' : 'box-shadow:0 2px 6px color-mix(in srgb, var(--color-dark-forest) 30%, transparent);';
  const shape =
    status === 'Waiting for Materials'
      ? 'border-radius:4px;transform:rotate(45deg);'
      : status === 'Rejected'
        ? 'border-radius:3px;'
        : 'border-radius:9999px;';

  return L.divIcon({
    className: 'bg-transparent border-0',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;background:${visual.colorVar};border:2.5px solid var(--color-pure-white);${shape}${ring}"></div>`,
  });
}

export function createClusterDivIcon(count: number, selected: boolean): L.DivIcon {
  const size = count >= 20 ? 44 : count >= 8 ? 38 : 34;
  const border = selected
    ? '3px solid var(--color-dark-forest)'
    : '2.5px solid var(--color-pure-white)';
  return L.divIcon({
    className: 'bg-transparent border-0',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:var(--color-deep-forest);color:var(--color-text-white);border:${border};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-family:var(--font-mono);box-shadow:0 4px 10px color-mix(in srgb, var(--color-dark-forest) 35%, transparent);">${count}</div>`,
  });
}

export function createInfrastructureDivIcon(
  type: InfrastructureType,
  status: InfrastructureStatus,
  selected: boolean
): L.DivIcon {
  const typeMeta = INFRASTRUCTURE_TYPE_META[type];
  const statusMeta = INFRASTRUCTURE_STATUS_META[status];
  const size = selected ? 30 : 24;
  const halo = selected
    ? 'box-shadow:0 0 0 4px color-mix(in srgb, var(--color-water-blue) 45%, transparent);'
    : 'box-shadow:0 2px 6px color-mix(in srgb, var(--color-dark-forest) 28%, transparent);';

  return L.divIcon({
    className: 'bg-transparent border-0',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:6px;background:var(--color-pure-white);border:2.5px solid ${statusMeta.colorVar};color:var(--color-dark-forest);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;font-family:var(--font-display);${halo}">${typeMeta.glyph}</div>`,
  });
}

export function createWardPinIcon(label: string): L.DivIcon {
  const safeLabel = label
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  return L.divIcon({
    className: 'bg-transparent border-0',
    iconSize: [88, 22],
    iconAnchor: [44, 11],
    html: `<div style="display:inline-flex;align-items:center;justify-content:center;padding:2px 8px;border-radius:6px;background:color-mix(in srgb, var(--color-pure-white) 92%, transparent);border:1.5px solid var(--color-deep-forest);color:var(--color-dark-forest);font-size:11px;font-weight:700;white-space:nowrap;">${safeLabel}</div>`,
  });
}

export function getLocalizedLabel(
  language: Language,
  en: string,
  te: string
): string {
  return language === 'te' ? te : en;
}
