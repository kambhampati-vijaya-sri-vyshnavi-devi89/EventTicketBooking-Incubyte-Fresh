
import { hoursFromNow, setup } from './helpers';

describe('Bookings', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  let token: string;
  let event: any;

  beforeEach(async () => {
    t = await setup();
    token = await t.registerUser();
    event = await t.createEvent({
      price: 250.5,
      seatsAvailable: 10,
    });
  });

  afterEach(() => t.close());

  const book = (tickets: unknown, tk = token, id = event.id) =>
    t.api
      .post(`/api/events/${id}/book`)
      .set(t.bearer(tk))
      .send({ tickets });

  describe('book', () => {
    it('creates a confirmed booking with total price and reduces seats', async () => {
      const res = await book(3);

      expect(res.status).toBe(201);

      expect(res.body).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 751.5,
        status: 'CONFIRMED',
        bookedAt: t.clock.now.toISOString(),
      });

      expect(await t.seatsOf(event.id, token)).toBe(7);
    });

    it('allows booking exactly the seats available (sells out)', async () => {
      expect((await book(10)).status).toBe(201);

      expect(await t.seatsOf(event.id, token)).toBe(0);
    });

    it('keeps the price snapshot when the event price changes later', async () => {
      const b = (await book(2)).body;

      await t.api
        .put(`/api/events/${event.id}`)
        .set(t.bearer(t.adminToken))
        .send(t.eventBody({
          price: 999,
          seatsAvailable: 8,
        }));

      const mine = (
        await t.api
          .get('/api/bookings/me')
          .set(t.bearer(token))
      ).body;

      expect(
        mine.find((x: any) => x.id === b.id).totalPrice
      ).toBe(501);
    });

    it.each([
      0,
      -1,
      1.5,
      '2',
      'abc',
      null,
      undefined,
      true,
    ])(
      'rejects tickets = %p and leaves seats unchanged',
      async (n) => {
        const res = await book(n);

        expect(res.status).toBe(400);
        expect(res.body.error).toBeTruthy();

        expect(await t.seatsOf(event.id, token)).toBe(10);
      }
    );

    it('rejects more tickets than available (one over) and leaves seats unchanged', async () => {
      const res = await book(11);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/10 seat/);

      expect(await t.seatsOf(event.id, token)).toBe(10);
    });

    it('rejects booking a sold-out event', async () => {
      await book(10);

      expect((await book(1)).status).toBe(409);
    });

    it('rejects booking an event that already started, or starts right now', async () => {
      const past = await t.createEvent({
        code: 'P',
        dateTime: hoursFromNow(-1),
      });

      const now = await t.createEvent({
        code: 'N',
        dateTime: hoursFromNow(0),
      });

      for (const e of [past, now]) {
        const res = await book(1, token, e.id);

        expect(res.status).toBe(409);
        expect(res.body.error).toMatch(/started/);

        expect(await t.seatsOf(e.id, token)).toBe(10);
      }
    });

    it('404 for unknown event, 401 without a token', async () => {
      expect((await book(1, token, 999)).status).toBe(404);

      expect(
        (
          await t.api
            .post(`/api/events/${event.id}/book`)
            .send({ tickets: 1 })
        ).status
      ).toBe(401);
    });

    it('never oversells across sequential bookings by different users', async () => {
      const other = await t.registerUser('other@test.com');

      expect((await book(6)).status).toBe(201);
      expect((await book(5, other)).status).toBe(409);
      expect((await book(4, other)).status).toBe(201);

      expect(await t.seatsOf(event.id, token)).toBe(0);
    });
  });

  describe('my bookings', () => {
    it('lists only the logged-in user’s bookings, with event info and canCancel', async () => {
      const other = await t.registerUser('other@test.com');

      await book(1);
      await book(2, other);

      const res = await t.api
        .get('/api/bookings/me')
        .set(t.bearer(token));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);

      expect(res.body[0]).toMatchObject({
        tickets: 1,
        canCancel: true,
        event: {
          name: 'Rock Night',
          code: 'EVT-1',
        },
      });
    });

    it('sets canCancel=false once the event has started or the booking is cancelled', async () => {
      const b = (await book(1)).body;

      t.clock.now = new Date(hoursFromNow(49));

      expect(
        (
          await t.api
            .get('/api/bookings/me')
            .set(t.bearer(token))
        ).body[0].canCancel
      ).toBe(false);

      t.clock.now = new Date(hoursFromNow(0));

      await t.api
        .post(`/api/bookings/${b.id}/cancel`)
        .set(t.bearer(token));

      expect(
        (
          await t.api
            .get('/api/bookings/me')
            .set(t.bearer(token))
        ).body[0].canCancel
      ).toBe(false);
    });
  });

  describe('cancel', () => {
    const cancel = (id: number, tk = token) =>
      t.api
        .post(`/api/bookings/${id}/cancel`)
        .set(t.bearer(tk));

    it('cancels, marks status and returns tickets to seats', async () => {
      const b = (await book(4)).body;

      expect(await t.seatsOf(event.id, token)).toBe(6);

      const res = await cancel(b.id);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('CANCELLED');

      expect(await t.seatsOf(event.id, token)).toBe(10);
    });

    it('forbids cancelling someone else’s booking and changes nothing', async () => {
      const b = (await book(2)).body;
      const other = await t.registerUser('other@test.com');

      expect((await cancel(b.id, other)).status).toBe(403);

      expect(await t.seatsOf(event.id, token)).toBe(8);
    });

    it('rejects a double cancel without returning seats twice', async () => {
      const b = (await book(2)).body;

      await cancel(b.id);

      const res = await cancel(b.id);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/);

      expect(await t.seatsOf(event.id, token)).toBe(10);
    });

    it('rejects cancelling after the event started', async () => {
      const b = (await book(2)).body;

      t.clock.now = new Date(hoursFromNow(48));

      const res = await cancel(b.id);

      expect(res.status).toBe(409);

      expect(await t.seatsOf(event.id, token)).toBe(8);
    });

    it('404 for unknown booking, 400 for bad id', async () => {
      expect((await cancel(999)).status).toBe(404);

      expect(
        (
          await t.api
            .post('/api/bookings/x/cancel')
            .set(t.bearer(token))
        ).status
      ).toBe(400);
    });
  });

  // TDD: Get one booking
  describe('get one booking', () => {
    it('returns the booking with event info to its owner', async () => {
      const b = (await book(2)).body;

      const res = await t.api
        .get(`/api/bookings/${b.id}`)
        .set(t.bearer(token));

      expect(res.status).toBe(200);

      expect(res.body).toMatchObject({
        id: b.id,
        tickets: 2,
        event: {
          code: 'EVT-1',
        },
      });
    });

    // CYCLE 2 RED: Another user must receive 403
    it('forbids another user from viewing the booking', async () => {
      const b = (await book(1)).body;

      const other = await t.registerUser('other@test.com');

      const res = await t.api
        .get(`/api/bookings/${b.id}`)
        .set(t.bearer(other));

      expect(res.status).toBe(403);
    });

    // Booking does not exist
    it('returns 404 for a booking that does not exist', async () => {
      const res = await t.api
        .get('/api/bookings/999')
        .set(t.bearer(token));

      expect(res.status).toBe(404);
    });
  });
});
