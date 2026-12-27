/**
 * The design kit's own scripts (public/assets, served as plain files, never bundled or edited):
 * system.js wires the nav sheet, the phone bar and the page's moment; motion.js the hero's entrance
 * and the hover layer. They read the page once, so they are added once per document, as module
 * script tags, after the first storefront page has rendered its content.
 */
const KIT_SCRIPTS = ['/assets/system.js', '/assets/motion/motion.js'];
let loaded = false;

export function loadKitScripts(): void {
  if (loaded) return;
  loaded = true;
  for (const src of KIT_SCRIPTS) {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = src;
    document.head.appendChild(script);
  }
}

/** The admin keeps its own Tailwind look: the kit's stylesheets and page type apply to the storefront only. */
export function setKitActive(active: boolean): void {
  document.querySelectorAll<HTMLLinkElement>('link[data-kit]').forEach((link) => {
    link.disabled = !active;
  });
  const html = document.documentElement;
  if (active) html.setAttribute('data-type', 'place');
  else html.removeAttribute('data-type');
}
