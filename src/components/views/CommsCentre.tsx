import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Lock, MessageSquarePlus, MessagesSquare, Send, StickyNote } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { incidentPath, useActor, useMyOrgId, useRole, useScopedIncidents, useScopedThreads } from '@/hooks/useScope';
import { cn, formatDateTime, formatTime, timeAgo } from '@/lib/utils';
import { Avatar, EmptyState } from '@/components/ui/Misc';
import { Button, IconButton } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Overlay';
import { SearchInput, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { ROLES } from '@/config/roles';
import { toast } from '@/store/toast';

/** Internal message threads. Messages stay in this browser — nothing is transmitted. */
export function CommsCentre() {
  const role = useRole();
  const actor = useActor();
  const threads = useScopedThreads();
  const incidents = useScopedIncidents();
  const sendMessage = useStore((s) => s.sendMessage);
  const markRead = useStore((s) => s.markThreadRead);
  const createThread = useStore((s) => s.createThread);
  const myOrgId = useMyOrgId();
  const offline = useStore((s) => s.session.offline);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [body, setBody] = useState('');
  const [asNote, setAsNote] = useState(false);
  const [creating, setCreating] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const scope = role === 'command' ? 'command' : 'personnel';

  const sorted = useMemo(
    () => [...threads].filter((t) => !q || t.title.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [threads, q],
  );
  const active = threads.find((t) => t.id === activeId) ?? null;
  const linked = active?.incidentId ? incidents.find((i) => i.id === active.incidentId) : undefined;

  useEffect(() => {
    if (active && active.unread > 0) markRead(active.id);
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [active, markRead]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !body.trim()) return;
    if (offline) {
      toast.warning('You are offline', 'Messages cannot be sent while offline. Your text has been kept.');
      return;
    }
    sendMessage(active.id, body.trim(), asNote ? 'note' : 'message');
    setBody('');
    if (asNote && active.incidentId) toast.success('Coordination note logged', 'Also recorded on the incident timeline (internal).');
  };

  return (
    <div className="grid h-[calc(100vh-210px)] min-h-[520px] overflow-hidden rounded-sm border border-line md:grid-cols-[320px_minmax(0,1fr)]">
      <div className={cn('flex min-h-0 flex-col border-line md:border-r', active && 'hidden md:flex')}>
        <div className="flex items-center gap-2 border-b border-line p-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search threads" label="Search threads" className="flex-1" />
          <IconButton label="New thread" onClick={() => setCreating(true)} className="bg-brand-600 text-white hover:bg-brand-700 hover:text-white">
            <MessageSquarePlus className="size-4" />
          </IconButton>
        </div>
        {sorted.length === 0 ? (
          <EmptyState icon={MessagesSquare} title="No threads" body="Start a thread to coordinate with colleagues." />
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {sorted.map((t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(t.id)}
                    className={cn('flex w-full gap-3 border-b border-line px-3.5 py-3 text-left hover:bg-mist', activeId === t.id && 'bg-brand-50')}
                    aria-current={activeId === t.id || undefined}
                  >
                    <Avatar name={t.title} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn('truncate text-sm', t.unread ? 'font-semibold text-ink' : 'font-medium text-charcoal')}>{t.title}</span>
                        <span className="shrink-0 text-[11px] text-muted">{timeAgo(t.updatedAt)}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] text-muted">
                          {last ? `${last.author.split(' ')[0]}: ${last.body}` : 'No messages yet'}
                        </span>
                        {t.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold text-white">{t.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className={cn('flex min-h-0 flex-col', !active && 'hidden md:flex')}>
        {!active ? (
          <EmptyState icon={MessagesSquare} title="Select a thread" body="Internal messages are stored in this browser for the demonstration. Nothing is transmitted." className="m-auto" />
        ) : (
          <>
            <header className="flex items-center gap-3 border-b border-line px-4 py-3">
              <IconButton label="Back to threads" className="md:hidden" onClick={() => setActiveId(null)}>
                <ArrowLeft className="size-4" />
              </IconButton>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">{active.title}</h2>
                <p className="truncate text-xs text-muted">{active.participants.join(', ')}</p>
              </div>
              {linked && (
                <Link to={incidentPath(role, linked.id)} className="shrink-0 font-mono text-xs font-semibold text-brand-700 hover:underline">
                  {linked.ref}
                </Link>
              )}
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-mist px-4 py-4">
              {active.messages.map((m) => {
                const mine = m.author === actor.name;
                return (
                  <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[78%] rounded-md px-3.5 py-2 text-sm', m.kind === 'note' ? 'border border-dashed border-warning/60 bg-warning-soft' : mine ? 'bg-brand-600 text-white' : 'bg-white')}>
                      {!mine && (
                        <p className="mb-0.5 text-xs font-semibold text-brand-800">
                          {m.author} <span className="font-normal text-muted">· {ROLES[m.authorRole]?.short}</span>
                        </p>
                      )}
                      {m.kind === 'note' && (
                        <p className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold tracking-wide text-warning uppercase">
                          <StickyNote className="size-3" aria-hidden /> Coordination note
                        </p>
                      )}
                      <p className="whitespace-pre-line">{m.body}</p>
                      <p className={cn('mt-1 text-right text-[11px]', mine && m.kind !== 'note' ? 'text-white/75' : 'text-muted')} title={formatDateTime(m.at)}>
                        {formatTime(m.at)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
            <form onSubmit={send} className="border-t border-line p-3">
              <div className="flex items-end gap-2">
                <label htmlFor="msg" className="sr-only">
                  Message
                </label>
                <textarea
                  id="msg"
                  rows={1}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(e);
                    }
                  }}
                  placeholder={offline ? 'Offline: messages cannot be sent' : 'Write a message (Enter to send)'}
                  className="max-h-32 min-h-11 flex-1 resize-y rounded-md border border-line-strong px-3.5 py-2.5 text-sm"
                />
                <Button type="submit" disabled={!body.trim()} icon={<Send className="size-4" />} aria-label="Send message">
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
                {active.incidentId ? (
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={asNote} onChange={(e) => setAsNote(e.target.checked)} className="accent-brand-600" />
                    Also log as a coordination note on the incident
                  </label>
                ) : (
                  <span />
                )}
                <span className="inline-flex items-center gap-1">
                  <Lock className="size-3" aria-hidden /> Internal. Stored locally (demo)
                </span>
              </div>
            </form>
          </>
        )}
      </div>

      <NewThreadModal
        open={creating}
        onClose={() => setCreating(false)}
        incidents={incidents.filter((i) => !['closed', 'rejected'].includes(i.status)).slice(0, 60)}
        onCreate={(title, incidentId, first) => {
          const id = createThread({ scope, title, incidentId: incidentId || undefined, orgId: scope === 'personnel' ? myOrgId : undefined, body: first });
          setActiveId(id);
          setCreating(false);
          toast.success('Thread created');
        }}
      />
    </div>
  );
}

function NewThreadModal({
  open,
  onClose,
  incidents,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  incidents: { id: string; ref: string; title: string }[];
  onCreate: (title: string, incidentId: string, body: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [incidentId, setIncidentId] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const reset = () => {
    setTitle('');
    setIncidentId('');
    setBody('');
    setErrors({});
  };
  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      dirty={!!title || !!body}
      title="New thread"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              const e: Record<string, string> = {};
              const inc = incidents.find((i) => i.id === incidentId);
              const finalTitle = title.trim() || (inc ? `${inc.ref} · ${inc.title}` : '');
              if (!finalTitle) e.title = 'Give the thread a title or link an incident.';
              if (!body.trim()) e.body = 'Write the first message.';
              setErrors(e);
              if (Object.keys(e).length) return;
              onCreate(finalTitle, incidentId, body.trim());
              reset();
            }}
          >
            Create thread
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <SelectInput label="Link to an incident (optional)" value={incidentId} onChange={(e) => setIncidentId(e.target.value)} placeholder="Not linked" options={incidents.map((i) => ({ value: i.id, label: `${i.ref} · ${i.title}` }))} />
        <TextInput label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} hint={incidentId ? 'Leave blank to use the incident reference.' : undefined} />
        <TextArea label="First message" required rows={3} value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} />
      </div>
    </Modal>
  );
}
