export function applyBranding(b, opts = {}) {
    const def = (opts.defaultBrand ?? '#1f2758').toLowerCase();
    const color = b?.primaryColor && /^#[0-9a-f]{6}$/i.test(b.primaryColor) ? b.primaryColor : def;
    const root = document.documentElement.style;
    root.setProperty('--ig-brand', color);
    const own = color.toLowerCase() !== def;
    const set = (name, value) => (own ? root.setProperty(name, value) : root.removeProperty(name));
    set('--ig-head', `color-mix(in srgb, ${color} 82%, black)`);
    set('--ig-accent', color);
    set('--ig-btn', color);
    set('--ig-focus', color);
    if (opts.title || b?.productName)
        document.title = b?.productName ?? opts.title;
}
/** Mark the page with its product so the product accent applies: <html data-product="quayly">. */
export function setProduct(product) {
    document.documentElement.dataset.product = product;
}
