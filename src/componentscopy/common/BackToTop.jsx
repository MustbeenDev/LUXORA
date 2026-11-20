import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLocation } from 'react-router';

export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  // On product pages the mobile "Add to Cart" bar sits at the bottom, so lift the button.
  const onProductPage = useLocation().pathname.startsWith('/product');

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 240);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={`fixed right-3 z-30 ${onProductPage ? 'bottom-[84px] lg:bottom-4' : 'bottom-4'} flex h-[30px] w-[30px] items-center justify-center rounded-full bg-gold text-white shadow-[0_6px_16px_-6px_rgba(36,35,31,0.5)] hover:bg-olive ${
        visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0'
      }`}
    >
      <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
    </button>
  );
}