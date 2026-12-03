import { describe, expect, it } from 'vitest';
import { z, validate } from '../src/index.js';

const first = (s: z.ZodType, v: unknown) => s.safeParse(v).error?.issues[0]?.message;

describe('plain-English validation messages (zod 4)', () => {
  it('keeps the wording products and translations use', () => {
    expect(first(z.object({ a: z.string() }), {})).toBe('Required');
    expect(first(z.number(), 'x')).toBe('Expected number, received string');
    expect(first(z.string().min(2), 'a')).toBe('String must contain at least 2 character(s)');
    expect(first(z.string().max(3), 'abcd')).toBe('String must contain at most 3 character(s)');
    expect(first(z.number().min(0), -1)).toBe('Number must be greater than or equal to 0');
    expect(first(z.number().max(10), 11)).toBe('Number must be less than or equal to 10');
    expect(first(z.array(z.string()).min(1), [])).toBe('Array must contain at least 1 element(s)');
    expect(first(z.string().email(), 'nope')).toBe('Invalid email');
    expect(first(z.enum(['A', 'B']), 'C')).toBe("Invalid enum value. Expected 'A' | 'B', received 'C'");
  });
  it('a message written in the schema still wins', () => {
    expect(first(z.string().min(2, 'Give it a name'), '')).toBe('Give it a name');
    expect(() => validate(z.object({ n: z.string().min(1, 'Name, please') }), { n: '' })).toThrow('Name, please');
  });
});
