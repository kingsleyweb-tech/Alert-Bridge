import { PageHeader } from '@/components/ui/Misc';
import { NotificationsView } from '@/components/views/NotificationsView';

export function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Updates about incidents, assignments and your account." />
      <NotificationsView />
    </>
  );
}
