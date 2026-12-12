import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

const password = 'Test account 2324!';
const adminEmail = process.env.QUARTAL_BOOTSTRAP_ADMIN_EMAIL;
const adminPassword = process.env.QUARTAL_BOOTSTRAP_ADMIN_PASSWORD;
const committeePin = process.env.QUARTAL_DEMO_PIN;
const adminPin = process.env.QUARTAL_ADMIN_PIN;

function testOrigin(raw) {
  const url = new URL(raw);
  assert.ok(['localhost', '127.0.0.1'].includes(url.hostname), 'Integration tests require a local Quartal server.');
  return url.origin;
}

function client(origin, initialCookie) {
  let cookie = initialCookie;
  return {
    get cookie() { return cookie; },
    async request(path, method = 'GET', body) {
      const headers = { Origin: origin };
      if (cookie) headers.Cookie = cookie;
      if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
      }
      const response = await fetch(origin + path, { method, headers, body });
      const session = response.headers.get('set-cookie');
      if (session) cookie = session.split(';', 1)[0];
      return response;
    },
  };
}

async function expectStatus(request, status) {
  const response = await request;
  if (response.status !== status) assert.fail('Expected ' + status + ', received ' + response.status + ': ' + await response.text());
  return response;
}

function inspection() {
  const checkpoints = ['animal', 'slaughterer', 'tasmiyah', 'knife', 'stunning', 'cut', 'bleed', 'segregation', 'traceability', 'welfare'];
  const form = new FormData();
  form.set('inspection', JSON.stringify({
    id: randomUUID(), rphId: 'RPH-01', species: 'Cattle', heads: 1, slaughtererId: 'J-101',
    results: Object.fromEntries(checkpoints.map(point => [point, 'pass'])),
  }));
  return form;
}

test('staff access uses server roles, per-session unlocks, and a shared PIN counter', {
  skip: process.env.QUARTAL_TEST_URL ? false : 'Set QUARTAL_TEST_URL to an isolated Quartal server.',
}, async () => {
  assert.ok(adminEmail && adminPassword && committeePin && adminPin, 'Configure test credentials and PINs.');
  const origin = testOrigin(process.env.QUARTAL_TEST_URL);
  const second = testOrigin(process.env.QUARTAL_TEST_OTHER_URL || origin);
  const admin = client(origin);
  const guest = client(origin);
  await expectStatus(guest.request('/api/admin/accounts'), 401);
  await expectStatus(guest.request('/api/stages', 'POST'), 401);

  const adminLogin = await expectStatus(admin.request('/api/session', 'POST', { email: adminEmail, password: adminPassword }), 200);
  assert.match(adminLogin.headers.get('set-cookie'), /HttpOnly/i);
  assert.equal((await adminLogin.json()).account.role, 'admin');
  await expectStatus(admin.request('/api/admin/accounts'), 403);
  await expectStatus(admin.request('/api/admin-pin', 'POST', { pin: adminPin }), 204);
  const accountList = await expectStatus(admin.request('/api/admin/accounts'), 200);
  assert.deepEqual(Object.keys((await accountList.json()).accounts[0]).sort(), ['email', 'name', 'role']);

  const inspector = client(origin);
  const inspectorEmail = 'inspector-' + randomUUID() + '@example.test';
  await expectStatus(inspector.request('/api/register', 'POST', { email: inspectorEmail, password, name: 'Fikri Maulana' }), 201);
  await expectStatus(inspector.request('/api/demo-pin', 'POST', { pin: committeePin }), 403);
  await expectStatus(inspector.request('/api/admin/accounts'), 403);
  assert.equal((await (await inspector.request('/api/session')).json()).account.role, 'donor');

  await expectStatus(admin.request('/api/admin/accounts', 'PATCH', { email: inspectorEmail, role: 'inspector' }), 200);
  const otherInspector = client(second);
  const login = await expectStatus(otherInspector.request('/api/session', 'POST', { email: inspectorEmail, password }), 200);
  assert.equal((await login.json()).account.role, 'inspector');
  await expectStatus(inspector.request('/api/halal/inspections', 'POST', inspection()), 403);
  await expectStatus(otherInspector.request('/api/demo-pin', 'POST', { pin: committeePin }), 204);
  const saved = await expectStatus(otherInspector.request('/api/halal/inspections', 'POST', inspection()), 200);
  assert.equal((await saved.json()).batch.inspector, 'Fikri Maulana');
  await expectStatus(otherInspector.request('/api/coupons/redeem', 'POST', { id: 'KPN-0457' }), 403);
  await expectStatus(inspector.request('/api/halal/inspections', 'POST', inspection()), 403);
  await expectStatus(otherInspector.request('/api/demo-pin', 'DELETE'), 204);
  await expectStatus(otherInspector.request('/api/halal/inspections', 'POST', inspection()), 403);

  const staff = client(origin);
  const staffEmail = 'field-' + randomUUID() + '@example.test';
  await expectStatus(staff.request('/api/register', 'POST', { email: staffEmail, password, name: 'Field Tester' }), 201);
  await expectStatus(admin.request('/api/admin/accounts', 'PATCH', { email: staffEmail, role: 'panit' }), 200);
  await expectStatus(staff.request('/api/demo-pin', 'POST', { pin: committeePin }), 204);
  const stage = new FormData();
  stage.set('animalId', 'C-07');
  stage.set('stage', '7');
  await expectStatus(staff.request('/api/stages', 'POST', stage), 200);
  await expectStatus(staff.request('/api/demo-pin', 'DELETE'), 204);
  const staffOtherSession = client(second);
  await expectStatus(staffOtherSession.request('/api/session', 'POST', { email: staffEmail, password }), 200);
  const wrongPin = committeePin === '111111' ? '222222' : '111111';
  const attempts = await Promise.all([staff, staffOtherSession, staff, staffOtherSession].map(browser =>
    browser.request('/api/demo-pin', 'POST', { pin: wrongPin }),
  ));
  assert.deepEqual(attempts.map(response => response.status).sort(), [403, 403, 403, 429]);
  const status = await (await expectStatus(staffOtherSession.request('/api/demo-pin'), 200)).json();
  assert.equal(status.remainingAttempts, 0);
  assert.ok(status.remainingMs <= 7_200_000 && status.remainingMs > 7_190_000);
  await expectStatus(staff.request('/api/demo-pin', 'POST', { pin: committeePin }), 429);

  await expectStatus(otherInspector.request('/api/demo-pin', 'POST', { pin: committeePin }), 204);
  await expectStatus(admin.request('/api/admin/accounts', 'PATCH', { email: inspectorEmail, role: 'acara' }), 200);
  const coupon = { id: 'KPN-0457' };
  await expectStatus(otherInspector.request('/api/coupons/redeem', 'POST', coupon), 403);
  await expectStatus(otherInspector.request('/api/demo-pin', 'POST', { pin: committeePin }), 204);
  const redemption = await expectStatus(otherInspector.request('/api/coupons/redeem', 'POST', coupon), 200);
  assert.equal((await redemption.json()).status, 'redeemed');
  await expectStatus(admin.request('/api/admin/accounts', 'PATCH', { email: inspectorEmail, role: 'donor' }), 200);
  await expectStatus(otherInspector.request('/api/halal/inspections', 'POST', inspection()), 403);
  assert.equal((await (await otherInspector.request('/api/session')).json()).account.role, 'donor');
  const expired = client(second, otherInspector.cookie);
  await expectStatus(otherInspector.request('/api/session', 'DELETE'), 204);
  assert.equal((await (await expired.request('/api/session')).json()).account, null);
});
