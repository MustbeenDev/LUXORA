import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { scrollToSection } from '../../utils/scroll';

const savedPositions = new Map();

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