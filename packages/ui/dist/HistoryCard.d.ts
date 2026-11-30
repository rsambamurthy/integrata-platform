export interface HistoryRow {
    actor: string;
    action: string;
    detail: Record<string, unknown> | null;
    createdAt: string;
}
export declare function HistoryCard({ rows, actions, extra, title }: {
    rows: HistoryRow[];
    actions: Record<string, string>;
    extra?: (h: HistoryRow) => string | null;
    title?: string;
}): import("react").JSX.Element;
