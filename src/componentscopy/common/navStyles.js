/** Shared desktop nav link styles (active state shows the underline from the reference). */
export const navLinkClasses = (active) =>
  `relative inline-flex items-center gap-1 py-2 text-[13px] font-medium text-ink hover:text-olive after:absolute after:inset-x-0 after:bottom-[1px] after:h-[2px] after:rounded-full after:bg-ink after:transition-opacity after:duration-300 ${
    active ? 'after:opacity-100' : 'after:opacity-0'
  }`;
