import type { ReactNode } from 'react';
import { Notice } from '@/components/ui/Misc';

function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="container-page py-16 md:py-20">
      <p className="eyebrow mb-5">Draft document</p>
      <h1 className="display text-[40px] leading-tight sm:text-[56px]">{title}</h1>
      <p className="mt-3 text-sm text-muted">Draft prepared for a university demonstration · {updated}</p>
      <Notice tone="warning" className="mt-8 max-w-3xl">
        This is a <strong>draft placeholder</strong> written for a prototype. It has not been reviewed by a lawyer and is not a binding policy. A real deployment would need a policy that complies with Ghana’s Data Protection Act, 2012 (Act 843), reviewed by qualified counsel.
      </Notice>
      <div className="prose-doc mt-10 max-w-3xl">{children}</div>
    </div>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="November 2026">
      <h2>1. What this prototype stores</h2>
      <p>Alert Bridge is a frontend-only demonstration. Everything you enter, including reports, drafts, profile edits and settings, is stored in your own browser’s local storage. Nothing is transmitted to a server.</p>
      <h2>2. Location</h2>
      <p>If you choose “Use my current location”, your browser asks for permission. Coordinates are used only to fill in the report form on your device. If you refuse, no location is collected.</p>
      <h2>3. Photos and videos</h2>
      <p>Files you attach are previewed locally. Small image thumbnails may be kept in local storage so the demo can show them later; videos are not stored. No file is uploaded.</p>
      <h2>4. Who could see data in a real system</h2>
      <p>In a production system, reports would be visible to authorised personnel of the organisations they are routed to, relevant command centres and platform administrators. Internal notes would not be visible to reporters. Access would be logged.</p>
      <h2>5. Clearing your data</h2>
      <p>Use “Reset demo data” in the demo controls, or clear this site’s data in your browser settings.</p>
      <h2>6. Contact</h2>
      <p>Questions can be sent through the Contact &amp; Support page (simulated).</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms of use" updated="November 2026">
      <h2>1. Demonstration only</h2>
      <p>Alert Bridge is a student project prototype. It must not be used to report real emergencies. It does not contact, dispatch or notify any emergency service.</p>
      <h2>2. No affiliation</h2>
      <p>The prototype is not affiliated with, endorsed by or integrated with any government agency, emergency service or organisation in Ghana or elsewhere. Organisation names are used only to describe proposed participants, or are fictional.</p>
      <h2>3. Sample data</h2>
      <p>All incidents, people, phone numbers, units and organisations shown are fictional or simulated. Any resemblance to real events is coincidental.</p>
      <h2>4. Acceptable use</h2>
      <p>Do not enter real personal information about other people. Use fictional details when exploring the demo.</p>
      <h2>5. No warranty</h2>
      <p>The prototype is provided as-is for evaluation and education, without any warranty of availability or accuracy.</p>
    </LegalPage>
  );
}
