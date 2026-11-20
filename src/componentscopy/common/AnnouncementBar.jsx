import { useRef, useState } from 'react';
import { ChevronDown, Clock, Headset, Mail, Phone, Truck } from 'lucide-react';
import { ANNOUNCEMENT, SUPPORT } from '../../data/siteConfig';
import { useClickOutside } from '../../hooks/useClickOutside';
import Container from './Container';

function HelpMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex items-center gap-2 text-[12px] font-medium text-white hover:text-sand"
      >
        <Headset className="h-[15px] w-[15px]" strokeWidth={1.8} />
        <span>Need Help?</span>
        <span className="font-normal">{SUPPORT.phone}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        className={`absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-lg border border-line bg-card p-2 text-ink shadow-[0_12px_32px_-12px_rgba(36,35,31,0.25)] transition duration-200 ${
          open ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
        }`}
      >
        <a
          href={SUPPORT.phoneHref}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] hover:bg-page"
        >
          <Phone className="h-4 w-4 text-olive" strokeWidth={1.8} />
          {SUPPORT.phone}
        </a>
        <a
          href={`mailto:${SUPPORT.email}`}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] hover:bg-page"
        >
          <Mail className="h-4 w-4 text-olive" strokeWidth={1.8} />
          {SUPPORT.email}
        </a>
        <p className="flex items-center gap-3 px-3 py-2 text-[12px] text-muted">
          <Clock className="h-4 w-4 text-olive" strokeWidth={1.8} />
          {SUPPORT.hours}
        </p>
      </div>
    </div>
  );
}

export default function AnnouncementBar() {
  return (
    <div className="bg-ink text-white">
      <Container className="flex h-[31px] items-center justify-center md:justify-between">
        <div className="flex items-center text-[12px] font-medium md:pl-4">
          <Truck className="mr-2 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{ANNOUNCEMENT.shipping}</span>
          <span className="mx-[46px] hidden h-3 w-px bg-white/35 md:block" aria-hidden="true" />
          <span className="hidden md:inline">{ANNOUNCEMENT.slogan}</span>
        </div>

        <div className="hidden md:block">
          <HelpMenu />
        </div>
      </Container>
    </div>
  );
}
