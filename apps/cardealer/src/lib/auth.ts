import { getDb } from './db';
import { UserSession } from '@/types/car';

export const auth = {
  async getSession(token?: string): Promise<{ user: UserSession | null }> {
    if (!token) return { user: null };
    const db = getDb();
    const session = db.prepare(`
      SELECT s.*, u.name, u.email, u.role, u.image 
      FROM session s
      JOIN user u ON s.userId = u.id
      WHERE s.token = ? AND s.expiresAt > ?
    `).get(token, Date.now()) as any;

    if (!session) return { user: null };

    return {
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role as 'dealer' | 'user',
        image: session.image,
        title: session.role === 'dealer' ? 'Verified Dealer Principal' : 'Verified Vehicle Buyer',
      },
    };
  },

  async createSession(userId: string, userAgent?: string, ipAddress?: string): Promise<string> {
    const db = getDb();
    const token = `sess_${Math.random().toString(36).substring(2)}_${Date.now()}`;
    const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
    const now = Date.now();

    db.prepare(`
      INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(`sid_${now}`, userId, token, expiresAt, ipAddress || '127.0.0.1', userAgent || 'Web', now, now);

    return token;
  },

  async deleteSession(token: string): Promise<void> {
    const db = getDb();
    db.prepare('DELETE FROM session WHERE token = ?').run(token);
  },
};
