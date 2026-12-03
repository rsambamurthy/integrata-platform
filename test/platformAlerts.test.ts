import { describe, expect, it } from 'vitest';
import { newTenantAlert, platformAlertRecipients } from '../src/index.js';

describe('platform alerts', () => {
  it('reads the recipients from PLATFORM_ALERT_EMAILS', () => {
    expect(platformAlertRecipients(' Owner@Integratatech.ai, ops@x.io ;owner@integratatech.ai junk ')).toEqual(['owner@integratatech.ai', 'ops@x.io']);
    expect(platformAlertRecipients('')).toEqual([]);
    expect(platformAlertRecipients(undefined)).toEqual([]);
  });

  it('writes the new sign-up email in IST, one fact per line', () => {
    const m = newTenantAlert({
      product: 'SmartAppt Gold', tenant: 'Park Avenue Apartments', owner: { name: 'Lalitha S', phone: '+919800000000' },
      plan: 'Trial', trialEndsAt: new Date('2027-01-02T10:00:00Z'), place: 'Chennai, Tamil Nadu',
      link: 'https://smartapptgold.integratatech.ai/admin/associations', at: new Date('2026-12-03T11:15:00Z'),
    });
    expect(m.subject).toBe('New SmartAppt Gold sign-up: Park Avenue Apartments');
    expect(m.text).toBe([
      'Lalitha S (+919800000000) signed up Park Avenue Apartments on SmartAppt Gold.',
      '',
      'Plan: Trial, trial until 2 Jan 2027',
      'Where: Chennai, Tamil Nadu',
      'Signed up: 3 Dec 2026, 16:45 IST',
      'Open: https://smartapptgold.integratatech.ai/admin/associations',
    ].join('\n'));
  });
});
