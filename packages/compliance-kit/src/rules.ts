/**
 * The country-neutral part of compliance rules. A country pack (ComplyDesk India, ComplyDesk UK…) defines its
 * own due-date kinds and works out dates; matching a rule to a client, rules in force, late fees and event
 * filings are the same everywhere and live here.
 */
import { addDays, daysBetween } from './dates.js';

/** Which clients a rule applies to. Every condition given must hold. Packs may add fields (e.g. India's `small`). */
export interface BaseApplies {
  /** Entity types, e.g. PRIVATE / OPC (India), LTD / LLP (UK). */
  types?: string[];
  /** Client flags that must be on. */
  flags?: string[];
  /** Client flags that must be off. */
  notFlags?: string[];
  /** Facts the pack works out (e.g. FIRST_FY). */
  conditions?: string[];
}

export type LateFee =
  | { kind: 'PER_DAY'; amount: number; note?: string }
  | { kind: 'NOTE'; note: string };

export type Frequency = 'ANNUAL' | 'MONTHLY' | 'HALF_YEARLY' | 'QUARTERLY' | 'PER_DIRECTOR' | 'EVENT' | 'ONE_TIME';

/** A rule as every pack stores it; `due` is the pack's own shape. */
export interface BaseRule<Due = unknown, A extends BaseApplies = BaseApplies> {
  code: string;
  form: string;
  title: string;
  law?: string | null;
  frequency: Frequency;
  applies: A;
  due: Due;
  lateFee?: LateFee | null;
  event?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  active?: boolean;
}

export interface MatchClient { type: string; flags: Record<string, boolean> }

/**
 * Does a rule apply? `condition` answers the pack's conditions; `extra` checks the pack's own fields.
 * Inactive rules never apply.
 */
export function ruleApplies<A extends BaseApplies>(
  rule: { active?: boolean; applies: A },
  client: MatchClient,
  opts: { condition?: (c: string) => boolean; extra?: (a: A) => boolean } = {},
): boolean {
  const a = rule.applies ?? ({} as A);
  if (rule.active === false) return false;
  if (a.types?.length && !a.types.includes(client.type)) return false;
  if (a.flags?.some((f) => !client.flags?.[f])) return false;
  if (a.notFlags?.some((f) => client.flags?.[f])) return false;
  if (opts.extra && !opts.extra(a)) return false;
  for (const c of a.conditions ?? []) if (!opts.condition?.(c)) return false;
  return true;
}

/** Is the rule in force on this due date? */
export const inForce = (rule: { effectiveFrom?: string | null; effectiveTo?: string | null }, due: string) =>
  (!rule.effectiveFrom || due >= rule.effectiveFrom) && (!rule.effectiveTo || due <= rule.effectiveTo);

/** One obligation as the engines produce it. `fy` is the pack's compliance year (India: FY start year). */
export interface Generated {
  ruleCode: string; form: string; title: string; fy: number;
  key: string; periodLabel: string; personId: string | null;
  dueDate: string; provisional: boolean;
}

export const byDueDate = (a: Generated, b: Generated) => a.dueDate.localeCompare(b.dueDate);

/** An obligation started by an event the user records (appointment, allotment, charge…), due `days` later. */
export function eventObligation(
  rule: { code: string; form: string; title: string },
  days: number, eventDate: string, label: string, yearOf: (date: string) => number, personId: string | null = null,
): Generated {
  return {
    ruleCode: rule.code, form: rule.form, title: rule.title, fy: yearOf(eventDate),
    key: `${rule.code}:${eventDate}:${personId ?? label}`.slice(0, 200), periodLabel: label, personId,
    dueDate: addDays(eventDate, days), provisional: false,
  };
}

/** Estimated additional fee for filing late (only when the rule gives a per-day amount). */
export function lateFeeEstimate(fee: LateFee | null | undefined, dueDate: string, onDate: string): number | null {
  if (!fee || fee.kind !== 'PER_DAY') return null;
  const days = daysBetween(dueDate, onDate);
  return days > 0 ? days * fee.amount : 0;
}
