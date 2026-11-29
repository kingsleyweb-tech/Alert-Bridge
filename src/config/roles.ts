import type { OrgRoleKey, RoleKey } from '@/types';

/**
 * Central role and permission configuration.
 * The frontend enforces this at route level (RequireRole) and component level (usePermissions().can).
 * This is a demonstration only — real enforcement must live on the backend.
 */

export type Permission =
  | 'report.create'
  | 'report.viewOwn'
  | 'incident.view'
  | 'incident.viewInternal'
  | 'incident.review'
  | 'incident.updateStatus'
  | 'incident.assign'
  | 'incident.notes'
  | 'incident.escalate'
  | 'incident.coordinate'
  | 'incident.viewAll'
  | 'units.view'
  | 'units.manage'
  | 'personnel.manage'
  | 'personnel.invite'
  | 'org.profile'
  | 'org.roles'
  | 'org.reports'
  | 'org.settings'
  | 'comms.personnel'
  | 'comms.command'
  | 'sitrep.create'
  | 'analytics.org'
  | 'analytics.command'
  | 'analytics.platform'
  | 'platform.users'
  | 'platform.orgs'
  | 'platform.approvals'
  | 'platform.categories'
  | 'platform.notifications'
  | 'platform.audit'
  | 'platform.integrations'
  | 'platform.settings'
  | 'platform.security';

export interface RoleDefinition {
  key: RoleKey;
  label: string;
  short: string;
  home: string;
  summary: string;
  responsibilities: string[];
  dataScope: string;
  permissions: Permission[];
}

export const ROLES: Record<RoleKey, RoleDefinition> = {
  public: {
    key: 'public',
    label: 'Public User',
    short: 'Public',
    home: '/app',
    summary: 'A member of the public reporting an emergency and following its progress.',
    responsibilities: ['Report emergencies with location and evidence', 'Save drafts and work offline', 'Follow status updates on their own reports'],
    dataScope: 'Own reports and public status updates only',
    permissions: ['report.create', 'report.viewOwn'],
  },
  personnel: {
    key: 'personnel',
    label: 'Emergency Personnel',
    short: 'Personnel',
    home: '/personnel',
    summary: 'Authorised responder who reviews, verifies and works incidents for their organisation.',
    responsibilities: ['Review the incident inbox', 'Verify reports and request more information', 'Assign units and add internal notes'],
    dataScope: 'Incidents routed to their organisation',
    permissions: [
      'incident.view',
      'incident.viewInternal',
      'incident.review',
      'incident.updateStatus',
      'incident.assign',
      'incident.notes',
      'units.view',
      'comms.personnel',
      'analytics.org',
    ],
  },
  org_admin: {
    key: 'org_admin',
    label: 'Organisation Administrator',
    short: 'Org Admin',
    home: '/org',
    summary: 'Manages one participating organisation: its people, units, roles and reports.',
    responsibilities: ['Manage personnel and invitations', 'Configure roles and permissions', 'Manage response units and organisation reports'],
    dataScope: 'Their own organisation only',
    permissions: [
      'incident.view',
      'incident.viewInternal',
      'incident.notes',
      'units.view',
      'units.manage',
      'personnel.manage',
      'personnel.invite',
      'org.profile',
      'org.roles',
      'org.reports',
      'org.settings',
      'analytics.org',
    ],
  },
  command: {
    key: 'command',
    label: 'Emergency Command Centre',
    short: 'Command',
    home: '/command',
    summary: 'Senior coordinator with situational awareness across organisations in a defined operational scope.',
    responsibilities: ['Monitor live incidents and units', 'Coordinate multi-agency responses and escalations', 'Produce situation reports'],
    dataScope: 'Configurable operational scope (regional, district, organisation or multi-organisation)',
    permissions: [
      'incident.view',
      'incident.viewInternal',
      'incident.notes',
      'incident.assign',
      'incident.escalate',
      'incident.coordinate',
      'incident.updateStatus',
      'units.view',
      'comms.command',
      'sitrep.create',
      'analytics.command',
    ],
  },
  super_admin: {
    key: 'super_admin',
    label: 'Super Administrator',
    short: 'Super Admin',
    home: '/admin',
    summary: 'Platform-wide administration, approvals, oversight, audit and configuration.',
    responsibilities: ['Manage users and organisations', 'Approve personnel and organisations', 'Configure categories, integrations and security'],
    dataScope: 'Entire platform',
    permissions: [
      'incident.view',
      'incident.viewAll',
      'incident.viewInternal',
      'units.view',
      'analytics.platform',
      'platform.users',
      'platform.orgs',
      'platform.approvals',
      'platform.categories',
      'platform.notifications',
      'platform.audit',
      'platform.integrations',
      'platform.settings',
      'platform.security',
    ],
  },
};

export const ROLE_ORDER: RoleKey[] = ['public', 'personnel', 'org_admin', 'command', 'super_admin'];

/* ---------- Organisation-level roles (managed by organisation administrators) ---------- */

export const ORG_ROLE_LABELS: Record<OrgRoleKey, string> = {
  org_admin: 'Organisation Administrator',
  incident_manager: 'Incident Manager',
  senior: 'Senior Personnel',
  personnel: 'Emergency Personnel',
  read_only: 'Read-Only Personnel',
  commander: 'Command Coordinator',
};

export const ORG_ROLE_ORDER: OrgRoleKey[] = ['org_admin', 'incident_manager', 'senior', 'personnel', 'read_only'];

export const ORG_PERMISSIONS: { key: Permission; label: string; description: string }[] = [
  { key: 'incident.view', label: 'View organisation incidents', description: 'See incidents routed to the organisation.' },
  { key: 'incident.review', label: 'Review and verify incidents', description: 'Verify, reject or request more information.' },
  { key: 'incident.updateStatus', label: 'Update incident status', description: 'Move incidents through the lifecycle.' },
  { key: 'incident.assign', label: 'Assign response units', description: 'Commit available units to an incident.' },
  { key: 'incident.notes', label: 'Add internal notes', description: 'Write notes hidden from the public.' },
  { key: 'units.manage', label: 'Manage response units', description: 'Create units and change availability.' },
  { key: 'personnel.manage', label: 'Manage personnel', description: 'Edit and deactivate personnel accounts.' },
  { key: 'personnel.invite', label: 'Invite personnel', description: 'Send demonstration invitations.' },
  { key: 'org.reports', label: 'View organisation reports', description: 'Access organisation analytics.' },
  { key: 'org.profile', label: 'Edit organisation profile', description: 'Change organisation details.' },
];

export const DEFAULT_ORG_ROLE_PERMISSIONS: Record<OrgRoleKey, Permission[]> = {
  org_admin: ORG_PERMISSIONS.map((p) => p.key),
  incident_manager: ['incident.view', 'incident.review', 'incident.updateStatus', 'incident.assign', 'incident.notes', 'units.manage', 'org.reports'],
  senior: ['incident.view', 'incident.review', 'incident.updateStatus', 'incident.assign', 'incident.notes'],
  personnel: ['incident.view', 'incident.updateStatus', 'incident.notes'],
  read_only: ['incident.view'],
  commander: ORG_PERMISSIONS.map((p) => p.key),
};

/** Permissions that the organisation-role matrix can restrict for the personnel interface. */
export const ORG_GOVERNED = new Set<Permission>(ORG_PERMISSIONS.map((p) => p.key));
