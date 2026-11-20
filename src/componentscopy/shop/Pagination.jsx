import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPageNumbers } from '../../utils/catalog';

const baseButton =
  'flex h-[23px] min-w-[23px] items-center justify-center rounded-[4px] border px-1 text-[11.5px] font-medium';

export default function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <ul className="flex items-center gap-[11px]">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className={`${baseButton} border-line bg-card text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`}
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </li>

        {pages.map((page) =>
          typeof page === 'number' ? (
            <li key={page}>
              <button
                type="button"
                onClick={() => onPageChange(page)}
                aria-label={`Page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
                className={`${baseButton} ${
                  page === currentPage
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-card text-ink hover:border-ink'
                }`}
              >
                {page}
              </button>
            </li>
          ) : (
            <li key={page} aria-hidden="true" className="px-0.5 text-[12px] text-muted">
              …
            </li>
          ),
        )}

        <li>
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className={`${baseButton} border-line bg-card text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`}
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </li>
      </ul>
    </nav>
  );
}
