/**
 * Smoothly scrolls to a section by id. 'top' scrolls to the top of the page.
 * Sections use `scroll-mt-*` so they land below the sticky navbar.
 */
export function scrollToSection(id) {
  if (!id || id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
