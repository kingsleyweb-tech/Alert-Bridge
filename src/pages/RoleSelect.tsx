import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Building2, Check, Database, RadioTower, ShieldCheck, Siren, UserRound } from 'lucide-react';
import type { RoleKey } from '@/types';
import { useStore } from '@/store/useStore';
import { ROLE_ORDER, ROLES } from '@/config/roles';
import { DEMO_IDS } from '@/data/seed';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { toast } from '@/store/toast';

const ICONS = { public: UserRound, personnel: Siren, org_admin: Building2, command: RadioTower, super_admin: ShieldCheck } as const;

export default function RoleSelect() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  const current = useStore((s) => s.session.role);
  const enterRole = useStore((s) => s.enterRole);
  const personnel = useStore((s) => s.personnel);
  const users = useStore((s) => s.users);
  const superAdmin = useStore((s) => s.superAdmin);
  const nameFor = (r: RoleKey) => (r === 'public' ? users.find((u) => u.id === DEMO_IDS.public)?.name : r === 'super_admin' ? superAdmin.name : personnel.find((p) => p.id === DEMO_IDS[r])?.name);

  const enter = (r: RoleKey) => {
    enterRole(r);
    toast.info(`Signed in as ${nameFor(r)}`, `${ROLES[r].label} · simulated sign-in`);
    const home = ROLES[r].home;
    navigate(next && next.startsWith(home) ? next : home);
  };

  return (
    <div className="container-page py-14 md:py-20">
      <div className="max-w-3xl">
        <p className="eyebrow mb-4">Demonstration</p>
        <h1 className="display text-[44px] leading-[1.04] sm:text-[60px]">Choose a role to explore.</h1>
        <p className="mt-5 text-lg leading-8 text-charcoal">Each role has its own interface, navigation and permissions. All five share the same data, so a report submitted as the public user appears in the personnel inbox. You can switch at any time without losing anything.</p>
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Database className="size-4" aria-hidden /> Data is stored in this browser only. No real sign-in takes place.
        </p>
      </div>
      <ul className="mt-12 space-y-2">
        {ROLE_ORDER.map((r, i) => {
          const role = ROLES[r];
          const Icon = ICONS[r];
          return (
            <li key={r} className={cn('grid animate-fade-up gap-5 rounded-[28px] p-6 transition-colors sm:p-8 lg:grid-cols-[56px_1.1fr_1.3fr_auto] lg:items-start lg:gap-8', current === r ? 'bg-brand-50 ring-1 ring-brand-200' : 'bg-cream hover:bg-[#f3efe7]')} style={{ animationDelay: `${i * 50}ms` }}>
              <span className="grid size-12 place-items-center rounded-full bg-white text-brand-700">
                <Icon className="size-6" aria-hidden />
              </span>
              <div>
                <h2 className="text-xl font-semibold">{role.label}</h2>
                <p className="mt-1.5 leading-7 text-muted">{role.summary}</p>
                <p className="mt-2 text-[13px] text-subtle">
                  Signed in as <span className="font-medium text-charcoal">{nameFor(r)}</span> (fictional)
                </p>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-charcoal">What this role does</p>
                <ul className="mt-2 space-y-1.5 text-[15px] text-charcoal">
                  {role.responsibilities.map((t) => (
                    <li key={t} className="flex gap-2">
                      <Check className="mt-1 size-4 shrink-0 text-brand-600" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[13px] text-muted">
                  <span className="font-semibold text-charcoal">Data scope:</span> {role.dataScope}
                </p>
              </div>
              <Button size="lg" variant={current === r ? 'primary' : 'dark'} onClick={() => enter(r)} iconRight={<ArrowRight className="size-4" />} className="justify-self-start lg:justify-self-end">
                {current === r ? 'Continue' : 'Enter demo'}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
        Staff of a response organisation can also <Link to="/request-access" className="link">request access</Link> to a specific branch. Requests stay pending until an administrator approves them.
      </p>
    </div>
  );
}
