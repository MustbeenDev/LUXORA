import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { navLinkClasses } from './navStyles';

/**
 * Desktop nav item with a dropdown. Opens on mouse hover, on click/tap and via keyboard.
 */
export default function NavDropdown({ link, active, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);

  const menuId = `nav-menu-${link.id}`;

  return (
    <div
      ref={ref}
      className="relative"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
    >
      <button
        type="button"
        className={navLinkClasses(active)}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        {link.label}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          strokeWidth={2}
        />
      </button>

      {/* pt-3 keeps a hover bridge between the button and the menu */}
      <div
        id={menuId}
        className={`absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 transition duration-200 ${
          open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
        }`}
      >
        <ul className="min-w-[210px] rounded-lg border border-line bg-card p-1.5 shadow-[0_16px_40px_-16px_rgba(36,35,31,0.25)]">
          {link.children.map((child) => (
            <li key={child.label}>
              <button
                type="button"
                onClick={() => {
                  onSelect(link, child);
                  setOpen(false);
                }}
                className="w-full rounded-md px-3.5 py-2 text-left text-[13px] text-ink hover:bg-page hover:text-olive"
              >
                {child.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
