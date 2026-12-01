// Run with the account service on 127.0.0.1:4300, VendorGate (e2e database) on localhost:4400 and Quayly on
// localhost:4500, each with the INTEGRATA_* variables pointing at the account service. See README.md.
// Local end-to-end: account service (127.0.0.1:4300), VendorGate (localhost:4400), Quayly (localhost:4500).
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';
const A = 'http://127.0.0.1:4300', VG = 'http://localhost:4400', QY = 'http://localhost:4500';
const out = (n) => `/tmp/e2e3/${n}.png`;
const sql = (db, s) => execSync(`PGPASSWORD=vendor psql -h localhost -p 5433 -U vendor -d ${db} -tAc "${s}"`).toString().trim();
const step = (m) => console.log('•', m);
// Start clean (runs can be repeated).
sql('integrata_account', "delete from companies where id in (select company_id from memberships m join users u on u.id=m.user_id where u.email='admin@acme.test'); delete from users where email='admin@acme.test'; delete from sessions");
sql('vendor_onboarding_e2e', "update tenants set integrata_org_id=null where slug='acme'; update users set integrata_sub=null");
sql('quayly', "update tenants set integrata_org_id=null; update t_acme_logistics.users set integrata_sub=null");
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();

// 1. Integrata account for the company (owner admin@acme.test), email confirmed.
await p.goto(`${A}/signup`);
await p.fill('input[autocomplete=organization]', 'Acme Group');
await p.fill('input[autocomplete=name]', 'Anita Rao');
await p.fill('input[type=email]', 'admin@acme.test');
await p.fill('input[type=password]', 'correct horse 42');
await p.click('button[type=submit]'); await p.waitForURL('**/account?welcome=1');
sql('integrata_account', "update users set email_verified_at=now() where email='admin@acme.test'");
step('Integrata account created');

// 2. VendorGate: administrator signs in with the password and links the workspace.
await p.goto(`${VG}/login?workspace=acme`);
await p.waitForSelector('text=Sign in with Integrata');
await p.screenshot({ path: out('1-vg-login') });
await p.fill('#ws', 'acme'); await p.fill('#em', 'admin@acme.test'); await p.fill('#pw', 'Demo@12345');
await p.click('button:has-text("Sign in")'); await p.waitForURL('**/staff**');
await p.goto(`${VG}/staff/admin/sign-in`); await p.waitForSelector('text=Link to my Integrata company');
await p.click('text=Link to my Integrata company');
await p.waitForURL('**/staff/admin/sign-in?integrata=linked'); await p.waitForSelector('text=Linked to');
await p.locator('section:has-text("Sign in with Integrata")').screenshot({ path: out('2-vg-linked') });
step('VendorGate linked');

// 3. Quayly: same administrator links the Quayly workspace.
await p.goto(`${QY}/login`); await p.waitForSelector('text=Sign in with Integrata');
await p.screenshot({ path: out('3-qy-login') });
await p.fill('input[type=email]', 'admin@acme.test'); await p.fill('input[type=password]', 'Demo@12345');
await p.click('button[type=submit]:has-text("Sign in")'); await p.waitForLoadState('networkidle');
await p.goto(`${QY}/settings/users`); await p.waitForSelector('text=Link to my Integrata company');
await p.click('text=Link to my Integrata company');
await p.waitForURL('**/settings/users?integrata=linked'); await p.waitForSelector('text=Linked to');
await p.locator('section:has-text("Sign in with Integrata")').last().screenshot({ path: out('4-qy-linked') });
step('Quayly linked');

// 4. A fresh browser: one Integrata sign-in, then both products without a password.
const ctx2 = await b.newContext({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1.5 });
const q = await ctx2.newPage();
await q.goto(`${VG}/login`); await q.click('text=Sign in with Integrata');
await q.waitForSelector('text=Sign in to VendorGate'); await q.fill('input[type=email]', 'admin@acme.test');
await q.fill('input[type=password]', 'correct horse 42');
await q.screenshot({ path: out('5-account-signin') });
await q.click('button[type=submit]:has-text("Sign in")');
await q.waitForURL(`${VG}/staff**`); await q.waitForLoadState('networkidle');
await q.screenshot({ path: out('6-vg-in') });
step('VendorGate signed in with Integrata: ' + q.url());
await q.goto(`${QY}/login`); await q.click('text=Sign in with Integrata');
await q.waitForURL((u) => u.origin === QY && !u.pathname.startsWith('/login')); await q.waitForLoadState('networkidle');
await q.screenshot({ path: out('7-qy-in') });
step('Quayly signed in with no password: ' + q.url());

// 5. The company on Integrata now shows both products.
const cid = sql('integrata_account', "select c.id from companies c join memberships m on m.company_id=c.id join users u on u.id=m.user_id where u.email='admin@acme.test'");
await q.goto(`${A}/companies/${cid}`); await q.waitForSelector('text=Last sign-in');
await q.locator('section:has-text("Products")').first().screenshot({ path: out('8-products') });
step('Products: ' + sql('integrata_account', `select string_agg(client_id, ', ') from company_products where company_id='${cid}'`));
await b.close();
