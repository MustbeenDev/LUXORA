import { useState } from 'react';
import { Plus } from 'lucide-react';

/** Question / answer list — one answer open at a time. */
export default function FaqAccordion({ items, idPrefix }) {
  const [openQuestion, setOpenQuestion] = useState(null);

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
      {items.map((item, index) => {
        const open = openQuestion === item.q;
        const buttonId = `${idPrefix}-q${index}`;
        const panelId = `${idPrefix}-a${index}`;

        return (
          <li key={item.q}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenQuestion(open ? null : item.q)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[14.5px] font-semibold text-ink hover:text-olive sm:px-6 sm:py-5 sm:text-[15px]"
              >
                {item.q}
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    open ? 'border-ink bg-ink text-white' : 'border-line text-ink'
                  }`}
                >
                  <Plus className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!open}
              className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 pr-14 text-[14px] leading-relaxed text-muted sm:px-6 sm:pr-16">{item.a}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}