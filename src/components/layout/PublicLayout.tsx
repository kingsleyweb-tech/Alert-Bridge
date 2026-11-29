import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ArrowRight, ArrowUpRight, Menu, Siren, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { ROLES } from '@/config/roles';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/ui/Button';
import { Logo } from './Logo';
import { DemoStrip } from './DemoControls';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/emergency-information', label: 'Emergency information' },
  { to: '/contact', label: 'Contact & support' },
];

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const role = useStore((s) => s.session.role);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-sm focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <DemoStrip />
      <header className={cn('sticky top-0 z-[800] border-b bg-white/95 backdrop-blur transition-colors', scrolled ? 'border-line' : 'border-transparent')}>
        <div className="container-page flex h-[76px] items-center gap-6">
          <Link to="/" aria-label="Alert Bridge home" className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => cn('rounded-full px-4 py-2 text-[15px] font-medium transition-colors', isActive ? 'bg-wash text-ink' : 'text-charcoal hover:bg-wash hover:text-ink')}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden shrink-0 items-center gap-2 lg:ml-0 lg:flex">
            {role ? (
              <ButtonLink to={ROLES[role].home} variant="outline" iconRight={<ArrowRight className="size-4" />}>
                Back to {ROLES[role].short}
              </ButtonLink>
            ) : (
              <ButtonLink to="/sign-in" variant="outline">
                Sign in
              </ButtonLink>
            )}
            <ButtonLink to="/demo" iconRight={<ArrowUpRight className="size-4" />}>
              Explore the demo
            </ButtonLink>
          </div>
          <button type="button" onClick={() => setOpen(true)} className="ml-auto grid size-11 place-items-center rounded-full hover:bg-wash lg:hidden" aria-label="Open menu" aria-expanded={open}>
            <Menu className="size-6" />
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[950] flex flex-col bg-white lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="container-page flex h-[76px] items-center justify-between border-b border-line">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-canvas" aria-label="Close menu">
              <X className="size-6" />
            </button>
          </div>
          <nav aria-label="Main" className="container-page flex-1 overflow-y-auto py-6">
            <ul className="flex flex-col">
              {LINKS.map((l, i) => (
                <li key={l.to} className="animate-fade-up border-b border-line" style={{ animationDelay: `${i * 30}ms` }}>
                  <NavLink to={l.to} end={l.end} className={({ isActive }) => cn('flex items-center justify-between py-4 text-2xl', isActive ? 'font-semibold' : 'text-charcoal')}>
                    {l.label}
                    <ArrowRight className="size-5 text-muted" aria-hidden />
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3">
              <ButtonLink to="/demo" size="lg" iconRight={<ArrowUpRight className="size-4" />}>
                Explore the demo
              </ButtonLink>
              <ButtonLink to={role ? ROLES[role].home : '/sign-in'} size="lg" variant="outline">
                {role ? `Back to ${ROLES[role].short}` : 'Sign in'}
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <div key={location.pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  const cols = [
    { title: 'Product', links: [['How it works', '/how-it-works'], ['Explore the demo', '/demo'], ['Report an emergency (demo)', '/sign-in?next=/app/report']] },
    { title: 'Information', links: [['Emergency information', '/emergency-information'], ['About Alert Bridge', '/about'], ['Contact & support', '/contact']] },
    { title: 'Legal (draft)', links: [['Privacy policy', '/privacy'], ['Terms of use', '/terms'], ['Photo credits', '/about#credits']] },
  ];
  return (
    <footer className="bg-ink text-white">
      <div className="container-page pt-16 pb-10 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Logo tone="light" size="lg" />
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/65">
              A university project prototype exploring how emergency reporting and coordination could work in Ghana. It is not affiliated with, endorsed by or connected to any government agency or emergency service.
            </p>
            <ButtonLink to="/demo" className="mt-7" iconRight={<ArrowUpRight className="size-4" />}>
              Explore the demo
            </ButtonLink>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-4 text-[15px] font-semibold text-brand-200">{c.title}</p>
              <ul className="space-y-3">
                {c.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-[15px] text-white/75 transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-white/10 pt-7 text-[13px] text-white/55 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Alert Bridge project team. Demonstration prototype only.</p>
          <p className="flex items-center gap-2">
            <Siren className="size-4 text-[#ff7a70]" aria-hidden />
            In a real emergency, contact your local emergency services directly.
          </p>
        </div>
      </div>
    </footer>
  );
}
