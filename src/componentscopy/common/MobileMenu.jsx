import { useEffect, useState } from 'react';
import { ChevronDown, User } from 'lucide-react';
import { Link } from 'react-router';
import { NAV_LINKS } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import Container from './Container';
import SearchBar from './SearchBar';

/** Slide-down navigation for screens below 1024px. */
export default function MobileMenu({ open, activeLink, activeItem, onActiveItemChange, onNavigate, onClose }) {
  const [expanded, setExpanded] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);

  return (
    <div
      id="mobile-menu"
      inert={!open}
      className={`absolute inset-x-0 top-full border-t border-line bg-card shadow-[0_24px_40px_-24px_rgba(36,35,31,0.35)] transition duration-300 lg:hidden ${
        open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
      }`}
    >
      <Container className="max-h-[calc(100dvh-62px)] overflow-y-auto py-4">
        <SearchBar className="mb-3" onSubmitted={onClose} />

        <nav aria-label="Mobile">
          <ul className="divide-y divide-line">
            {NAV_LINKS.map((link) => {
              const isExpanded = expanded === link.id;
              const isActive = activeLink === link.id;

              if (!link.children) {
                return (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(link)}
                      className={`flex w-full items-center py-3 text-left text-[15px] font-medium ${
                        isActive ? 'text-olive' : 'text-ink'
                      }`}
                    >
                      {link.label}
                    </button>
                  </li>
                );
              }

              return (
                <li key={link.id}>
                  <div className="flex w-full items-center">
                    <button
                      type="button"
                      onClick={() => onNavigate(link)}
                      className={`flex-1 py-3 text-left text-[15px] font-medium ${
                        isActive ? 'text-olive' : 'text-ink'
                      }`}
                    >
                      {link.label}
                    </button>
                    <button
                      type="button"
                      aria-label={`Toggle ${link.label} menu`}
                      aria-expanded={isExpanded}
                      onClick={() => setExpanded(isExpanded ? null : link.id)}
                      className="flex h-10 w-10 items-center justify-center text-ink"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <div
                    inert={!isExpanded}
                    className={`grid transition-all duration-300 ${
                      isExpanded ? 'grid-rows-[1fr] pb-2' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <ul className="overflow-hidden">
                      {link.children.map((child) => (
                        <li key={child.label}>
                          <button
                            type="button"
                            onClick={() => {
                              onActiveItemChange(`${link.id}:${child.label}`);
                              onNavigate(link, child);
                            }}
                            className="relative w-full py-2 pl-7 text-left text-[14px] text-muted hover:text-ink"
                          >
                            <span
                              className={`absolute left-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-olive transition-all duration-200 ${
                                activeItem === `${link.id}:${child.label}` ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                              }`}
                              aria-hidden="true"
                            />
                            {child.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <Link
          to={user ? '/account' : '/login'}
          onClick={onClose}
          className="mt-2 flex items-center gap-2 border-t border-line pt-4 text-[14px] font-medium text-ink sm:hidden"
        >
          <User className="h-4 w-4" strokeWidth={1.8} />
          {user ? `My Account (${user.firstName})` : 'Log in / Register'}
        </Link>
      </Container>
    </div>
  );
}