import { describe, expect, it } from 'vitest';
import { addDays, calendarDay } from '../src/index.js';

describe('calendarDay', () => {
  it('gives the IST day for a job that runs at 00:05 IST (18:35 UTC the day before)', () => {
    const d = calendarDay('Asia/Kolkata', new Date('2026-12-04T18:35:00Z'));
    expect(d).toMatchObject({ year: 2026, month: 12, day: 5, iso: '2026-12-05', lastOfMonth: false });
    expect(d.date.toISOString()).toBe('2026-12-05T00:00:00.000Z');
    expect(calendarDay('UTC', new Date('2026-12-04T18:35:00Z')).day).toBe(4);
  });

  it('knows the last day of the month, leap years included', () => {
    expect(calendarDay('Asia/Kolkata', new Date('2026-12-31T18:00:00Z')).lastOfMonth).toBe(true);
    expect(calendarDay('Asia/Kolkata', new Date('2026-12-31T18:30:00Z')).iso).toBe('2027-01-01');
    expect(calendarDay('Asia/Kolkata', new Date('2028-02-28T10:00:00Z')).lastOfMonth).toBe(false);
    expect(calendarDay('Asia/Kolkata', new Date('2028-02-29T10:00:00Z')).lastOfMonth).toBe(true);
  });

  it('moves DATE values by whole days', () => {
    expect(addDays(new Date('2026-12-05T00:00:00Z'), -7).toISOString()).toBe('2026-11-28T00:00:00.000Z');
  });
});
