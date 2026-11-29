import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Lock, ShieldOff } from 'lucide-react';
import type { RoleKey } from '@/types';
import { useStore } from '@/store/useStore';
import { usePermissions } from '@/hooks/useScope';
import { ROLES, type Permission } from '@/config/roles';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Misc';

/**
 * Route-level guard. Frontend checks are for demonstration only —
 * a production system must enforce every permission on the server.
 */
export function RequireRole({ role, children }: { role: RoleKey; children: ReactNode }) {
  const current = useStore((s) => s.session.role);
  const location = useLocation();
  if (!current) return <Navigate to={`/demo?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (current !== role) return <AccessRestricted needed={role} current={current} />;
  return <>{children}</>;
}

export function AccessRestricted({ needed, current }: { needed: RoleKey; current: RoleKey }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4">
      <EmptyState
        icon={ShieldOff}
        title="Access restricted"
        body={
          <>
            This area belongs to the <strong>{ROLES[needed].label}</strong> interface. You are currently viewing the demo as <strong>{ROLES[current].label}</strong>. Switch role to continue.
          </>
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink to={ROLES[current].home} variant="secondary">
              Back to my dashboard
            </ButtonLink>
            <ButtonLink to="/demo">Switch role</ButtonLink>
          </div>
        }
      />
    </div>
  );
}

/** Component-level guard. Renders a notice instead of the page when a permission is missing. */
export function RequirePermission({ perm, children, title = 'Not permitted' }: { perm: Permission; children: ReactNode; title?: string }) {
  const { can } = usePermissions();
  if (can(perm)) return <>{children}</>;
  return (
    <EmptyState
      icon={Lock}
      title={title}
      body="Your role does not include this permission. In this demo, organisation administrators control personnel permissions under Roles & Permissions."
    />
  );
}
