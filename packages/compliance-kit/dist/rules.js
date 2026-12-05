/**
 * The country-neutral part of compliance rules. A country pack (ComplyDesk India, ComplyDesk UK…) defines its
 * own due-date kinds and works out dates; matching a rule to a client, rules in force, late fees and event
 * filings are the same everywhere and live here.
 */
import { addDays, daysBetween } from './dates.js';
/**
 * Does a rule apply? `condition` answers the pack's conditions; `extra` checks the pack's own fields.
 * Inactive rules never apply.
 */
export function ruleApplies(rule, client, opts = {}) {
    const a = rule.applies ?? {};
    if (rule.active === false)
        return false;
    if (a.types?.length && !a.types.includes(client.type))
        return false;
    if (a.flags?.some((f) => !client.flags?.[f]))
        return false;
    if (a.notFlags?.some((f) => client.flags?.[f]))
        return false;
    if (opts.extra && !opts.extra(a))
        return false;
    for (const c of a.conditions ?? [])
        if (!opts.condition?.(c))
            return false;
    return true;
}
/** Is the rule in force on this due date? */
export const inForce = (rule, due) => (!rule.effectiveFrom || due >= rule.effectiveFrom) && (!rule.effectiveTo || due <= rule.effectiveTo);
export const byDueDate = (a, b) => a.dueDate.localeCompare(b.dueDate);
/** An obligation started by an event the user records (appointment, allotment, charge…), due `days` later. */
export function eventObligation(rule, days, eventDate, label, yearOf, personId = null) {
    return {
        ruleCode: rule.code, form: rule.form, title: rule.title, fy: yearOf(eventDate),
        key: `${rule.code}:${eventDate}:${personId ?? label}`.slice(0, 200), periodLabel: label, personId,
        dueDate: addDays(eventDate, days), provisional: false,
    };
}
/** Estimated additional fee for filing late (only when the rule gives a per-day amount). */
export function lateFeeEstimate(fee, dueDate, onDate) {
    if (!fee || fee.kind !== 'PER_DAY')
        return null;
    const days = daysBetween(dueDate, onDate);
    return days > 0 ? days * fee.amount : 0;
}
