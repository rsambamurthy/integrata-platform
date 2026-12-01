import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { failureLimit, rateLimit } from '../src/rateLimit.js';

describe('rateLimit', () => {
  it('answers 429 with Retry-After after max requests', async () => {
    const app = express();
    app.post('/login', rateLimit({ max: 2, windowMs: 60_000 }), (_req, res) => { res.json({ ok: true }); });
    await request(app).post('/login').expect(200);
    await request(app).post('/login').expect(200);
    const r = await request(app).post('/login').expect(429);
    expect(r.body.code).toBe('RATE_LIMITED');
    expect(Number(r.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('failureLimit counts failures only and clears on success', () => {
    const f = failureLimit({ max: 2 });
    expect(f.blocked('a')).toBe(false);
    f.fail('a'); f.fail('a');
    expect(f.blocked('a')).toBe(true);
    expect(f.blocked('b')).toBe(false);
    f.clear('a');
    expect(f.blocked('a')).toBe(false);
  });
});
