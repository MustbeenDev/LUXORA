import { useEffect, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { usePersistentState } from '../../hooks/usePersistentState';

const OPTIONS = [
  {
    id: 'essential',
    label: 'Essential',
    text: 'Cart, wishlist, recently viewed items, sign-in and checkout. Always on.',
    locked: true,
  },
  { id: 'analytics', label: 'Analytics', text: 'Help us understand which pages are useful.' },
  { id: 'marketing', label: 'Marketing', text: 'Show you relevant offers on other websites.' },
];

const NONE = { analytics: false, marketing: false };
const ALL = { analytics: true, marketing: true };

function Switch({ checked, disabled, onChange, labelledBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed ${
        checked ? 'bg-olive' : 'bg-line'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-card shadow transition-transform ${
          checked ? 'translate-x-5' : ''
        }`}
      />
    </button>
  );
}

/**
 * Cookie choices, saved in this browser as `luxora:cookie-consent`.
 * 👉 Read that value before loading analytics or marketing scripts.
 */
export default function CookiePreferences() {
  const [saved, setSaved] = usePersistentState('luxora:cookie-consent', null);
  const [draft, setDraft] = useState(() => saved ?? NONE);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const save = (choices) => {
    setDraft(choices);
    setSaved({ ...choices, updatedAt: new Date().toISOString() });
    setMessage('Your cookie preferences have been saved.');
  };

  return (
    <section
      id="cookie-preferences"
      aria-labelledby="cookie-preferences-title"
      className="scroll-mt-24 rounded-lg border border-line bg-page p-5 sm:p-7"
    >
      <h2 id="cookie-preferences-title" className="font-serif text-[24px] text-ink">
        Cookie settings
      </h2>
      <p className="mt-1 text-[13.5px] text-muted">Choose which optional cookies you allow.</p>

      <ul className="mt-5 divide-y divide-line rounded-md border border-line bg-card">
        {OPTIONS.map((option) => (
          <li key={option.id} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
            <div>
              <p id={`cookie-${option.id}`} className="text-[14px] font-semibold text-ink">
                {option.label}
              </p>
              <p className="text-[12.5px] text-muted">{option.text}</p>
            </div>
            <Switch
              labelledBy={`cookie-${option.id}`}
              checked={option.locked ? true : Boolean(draft[option.id])}
              disabled={option.locked}
              onChange={(value) => setDraft((prev) => ({ ...prev, [option.id]: value }))}
            />
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => save({ analytics: Boolean(draft.analytics), marketing: Boolean(draft.marketing) })}
          className="inline-flex h-11 items-center rounded-md bg-ink px-6 text-[13.5px] font-semibold text-white hover:bg-olive"
        >
          Save preferences
        </button>
        <button
          type="button"
          onClick={() => save(ALL)}
          className="inline-flex h-11 items-center rounded-md border border-ink px-5 text-[13.5px] font-semibold text-ink hover:bg-ink hover:text-white"
        >
          Accept all
        </button>
        <button
          type="button"
          onClick={() => save(NONE)}
          className="inline-flex h-11 items-center rounded-md px-3 text-[13.5px] font-medium text-muted underline underline-offset-2 hover:text-ink"
        >
          Essential only
        </button>
      </div>

      <p role="status" className="mt-3 flex min-h-5 items-center gap-1.5 text-[12.5px] text-olive">
        {message && <CircleCheck className="h-4 w-4" />}
        {message}
      </p>
    </section>
  );
}