import clsx, { type ClassValue } from 'clsx';
import type {
  CoordinationStatus,
  EscalationLevel,
  IncidentStatus,
  OrgType,
  Severity,
  UnitStatus,
} from '@/types';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

let idCounter = 0;
export function uid(prefix = 'id') {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const nowIso = () => new Date().toISOString();

/* ---------------- Dates ---------------- */

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));

export function timeAgo(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  const mo = Math.floor(d / 30);
  return `${mo} month${mo === 1 ? '' : 's'} ago`;
}

export function durationSince(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** Value for <input type="datetime-local"> in local time. */
export function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function initials(name: string) {
  return name
    .replace(/^(Dr|Mr|Mrs|Ms|Sgt|Insp|Supt|DSP|ADO|DO|Col|Capt)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function pluralise(n: number, word: string, plural = `${word}s`) {
  return `${n} ${n === 1 ? word : plural}`;
}

/* ---------------- Labels ---------------- */

export const STATUS_LABELS: Record<IncidentStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  needs_info: 'More Info Requested',
  verified: 'Verified',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
  rejected: 'Rejected',
};

export const STATUS_FLOW: IncidentStatus[] = [
  'submitted',
  'under_review',
  'verified',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
];

export const OPEN_STATUSES: IncidentStatus[] = ['submitted', 'under_review', 'needs_info', 'verified', 'assigned', 'in_progress'];
export const ACTIVE_STATUSES: IncidentStatus[] = ['verified', 'assigned', 'in_progress'];
export const DONE_STATUSES: IncidentStatus[] = ['resolved', 'closed'];

export const isOpen = (s: IncidentStatus) => OPEN_STATUSES.includes(s);

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  critical: 'Critical',
};
export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'moderate', 'low'];
export const SEVERITY_RANK: Record<Severity, number> = { critical: 4, high: 3, moderate: 2, low: 1 };

export const ESCALATION_LABELS: Record<EscalationLevel, string> = {
  normal: 'Normal',
  elevated: 'Elevated',
  high_priority: 'High Priority',
  critical: 'Critical',
};
export const ESCALATION_ORDER: EscalationLevel[] = ['normal', 'elevated', 'high_priority', 'critical'];

export const COORDINATION_LABELS: Record<CoordinationStatus, string> = {
  awaiting: 'Awaiting coordination',
  coordinating: 'Coordinating',
  coordinated: 'Coordinated',
  stood_down: 'Stood down',
};

export const UNIT_STATUS_LABELS: Record<UnitStatus, string> = {
  available: 'Available',
  assigned: 'Assigned',
  en_route: 'En route',
  on_scene: 'On scene',
  off_duty: 'Off duty',
  maintenance: 'Maintenance',
};

export const ORG_TYPE_LABELS: Record<OrgType, string> = {
  police: 'Police',
  fire: 'Fire & Rescue',
  ambulance: 'Ambulance / EMS',
  disaster: 'Disaster Management',
  immigration: 'Immigration',
  military: 'Armed Forces',
  coordination: 'Coordination Centre',
  volunteer: 'Volunteer / NGO',
};

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function downloadText(filename: string, content: string, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: Record<string, string | number | null | undefined>[]) {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

/** e.g. "Sunday 29 November" — used as the dashboard eyebrow. */
export function todayLabel(d = new Date()) {
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Time-of-day greeting for dashboard headings. */
export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
