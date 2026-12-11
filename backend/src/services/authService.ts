import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { badRequest, conflict, unauthorized } from '../errors';
import { UserRepository } from '../repositories/userRepository';
import { AuthUser, User } from '../types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  token: string;
  user: { id: number; name: string; email: string; role: string };
}

/** Registration, login and token handling. */
export class AuthService {
  constructor(private readonly users: UserRepository, private readonly jwtSecret: string) {}

  async register(body: any): Promise<AuthResult> {
    const { name, email, password } = body ?? {};
    if (typeof name !== 'string' || !name.trim()) throw badRequest('name is required');
    if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw badRequest('A valid email is required');
    if (typeof password !== 'string' || password.length < 8) {
      throw badRequest('password must be at least 8 characters');
    }
    const normalised = email.trim().toLowerCase();
    if (this.users.findByEmail(normalised)) throw conflict('Email is already registered');
    const hash = await bcrypt.hash(password, 10);
    // Public registration can only ever create normal users.
    return this.toResult(this.users.create(name.trim(), normalised, hash, 'USER'));
  }

  async login(body: any): Promise<AuthResult> {
    const { email, password } = body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw badRequest('email and password are required');
    }
    const user = this.users.findByEmail(email.trim().toLowerCase());
    // Same message for unknown email and wrong password to avoid user enumeration.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unauthorized('Invalid email or password');
    }
    return this.toResult(user);
  }

  verifyToken(token: string): AuthUser {
    try {
      const p = jwt.verify(token, this.jwtSecret) as unknown as { sub: string; role: AuthUser['role'] };
      return { id: Number(p.sub), role: p.role };
    } catch {
      throw unauthorized('Invalid or expired token');
    }
  }

  private toResult(u: User): AuthResult {
    const token = jwt.sign({ role: u.role }, this.jwtSecret, { subject: String(u.id), expiresIn: '8h' });
    return { token, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
  }
}
