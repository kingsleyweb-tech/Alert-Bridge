import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  Ban,
  Building2,
  Car,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  CloudLightning,
  Eye,
  Flame,
  FlaskConical,
  HeartPulse,
  HelpCircle,
  Lock,
  MessageCircleQuestion,
  PlayCircle,
  ShieldAlert,
  UserSearch,
  Users,
  Waves,
} from 'lucide-react';
import type { CategoryId, EscalationLevel, IncidentStatus, Severity, UnitStatus } from '@/types';
import { cn, ESCALATION_LABELS, SEVERITY_LABELS, STATUS_LABELS, UNIT_STATUS_LABELS } from '@/lib/utils';
import { useCategoryLookup } from '@/hooks/useScope';

type Tone = 'neutral' | 'info' | 'brand' | 'warning' | 'critical' | 'success' | 'dark';

const toneClass: Record<Tone, string> = {
  neutral: 'bg-canvas text-charcoal',
  info: 'bg-info-soft text-info',
  brand: 'bg-brand-50 text-brand-800',
  warning: 'bg-warning-soft text-warning',
  critical: 'bg-critical-soft text-critical',
  success: 'bg-success-soft text-success',
  dark: 'bg-ink text-white',
};

export function Pill({ tone = 'neutral', icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', toneClass[tone], className)}>
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

const STATUS_META: Record<IncidentStatus, { tone: Tone; icon: LucideIcon }> = {
  submitted: { tone: 'info', icon: CircleDot },
  under_review: { tone: 'warning', icon: Eye },
  needs_info: { tone: 'warning', icon: MessageCircleQuestion },
  verified: { tone: 'brand', icon: CheckCircle2 },
  assigned: { tone: 'brand', icon: Users },
  in_progress: { tone: 'dark', icon: PlayCircle },
  resolved: { tone: 'success', icon: CheckCircle2 },
  closed: { tone: 'neutral', icon: Lock },
  rejected: { tone: 'neutral', icon: Ban },
};

export function StatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <Pill tone={m.tone} icon={m.icon} className={className}>
      {STATUS_LABELS[status]}
    </Pill>
  );
}

const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'bg-success',
  moderate: 'bg-warning-strong',
  high: 'bg-[#d4531c]',
  critical: 'bg-critical',
};
const SEVERITY_LEVEL: Record<Severity, number> = { low: 1, moderate: 2, high: 3, critical: 4 };

/** Severity shown with a 4-step bar meter AND a text label, so it never relies on colour alone. */
export function SeverityIndicator({ severity, compact, className }: { severity: Severity; compact?: boolean; className?: string }) {
  const level = SEVERITY_LEVEL[severity];
  return (
    <span className={cn('inline-flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap', severity === 'critical' ? 'text-critical' : 'text-charcoal', className)}>
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn('w-[3px] rounded-[1px]', i <= level ? SEVERITY_COLOR[severity] : 'bg-line-strong')} style={{ height: 4 + i * 3 }} />
        ))}
      </span>
      {!compact && SEVERITY_LABELS[severity]}
      {compact && <span className="sr-only">{SEVERITY_LABELS[severity]} severity</span>}
    </span>
  );
}

const ESC_TONE: Record<EscalationLevel, Tone> = { normal: 'neutral', elevated: 'warning', high_priority: 'critical', critical: 'critical' };

export function EscalationBadge({ level }: { level: EscalationLevel }) {
  return (
    <Pill tone={ESC_TONE[level]} icon={level === 'normal' ? CircleDashed : AlertTriangle} className={level === 'critical' ? 'ring-1 ring-critical' : undefined}>
      {ESCALATION_LABELS[level]}
    </Pill>
  );
}

const UNIT_TONE: Record<UnitStatus, Tone> = { available: 'success', assigned: 'brand', en_route: 'warning', on_scene: 'dark', off_duty: 'neutral', maintenance: 'neutral' };

export function UnitStatusBadge({ status }: { status: UnitStatus }) {
  return (
    <Pill tone={UNIT_TONE[status]}>
      <span className={cn('size-1.5 rounded-full', status === 'available' ? 'bg-success' : status === 'on_scene' ? 'bg-white' : 'bg-current')} aria-hidden />
      {UNIT_STATUS_LABELS[status]}
    </Pill>
  );
}

export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  road_accident: Car,
  fire: Flame,
  medical: HeartPulse,
  crime: ShieldAlert,
  missing_person: UserSearch,
  flooding: Waves,
  natural_disaster: CloudLightning,
  building_collapse: Building2,
  other: HelpCircle,
};

export function CategoryIcon({ id, className }: { id: CategoryId; className?: string }) {
  const Icon = CATEGORY_ICONS[id] ?? HelpCircle;
  return <Icon className={cn('size-4', className)} aria-hidden />;
}

const SEVERITY_BAR: Record<Severity, string> = {
  critical: 'bg-critical',
  high: 'bg-[#d4622b]',
  moderate: 'bg-warning-strong',
  low: 'bg-success',
};

/**
 * Slim severity marker for list rows. Deliberately icon-free so lists stay calm;
 * the severity is always stated in text next to it as well.
 */
export function SeverityBar({ severity, className }: { severity: Severity; className?: string }) {
  return <span className={cn('w-1 shrink-0 self-stretch rounded-full', SEVERITY_BAR[severity], className)} aria-hidden />;
}

export function CategoryLabel({ id, className }: { id: CategoryId; className?: string }) {
  const lookup = useCategoryLookup();
  return (
    <span className={cn('whitespace-nowrap text-charcoal', className)}>
      {lookup(id)?.name ?? id}
    </span>
  );
}

/** Marks simulated data so it is never mistaken for real operational information. */
export function DemoTag({ className, children = 'Demo data' }: { className?: string; children?: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-xs border border-dashed border-warning/50 bg-warning-soft px-1.5 py-px text-[11px] font-semibold tracking-wide text-warning uppercase', className)}>
      <FlaskConical className="size-3" aria-hidden />
      {children}
    </span>
  );
}

export function StatusDot({ tone }: { tone: 'success' | 'warning' | 'critical' | 'neutral' }) {
  const c = { success: 'bg-success', warning: 'bg-warning-strong', critical: 'bg-critical', neutral: 'bg-subtle' }[tone];
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', c)} aria-hidden />;
}
