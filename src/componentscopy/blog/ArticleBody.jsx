import { Lightbulb } from 'lucide-react';

const blockKey = (block, index) => `${index}-${typeof block === 'string' ? block.slice(0, 20) : Object.keys(block)[0]}`;

/** Renders the `content` blocks of an article from src/data/blogPosts.js. */
function Block({ block }) {
  if (typeof block === 'string') {
    return <p className="text-[16px] leading-[1.8] text-ink/85">{block}</p>;
  }

  if (block.heading) {
    return <h2 className="mt-10 font-serif text-[26px] leading-tight text-ink sm:text-[30px]">{block.heading}</h2>;
  }

  if (block.list) {
    const ListTag = block.ordered ? 'ol' : 'ul';
    return (
      <ListTag className="space-y-3">
        {block.list.map((item, index) => (
          <li key={item} className="flex gap-3 text-[16px] leading-[1.7] text-ink/85">
            {block.ordered ? (
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sand text-[12px] font-semibold text-ink">
                {index + 1}
              </span>
            ) : (
              <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
            )}
            <span>{item}</span>
          </li>
        ))}
      </ListTag>
    );
  }

  if (block.quote) {
    return (
      <blockquote className="my-10 border-l-2 border-gold py-1 pl-6 font-serif text-[24px] leading-snug text-ink sm:text-[28px]">
        “{block.quote}”
      </blockquote>
    );
  }

  if (block.tip) {
    return (
      <aside className="flex gap-4 rounded-lg bg-sand/70 p-5 sm:p-6">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-olive" strokeWidth={1.8} />
        <p className="text-[15px] leading-relaxed text-ink">
          <span className="font-semibold">Tip: </span>
          {block.tip}
        </p>
      </aside>
    );
  }

  return null;
}

export default function ArticleBody({ blocks }) {
  return (
    <div className="space-y-5">
      {blocks.map((block, index) => (
        <Block key={blockKey(block, index)} block={block} />
      ))}
    </div>
  );
}