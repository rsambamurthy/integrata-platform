/** "1–50 of 3,012" with Previous / Next, for any server-paged list. Hidden when everything fits on one page. */
export declare function Pager({ page, pageSize, total, onPage }: {
    page: number;
    pageSize: number;
    total: number;
    onPage: (p: number) => void;
}): import("react").JSX.Element | null;
