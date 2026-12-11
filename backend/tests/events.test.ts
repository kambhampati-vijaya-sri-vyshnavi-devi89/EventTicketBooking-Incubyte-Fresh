import { hoursFromNow, setup } from './helpers';

describe('Events', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  let userToken: string;
  beforeEach(async () => { t = await setup(); userToken = await t.registerUser(); });
  afterEach(() => t.close());

  const asAdmin = () => t.bearer(t.adminToken);

  describe('create', () => {
    it('lets an admin create an event', async () => {
      const res = await t.api.post('/api/events').set(asAdmin()).send(t.eventBody());
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: expect.any(Number), code: 'EVT-1', seatsAvailable: 10 });
    });

    it('forbids normal users (403)', async () => {
      const res = await t.api.post('/api/events').set(t.bearer(userToken)).send(t.eventBody());
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await t.createEvent();
      const res = await t.api.post('/api/events').set(asAdmin()).send(t.eventBody({ name: 'Other' }));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/EVT-1.*already exists/);
    });

    it.each([
      ['code', ''], ['name', ' '], ['venue', undefined], ['category', 5],
      ['dateTime', 'not-a-date'], ['price', -1], ['price', '10'],
      ['seatsAvailable', 1.5], ['seatsAvailable', -2],
    ])('rejects invalid %s = %p', async (field, value) => {
      const res = await t.api.post('/api/events').set(asAdmin()).send(t.eventBody({ [field]: value }));
      expect(res.status).toBe(400);
    });
  });

  describe('list / get', () => {
    it('lists only upcoming events, soonest first', async () => {
      await t.createEvent({ code: 'LATE', dateTime: hoursFromNow(100) });
      await t.createEvent({ code: 'SOON', dateTime: hoursFromNow(5) });
      await t.createEvent({ code: 'PAST', dateTime: hoursFromNow(-5) });
      await t.createEvent({ code: 'NOW', dateTime: hoursFromNow(0) }); // starting right now = started
      const res = await t.api.get('/api/events').set(t.bearer(userToken));
      expect(res.status).toBe(200);
      expect(res.body.map((e: any) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('gets one event, 404 if missing, 400 for a bad id', async () => {
      const e = await t.createEvent();
      expect((await t.api.get(`/api/events/${e.id}`).set(t.bearer(userToken))).body.code).toBe('EVT-1');
      expect((await t.api.get('/api/events/999').set(t.bearer(userToken))).status).toBe(404);
      expect((await t.api.get('/api/events/abc').set(t.bearer(userToken))).status).toBe(400);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await t.createEvent({ code: 'A', name: 'Rock Night', venue: 'Grand Arena', category: 'concert', price: 100, dateTime: hoursFromNow(24) });
      await t.createEvent({ code: 'B', name: 'Tech Summit', venue: 'Convention Hall', category: 'conference', price: 500, dateTime: hoursFromNow(72) });
      await t.createEvent({ code: 'C', name: 'Cup Final', venue: 'Grand Stadium', category: 'sports', price: 300, dateTime: hoursFromNow(200) });
    });
    const search = async (qs: string) =>
      (await t.api.get(`/api/events/search?${qs}`).set(t.bearer(userToken)));
    const codes = (r: any) => r.body.map((e: any) => e.code);

    it('by name (case-insensitive, partial)', async () => expect(codes(await search('name=summit'))).toEqual(['B']));
    it('by venue', async () => expect(codes(await search('venue=grand'))).toEqual(['A', 'C']));
    it('by category', async () => expect(codes(await search('category=SPORTS'))).toEqual(['C']));
    it('by price range', async () => expect(codes(await search('minPrice=200&maxPrice=500'))).toEqual(['B', 'C']));
    it('by date range', async () => {
      const from = hoursFromNow(48).slice(0, 10), to = hoursFromNow(100).slice(0, 10);
      expect(codes(await search(`from=${from}&to=${to}`))).toEqual(['B']);
    });
    it('combines filters', async () => expect(codes(await search('venue=grand&maxPrice=150'))).toEqual(['A']));
    it('returns [] when nothing matches', async () => expect((await search('name=zzz')).body).toEqual([]));
    it('is not shadowed by /:id', async () => expect((await search('')).status).toBe(200));

    it.each(['minPrice=abc', 'maxPrice=-1', 'minPrice=10&maxPrice=5', 'from=garbage', 'from=2031-01-02&to=2031-01-01'])(
      'rejects invalid filter %s', async (qs) => expect((await search(qs)).status).toBe(400));
  });

  describe('update', () => {
    it('lets an admin update an event, keeping its own code', async () => {
      const e = await t.createEvent();
      const res = await t.api.put(`/api/events/${e.id}`).set(asAdmin()).send(t.eventBody({ name: 'Renamed', price: 150 }));
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Renamed', price: 150, code: 'EVT-1' });
    });
    it('rejects changing to a code used by another event', async () => {
      await t.createEvent({ code: 'X' });
      const e = await t.createEvent({ code: 'Y' });
      const res = await t.api.put(`/api/events/${e.id}`).set(asAdmin()).send(t.eventBody({ code: 'X' }));
      expect(res.status).toBe(409);
    });
    it('404 for unknown event, 403 for normal user, 400 for invalid body', async () => {
      const e = await t.createEvent();
      expect((await t.api.put('/api/events/999').set(asAdmin()).send(t.eventBody())).status).toBe(404);
      expect((await t.api.put(`/api/events/${e.id}`).set(t.bearer(userToken)).send(t.eventBody())).status).toBe(403);
      expect((await t.api.put(`/api/events/${e.id}`).set(asAdmin()).send({})).status).toBe(400);
    });
  });

  describe('delete', () => {
    it('lets an admin delete (and removes its bookings)', async () => {
      const e = await t.createEvent();
      await t.api.post(`/api/events/${e.id}/book`).set(t.bearer(userToken)).send({ tickets: 1 });
      expect((await t.api.delete(`/api/events/${e.id}`).set(asAdmin())).status).toBe(204);
      expect((await t.api.get(`/api/events/${e.id}`).set(asAdmin())).status).toBe(404);
      expect((await t.api.get('/api/bookings/me').set(t.bearer(userToken))).body).toEqual([]);
    });
    it('403 for users, 404 for unknown', async () => {
      const e = await t.createEvent();
      expect((await t.api.delete(`/api/events/${e.id}`).set(t.bearer(userToken))).status).toBe(403);
      expect((await t.api.delete('/api/events/999').set(asAdmin())).status).toBe(404);
    });
  });

  describe('add seats', () => {
    it('adds seats (admin only)', async () => {
      const e = await t.createEvent();
      const res = await t.api.post(`/api/events/${e.id}/add-seats`).set(asAdmin()).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
      expect((await t.api.post(`/api/events/${e.id}/add-seats`).set(t.bearer(userToken)).send({ seats: 5 })).status).toBe(403);
    });
    it.each([0, -5, 2.5, '10', null, undefined])('rejects seats = %p', async (seats) => {
      const e = await t.createEvent();
      expect((await t.api.post(`/api/events/${e.id}/add-seats`).set(asAdmin()).send({ seats })).status).toBe(400);
      expect(await t.seatsOf(e.id, t.adminToken)).toBe(10);
    });
    it('404 for unknown event', async () => {
      expect((await t.api.post('/api/events/999/add-seats').set(asAdmin()).send({ seats: 1 })).status).toBe(404);
    });
  });
});
