/**
 * Workspace branding (Integrata Standard §2.2). With the product's default colour the frame keeps the
 * Integrata look (indigo bar, product accent); a workspace with its own colour gets a darker shade of it
 * for the bar and the colour itself as accent, buttons and focus.
 */
export interface Branding { primaryColor?: string | null; productName?: string | null }

export function applyBranding(b: Branding | null | undefined, opts: { defaultBrand?: string; title?: string } = {}) {
  const def = (opts.defaultBrand ?? '#1f2758').toLowerCase();
  const color = b?.primaryColor && /^#[0-9a-f]{6}$/i.test(b.primaryColor) ? b.primaryColor : def;
  const root = document.documentElement.style;
  root.setProperty('--ig-brand', color);
  const own = color.toLowerCase() !== def;
  const set = (name: string, value: string) => (own ? root.setProperty(name, value) : root.removeProperty(name));
  set('--ig-head', `color-mix(in srgb, ${color} 82%, black)`);
  set('--ig-accent', color);
  set('--ig-btn', color);
  set('--ig-focus', color);
  if (opts.title || b?.productName) document.title = b?.productName ?? opts.title!;
}

/** Mark the page with its product so the product accent applies: <html data-product="quayly">. */
export function setProduct(product: string) {
  document.documentElement.dataset.product = product;
}
