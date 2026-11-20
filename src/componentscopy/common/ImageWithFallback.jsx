import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { fileNameFromPath } from '../../utils/format';

/**
 * Image container that shows a neutral placeholder until the real image exists.
 * Drop your file into /public/images/ and it replaces the placeholder automatically.
 *
 * @param {'light' | 'dark'} tone   placeholder colours (dark for the hero / footer)
 * @param {boolean} showLabel        show the expected file name on the placeholder
 * @param {boolean} fill             stretch over the nearest positioned parent
 * @param {string}  placeholderClassName  extra classes to position the placeholder icon
 */
export default function ImageWithFallback({
  src,
  alt,
  className = '',
  imgClassName = '',
  tone = 'light',
  showLabel = true,
  fill = false,
  loading = 'lazy',
  placeholderClassName = 'items-center justify-center',
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const hasImage = Boolean(src) && failedSrc !== src;
  const isDark = tone === 'dark';

  return (
    <div
      className={`${fill ? 'absolute inset-0' : 'relative'} overflow-hidden ${
        isDark ? 'bg-ink' : 'bg-sand'
      } ${className}`}
    >
      {/* Placeholder — sits underneath and is covered once the image loads */}
      <div
        className={`absolute inset-0 flex flex-col gap-1.5 ${placeholderClassName} ${
          isDark ? 'text-white/25' : 'text-muted/55'
        }`}
        aria-hidden="true"
      >
        <ImageIcon className="h-6 w-6" strokeWidth={1.25} />
        {showLabel && src && (
          <span className="px-2 text-center text-[10px] font-medium tracking-wide">
            {fileNameFromPath(src)}
          </span>
        )}
      </div>

      {hasImage && (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          onError={() => setFailedSrc(src)}
          className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}
