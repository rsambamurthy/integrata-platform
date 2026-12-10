import { describe, expect, it } from 'vitest';
import { identifiers, leaks, pseudonymise, reidentify } from '../src/index.js';

describe('AI privacy mode', () => {
  const ids = identifiers('Kaveri Software Private Limited', ['Anand Iyer', 'U72900TN2015PTC101234'], null, 'abc');
  it('builds the set (4+ characters, lower-cased)', () => {
    expect([...ids]).toEqual(['kaveri software private limited', 'anand iyer', 'u72900tn2015ptc101234']);
  });
  it('pseudonymises and puts values back', () => {
    const p = pseudonymise('Anand Iyer chaired the meeting of Kaveri Software Private Limited; anand iyer signed.', ids);
    expect(p.text).toBe('[VALUE-1] chaired the meeting of [VALUE-2]; [VALUE-1] signed.');
    expect(leaks(p.text, ids)).toBe(false);
    expect(reidentify('Minutes: [VALUE-1] for [VALUE-2].', p.tokens)).toBe('Minutes: Anand Iyer for Kaveri Software Private Limited.');
  });
  it('catches a leak, whole words only, inside JSON too', () => {
    expect(leaks({ note: 'CIN U72900TN2015PTC101234' }, ids)).toBe(true);
    expect(leaks('Anand Iyerson', ids)).toBe(false);
  });
});
