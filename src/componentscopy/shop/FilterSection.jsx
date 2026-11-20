import { useId, useState } from 'react';
import { ChevronUp, Minus, Plus } from 'lucide-react';

/**
 * Collapsible filter group.
 * @param {'minus' | 'chevron'} toggleIcon — the reference uses both styles.
 */
export default function FilterSection({
  title,
  toggleIcon = 'minus',
  defaultOpen = true,
  className = '',
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  const renderIcon = () => {
    if (toggleIcon === 'chevron') {
      return (
        <ChevronUp
          className={`h-4 w-4 transition-transform duration-300 ${open ? '' : 'rotate-180'}`}
          strokeWidth={2}
        />
      );
    }
    return open ? (
      <Minus className="h-4 w-4" strokeWidth={2} />
    ) : (
      <Plus className="h-4 w-4" strokeWidth={2} />
    );
  };

  return (
    <section className={`border-t border-line px-4 first:border-t-0 ${className}`}>
      <h3>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={contentId}
          className="flex w-full items-center justify-between py-[6px] text-left text-[13.5px] leading-5 font-semibold text-ink hover:text-olive"
        >
          {title}
          <span className="text-ink">{renderIcon()}</span>
        </button>
      </h3>

      <div
        id={contentId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div className="pb-2 pt-0.5">{children}</div>
        </div>
      </div>
    </section>
  );
}
