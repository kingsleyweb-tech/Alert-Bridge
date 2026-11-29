import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState, Pagination, TableSkeleton, useSimulatedLoading } from './Misc';
import type { LucideIcon } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
}

export type SortState = { key: string; dir: 'asc' | 'desc' } | null;

/** Sorting + pagination over an already filtered list. Resets to page 1 whenever the input changes. */
export function useTable<T>(rows: T[], columns: Column<T>[], opts: { pageSize?: number; initialSort?: SortState } = {}) {
  const pageSize = opts.pageSize ?? 10;
  const [sort, setSort] = useState<SortState>(opts.initialSort ?? null);
  const [page, setPage] = useState(1);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const val = col.sortValue;
    return [...rows].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      const r = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return sort.dir === 'asc' ? r : -r;
    });
  }, [rows, sort, columns]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  useEffect(() => {
    setPage(1);
  }, [rows.length]);
  const current = Math.min(page, pageCount);
  const pageRows = sorted.slice((current - 1) * pageSize, current * pageSize);
  const toggleSort = (key: string) =>
    setSort((s) => (s?.key === key ? (s.dir === 'desc' ? { key, dir: 'asc' } : null) : { key, dir: 'desc' }));
  return { sort, setSort, toggleSort, page: current, setPage, pageCount, pageRows, total: sorted.length, pageSize, sorted };
}

const hideCls = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };

export function DataTable<T>({
  table,
  columns,
  rowKey,
  onRowClick,
  renderMobile,
  empty,
  caption,
  loadingMs = 300,
  rowClassName,
}: {
  table: ReturnType<typeof useTable<T>>;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  renderMobile?: (row: T) => ReactNode;
  empty?: { title: string; body?: ReactNode; icon?: LucideIcon; action?: ReactNode };
  caption?: string;
  loadingMs?: number;
  rowClassName?: (row: T) => string | undefined;
}) {
  const loading = useSimulatedLoading(loadingMs);
  if (loading) return <TableSkeleton rows={Math.min(table.pageSize, 6)} />;
  if (table.total === 0)
    return <EmptyState title={empty?.title ?? 'Nothing to show'} body={empty?.body ?? 'Try changing your search or filters.'} icon={empty?.icon} action={empty?.action} />;
  return (
    <div className="animate-fade-in">
      {renderMobile && (
        <ul className="divide-y divide-line border-y border-line md:hidden">
          {table.pageRows.map((row) => (
            <li key={rowKey(row)}>
              {onRowClick ? (
                <button type="button" onClick={() => onRowClick(row)} className="block w-full px-1 py-3.5 text-left transition-colors hover:bg-mist">
                  {renderMobile(row)}
                </button>
              ) : (
                <div className="px-1 py-3.5">{renderMobile(row)}</div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={cn('-mx-1 overflow-x-auto px-1', renderMobile && 'hidden md:block')}>
        <table className="table-base">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => {
                const active = table.sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" className={cn(c.hideBelow && hideCls[c.hideBelow], c.className)} aria-sort={active ? (table.sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sortValue ? (
                      <button type="button" onClick={() => table.toggleSort(c.key)} className="-mx-1 inline-flex items-center gap-1 rounded-xs px-1 uppercase hover:text-ink">
                        {c.header}
                        {active ? table.sort!.dir === 'asc' ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3 opacity-50" />}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.pageRows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onRowClick(row)) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                className={cn(onRowClick && 'cursor-pointer focus-visible:bg-brand-50 focus-visible:outline-none', rowClassName?.(row))}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn(c.hideBelow && hideCls[c.hideBelow], c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={table.page} pageCount={table.pageCount} onPage={table.setPage} total={table.total} pageSize={table.pageSize} />
    </div>
  );
}
