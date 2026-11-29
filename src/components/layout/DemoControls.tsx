import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { CloudOff, FlaskConical, RefreshCw, RotateCcw, Wifi, WifiOff, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { ROLE_ORDER, ROLES } from '@/config/roles';
import { cn, timeAgo } from '@/lib/utils';
import { Toggle } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Overlay';
import { toast } from '@/store/toast';

/** Thin strip that is always visible: this is a prototype and nothing is real. */
export function DemoStrip() {
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-[12px] leading-5 text-white/85">
      <FlaskConical className="mr-1.5 inline size-3.5 -translate-y-px text-warning-strong" aria-hidden />
      <strong className="font-semibold text-white">Demonstration prototype.</strong> Reports are not sent to any emergency service. In a real emergency, contact your local emergency services directly.
    </div>
  );
}

export function OfflineBanner() {
  const offline = useStore((s) => s.session.offline);
  const outbox = useStore((s) => s.outbox);
  const lastSyncAt = useStore((s) => s.session.lastSyncAt);
  const setOffline = useStore((s) => s.setOffline);
  const role = useStore((s) => s.session.role);
  const failed = outbox.filter((o) => o.status === 'failed').length;
  if (!offline && (failed === 0 || role !== 'public')) return null;
  return (
    <div role="status" className={cn('flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-[13px]', offline ? 'bg-warning-soft text-ink' : 'bg-critical-soft text-ink')}>
      {offline ? <WifiOff className="size-4 text-warning" aria-hidden /> : <CloudOff className="size-4 text-critical" aria-hidden />}
      {offline ? (
        <span>
          <strong className="font-semibold">You are offline (simulated).</strong> New reports are saved to your device and will not reach anyone until you reconnect.
          {outbox.length > 0 && ` ${outbox.length} waiting to send.`}
          {lastSyncAt && ` Last synced ${timeAgo(lastSyncAt)}.`}
        </span>
      ) : (
        <span>
          <strong className="font-semibold">{failed} report{failed > 1 ? 's' : ''} failed to send.</strong> Open Drafts &amp; Outbox to retry.
        </span>
      )}
      {offline && (
        <button type="button" onClick={() => setOffline(false)} className="font-semibold text-brand-800 underline underline-offset-2">
          Go back online
        </button>
      )}
    </div>
  );
}

/** Floating panel for presenters: switch role, simulate offline/sync failure and reset data. */
export function DemoControls({ raised }: { raised?: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const session = useStore((s) => s.session);
  const setOffline = useStore((s) => s.setOffline);
  const setFail = useStore((s) => s.setSimulateSyncFailure);
  const enterRole = useStore((s) => s.enterRole);
  const resetDemo = useStore((s) => s.resetDemo);
  const outbox = useStore((s) => s.outbox);
  const navigate = useNavigate();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={panel} className={cn('fixed right-4 bottom-4 z-[900] print:hidden', raised && 'bottom-20 lg:bottom-4')}>
      {open && (
        <div role="dialog" aria-label="Demo controls" className="mb-3 w-[min(340px,calc(100vw-2rem))] animate-scale-in rounded-md border border-line bg-white p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">Demo controls</p>
            <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-canvas" aria-label="Close demo controls">
              <X className="size-4" />
            </button>
          </div>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Switch role</p>
          <div className="mb-4 grid grid-cols-1 gap-1">
            {ROLE_ORDER.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  enterRole(r);
                  navigate(ROLES[r].home);
                  setOpen(false);
                  toast.info(`Now viewing as ${ROLES[r].label}`, 'Data is shared across roles.');
                }}
                className={cn('flex items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-sm hover:bg-canvas', session.role === r && 'bg-brand-50 font-semibold text-brand-800')}
                aria-current={session.role === r || undefined}
              >
                {ROLES[r].label}
                {session.role === r && <span className="text-xs">Current</span>}
              </button>
            ))}
          </div>
          <p className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">Connectivity</p>
          <div className="divide-y divide-line">
            <Toggle
              label="Simulate offline"
              description="Reports are queued locally instead of submitted."
              checked={session.offline}
              onChange={(v) => {
                setOffline(v);
                toast[v ? 'warning' : 'success'](v ? 'Offline mode on' : 'Back online', v ? 'New reports will be queued on this device.' : outbox.length ? 'Queued reports will now sync.' : undefined);
              }}
            />
            <Toggle label="Simulate sync failure" description="The next sync attempt fails so you can demo retry." checked={session.simulateSyncFailure} onChange={setFail} />
          </div>
          <Button variant="danger" size="sm" className="mt-4 w-full" icon={<RotateCcw className="size-3.5" />} onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="ml-auto flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-ink-soft"
      >
        {session.offline ? <WifiOff className="size-4 text-warning-strong" aria-hidden /> : <Wifi className="size-4 text-brand-300" aria-hidden />}
        Demo
        {session.role && <span className="hidden font-normal text-white/70 sm:inline">· {ROLES[session.role].short}</span>}
      </button>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        tone="danger"
        title="Reset all demo data?"
        body="Every incident, draft, message, setting and change made in this browser will be replaced with fresh sample data. Your current role is kept."
        confirmLabel="Reset demo"
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
          setOpen(false);
          toast.success('Demo data reset', 'Fresh sample data has been loaded.');
        }}
      />
    </div>
  );
}

/** Mirrors the browser's real connectivity and auto-syncs the outbox on reconnect. */
export function ConnectivityWatcher() {
  const offline = useStore((s) => s.session.offline);
  const outbox = useStore((s) => s.outbox);
  const setOffline = useStore((s) => s.setOffline);
  const syncOutbox = useStore((s) => s.syncOutbox);
  const prev = useRef(offline);

  useEffect(() => {
    const on = () => {
      setOffline(false);
      toast.success('Connection restored');
    };
    const off = () => {
      setOffline(true);
      toast.warning('Connection lost', 'Reports will be queued on this device.');
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, [setOffline]);

  useEffect(() => {
    const wasOffline = prev.current;
    prev.current = offline;
    if (wasOffline && !offline && outbox.some((o) => o.status === 'pending')) {
      const ids = outbox.filter((o) => o.status === 'pending').map((o) => o.id);
      toast.info('Syncing queued reports…', `${ids.length} waiting to send.`);
      void syncOutbox(ids).then(({ sent, failed }) => {
        if (sent) toast.success(`${sent} queued report${sent > 1 ? 's' : ''} submitted`, 'Now visible to the receiving organisations (demo).');
        if (failed) toast.error(`${failed} report${failed > 1 ? 's' : ''} failed to send`, 'Open Drafts & Outbox to retry.');
      });
    }
  }, [offline, outbox, syncOutbox]);
  return null;
}

export function SyncIcon({ spinning }: { spinning?: boolean }) {
  return <RefreshCw className={cn('size-4', spinning && 'animate-spin')} aria-hidden />;
}
