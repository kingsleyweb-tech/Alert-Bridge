import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Bell, Check, ChevronDown, ChevronsUpDown, Globe, LogOut, Menu, Repeat, ShieldAlert, Siren, UserCircle, Wifi, WifiOff, X } from 'lucide-react';
import type { RoleKey } from '@/types';
import { useStore } from '@/store/useStore';
import { useActor, useMe, useMyPlacement, useRole, useScopedAnnouncements, useScopedIncidents, useScopedNotifications, useScopedThreads } from '@/hooks/useScope';
import { MOBILE_TABS, NAVIGATION, type BadgeKey, type NavGroup } from '@/config/navigation';
import { ROLE_ORDER, ROLES } from '@/config/roles';
import { DEMO_ORG_ID, DEMO_PERSONNEL_IDENTITIES } from '@/data/seed';
import { cn, timeAgo } from '@/lib/utils';
import { Avatar, Dropdown, MenuItem } from '@/components/ui/Misc';
import { ButtonLink, IconButton } from '@/components/ui/Button';
import { Logo } from './Logo';
import { DemoControls, DemoStrip, OfflineBanner } from './DemoControls';

export const NOTIFICATION_PATHS: Record<RoleKey, string> = {
  public: '/app/notifications',
  personnel: '/personnel/notifications',
  org_admin: '/org/notifications',
  command: '/command/notifications',
  super_admin: '/admin/inbox',
};

function useBadges(): Record<BadgeKey, number> {
  const role = useRole();
  const notifications = useScopedNotifications();
  const incidents = useScopedIncidents();
  const threads = useScopedThreads();
  const drafts = useStore((s) => s.drafts);
  const outbox = useStore((s) => s.outbox);
  const personnel = useStore((s) => s.personnel);
  const organisations = useStore((s) => s.organisations);
  const invitations = useStore((s) => s.invitations);
  const updates = useScopedAnnouncements();
  const me = useMe();
  return useMemo(
    () => ({
      unreadNotifications: notifications.filter((n) => !n.read).length,
      drafts: role === 'public' ? drafts.length + outbox.length : 0,
      inbox: incidents.filter((i) => ['submitted', 'under_review', 'needs_info'].includes(i.status)).length,
      assignedToMe: incidents.filter((i) => i.personnelIds.includes(me?.id ?? '') && ['verified', 'assigned', 'in_progress'].includes(i.status)).length,
      awaitingCoordination: incidents.filter((i) => i.coordination === 'awaiting' && !['resolved', 'closed', 'rejected'].includes(i.status)).length,
      pendingApprovals: personnel.filter((p) => p.status === 'pending').length,
      pendingOrgs: organisations.filter((o) => o.status === 'pending').length,
      pendingInvites: invitations.filter((i) => i.orgId === DEMO_ORG_ID && i.status === 'pending').length,
      unreadThreads: threads.filter((t) => t.unread > 0).length,
      unreadUpdates: updates.filter((u) => !u.read).length,
      pendingRequests: personnel.filter((p) => p.status === 'pending' && p.orgId === DEMO_ORG_ID).length,
    }),
    [notifications, incidents, threads, drafts, outbox, personnel, organisations, invitations, role, updates, me],
  );
}

const COLLAPSE_KEY = 'alert-bridge-nav-collapsed';

function readCollapsed(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function NavGroupBlock({ role, group, badges, onNavigate }: { role: RoleKey; group: NavGroup; badges: Record<BadgeKey, number>; onNavigate?: () => void }) {
  const location = useLocation();
  const key = `${role}:${group.label}`;
  const [collapsed, setCollapsed] = useState(() => !!group.collapsible && !!readCollapsed()[key]);
  const holdsCurrent = group.items.some((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to)));
  const open = !group.collapsible || !collapsed || holdsCurrent;
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify({ ...readCollapsed(), [key]: next }));
    } catch {
      /* storage blocked: the choice simply is not remembered */
    }
  };
  const hidden = group.items.reduce((n, i) => n + (i.badge ? badges[i.badge] : 0), 0);
  const listId = `nav-${role}-${(group.label ?? 'main').replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div>
      {group.label &&
        (group.collapsible ? (
          <button type="button" onClick={toggle} aria-expanded={open} aria-controls={listId} disabled={holdsCurrent} className="mb-1 flex w-full items-center gap-2 rounded-full px-4 py-1 text-left text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase transition-colors enabled:hover:text-charcoal">
            <span className="flex-1">{group.label}</span>
            {!open && hidden > 0 && <span className="size-1.5 rounded-full bg-brand-600" aria-label="Has updates" />}
            {!holdsCurrent && <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />}
          </button>
        ) : (
          <p className="mb-1 px-4 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">{group.label}</p>
        ))}
      {open && (
        <ul id={listId} className="flex flex-col gap-0.5">
          {group.items.map((item) => {
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group flex h-10 items-center gap-3 rounded-full px-4 text-[14px] transition-colors',
                      isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-charcoal hover:bg-wash hover:text-ink',
                      item.to === '/app/report' && !isActive && 'font-semibold text-critical hover:text-critical',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon className={cn('size-[18px] shrink-0', isActive ? 'text-brand-700' : item.to === '/app/report' ? 'text-critical' : 'text-muted group-hover:text-charcoal')} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {count > 0 && (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                          {count > 99 ? '99+' : count}
                          <span className="sr-only"> items</span>
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SideNav({ role, onNavigate }: { role: RoleKey; onNavigate?: () => void }) {
  const badges = useBadges();
  return (
    <nav aria-label={`${ROLES[role].label} navigation`} className="flex flex-col gap-5">
      {NAVIGATION[role].map((g, gi) => (
        <NavGroupBlock key={gi} role={role} group={g} badges={badges} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

/** Phone tab bar with the role's main sections. */
function BottomNav({ role }: { role: RoleKey }) {
  const badges = useBadges();
  const tabs = MOBILE_TABS[role];
  if (!tabs) return null;
  return (
    <nav aria-label="Main sections" className="fixed inset-x-0 bottom-0 z-[850] border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map((t) => {
          const count = t.badge ? badges[t.badge] : 0;
          return (
            <li key={t.to}>
              <NavLink to={t.to} end={t.end} className={({ isActive }) => cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-brand-700' : t.to === '/app/report' ? 'text-critical' : 'text-muted')}>
                {({ isActive }) => (
                  <>
                    <span className={cn('relative grid h-7 w-14 place-items-center rounded-full transition-colors', isActive && 'bg-brand-50')}>
                      <t.icon className="size-5" aria-hidden />
                      {count > 0 && <span className="absolute -top-1 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{count > 9 ? '9+' : count}</span>}
                    </span>
                    {t.label}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Demo-only: lets the personnel role act as people at different levels of different organisations. */
function IdentitySwitcher() {
  const setActingAs = useStore((s) => s.setActingAs);
  const personnel = useStore((s) => s.personnel);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const { me, org, branch } = useMyPlacement();
  const navigate = useNavigate();
  const options = DEMO_PERSONNEL_IDENTITIES.map((d) => {
    const p = personnel.find((x) => x.id === d.id);
    return p ? { ...d, p, org: orgs.find((o) => o.id === p.orgId), branch: branches.find((b) => b.id === p.branchId) } : null;
  }).filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <Dropdown
      label="Switch demo identity and branch"
      align="left"
      width="w-[300px]"
      trigger={({ open, toggle, id }) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} className="mt-2 flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-wash">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-ink">{me?.name}</span>
            <span className="block truncate text-xs text-muted">
              {org?.shortName} · {branch?.name ?? 'Organisation-wide'}
            </span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <>
          <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">Demo identity and branch</p>
          {options.map((o) => (
            <MenuItem
              key={o.id}
              onClick={() => {
                setActingAs(o.id);
                navigate('/personnel');
                close();
              }}
            >
              <span className="min-w-0 flex-1">
                <span className={cn('block truncate', o.id === me?.id && 'font-semibold text-brand-700')}>{o.p.name}</span>
                <span className="block truncate text-xs text-muted">
                  {o.org?.shortName} · {o.branch?.name} · {o.scope}
                </span>
              </span>
              {o.id === me?.id && <Check className="size-4 text-brand-700" aria-hidden />}
            </MenuItem>
          ))}
        </>
      )}
    </Dropdown>
  );
}

function RoleSwitcher() {
  const role = useRole();
  const enterRole = useStore((s) => s.enterRole);
  const navigate = useNavigate();
  return (
    <Dropdown
      label="Switch demo role"
      align="left"
      width="w-72"
      trigger={({ open, toggle, id }) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} className="flex w-full items-center gap-3 rounded-2xl bg-wash px-3 py-2.5 text-left transition-colors hover:bg-[#e6e9e8]">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand-700">
            <Repeat className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] text-muted">Viewing as</span>
            <span className="block text-[13px] leading-snug font-semibold text-ink">{ROLES[role].label}</span>
          </span>
          <ChevronsUpDown className="size-4 text-muted" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <>
          {ROLE_ORDER.map((r) => (
            <MenuItem
              key={r}
              onClick={() => {
                enterRole(r);
                navigate(ROLES[r].home);
                close();
              }}
            >
              <span className={cn('flex-1', r === role && 'font-semibold text-brand-700')}>{ROLES[r].label}</span>
            </MenuItem>
          ))}
          <div className="my-1 border-t border-line" />
          <MenuItem icon={Globe} to="/demo">
            Role selection screen
          </MenuItem>
        </>
      )}
    </Dropdown>
  );
}

function NotificationsMenu() {
  const role = useRole();
  const items = useScopedNotifications();
  const markRead = useStore((s) => s.markNotificationRead);
  const navigate = useNavigate();
  const unread = items.filter((n) => !n.read);
  const latest = [...items].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const allPath = NOTIFICATION_PATHS[role];
  return (
    <Dropdown
      label="Notifications"
      width="w-[min(360px,calc(100vw-2rem))]"
      trigger={({ open, toggle, id }) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} aria-label={`Notifications, ${unread.length} unread`} className="relative grid size-10 place-items-center rounded-full text-charcoal hover:bg-wash">
          <Bell className="size-5" />
          {unread.length > 0 && <span className="absolute top-1.5 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-[10px] font-bold text-white">{unread.length > 9 ? '9+' : unread.length}</span>}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-sm font-semibold">Notifications</p>
            <span className="text-xs text-muted">{unread.length} unread</span>
          </div>
          {latest.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">No notifications yet.</p>
          ) : (
            <ul className="max-h-[360px] overflow-y-auto">
              {latest.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      markRead(n.id);
                      close();
                      if (n.link) navigate(n.link);
                    }}
                    className="flex w-full gap-2.5 border-b border-line px-3 py-2.5 text-left last:border-0 hover:bg-mist"
                  >
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')} aria-hidden />
                    <span className="min-w-0">
                      <span className={cn('block truncate text-sm', !n.read && 'font-semibold')}>{n.title}</span>
                      <span className="block truncate text-xs text-muted">{n.body}</span>
                      <span className="text-[11px] text-subtle">{timeAgo(n.at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link to={allPath} onClick={close} className="block border-t border-line px-3 py-2 text-center text-sm font-semibold text-brand-700 hover:bg-mist">
            View all notifications
          </Link>
        </div>
      )}
    </Dropdown>
  );
}

function ProfileMenu() {
  const role = useRole();
  const actor = useActor();
  const signOut = useStore((s) => s.signOut);
  const navigate = useNavigate();
  const profilePath = { public: '/app/profile', personnel: '/personnel/settings', org_admin: '/org/profile', command: '/command/settings', super_admin: '/admin/settings' }[role];
  const accountPath = role === 'org_admin' ? '/org/settings' : profilePath;
  return (
    <Dropdown
      label="Account"
      trigger={({ open, toggle, id }) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 hover:bg-wash sm:pr-3" aria-label="Account menu">
          <Avatar name={actor.name} size="sm" />
          <span className="hidden text-left sm:block">
            <span className="block max-w-[140px] truncate text-sm leading-tight font-semibold">{actor.name}</span>
            <span className="block text-[11px] leading-tight text-muted">{ROLES[role].short}</span>
          </span>
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{actor.name}</p>
            <p className="text-xs text-muted">{ROLES[role].label} · fictional account</p>
          </div>
          <MenuItem icon={UserCircle} to={role === 'org_admin' ? accountPath : profilePath}>
            {role === 'org_admin' ? 'Settings' : 'Profile & settings'}
          </MenuItem>
          <MenuItem icon={Repeat} to="/demo">
            Switch role
          </MenuItem>
          <MenuItem
            icon={LogOut}
            onClick={() => {
              close();
              signOut();
              navigate('/');
            }}
          >
            Sign out of demo
          </MenuItem>
        </>
      )}
    </Dropdown>
  );
}

function ConnectionPill() {
  const offline = useStore((s) => s.session.offline);
  const setOffline = useStore((s) => s.setOffline);
  return (
    <button
      type="button"
      onClick={() => setOffline(!offline)}
      className={cn('hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex', offline ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success')}
      title="Toggle simulated connectivity"
      aria-label={offline ? 'Offline (simulated). Click to go online' : 'Online. Click to simulate offline'}
    >
      {offline ? <WifiOff className="size-3.5" aria-hidden /> : <Wifi className="size-3.5" aria-hidden />}
      {offline ? 'Offline' : 'Online'}
    </button>
  );
}

export function AppShell() {
  const role = useRole();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const orgName = useStore((s) => s.organisations.find((o) => o.id === DEMO_ORG_ID)?.shortName);
  const scopeLabel = role === 'org_admin' ? orgName : role === 'command' ? 'Command centre' : role === 'super_admin' ? 'Platform administration' : role === 'public' ? 'Public reporting' : null;
  const hasTabs = !!MOBILE_TABS[role];

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [mobileOpen]);

  const sidebar = (
    <div className="flex h-full flex-col border-r border-line bg-white px-3 py-4">
      <div className="mb-5 flex items-center justify-between px-2">
        <Link to="/" aria-label="Alert Bridge home">
          <Logo />
        </Link>
      </div>
      <div className="mb-5">
        <RoleSwitcher />
        {role === 'personnel' ? <IdentitySwitcher /> : scopeLabel && <p className="mt-2 truncate px-3 text-xs text-muted">{scopeLabel}</p>}
      </div>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-4">
        <SideNav role={role} onNavigate={() => setMobileOpen(false)} />
      </div>
      <p className="mx-1 mt-3 flex gap-2 rounded-2xl bg-cream px-3 py-2.5 text-[11px] leading-4 text-charcoal">
        <ShieldAlert className="size-3.5 shrink-0 text-warning" aria-hidden />
        Prototype for demonstration. Not connected to any emergency service.
      </p>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-sm focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <DemoStrip />
      <OfflineBanner />
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 lg:block">{sidebar}</aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-[950] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="absolute inset-0 animate-fade-in bg-ink/50" onClick={() => setMobileOpen(false)} aria-hidden />
            <div className="absolute inset-y-0 left-0 w-[280px] animate-slide-in-left">
              {sidebar}
              <button type="button" onClick={() => setMobileOpen(false)} className="absolute top-4 right-3 grid size-9 place-items-center rounded-full text-charcoal hover:bg-wash" aria-label="Close navigation">
                <X className="size-5" />
              </button>
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-[800] flex h-16 items-center gap-2 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
            <IconButton label="Open navigation" className="lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" />
            </IconButton>
            <Link to="/" className="lg:hidden" aria-label="Alert Bridge home">
              <Logo compact />
            </Link>
            <div className="flex-1" />
            {role === 'public' && location.pathname !== '/app/report' && (
              <ButtonLink to="/app/report" variant="emergency" size="sm" icon={<Siren className="size-4" />} className="hidden sm:inline-flex">
                Report emergency
              </ButtonLink>
            )}
            <ConnectionPill />
            <NotificationsMenu />
            <ProfileMenu />
          </header>
          <main id="main" tabIndex={-1} className={cn('flex-1 px-4 py-7 outline-none sm:px-6 lg:px-10 lg:py-9', hasTabs && 'pb-28 lg:pb-9')}>
            <div key={location.pathname} className="mx-auto w-full max-w-[1280px] animate-fade-up">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      <BottomNav role={role} />
      <DemoControls raised={hasTabs} />
    </div>
  );
}
