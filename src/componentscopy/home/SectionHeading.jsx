/** Eyebrow + serif title (+ optional text and right-side content) used by every home section. */
export default function SectionHeading({ eyebrow, title, text, aside, align = 'left', id }) {
  const centered = align === 'center';

  return (
    <div
      className={`mb-8 flex flex-wrap gap-x-6 gap-y-4 lg:mb-10 ${
        centered ? 'flex-col items-center text-center' : 'items-end justify-between'
      }`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-xl'}>
        {eyebrow && (
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{eyebrow}</p>
        )}
        <h2 id={id} className="mt-2 font-serif text-[32px] leading-[1.1] text-ink sm:text-[40px]">
          {title}
        </h2>
        {text && <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{text}</p>}
      </div>
      {aside}
    </div>
  );
}