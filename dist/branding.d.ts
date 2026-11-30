/**
 * Workspace branding (Integrata Standard §2.2). With the product's default colour the frame keeps the
 * Integrata look (indigo bar, product accent); a workspace with its own colour gets a darker shade of it
 * for the bar and the colour itself as accent, buttons and focus.
 */
export interface Branding {
    primaryColor?: string | null;
    productName?: string | null;
}
export declare function applyBranding(b: Branding | null | undefined, opts?: {
    defaultBrand?: string;
    title?: string;
}): void;
/** Mark the page with its product so the product accent applies: <html data-product="quayly">. */
export declare function setProduct(product: string): void;
