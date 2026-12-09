import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { navLinkClasses } from './navStyles';

/**
 * Desktop nav item with a dropdown. Opens on mouse hover, on click/tap and via keyboard.
 */
export default function NavDropdown({ link, active, onSelect, activeItem, onActiveItemChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const closeDropdown = () => {
    setOpen(false);
  };

  useClickOutside(ref, closeDropdown, open);

  const menuId = `nav-menu-${link.id}`;

  return (
    <div
      ref={ref}
      className="relative flex items-center"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') closeDropdown();
      }}
    >
      <button
        type="button"
        className={navLinkClasses(active)}
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          onSelect(link);
          closeDropdown();
        }}
      >
        {link.label}
      </button>
      <button
        type="button"
        className="flex h-8 w-5 items-center justify-center text-ink hover:text-olive"
        aria-label={`Toggle ${link.label} menu`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (open) closeDropdown();
          else setOpen(true);
        }}
      >
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          strokeWidth={2}
        />
      </button>

      <div
        id={menuId}
        className={`absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 transition duration-200 ${
          open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
        }`}
      >
        <ul className="min-w-[210px] rounded-lg border border-line bg-card p-1.5 shadow-[0_16px_40px_-16px_rgba(36,35,31,0.25)]">
          {link.children.map((child) => {
            const itemKey = `${link.id}:${child.label}`;
            const isActiveItem = activeItem === itemKey;

            return (
              <li key={child.label}>
                <button
                  type="button"
                  onClick={() => {
                    onActiveItemChange(itemKey);
                    onSelect(link, child);
                  }}
                  className="relative w-full rounded-md py-2 pl-7 pr-3.5 text-left text-[13px] text-ink hover:bg-page hover:text-olive"
                >
                  <span
                    className={`absolute left-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-olive transition-all duration-200 ${
                      isActiveItem ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                  {child.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
