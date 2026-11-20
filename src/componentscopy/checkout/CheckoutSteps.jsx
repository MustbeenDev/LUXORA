import { Check } from 'lucide-react';
import { Link } from 'react-router';

const STEPS = [
  { id: 'cart', label: 'Cart', to: '/cart' },
  { id: 'checkout', label: 'Checkout' },
  { id: 'confirmation', label: 'Confirmation' },
];

/** Cart → Checkout → Confirmation progress indicator. */
export default function CheckoutSteps({ current }) {
  const currentIndex = STEPS.findIndex((step) => step.id === current);

  return (
    <nav aria-label="Checkout progress" className="py-5">
      <ol className="flex items-center gap-2 text-[12.5px] sm:gap-3">
        {STEPS.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          const circle = (
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                done ? 'bg-olive text-white' : active ? 'bg-ink text-white' : 'border border-line bg-card text-muted'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
            </span>
          );

          return (
            <li key={step.id} className="flex items-center gap-2 sm:gap-3">
              {index > 0 && <span className="h-px w-6 bg-line sm:w-12" aria-hidden="true" />}
              {done && step.to ? (
                <Link to={step.to} className="flex items-center gap-2 font-medium text-ink hover:text-olive">
                  {circle}
                  {step.label}
                </Link>
              ) : (
                <span
                  aria-current={active ? 'step' : undefined}
                  className={`flex items-center gap-2 ${
                    active ? 'font-semibold text-ink' : done ? 'font-medium text-ink' : 'text-muted'
                  }`}
                >
                  {circle}
                  {step.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}