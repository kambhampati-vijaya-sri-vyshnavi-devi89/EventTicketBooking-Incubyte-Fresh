import bcrypt from 'bcryptjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { createApp } from '../src/app';
import { openDb } from '../src/db';

export const NOW = new Date('2030-01-01T10:00:00.000Z');
export const hoursFromNow = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();

/** Builds an isolated app backed by a real SQLite file with a frozen clock. */
export async function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evt-'));
  const db = openDb(path.join(dir, 'test.db'));
  const clock = { now: NOW };
  const { app, users } = createApp({ db, jwtSecret: 'test-secret', now: () => clock.now });
  const api = request(app);

  users.create('Admin', 'admin@test.com', await bcrypt.hash('Admin@123', 4), 'ADMIN');

  const login = async (email: string, password: string) =>
    (await api.post('/api/auth/login').send({ email, password })).body.token as string;

  const registerUser = async (email = 'user@test.com') => {
    await api.post('/api/auth/register').send({ name: 'User', email, password: 'password1' });
    return login(email, 'password1');
  };

  const adminToken = await login('admin@test.com', 'Admin@123');

  const eventBody = (over: Record<string, unknown> = {}) => ({
    code: 'EVT-1', name: 'Rock Night', venue: 'Arena', category: 'concert',
    dateTime: hoursFromNow(48), price: 100, seatsAvailable: 10, ...over,
  });

  const createEvent = async (over: Record<string, unknown> = {}) =>
    (await api.post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(eventBody(over))).body;

  const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });
  const seatsOf = async (id: number, token: string) =>
    (await api.get(`/api/events/${id}`).set(bearer(token))).body.seatsAvailable as number;

  return { api, db, clock, adminToken, registerUser, eventBody, createEvent, bearer, seatsOf, close: () => db.close() };
}
