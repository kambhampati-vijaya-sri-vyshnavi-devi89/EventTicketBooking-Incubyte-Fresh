import { Db } from '../db';
import { Role, User } from '../types';

/** Data access for users. */
export class UserRepository {
  constructor(private readonly db: Db) {}

  create(name: string, email: string, passwordHash: string, role: Role = 'USER'): User {
    const info = this.db
      .prepare('INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(Number(info.lastInsertRowid))!;
  }

  findByEmail(email: string): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;
  }

  findById(id: number): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
  }
}
