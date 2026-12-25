import {
  BarChart3,
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HardHat,
  History,
  Landmark,
  LayoutDashboard,
  MapPin,
  MessageSquareWarning,
  PhoneCall,
  Settings,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { NavId, NavItemConfig } from '../types/app';

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', group: 'operations' },
  { id: 'complaints', group: 'operations' },
  { id: 'verification', group: 'operations' },
  { id: 'map-view', group: 'operations' },
  { id: 'workers', group: 'field' },
  { id: 'volunteers', group: 'field' },
  { id: 'water-schedule', group: 'field' },
  { id: 'analytics', group: 'administration' },
  { id: 'reports', group: 'administration' },
  { id: 'notifications', group: 'administration' },
  { id: 'audit-logs', group: 'administration' },
  { id: 'ivr', group: 'administration' },
  { id: 'geography', group: 'administration' },
  { id: 'users', group: 'administration' },
  { id: 'settings', group: 'administration' },
];

export const NAV_ICONS: Record<NavId, LucideIcon> = {
  overview: LayoutDashboard,
  complaints: MessageSquareWarning,
  verification: ClipboardCheck,
  'map-view': MapPin,
  workers: HardHat,
  volunteers: Users,
  'water-schedule': CalendarClock,
  analytics: BarChart3,
  reports: FileText,
  notifications: Bell,
  'audit-logs': History,
  ivr: PhoneCall,
  geography: Landmark,
  users: UserCog,
  settings: Settings,
};

export type OverviewStatKey =
  | 'total'
  | 'pending'
  | 'assigned'
  | 'inProgress'
  | 'resolved';

export const OVERVIEW_STAT_META: Array<{
  key: OverviewStatKey;
  icon: LucideIcon;
  tone: 'neutral' | 'pending' | 'assigned' | 'in-progress' | 'resolved';
}> = [
  { key: 'total', icon: MessageSquareWarning, tone: 'neutral' },
  { key: 'pending', icon: ClipboardCheck, tone: 'pending' },
  { key: 'assigned', icon: Users, tone: 'assigned' },
  { key: 'inProgress', icon: HardHat, tone: 'in-progress' },
  { key: 'resolved', icon: CheckCircle2, tone: 'resolved' },
];
