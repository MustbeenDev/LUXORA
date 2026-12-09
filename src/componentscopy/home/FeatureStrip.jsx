import { Headset, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { HOME_FEATURES } from '../../data/homeContent';
import Container from '../common/Container';

const ICONS = { truck: Truck, returns: RotateCcw, warranty: ShieldCheck, support: Headset };

/** Row of store promises under the hero. */
export default function FeatureStrip() {
  return (
    <section aria-label="Why shop with us" className="border-b border-line bg-card">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4 lg:py-8">
          {HOME_FEATURES.map((feature) => {
            const Icon = ICONS[feature.icon] ?? Truck;
            return (
              <li key={feature.title} className="flex items-center gap-3.5 lg:justify-center">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand text-olive">
                  <Icon className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="block text-[14px] font-semibold text-ink">{feature.title}</span>
                  <span className="block text-[12.5px] text-muted">{feature.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}