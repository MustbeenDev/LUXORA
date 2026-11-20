import { useEffect, useState } from 'react';
import { Check, Link2, MessageCircle } from 'lucide-react';
import SocialIcon from '../common/SocialIcons';

const iconButton =
  'flex h-8 w-8 items-center justify-center rounded-full border border-line bg-card text-ink hover:border-ink hover:bg-ink hover:text-white';

export default function ShareButtons({ title }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = encodeURIComponent(`${title} — ${url}`);
  const encodedUrl = encodeURIComponent(url);

  const links = [
    { label: 'Share on WhatsApp', icon: 'whatsapp', href: `https://wa.me/?text=${text}` },
    {
      label: 'Share on Facebook',
      icon: 'facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: 'Save on Pinterest',
      icon: 'pinterest',
      href: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodeURIComponent(title)}`,
    },
  ];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  return (
    <div className="flex items-center gap-2.5">
      <span className="mr-1 text-[13px] font-medium text-ink">Share:</span>
      {links.map((link) => (
        <a
          key={link.icon}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          aria-label={link.label}
          className={iconButton}
        >
          {link.icon === 'whatsapp' ? (
            <MessageCircle className="h-[15px] w-[15px]" strokeWidth={1.9} />
          ) : (
            <SocialIcon name={link.icon} className="h-[15px] w-[15px]" />
          )}
        </a>
      ))}
      <button type="button" onClick={copyLink} aria-label="Copy link" className={iconButton}>
        {copied ? <Check className="h-4 w-4" strokeWidth={2.4} /> : <Link2 className="h-4 w-4" />}
      </button>
      <span className="text-[12px] text-olive" role="status" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </div>
  );
}