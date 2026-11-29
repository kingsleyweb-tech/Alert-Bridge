import { cn } from '@/lib/utils';

/**
 * Original Alert Bridge mark: a location pin sending out alert signals on a teal app tile.
 * Drawn for this project; not based on any agency or company logo.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('size-9 shrink-0', className)} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <rect width="48" height="48" rx="13" fill="#0a7c77" />
      <path d="M24 38.5c-.5 0-1-.2-1.3-.6-3.9-4.6-8.7-10.4-8.7-16a10 10 0 0 1 20 0c0 5.6-4.8 11.4-8.7 16-.3.4-.8.6-1.3.6Z" fill="#fff" />
      <circle cx="24" cy="21.8" r="3.8" fill="#0a7c77" />
      <path d="M10.2 15.4a15.5 15.5 0 0 0 0 12.8M37.8 15.4a15.5 15.5 0 0 1 0 12.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".92" />
      <path d="M5.8 12.6a21 21 0 0 0 0 18.4M42.2 12.6a21 21 0 0 1 0 18.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}

export function Logo({ tone = 'dark', compact, className, size = 'md' }: { tone?: 'dark' | 'light'; compact?: boolean; className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={size === 'lg' ? 'size-11' : 'size-9'} />
      {!compact && (
        <span className={cn('font-bold tracking-[-0.02em]', size === 'lg' ? 'text-[22px]' : 'text-[19px]', tone === 'light' ? 'text-white' : 'text-ink')}>
          Alert <span className={tone === 'light' ? 'text-brand-300' : 'text-brand-600'}>Bridge</span>
        </span>
      )}
    </span>
  );
}
