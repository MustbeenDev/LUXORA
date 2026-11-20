import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { scrollToSection } from '../../utils/scroll';

// Remembers the scroll position of each history entry so "Back" returns to the same spot.
const savedPositions = new Map();

/**
 * Handles scrolling on route changes:
 *  - new page            → jump to the top
 *  - "/#products" links  → scroll to that section
 *  - navigate(…, { state: { scrollTo: 'products' } }) → scroll to that section
 *  - browser Back/Forward → restore the previous position
 */
export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  useEffect(() => {
    const save = () => savedPositions.set(location.key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [location.key]);

  useEffect(() => {
    const target = location.state?.scrollTo ?? (location.hash ? location.hash.slice(1) : null);

    const frame = requestAnimationFrame(() => {
      if (target) {
        scrollToSection(target);
      } else if (navigationType === 'POP' && savedPositions.has(location.key)) {
        window.scrollTo({ top: savedPositions.get(location.key), behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.hash, location.state, navigationType]);

  return null;
}