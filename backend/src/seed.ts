import bcrypt from 'bcryptjs';
import { config } from './config';
import { openDb } from './db';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';

/** Creates the admin user and a handful of sample events (idempotent). */
async function seed() {
  const db = openDb(config.dbPath);
  const users = new UserRepository(db);
  const events = new EventRepository(db);

  if (!users.findByEmail(config.adminEmail)) {
    users.create('Admin', config.adminEmail, await bcrypt.hash(config.adminPassword, 10), 'ADMIN');
    console.log(`Admin created: ${config.adminEmail}`);
  }

  const day = 86_400_000;
  const at = (days: number, hour: number) => {
    const d = new Date(Date.now() + days * day);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const samples = [
    { code: 'CON-001', name: 'Arijit Singh Live', venue: 'Gachibowli Stadium, Hyderabad', category: 'concert', dateTime: at(12, 13), price: 2500, seatsAvailable: 200 },
    { code: 'CNF-001', name: 'React India Summit', venue: 'HITEX, Hyderabad', category: 'conference', dateTime: at(25, 4), price: 1200, seatsAvailable: 120 },
    { code: 'SPT-001', name: 'IPL: Sunrisers vs Chennai', venue: 'Uppal Stadium, Hyderabad', category: 'sports', dateTime: at(8, 14), price: 1800, seatsAvailable: 5 },
    { code: 'THR-001', name: 'Mughal-e-Azam: The Musical', venue: 'Ravindra Bharathi, Hyderabad', category: 'theatre', dateTime: at(18, 13), price: 900, seatsAvailable: 60 },
    { code: 'CON-002', name: 'Indie Night Open Air', venue: 'Shilparamam, Hyderabad', category: 'concert', dateTime: at(4, 14), price: 500, seatsAvailable: 150 },
  ];
  for (const s of samples) if (!events.findByCode(s.code)) events.create(s);
  console.log('Seed complete');
}

seed();
