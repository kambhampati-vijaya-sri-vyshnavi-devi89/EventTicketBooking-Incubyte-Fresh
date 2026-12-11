import { setup } from './helpers';

describe('Auth', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => { t = await setup(); });
  afterEach(() => t.close());

  const valid = { name: 'Asha', email: 'Asha@Example.com', password: 'secret123' };

  it('registers a user and returns a token (role is always USER)', async () => {
    const res = await t.api.post('/api/auth/register').send({ ...valid, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'asha@example.com', role: 'USER' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('stores a hashed password, not plain text', async () => {
    await t.api.post('/api/auth/register').send(valid);
    const row = t.db.prepare('SELECT passwordHash FROM users WHERE email = ?').get('asha@example.com') as any;
    expect(row.passwordHash).not.toBe(valid.password);
    expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it.each([
    [{ ...valid, name: '' }, 'name'],
    [{ ...valid, email: 'nope' }, 'email'],
    [{ ...valid, password: 'short' }, 'password'],
    [{}, 'name'],
  ])('rejects invalid registration %#', async (body, field) => {
    const res = await t.api.post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain(field);
  });

  it('rejects duplicate email with 409', async () => {
    await t.api.post('/api/auth/register').send(valid);
    const res = await t.api.post('/api/auth/register').send({ ...valid, email: 'asha@example.com' });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials', async () => {
    await t.api.post('/api/auth/register').send(valid);
    const res = await t.api.post('/api/auth/login').send({ email: valid.email, password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('rejects wrong password and unknown email with the same 401 message', async () => {
    await t.api.post('/api/auth/register').send(valid);
    const a = await t.api.post('/api/auth/login').send({ email: valid.email, password: 'wrongpass1' });
    const b = await t.api.post('/api/auth/login').send({ email: 'x@y.com', password: 'wrongpass1' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error).toBe(b.body.error);
  });

  it('rejects login with missing fields', async () => {
    expect((await t.api.post('/api/auth/login').send({})).status).toBe(400);
  });

  it('protects endpoints: no token, bad token', async () => {
    expect((await t.api.get('/api/events')).status).toBe(401);
    expect((await t.api.get('/api/events').set('Authorization', 'Bearer junk')).status).toBe(401);
    expect((await t.api.get('/api/bookings/me')).status).toBe(401);
  });

  it('returns 400 on malformed JSON and 404 on unknown routes', async () => {
    const bad = await t.api.post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
    expect((await t.api.get('/api/nope')).status).toBe(404);
  });
});
