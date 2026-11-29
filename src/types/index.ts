/* Central domain types for Alert Bridge. Every role reads the same records. */

export type RoleKey = 'public' | 'personnel' | 'org_admin' | 'command' | 'super_admin';

export type CategoryId =
  | 'road_accident'
  | 'fire'
  | 'medical'
  | 'crime'
  | 'missing_person'
  | 'flooding'
  | 'natural_disaster'
  | 'building_collapse'
  | 'other';

export type Severity = 'low' | 'moderate' | 'high' | 'critical';

export type IncidentStatus =
  | 'submitted'
  | 'under_review'
  | 'needs_info'
  | 'verified'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'rejected';

export type EscalationLevel = 'normal' | 'elevated' | 'high_priority' | 'critical';
export type CoordinationStatus = 'awaiting' | 'coordinating' | 'coordinated' | 'stood_down';

export interface GeoLocation {
  region: string;
  district: string;
  town: string;
  landmark: string;
  lat: number;
  lng: number;
}

export interface Evidence {
  id: string;
  kind: 'image' | 'video';
  name: string;
  size: number;
  /** A data URL thumbnail or a bundled public path. Videos keep no persisted source. */
  src?: string;
  /** True when the full preview only existed in the reporter's browser session. */
  sessionOnly?: boolean;
}

export type TimelineKind =
  | 'status'
  | 'note'
  | 'assignment'
  | 'severity'
  | 'escalation'
  | 'coordination'
  | 'system';

export interface TimelineEvent {
  id: string;
  at: string;
  kind: TimelineKind;
  status?: IncidentStatus;
  title: string;
  detail?: string;
  actor: string;
  /** Public events are visible to the reporter. Internal ones never leave the operational interfaces. */
  visibility: 'public' | 'internal';
}

export interface InternalNote {
  id: string;
  at: string;
  author: string;
  authorRole: RoleKey;
  body: string;
}

export interface Incident {
  id: string;
  ref: string;
  category: CategoryId;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  escalation: EscalationLevel;
  coordination: CoordinationStatus;
  reporterId: string;
  reporterName: string;
  reporterPhone: string;
  location: GeoLocation;
  peopleAffected: number | null;
  occurredAt: string;
  submittedAt: string;
  updatedAt: string;
  details: Record<string, string>;
  extraInfo: string;
  evidence: Evidence[];
  orgIds: string[];
  leadOrgId: string;
  /**
   * Where each organisation's copy of the shared record was routed inside its hierarchy.
   * One incident record, many organisations: each sees it at its own routed branch.
   */
  routing?: IncidentRouting[];
  unitIds: string[];
  personnelIds: string[];
  infoRequest?: string;
  timeline: TimelineEvent[];
  notes: InternalNote[];
  source: 'seed' | 'user';
}

export type OrgType =
  | 'police'
  | 'fire'
  | 'ambulance'
  | 'disaster'
  | 'immigration'
  | 'military'
  | 'coordination'
  | 'volunteer';

export type OrgStatus = 'approved' | 'pending' | 'rejected' | 'suspended';

export interface Organisation {
  id: string;
  name: string;
  shortName: string;
  parent: string;
  type: OrgType;
  description: string;
  scope: 'regional' | 'national';
  regions: string[];
  region: string;
  district: string;
  address: string;
  phone: string;
  email: string;
  head: string;
  status: OrgStatus;
  createdAt: string;
  requestNote?: string;
  /** Configurable hierarchy levels, top first (for example National HQ, Region, District, Station). */
  levels?: string[];
}

export interface IncidentRouting {
  orgId: string;
  branchId: string;
  at: string;
  /** How the branch was chosen, shown to staff so routing decisions are explainable. */
  reason: string;
}

/** A node in an organisation's hierarchy: a headquarters, region, division, district, station or unit. */
export interface OrgBranch {
  id: string;
  orgId: string;
  parentId: string | null;
  /** Index into the organisation's `levels`. */
  level: number;
  name: string;
  region: string;
  district: string;
  town: string;
  lat: number;
  lng: number;
  phone: string;
  email: string;
  adminId?: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export type AnnouncementCategory = 'national' | 'regional' | 'organisation' | 'branch' | 'security' | 'weather' | 'public_safety' | 'operational';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  priority: 'normal' | 'important' | 'urgent';
  issuer: string;
  issuerRole: RoleKey;
  /** Audience. Empty fields mean "everyone at that level". */
  orgId?: string;
  branchId?: string;
  region?: string;
  audienceLabel: string;
  publishedAt: string;
  readBy: string[];
}

export type OrgRoleKey = 'org_admin' | 'incident_manager' | 'senior' | 'personnel' | 'read_only' | 'commander';

export type PersonnelStatus = 'active' | 'inactive' | 'pending' | 'rejected';

export interface Personnel {
  id: string;
  name: string;
  email: string;
  phone: string;
  orgId: string;
  role: OrgRoleKey;
  title: string;
  badge: string;
  status: PersonnelStatus;
  unitId?: string;
  /** Position in the organisation hierarchy. Controls what this person can see. */
  branchId?: string;
  staffId?: string;
  region: string;
  joinedAt: string;
  lastActive: string;
  approval?: {
    requestedAt: string;
    note: string;
    documents: string[];
    infoRequested?: string;
    requestedRole?: OrgRoleKey;
    /** 'request' = self-service account request; 'seed' = demonstration record. */
    source?: 'request' | 'seed';
  };
}

export type UnitStatus = 'available' | 'assigned' | 'en_route' | 'on_scene' | 'off_duty' | 'maintenance';

export interface ResponseUnit {
  id: string;
  orgId: string;
  name: string;
  callSign: string;
  type: string;
  personnelIds: string[];
  personnelCount: number;
  status: UnitStatus;
  branchId?: string;
  region: string;
  town: string;
  lat: number;
  lng: number;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  region: string;
  status: 'active' | 'suspended';
  joinedAt: string;
  lastActive: string;
  verified: boolean;
}

export type NotificationCategory = 'report' | 'status' | 'assignment' | 'system' | 'message' | 'approval';

export interface AppNotification {
  id: string;
  role: RoleKey;
  /** Narrows the audience inside a role (a user id or an organisation id). */
  userId?: string;
  orgId?: string;
  title: string;
  body: string;
  category: NotificationCategory;
  read: boolean;
  at: string;
  link?: string;
}

export interface ReportForm {
  category: CategoryId | '';
  title: string;
  description: string;
  severity: Severity | '';
  occurredAt: string;
  peopleAffected: string;
  extraInfo: string;
  details: Record<string, string>;
  location: {
    region: string;
    district: string;
    town: string;
    landmark: string;
    lat: number | null;
    lng: number | null;
  };
  evidence: Evidence[];
}

export interface Draft {
  id: string;
  form: ReportForm;
  step: number;
  createdAt: string;
  updatedAt: string;
}

export type OutboxStatus = 'pending' | 'syncing' | 'failed';

export interface OutboxItem {
  id: string;
  form: ReportForm;
  status: OutboxStatus;
  createdAt: string;
  attempts: number;
  lastAttemptAt?: string;
  error?: string;
}

export interface Message {
  id: string;
  author: string;
  authorRole: RoleKey;
  body: string;
  at: string;
  kind: 'message' | 'note';
}

export interface Thread {
  id: string;
  scope: 'personnel' | 'command';
  orgId?: string;
  incidentId?: string;
  title: string;
  participants: string[];
  messages: Message[];
  updatedAt: string;
  unread: number;
}

export type LogCategory = 'incident' | 'personnel' | 'organisation' | 'user' | 'system' | 'security' | 'coordination';

export interface ActivityLog {
  id: string;
  at: string;
  actor: string;
  actorId: string;
  actorRole: RoleKey;
  orgId?: string;
  action: string;
  target: string;
  details: string;
  category: LogCategory;
}

export interface Invitation {
  id: string;
  orgId: string;
  name: string;
  email: string;
  role: OrgRoleKey;
  unitId?: string;
  branchId?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  sentAt: string;
  expiresAt: string;
  invitedBy: string;
}

export interface CategoryField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'yesno';
  options?: string[];
  placeholder?: string;
}

export interface CategoryConfig {
  id: CategoryId;
  name: string;
  short: string;
  description: string;
  guidance: string[];
  active: boolean;
  fields: CategoryField[];
  orgTypes: OrgType[];
}

export type IntegrationStatus = 'not_connected' | 'demo' | 'planned' | 'configured_demo';

export interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  status: IntegrationStatus;
  config: Record<string, string>;
  updatedAt: string;
}

export interface Broadcast {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'public' | 'personnel' | 'org_admin' | 'command';
  status: 'draft' | 'scheduled' | 'sent';
  scheduledFor?: string;
  sentAt?: string;
  createdAt: string;
  createdBy: string;
}

export interface SituationReport {
  id: string;
  title: string;
  createdAt: string;
  createdBy: string;
  periodHours: number;
  scopeLabel: string;
  summary: string;
  stats: {
    active: number;
    critical: number;
    resolved: number;
    unitsAvailable: number;
    unitsCommitted: number;
  };
  criticalRefs: string[];
  regional: { region: string; count: number }[];
}

export interface CommandScope {
  type: 'regional' | 'district' | 'organisation' | 'multi_org';
  regions: string[];
  districts: string[];
  orgIds: string[];
}

export interface Preferences {
  notifications: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    statusUpdates: boolean;
    criticalOnly: boolean;
    digest: 'off' | 'daily' | 'weekly';
  };
  privacy: {
    shareLocation: boolean;
    showNameToResponders: boolean;
    allowFollowUpContact: boolean;
  };
  account: {
    language: 'en' | 'tw' | 'ee' | 'ga';
    compactTables: boolean;
    landingPage: string;
  };
}

export interface SystemSettings {
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  defaultRegion: string;
  timezone: string;
  maxEvidenceMb: number;
  maxEvidenceFiles: number;
  reportRetentionDays: number;
  allowGuestReports: boolean;
  autoRouting: boolean;
  requirePhoneVerification: boolean;
}

export interface SecuritySettings {
  adminMfaRequired: boolean;
  personnelMfaRequired: boolean;
  sessionTimeoutMinutes: number;
  passwordMinLength: number;
  lockoutAttempts: number;
  auditRetentionDays: number;
}

export interface OrgSettings {
  autoAcceptRouting: boolean;
  requireSecondReview: boolean;
  notifyOnCritical: boolean;
  shiftPattern: '8h' | '12h' | '24h';
  publicUpdateTemplate: string;
}
