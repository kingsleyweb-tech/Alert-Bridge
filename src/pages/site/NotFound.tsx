import { ArrowLeft } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <section className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="font-mono text-sm font-semibold text-brand-600">404</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">This page could not be found.</h1>
        <p className="mx-auto mt-4 max-w-md leading-7 text-muted">The link may be broken, or the page may have moved. Every page in the demo is reachable from the navigation.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/" icon={<ArrowLeft className="size-4" />}>
            Back to home
          </ButtonLink>
          <ButtonLink to="/demo" variant="outline">
            Choose a demo role
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
