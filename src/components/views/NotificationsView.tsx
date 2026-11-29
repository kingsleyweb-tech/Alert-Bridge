import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Bell, BellOff, Check, CheckCheck, MailOpen, Trash2 } from 'lucide-react';
import type { AppNotification, NotificationCategory } from '@/types';
import { useStore } from '@/store/useStore';
import { useScopedNotifications } from '@/hooks/useScope';
import { cn, formatDateTime, timeAgo } from '@/lib/utils';
import { EmptyState, Pagination, Tabs } from '@/components/ui/Misc';
import { FilterSelect } from '@/components/ui/Field';
import { Button, IconButton } from '@/components/ui/Button';
import { toast } from '@/store/toast';

const CAT: Record<NotificationCategory, string> = { report: 'Reports', status: 'Status updates', assignment: 'Assignments', system: 'System', message: 'Messages', approval: 'Approvals' };

export function NotificationsView() {
  const items = useScopedNotifications();
  const markRead = useStore((s) => s.markNotificationRead);
  const markAll = useStore((s) => s.markAllNotificationsRead);
  const remove = useStore((s) => s.deleteNotification);
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const sorted = useMemo(() => [...items].sort((a, b) => b.at.localeCompare(a.at)), [items]);
  const filtered = sorted.filter((n) => (tab === 'all' || !n.read) && (!cat || n.category === cat));
  const unread = items.filter((n) => !n.read);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const cats = [...new Set(items.map((n) => n.category))];

  const open = (n: AppNotification) => {
    if (!n.read) markRead(n.id);
    if (n.link) navigate(n.link);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { value: 'all', label: 'All', count: items.length },
            { value: 'unread', label: 'Unread', count: unread.length },
          ]}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />
        <div className="flex items-center gap-2">
          {cats.length > 1 && (
            <FilterSelect
              label="Type"
              value={cat}
              onChange={(v) => {
                setCat(v);
                setPage(1);
              }}
              options={cats.map((c) => ({ value: c, label: CAT[c] }))}
            />
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<CheckCheck className="size-3.5" />}
            disabled={unread.length === 0}
            onClick={() => {
              markAll(unread.map((n) => n.id));
              toast.success('All caught up', `${unread.length} notifications marked as read.`);
            }}
          >
            Mark all read
          </Button>
        </div>
      </div>
      <p className="mb-4 text-[13px] text-muted">In-app notifications only. This demonstration does not send email, SMS or push notifications.</p>
      {rows.length === 0 ? (
        <EmptyState
          icon={tab === 'unread' ? BellOff : Bell}
          title={tab === 'unread' ? 'No unread notifications' : 'No notifications'}
          body={tab === 'unread' ? 'You have read everything. New updates will appear here.' : 'Updates about incidents and your account will appear here.'}
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((n) => (
            <li key={n.id} className={cn('group flex animate-fade-in items-start gap-3 py-3.5 pr-1', !n.read && 'bg-brand-50/40')}>
              <span className={cn('mt-2 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')} aria-hidden />
              <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className={cn('text-[15px]', n.read ? 'text-charcoal' : 'font-semibold text-ink')}>{n.title}</span>
                  <span className="text-xs text-muted">{CAT[n.category]}</span>
                </span>
                <span className="mt-0.5 block text-sm text-muted">{n.body}</span>
                <time className="mt-1 block text-xs text-subtle" dateTime={n.at} title={formatDateTime(n.at)}>
                  {timeAgo(n.at)}
                  {!n.read && <span className="sr-only"> · unread</span>}
                </time>
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <IconButton label={n.read ? 'Mark as unread' : 'Mark as read'} onClick={() => markRead(n.id, !n.read)}>
                  {n.read ? <MailOpen className="size-4" /> : <Check className="size-4" />}
                </IconButton>
                <IconButton
                  label="Delete notification"
                  onClick={() => {
                    remove(n.id);
                    toast.info('Notification deleted');
                  }}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={current} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={pageSize} />
    </div>
  );
}
