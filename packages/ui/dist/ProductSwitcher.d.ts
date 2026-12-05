export interface SwitcherProduct {
    /** Stable key ('gold', 'ledger'…). */
    key: string;
    name: string;
    /** One line under the name: the workspace, or what it is for. */
    note?: string;
    /** Where it opens; none for the current product. */
    href?: string;
    current?: boolean;
    icon?: string;
}
export declare function ProductSwitcher({ products, label }: {
    products: SwitcherProduct[];
    label?: string;
}): import("react").JSX.Element;
