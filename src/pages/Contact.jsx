import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router';
import Container from '../componentscopy/common/Container';
import ContactForm from '../componentscopy/info/ContactForm';
import PageHero from '../componentscopy/info/PageHero';
import { BRAND, SUPPORT } from '../data/siteConfig';

const QUICK_LINKS = [
  { label: 'Track your order', to: '/track-order' },
  { label: 'Delivery times & costs', to: '/policies/shipping' },
  { label: 'Returns & refunds', to: '/policies/returns' },
  { label: 'Frequently asked questions', to: '/faq' },
];

function ContactCard({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-4 rounded-lg border border-line bg-card p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand text-olive">
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 text-[13.5px] leading-relaxed">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        <div className="mt-0.5 text-muted">{children}</div>
      </div>
    </div>
  );
}

const linkClasses = 'font-semibold text-ink underline-offset-2 hover:text-olive hover:underline';

/** Route: /contact (also accepts ?topic=order&order=LX-1234567) */
export default function Contact() {
  return (
    <>
      <title>{`Contact Us | ${BRAND.name}`}</title>
      <meta name="description" content={`Get in touch with ${BRAND.name} by phone, WhatsApp, email or the contact form.`} />

      <PageHero
        eyebrow="Contact Us"
        label="Contact"
        title="We’d love to hear from you"
        text="Questions about a piece, an order or delivery? Send us a message or reach us directly — a real person will get back to you."
      />

      <Container className="py-12 lg:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section aria-labelledby="contact-form-title" className="rounded-lg border border-line bg-card p-5 sm:p-8">
            <h2 id="contact-form-title" className="font-serif text-[28px] leading-tight text-ink">
              Send us a message
            </h2>
            <p className="mb-6 mt-1 text-[13.5px] text-muted">{SUPPORT.replyTime}, Monday to Saturday.</p>
            <ContactForm />
          </section>

          <aside className="space-y-4" aria-label="Other ways to reach us">
            <ContactCard icon={Phone} title="Call us">
              <a href={SUPPORT.phoneHref} className={linkClasses}>
                {SUPPORT.phone}
              </a>
              <p>{SUPPORT.hours}</p>
            </ContactCard>
            <ContactCard icon={MessageCircle} title="WhatsApp">
              <a href={SUPPORT.whatsappHref} target="_blank" rel="noreferrer" className={linkClasses}>
                Chat with us
              </a>
              <p>Quick answers on {SUPPORT.whatsapp}</p>
            </ContactCard>
            <ContactCard icon={Mail} title="Email">
              <a href={`mailto:${SUPPORT.email}`} className={`${linkClasses} break-all`}>
                {SUPPORT.email}
              </a>
              <p>{SUPPORT.replyTime}</p>
            </ContactCard>
            <ContactCard icon={MapPin} title="Showroom">
              <p className="text-ink">
                {SUPPORT.address.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
              <p className="mt-1 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {SUPPORT.hours}
              </p>
              <a href={SUPPORT.mapHref} target="_blank" rel="noreferrer" className={`${linkClasses} mt-1 inline-block`}>
                Get directions
              </a>
            </ContactCard>

            <nav aria-labelledby="quick-answers-title" className="rounded-lg border border-line bg-sand/50 p-5">
              <h2 id="quick-answers-title" className="font-serif text-[20px] text-ink">
                Quick answers
              </h2>
              <ul className="mt-2 divide-y divide-line">
                {QUICK_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="group flex items-center justify-between py-3 text-[13.5px] font-medium text-ink hover:text-olive"
                    >
                      {link.label}
                      <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-olive" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </Container>
    </>
  );
}