import { Navigate, Route, Routes } from 'react-router';
import { Toaster } from '@/components/ui/Misc';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AppShell } from '@/components/layout/AppShell';
import { RequireRole } from '@/components/layout/RequireRole';
import { ConnectivityWatcher } from '@/components/layout/DemoControls';
import IncidentWorkspace from '@/components/incidents/IncidentWorkspace';

import Home from '@/pages/site/Home';
import About from '@/pages/site/About';
import HowItWorks from '@/pages/site/HowItWorks';
import EmergencyInformation from '@/pages/site/EmergencyInformation';
import Contact from '@/pages/site/Contact';
import { Privacy, Terms } from '@/pages/site/Legal';
import NotFound from '@/pages/site/NotFound';
import RoleSelect from '@/pages/RoleSelect';
import { ForgotPassword, Register, SignIn } from '@/pages/auth/Auth';
import RequestAccess from '@/pages/auth/RequestAccess';

import * as P from '@/pages/public';
import ReportWizard from '@/pages/public/ReportWizard';
import * as R from '@/pages/personnel';
import * as O from '@/pages/org';
import * as C from '@/pages/command';
import * as A from '@/pages/admin';
import { NotificationsPage } from '@/pages/shared';
import * as H from '@/pages/hierarchy';
import QuickReport from '@/pages/public/QuickReport';

export default function App() {
  return (
    <>
      <ConnectivityWatcher />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="emergency-information" element={<EmergencyInformation />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="demo" element={<RoleSelect />} />
        </Route>
        <Route path="sign-in" element={<SignIn />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="request-access" element={<RequestAccess />} />

        <Route
          path="app"
          element={
            <RequireRole role="public">
              <AppShell />
            </RequireRole>
          }
        >
          <Route index element={<P.Dashboard />} />
          <Route path="report" element={<QuickReport />} />
          <Route path="report/detailed" element={<ReportWizard />} />
          <Route path="reports" element={<P.MyReports />} />
          <Route path="reports/:id" element={<P.ReportDetail />} />
          <Route path="track" element={<P.TrackReport />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="drafts" element={<P.Drafts />} />
          <Route path="emergency-info" element={<P.EmergencyInfoApp />} />
          <Route path="help" element={<P.Help />} />
          <Route path="profile" element={<P.Profile />} />
          <Route path="settings" element={<P.Settings />} />
        </Route>

        <Route
          path="personnel"
          element={
            <RequireRole role="personnel">
              <AppShell />
            </RequireRole>
          }
        >
          <Route index element={<R.Overview />} />
          <Route path="incidents" element={<R.Incidents />} />
          <Route path="updates" element={<R.Updates />} />
          <Route path="inbox" element={<R.Inbox />} />
          <Route path="assigned" element={<R.Assigned />} />
          <Route path="review" element={<R.Review />} />
          <Route path="active" element={<R.Active />} />
          <Route path="map" element={<R.MapPage />} />
          <Route path="teams" element={<R.Teams />} />
          <Route path="comms" element={<R.Comms />} />
          <Route path="analytics" element={<R.Analytics />} />
          <Route path="activity" element={<R.Activity />} />
          <Route path="settings" element={<R.Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="incidents/:id" element={<IncidentWorkspace />} />
        </Route>

        <Route
          path="org"
          element={
            <RequireRole role="org_admin">
              <AppShell />
            </RequireRole>
          }
        >
          <Route index element={<O.Overview />} />
          <Route path="incidents" element={<O.Incidents />} />
          <Route path="incidents/:id" element={<IncidentWorkspace />} />
          <Route path="updates" element={<H.UpdatesPage />} />
          <Route path="approvals" element={<H.AccountRequests scope="org" />} />
          <Route path="branches" element={<H.OrgBranches />} />
          <Route path="units" element={<O.Units />} />
          <Route path="reports" element={<O.Reports />} />
          <Route path="personnel" element={<O.PersonnelPage />} />
          <Route path="invitations" element={<O.Invitations />} />
          <Route path="roles" element={<O.Roles />} />
          <Route path="activity" element={<O.Activity />} />
          <Route path="profile" element={<O.Profile />} />
          <Route path="settings" element={<O.Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route
          path="command"
          element={
            <RequireRole role="command">
              <AppShell />
            </RequireRole>
          }
        >
          <Route index element={<C.Overview />} />
          <Route path="live" element={<C.Live />} />
          <Route path="map" element={<C.MapPage />} />
          <Route path="updates" element={<H.UpdatesPage />} />
          <Route path="coordination" element={<C.Coordination />} />
          <Route path="escalation" element={<C.Escalation />} />
          <Route path="units" element={<C.Units />} />
          <Route path="comms" element={<C.Comms />} />
          <Route path="sitreps" element={<C.Sitreps />} />
          <Route path="analytics" element={<C.Analytics />} />
          <Route path="activity" element={<C.Activity />} />
          <Route path="settings" element={<C.Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="incidents/:id" element={<IncidentWorkspace />} />
        </Route>

        <Route
          path="admin"
          element={
            <RequireRole role="super_admin">
              <AppShell />
            </RequireRole>
          }
        >
          <Route index element={<A.Overview />} />
          <Route path="incidents" element={<A.Incidents />} />
          <Route path="incidents/:id" element={<IncidentWorkspace />} />
          <Route path="analytics" element={<A.Analytics />} />
          <Route path="users" element={<A.Users />} />
          <Route path="organisations" element={<A.Organisations />} />
          <Route path="approvals" element={<H.AccountRequests scope="platform" />} />
          <Route path="approvals/legacy" element={<A.Approvals />} />
          <Route path="hierarchy" element={<H.AdminHierarchy />} />
          <Route path="updates" element={<H.UpdatesPage />} />
          <Route path="directory" element={<A.Directory />} />
          <Route path="categories" element={<A.Categories />} />
          <Route path="notifications" element={<A.NotificationManagement />} />
          <Route path="integrations" element={<A.Integrations />} />
          <Route path="settings" element={<A.SystemSettingsPage />} />
          <Route path="security" element={<A.Security />} />
          <Route path="audit" element={<A.Audit />} />
          <Route path="inbox" element={<NotificationsPage />} />
        </Route>

        <Route path="dashboard" element={<Navigate to="/demo" replace />} />
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
