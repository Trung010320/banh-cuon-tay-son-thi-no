/** The admin keeps its own Tailwind look: the kit's stylesheets and page type apply to the storefront only. */
export function setKitActive(active: boolean): void {
  document.querySelectorAll<HTMLLinkElement>('link[data-kit]').forEach((link) => {
    link.disabled = !active;
  });
  const html = document.documentElement;
  if (active) html.setAttribute('data-type', 'place');
  else html.removeAttribute('data-type');
}
