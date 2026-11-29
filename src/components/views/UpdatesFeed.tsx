import { useMemo, useState } from 'react';
import { CheckCheck, Megaphone, Plus } from 'lucide-react';
import type { Announcement, AnnouncementCategory } from '@/types';
import { useStore } from '@/store/useStore';
import { useMyPlacement, useRole, useScopedAnnouncements } from '@/hooks/useScope';
import { cn, formatDateTime, timeAgo } from '@/lib/utils';
import { REGION_NAMES } from '@/data/ghana';
import { DEMO_ORG_ID } from '@/data/seed';
import { Button } from '@/components/ui/Button';
import { EmptyState, Tabs } from '@/components/ui/Misc';
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { Drawer } from '@/components/ui/Overlay';
import { toast } from '@/store/toast';

export const ANNOUNCEMENT_LABELS: Record<AnnouncementCategory, string> = {
  national: 'National',
  regional: 'Regional',
  organisation: 'Organisation',
  branch: 'Branch',
  security: 'Security',
  weather: 'Weather',
  public_safety: 'Public safety',
  operational: 'Operational',
};

const PRIORITY_STYLE: Record<Announcement['priority'], string> = {
  urgent: 'bg-critical-soft text-critical',
  important: 'bg-warning-soft text-warning',
  normal: 'bg-wash text-charcoal',
};

type Scoped = Announcement & { read: boolean };

/** Compact list for dashboards. */
export function UpdatesList({ items, limit = 4 }: { items: Scoped[]; limit?: number }) {
  if (items.length === 0) return <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">No updates for you yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {items.slice(0, limit).map((a) => (
        <li key={a.id} className="flex gap-3 py-3">
          <span className={cn('mt-2 size-2 shrink-0 rounded-full', a.read ? 'bg-transparent' : 'bg-brand-600')} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className={cn('relative truncate text-[15px]', a.read ? 'font-medium text-charcoal' : 'font-semibold text-ink')}>
              {a.title}
              {!a.read && <span className="sr-only"> (unread)</span>}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-muted">
              {a.priority !== 'normal' && <span className={a.priority === 'urgent' ? 'font-semibold text-critical' : 'font-semibold text-warning'}>{a.priority === 'urgent' ? 'Urgent' : 'Important'} · </span>}
              {ANNOUNCEMENT_LABELS[a.category]} · {a.issuer} · {timeAgo(a.publishedAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Full Updates & News feed with filters, read state and (for authorised roles) simulated publishing. */
export function UpdatesFeed() {
  const role = useRole();
  const items = useScopedAnnouncements();
  const markRead = useStore((s) => s.markAnnouncementsRead);
  const [filter, setFilter] = useState<'all' | 'unread' | AnnouncementCategory>('all');
  const [open, setOpen] = useState(false);
  const canPublish = role === 'org_admin' || role === 'command' || role === 'super_admin';
  const sorted = useMemo(() => [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), [items]);
  const shown = sorted.filter((a) => (filter === 'all' ? true : filter === 'unread' ? !a.read : a.category === filter));
  const unread = sorted.filter((a) => !a.read);
  const presentCats = (Object.keys(ANNOUNCEMENT_LABELS) as AnnouncementCategory[]).filter((c) => sorted.some((a) => a.category === c));

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={setFilter}
          tabs={[{ value: 'all' as const, label: 'All', count: sorted.length }, { value: 'unread' as const, label: 'Unread', count: unread.length }, ...presentCats.map((c) => ({ value: c, label: ANNOUNCEMENT_LABELS[c] }))]}
        />
        <div className="flex shrink-0 gap-2">
          {unread.length > 0 && (
            <Button variant="ghost" size="sm" icon={<CheckCheck className="size-4" />} onClick={() => markRead(unread.map((a) => a.id))}>
              Mark all read
            </Button>
          )}
          {canPublish && (
            <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>
              New announcement
            </Button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Megaphone} title={filter === 'unread' ? 'You are all caught up' : 'No updates here'} body="Announcements for your organisation, branch and region appear here." />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {shown.map((a) => (
            <li key={a.id} className={cn('py-5', a.priority === 'urgent' && !a.read && 'border-l-2 border-critical pl-4')}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={cn('rounded-full px-2 py-0.5 font-semibold', PRIORITY_STYLE[a.priority])}>{a.priority === 'normal' ? ANNOUNCEMENT_LABELS[a.category] : `${a.priority === 'urgent' ? 'Urgent' : 'Important'} · ${ANNOUNCEMENT_LABELS[a.category]}`}</span>
                {!a.read && <span className="font-semibold text-brand-700">Unread</span>}
                <span className="text-muted">
                  <time dateTime={a.publishedAt} title={formatDateTime(a.publishedAt)}>
                    {timeAgo(a.publishedAt)}
                  </time>
                </span>
              </div>
              <h3 className={cn('mt-2 text-[17px]', a.read ? 'font-medium' : 'font-semibold')}>{a.title}</h3>
              <p className="mt-1.5 max-w-3xl leading-7 text-charcoal">{a.body}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
                <span>
                  Issued by {a.issuer} · For {a.audienceLabel}
                </span>
                <button type="button" onClick={() => markRead([a.id], !a.read)} className="font-semibold text-brand-700 hover:underline">
                  Mark as {a.read ? 'unread' : 'read'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-[13px] text-muted">Announcements are simulated demonstration content. Nothing is sent by SMS, email or push notification.</p>
      {canPublish && <PublishDrawer open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

function PublishDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const role = useRole();
  const publish = useStore((s) => s.publishAnnouncement);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const scope = useStore((s) => s.commandScope);
  const { org } = useMyPlacement();
  const myOrg = role === 'org_admin' ? orgs.find((o) => o.id === DEMO_ORG_ID) : org;
  type Target = 'national' | 'region' | 'organisation' | 'branch';
  const targets: { value: Target; label: string }[] =
    role === 'super_admin'
      ? [
          { value: 'national', label: 'Everyone (national)' },
          { value: 'region', label: 'One region' },
        ]
      : role === 'command'
        ? [{ value: 'region', label: 'A region in your scope' }]
        : [
            { value: 'organisation', label: 'Whole organisation' },
            { value: 'branch', label: 'One branch' },
          ];
  const [f, setF] = useState({ title: '', body: '', category: 'operational' as AnnouncementCategory, priority: 'normal' as Announcement['priority'], target: targets[0].value, region: role === 'command' ? scope.regions[0] ?? '' : 'Greater Accra', branchId: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const ownBranches = branches.filter((b) => b.orgId === myOrg?.id && b.status === 'active');
  const regionOptions = role === 'command' ? scope.regions : REGION_NAMES;

  const submit = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 5) e.title = 'Give the announcement a clear title.';
    if (f.body.trim().length < 10) e.body = 'Add the message people need to read.';
    if (f.target === 'branch' && !f.branchId) e.branchId = 'Choose the branch.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const branch = branches.find((b) => b.id === f.branchId);
    const audience =
      f.target === 'national'
        ? { audienceLabel: 'All personnel, nationwide' }
        : f.target === 'region'
          ? { region: f.region, audienceLabel: `${f.region} Region` }
          : f.target === 'organisation'
            ? { orgId: myOrg?.id, audienceLabel: myOrg?.name ?? 'Organisation' }
            : { orgId: myOrg?.id, branchId: f.branchId, audienceLabel: branch?.name ?? 'Branch' };
    publish({ title: f.title.trim(), body: f.body.trim(), category: f.category, priority: f.priority, ...audience });
    toast.success('Announcement published (simulated)', `Visible in Updates & News for ${audience.audienceLabel}.`);
    setF((x) => ({ ...x, title: '', body: '' }));
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New announcement"
      description="Published inside the demo only. No messages leave this browser."
      dirty={!!(f.title || f.body)}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>Publish</Button>
        </div>
      }
    >
      <div className="space-y-5">
        <TextInput label="Title" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errors.title} />
        <TextArea label="Message" required rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} error={errors.body} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput label="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as AnnouncementCategory })} options={(Object.keys(ANNOUNCEMENT_LABELS) as AnnouncementCategory[]).map((c) => ({ value: c, label: ANNOUNCEMENT_LABELS[c] }))} />
          <SelectInput label="Priority" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Announcement['priority'] })} options={[{ value: 'normal', label: 'Normal' }, { value: 'important', label: 'Important' }, { value: 'urgent', label: 'Urgent' }]} />
        </div>
        <SelectInput label="Audience" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value as Target })} options={targets} />
        {f.target === 'region' && <SelectInput label="Region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} options={regionOptions} />}
        {f.target === 'branch' && <SelectInput label="Branch" required placeholder="Choose a branch" value={f.branchId} onChange={(e) => setF({ ...f, branchId: e.target.value })} options={ownBranches.map((b) => ({ value: b.id, label: b.name }))} error={errors.branchId} />}
      </div>
    </Drawer>
  );
}
