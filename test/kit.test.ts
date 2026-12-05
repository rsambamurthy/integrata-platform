import { describe, expect, it } from 'vitest';
import {
  addMonths, addDays, monthEnd, todayIn, ruleApplies, inForce, eventObligation, lateFeeEstimate,
  defineJurisdiction, movesOf, nextStage, moveBlocked, statusToStage, isMeeting,
} from '../src/index.js';

const j = defineJurisdiction({
  code: 'GB', name: 'United Kingdom', currency: 'GBP', locale: 'en-GB', timeZone: 'Europe/London', registry: 'Companies House',
  filingRef: { label: 'reference', pattern: /^\S+$/, hint: 'As shown on the acceptance email' },
  yearOf: (d) => Number(d.slice(0, 4)), yearLabel: (y) => String(y),
});

describe('dates', () => {
  it('adds months, clamping and month end to month end', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-06-30', 9)).toBe('2027-03-30');
    expect(addMonths('2026-06-30', 9, { monthEndToMonthEnd: true })).toBe('2027-03-31');
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15');
    expect(monthEnd(2027, 2)).toBe('2027-02-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('knows today in a time zone', () => {
    expect(todayIn('Asia/Kolkata', new Date('2026-12-05T20:00:00Z'))).toBe('2026-12-06');
    expect(todayIn('Europe/London', new Date('2026-12-05T20:00:00Z'))).toBe('2026-12-05');
  });
});

describe('rules', () => {
  const rule = { active: true, applies: { types: ['LTD'], flags: ['vat'], notFlags: ['dormant'], conditions: ['FIRST'] } };
  it('matches types, flags and conditions', () => {
    const c = { type: 'LTD', flags: { vat: true } };
    expect(ruleApplies(rule, c, { condition: () => true })).toBe(true);
    expect(ruleApplies(rule, c, { condition: () => false })).toBe(false);
    expect(ruleApplies(rule, { ...c, type: 'LLP' }, { condition: () => true })).toBe(false);
    expect(ruleApplies(rule, { type: 'LTD', flags: { vat: true, dormant: true } }, { condition: () => true })).toBe(false);
    expect(ruleApplies({ ...rule, active: false }, c, { condition: () => true })).toBe(false);
  });
  it('lets a pack check its own fields', () => {
    const r = { applies: { small: true } as { small?: boolean; types?: string[] } };
    expect(ruleApplies(r, { type: 'X', flags: {} }, { extra: (a) => a.small === true })).toBe(true);
    expect(ruleApplies(r, { type: 'X', flags: {} }, { extra: (a) => a.small === false })).toBe(false);
  });
  it('in force, events, late fees', () => {
    expect(inForce({ effectiveFrom: '2026-04-01' }, '2026-03-31')).toBe(false);
    expect(inForce({ effectiveTo: '2026-04-01' }, '2026-04-01')).toBe(true);
    const g = eventObligation({ code: 'AP01', form: 'AP01', title: 'Director appointed' }, 14, '2026-12-01', 'A. Smith', j.yearOf);
    expect(g).toMatchObject({ dueDate: '2026-12-15', fy: 2026, key: 'AP01:2026-12-01:A. Smith' });
    expect(lateFeeEstimate({ kind: 'PER_DAY', amount: 100 }, '2026-01-01', '2026-01-11')).toBe(1000);
    expect(lateFeeEstimate({ kind: 'NOTE', note: 'x' }, '2026-01-01', '2026-01-11')).toBeNull();
  });
});

describe('workflow', () => {
  const moves = movesOf(j);
  const m = (a: string) => moves.find((x) => x.action === a)!;
  it('words moves for the registry', () => {
    expect(m('filed').label).toBe('Filed with Companies House (enter reference)');
  });
  it('skips switched-off stages', () => {
    expect(nextStage('submit', { requireReview: true, requireClientApproval: true })).toBe('REVIEW');
    expect(nextStage('submit', { requireReview: false, requireClientApproval: true })).toBe('CLIENT');
    expect(nextStage('submit', { requireReview: false, requireClientApproval: false })).toBe('READY');
    expect(nextStage('nope', { requireReview: true, requireClientApproval: true })).toBeNull();
  });
  it('maker-checker and client users', () => {
    const perms = (...c: string[]) => new Set(c);
    const partner = { permissions: perms('compliance.work', 'compliance.approve'), clientIds: [], userId: 'u1' };
    expect(moveBlocked(m('review_ok'), { clientId: 'c', preparedById: 'u1' }, partner)).toMatch(/another reviewer/);
    expect(moveBlocked(m('review_ok'), { clientId: 'c', preparedById: 'u2' }, partner)).toBeNull();
    const client = { permissions: perms('compliance.client_approve'), clientIds: ['c'], userId: 'u3' };
    expect(moveBlocked(m('client_ok'), { clientId: 'c', preparedById: null }, client)).toBeNull();
    expect(moveBlocked(m('client_ok'), { clientId: 'd', preparedById: null }, client)).toMatch(/approver/);
    expect(moveBlocked(m('drafted'), { clientId: 'c', preparedById: null }, client)).toMatch(/only approve/);
  });
  it('statuses and meetings', () => {
    expect(statusToStage('FILED', 'APPROVED')).toBe('APPROVED');
    expect(statusToStage('IN_PROGRESS', 'REVIEW')).toBe('REVIEW');
    expect(isMeeting('AGM')).toBe(true);
    expect(isMeeting('CS01')).toBe(false);
  });
});
