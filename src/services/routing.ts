import type { CategoryConfig, CategoryId, Organisation } from '@/types';

/**
 * Demonstration routing: decides which organisations an incident is shared with.
 * For each organisation type the category needs, prefer an approved regional command
 * covering the incident's region; otherwise fall back to a national organisation of that type.
 * A real system would route on the backend using verified service areas.
 */
export function routeIncident(
  categoryId: CategoryId,
  region: string,
  organisations: Organisation[],
  categories: CategoryConfig[],
): { orgIds: string[]; leadOrgId: string } {
  const category = categories.find((c) => c.id === categoryId);
  const types = category?.orgTypes ?? ['police'];
  const orgIds: string[] = [];
  for (const type of types) {
    const approved = organisations.filter((o) => o.type === type && o.status === 'approved');
    const regional = approved.find((o) => o.scope === 'regional' && o.regions.includes(region));
    const national = approved.find((o) => o.scope === 'national');
    const chosen = regional ?? national;
    if (chosen && !orgIds.includes(chosen.id)) orgIds.push(chosen.id);
  }
  if (orgIds.length === 0) {
    const fallback = organisations.find((o) => o.status === 'approved' && o.type === 'police');
    if (fallback) orgIds.push(fallback.id);
  }
  return { orgIds, leadOrgId: orgIds[0] ?? '' };
}
