export type Language = 'en' | 'te';

export type NavId =
  | 'overview'
  | 'complaints'
  | 'verification'
  | 'map-view'
  | 'workers'
  | 'volunteers'
  | 'water-schedule'
  | 'analytics'
  | 'reports'
  | 'notifications'
  | 'audit-logs'
  | 'ivr'
  | 'geography'
  | 'users'
  | 'settings';

export type StatusTone =
  | 'neutral'
  | 'pending'
  | 'assigned'
  | 'in-progress'
  | 'resolved'
  | 'water'
  | 'error'
  | 'info';

export interface NavItemConfig {
  id: NavId;
  group: 'operations' | 'field' | 'administration';
}
