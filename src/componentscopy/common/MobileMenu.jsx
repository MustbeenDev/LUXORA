import { useEffect, useState } from 'react';
import { ChevronDown, User } from 'lucide-react';
import { Link } from 'react-router';
import { getChildren, getTopCategories } from '../../data/categoryTree';
import { useAuth } from '../../hooks/useAuth';
import { useNavLinks } from '../../hooks/useNavLinks';
import CategoryIcon from './CategoryIcon';
import Container from './Container';
import SearchBar from './SearchBar';

const toggleClass = 'flex h-10 w-10 shrink-0 items-center justify-center text-ink';
const chevron = (isOpen) => `h-4 w-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`;

/** Folding rows: open one row and its content slides down. */
function Fold({ open, children }) {
  return (
    <div inert={!open} className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

/** "Categories" for phones and tablets: main categories → sub-categories → the level below. */
function MobileCategories({ onClose }) {
  const [openTop, setOpenTop] = useState('');
  const [openSub, setOpenSub] = useState('');

  return (
    <ul className="pb-2">
      {getTopCategories().map((category) => {
        const subs = getChildren(category.slug);
        const topOpen = openTop === category.slug;
        return (
          <li key={category.slug}>
            <div className="flex items-center">
              <Link
                to={`/category/${category.slug}`}
                onClick={onClose}
                className="flex flex-1 items-center gap-2.5 py-2 pl-3 text-[14px] text-ink"
              >
                <CategoryIcon icon={category.icon} slug={category.slug} className="h-4 w-4 text-olive" />
                {category.name}
              </Link>
              {subs.length > 0 && (
                <button
                  type="button"
                  aria-label={`Show ${category.name} sub-categories`}
                  aria-expanded={topOpen}
                  onClick={() => {
                    setOpenTop(topOpen ? '' : category.slug);
                    setOpenSub('');
                  }}
                  className={toggleClass}
                >
                  <ChevronDown className={chevron(topOpen)} />
                </button>
              )}
            </div>
            {subs.length > 0 && (
              <Fold open={topOpen}>
                <ul className="ml-5 border-l border-line">
                  {subs.map((sub) => {
                    const leaves = getChildren(sub.slug);
                    const subOpen = openSub === sub.slug;
                    return (
                      <li key={sub.slug}>
                        <div className="flex items-center">
                          <Link to={`/category/${sub.slug}`} onClick={onClose} className="flex-1 py-2 pl-4 text-[13.5px] text-muted hover:text-ink">
                            {sub.name}
                          </Link>
                          {leaves.length > 0 && (
                            <button
                              type="button"
                              aria-label={`Show ${sub.name} sub-categories`}
                              aria-expanded={subOpen}
                              onClick={() => setOpenSub(subOpen ? '' : sub.slug)}
                              className={toggleClass}
                            >
                              <ChevronDown className={chevron(subOpen)} />
                            </button>
                          )}
                        </div>
                        {leaves.length > 0 && (
                          <Fold open={subOpen}>
                            <ul className="ml-4 border-l border-line">
                              {leaves.map((leaf) => (
                                <li key={leaf.slug}>
                                  <Link to={`/category/${leaf.slug}`} onClick={onClose} className="block py-1.5 pl-4 text-[13px] text-muted hover:text-ink">
                                    {leaf.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </Fold>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Fold>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Slide-down navigation for screens below 1024px. */
export default function MobileMenu({ open, activeLink, activeItem, onActiveItemChange, onNavigate, onClose }) {
  const [expanded, setExpanded] = useState(null);
  const { user } = useAuth();
  const navLinks = useNavLinks();
  const hasCategories = getTopCategories().length > 0;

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
            {hasCategories && (
              <li>
                <button
                  type="button"
                  aria-expanded={expanded === 'categories'}
                  onClick={() => setExpanded(expanded === 'categories' ? null : 'categories')}
                  className="flex w-full items-center justify-between py-[3px] text-left text-[15px] font-medium text-ink"
                >
                  Categories
                  <span className="flex h-10 w-10 items-center justify-center">
                    <ChevronDown className={chevron(expanded === 'categories')} />
                  </span>
                </button>
                <Fold open={expanded === 'categories'}>
                  <MobileCategories onClose={onClose} />
                </Fold>
              </li>
            )}
            {navLinks.map((link) => {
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