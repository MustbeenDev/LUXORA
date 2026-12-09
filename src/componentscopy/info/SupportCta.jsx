import { ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router';

export default function SupportCta({ className = '', title = 'Need help?' }) {
  return (
    <aside className={`flex flex-col gap-4 rounded-lg border border-line bg-sand/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-olive">
          <MessageCircle className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-[13.5px] text-muted">Our support team is happy to help.</p>
        </div>
      </div>
      <Link
        to="/contact"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-olive"
      >
        Contact support
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
