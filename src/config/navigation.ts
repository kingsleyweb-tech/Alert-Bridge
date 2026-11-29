import type { LucideIcon } from 'lucide-react';
import {
  AlertOctagon,
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  Building2,
  ClipboardList,
  Cog,
  FileEdit,
  FileText,
  FolderOpen,
  Gauge,
  HelpCircle,
  Inbox,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Map,
  Megaphone,
  MessagesSquare,
  Network,
  Plug,
  Radio,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Siren,
  Tags,
  Truck,
  UserCheck,
  UserCircle,
  UserPlus,
  Users,
  Workflow,
} from 'lucide-react';
import type { RoleKey } from '@/types';

export type BadgeKey =
  | 'unreadNotifications'
  | 'drafts'
  | 'inbox'
  | 'assignedToMe'
  | 'awaitingCoordination'
  | 'pendingApprovals'
  | 'pendingOrgs'
  | 'pendingInvites'
  | 'unreadThreads'
  | 'unreadUpdates'
  | 'pendingRequests';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: BadgeKey;
}

export interface NavGroup {
  label?: string;
  /** Collapsible groups fold away in the sidebar; the group holding the current page always stays open. */
  collapsible?: boolean;
  items: NavItem[];
}

export const NAVIGATION: Record<RoleKey, NavGroup[]> = {
  public: [
    {
      items: [
        { label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true },
        { label: 'Report Emergency', to: '/app/report', icon: Siren },
        { label: 'My Reports', to: '/app/reports', icon: FileText },
        { label: 'Track a Report', to: '/app/track', icon: Search },
        { label: 'Notifications', to: '/app/notifications', icon: Bell, badge: 'unreadNotifications' },
        { label: 'Drafts & Outbox', to: '/app/drafts', icon: FileEdit, badge: 'drafts' },
      ],
    },
    {
      label: 'Information',
      items: [
        { label: 'Emergency Information', to: '/app/emergency-info', icon: BookOpen },
        { label: 'Help & Support', to: '/app/help', icon: HelpCircle },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Profile', to: '/app/profile', icon: UserCircle },
        { label: 'Settings', to: '/app/settings', icon: Settings },
      ],
    },
  ],
  personnel: [
    {
      items: [
        { label: 'Overview', to: '/personnel', icon: Gauge, end: true },
        { label: 'Incidents', to: '/personnel/incidents', icon: Inbox, badge: 'inbox' },
        { label: 'Updates & News', to: '/personnel/updates', icon: Megaphone, badge: 'unreadUpdates' },
        { label: 'Map', to: '/personnel/map', icon: Map },
        { label: 'Profile & Settings', to: '/personnel/settings', icon: UserCircle },
      ],
    },
    {
      label: 'More tools',
      collapsible: true,
      items: [
        { label: 'Assigned to Me', to: '/personnel/assigned', icon: ClipboardList, badge: 'assignedToMe' },
        { label: 'Response Teams', to: '/personnel/teams', icon: Truck },
        { label: 'Communication', to: '/personnel/comms', icon: MessagesSquare, badge: 'unreadThreads' },
        { label: 'Analytics', to: '/personnel/analytics', icon: BarChart3 },
        { label: 'Activity History', to: '/personnel/activity', icon: ScrollText },
      ],
    },
  ],
  org_admin: [
    {
      label: 'Organisation',
      items: [
        { label: 'Overview', to: '/org', icon: Gauge, end: true },
        { label: 'Incidents', to: '/org/incidents', icon: Siren },
        { label: 'Updates & News', to: '/org/updates', icon: Megaphone },
        { label: 'Response Units', to: '/org/units', icon: Truck },
        { label: 'Reports', to: '/org/reports', icon: BarChart3 },
      ],
    },
    {
      label: 'People',
      collapsible: true,
      items: [
        { label: 'Personnel', to: '/org/personnel', icon: Users },
        { label: 'Account Requests', to: '/org/approvals', icon: UserCheck, badge: 'pendingRequests' },
        { label: 'Invitations', to: '/org/invitations', icon: UserPlus, badge: 'pendingInvites' },
        { label: 'Branches', to: '/org/branches', icon: Network },
        { label: 'Roles & Permissions', to: '/org/roles', icon: KeyRound },
      ],
    },
    {
      label: 'Administration',
      collapsible: true,
      items: [
        { label: 'Activity Logs', to: '/org/activity', icon: ScrollText },
        { label: 'Organisation Profile', to: '/org/profile', icon: Building2 },
        { label: 'Settings', to: '/org/settings', icon: Settings },
      ],
    },
  ],
  command: [
    {
      label: 'Situational awareness',
      items: [
        { label: 'Command Overview', to: '/command', icon: Gauge, end: true },
        { label: 'Live Monitoring', to: '/command/live', icon: Radio },
        { label: 'Regional Map', to: '/command/map', icon: Map },
        { label: 'Updates & News', to: '/command/updates', icon: Megaphone },
      ],
    },
    {
      label: 'Coordination',
      collapsible: true,
      items: [
        { label: 'Incident Coordination', to: '/command/coordination', icon: Workflow, badge: 'awaitingCoordination' },
        { label: 'Escalations', to: '/command/escalation', icon: AlertOctagon },
        { label: 'Unit Monitoring', to: '/command/units', icon: Truck },
        { label: 'Operational Comms', to: '/command/comms', icon: MessagesSquare, badge: 'unreadThreads' },
      ],
    },
    {
      label: 'Reporting',
      collapsible: true,
      items: [
        { label: 'Situation Reports', to: '/command/sitreps', icon: FolderOpen },
        { label: 'Operational Analytics', to: '/command/analytics', icon: BarChart3 },
        { label: 'Command Activity', to: '/command/activity', icon: ScrollText },
      ],
    },
    { label: 'Account', items: [{ label: 'Profile & Settings', to: '/command/settings', icon: UserCircle }] },
  ],
  super_admin: [
    {
      label: 'Platform',
      items: [
        { label: 'Platform Overview', to: '/admin', icon: Gauge, end: true },
        { label: 'Incident Oversight', to: '/admin/incidents', icon: Siren },
        { label: 'Platform Analytics', to: '/admin/analytics', icon: BarChart3 },
      ],
    },
    {
      label: 'Directory',
      collapsible: true,
      items: [
        { label: 'User Management', to: '/admin/users', icon: Users },
        { label: 'Organisations', to: '/admin/organisations', icon: Building2, badge: 'pendingOrgs' },
        { label: 'Hierarchy & Branches', to: '/admin/hierarchy', icon: Network },
        { label: 'Personnel Approvals', to: '/admin/approvals', icon: UserCheck, badge: 'pendingApprovals' },
        { label: 'Service Directory', to: '/admin/directory', icon: BookOpen },
      ],
    },
    {
      label: 'Configuration',
      collapsible: true,
      items: [
        { label: 'Emergency Categories', to: '/admin/categories', icon: Tags },
        { label: 'Updates & News', to: '/admin/updates', icon: Megaphone },
        { label: 'Notifications', to: '/admin/notifications', icon: BellRing },
        { label: 'Integrations', to: '/admin/integrations', icon: Plug },
        { label: 'System Settings', to: '/admin/settings', icon: Cog },
        { label: 'Security & Permissions', to: '/admin/security', icon: ShieldCheck },
        { label: 'Audit Logs', to: '/admin/audit', icon: ListChecks },
      ],
    },
  ],
};

/** Bottom tab bar on phones. Personnel get their five main sections. */
export const MOBILE_TABS: Partial<Record<RoleKey, NavItem[]>> = {
  personnel: [
    { label: 'Overview', to: '/personnel', icon: Gauge, end: true },
    { label: 'Incidents', to: '/personnel/incidents', icon: Inbox, badge: 'inbox' },
    { label: 'Updates', to: '/personnel/updates', icon: Megaphone, badge: 'unreadUpdates' },
    { label: 'Map', to: '/personnel/map', icon: Map },
    { label: 'Profile', to: '/personnel/settings', icon: UserCircle },
  ],
  public: [
    { label: 'Home', to: '/app', icon: LayoutDashboard, end: true },
    { label: 'Report', to: '/app/report', icon: Siren },
    { label: 'My reports', to: '/app/reports', icon: FileText },
    { label: 'Alerts', to: '/app/notifications', icon: Bell, badge: 'unreadNotifications' },
    { label: 'Profile', to: '/app/profile', icon: UserCircle },
  ],
};
