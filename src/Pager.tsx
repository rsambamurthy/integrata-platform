import { kt } from './text.js';

/** "1–50 of 3,012" with Previous / Next, for any server-paged list. Hidden when everything fits on one page. */
export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  if (total <= pageSize) return null;
  const last = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
  return (
    <div className="pager row-between pad" role="navigation" aria-label={kt('common.pages')}>
      <span className="muted small">{from.toLocaleString()}–{to.toLocaleString()} {kt('common.of')} {total.toLocaleString()}</span>
      <div className="btn-row">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{kt('common.previous')}</button>
        <button className="btn btn-secondary btn-sm" disabled={page >= last} onClick={() => onPage(page + 1)}>{kt('common.next')}</button>
      </div>
    </div>
  );
}
