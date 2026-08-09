import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

const DEMO_USERS = {
  dealer: {
    id: 'usr_dealer_alex_vance',
    name: 'Alex Vance',
    email: 'ctrlxharsh@gmail.com',
    role: 'dealer' as const,
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
    title: 'Verified Dealer Principal',
  },
  user: {
    id: 'usr_buyer_sarah_chen',
    name: 'Sarah Chen',
    email: 'harsh.awasthik@gmail.com',
    role: 'user' as const,
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    title: 'Verified Vehicle Buyer',
  },
};

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const sessionUserCookie = cookieStore.get('cardealer_user')?.value;

  if (sessionUserCookie) {
    try {
      const user = JSON.parse(sessionUserCookie);
      return NextResponse.json({ user });
    } catch (_) {}
  }

  // Default fallback: Sarah Chen (Buyer) for immediate out-of-the-box immersion
  return NextResponse.json({ user: DEMO_USERS.user });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, role, email, password, name } = body;
    const cookieStore = await cookies();

    if (action === 'switch_role' || action === 'demo_login') {
      const selectedUser = role === 'dealer' ? DEMO_USERS.dealer : DEMO_USERS.user;
      cookieStore.set('cardealer_user', JSON.stringify(selectedUser), {
        path: '/',
        httpOnly: false,
        maxAge: 60 * 60 * 24 * 7,
      });
      return NextResponse.json({ success: true, user: selectedUser });
    }

    if (action === 'register') {
      const db = getDb();
      const userId = `usr_${Date.now()}`;
      const userRole = role === 'dealer' ? 'dealer' : 'user';
      const now = Date.now();

      try {
        db.prepare(`
          INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?)
        `).run(
          userId,
          name || 'New Member',
          email.trim().toLowerCase(),
          userRole,
          now,
          now,
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
        );

        if (password) {
          db.prepare(`
            INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
            VALUES (?, ?, ?, 'credential', ?, ?, ?)
          `).run(`acc_${Date.now()}`, userId, email.trim().toLowerCase(), password.trim(), now, now);
        }

        const newUser = {
          id: userId,
          name: name || 'New Member',
          email: email.trim().toLowerCase(),
          role: userRole,
          image: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          title: userRole === 'dealer' ? 'Authorized Dealer' : 'Verified Buyer',
        };

        cookieStore.set('cardealer_user', JSON.stringify(newUser), {
          path: '/',
          httpOnly: false,
          maxAge: 60 * 60 * 24 * 7,
        });

        return NextResponse.json({ success: true, user: newUser });
      } catch (err: any) {
        return NextResponse.json({ error: 'Email is already registered.' }, { status: 400 });
      }
    }

    if (action === 'login') {
      const db = getDb();
      const cleanEmail = email ? email.trim().toLowerCase() : '';
      if (!cleanEmail) {
        return NextResponse.json({ error: 'Email address is required.' }, { status: 400 });
      }

      let row = db.prepare('SELECT * FROM user WHERE LOWER(email) = ?').get(cleanEmail) as any;

      if (!row) {
        const demoKey = cleanEmail.includes('dealer') ? 'dealer' : 'user';
        const isDemo = cleanEmail === 'harsh.awasthik@gmail.com' || cleanEmail === 'ctrlxharsh@gmail.com' || cleanEmail === 'dealer@cardealer.com';
        const demoUser = DEMO_USERS[demoKey];

        const userId = isDemo ? demoUser.id : `usr_${Date.now()}`;
        const userName = isDemo ? demoUser.name : cleanEmail.split('@')[0].replace('.', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
        const userRole = isDemo ? demoUser.role : (cleanEmail.includes('dealer') || cleanEmail.includes('fleet') ? 'dealer' : 'user');
        const userImage = isDemo ? demoUser.image : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
        const now = Date.now();

        try {
          db.prepare(`
            INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
            VALUES (?, ?, ?, 1, ?, ?, ?, ?)
          `).run(userId, userName, cleanEmail, userRole, now, now, userImage);
        } catch (_) {}

        row = db.prepare('SELECT * FROM user WHERE LOWER(email) = ?').get(cleanEmail) as any;
      }

      if (!row) {
        return NextResponse.json({ error: 'Authentication failed.' }, { status: 400 });
      }

      // Password Validation against account table
      if (password && password.trim()) {
        const acc = db.prepare("SELECT password FROM account WHERE userId = ? AND providerId = 'credential'").get(row.id) as any;
        const expectedPassword = acc?.password || (row.email === 'ctrlxharsh@gmail.com' || row.email === 'dealer@cardealer.com' ? 'dealer123' : 'buyer123');
        
        if (acc && acc.password && password.trim() !== acc.password) {
          return NextResponse.json({ error: `Invalid password for ${cleanEmail}. (Buyer: buyer123 / Dealer: dealer123)` }, { status: 400 });
        } else if (!acc) {
          // Store password for future logins
          const now = Date.now();
          try {
            db.prepare(`
              INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
              VALUES (?, ?, ?, 'credential', ?, ?, ?)
            `).run(`acc_${Date.now()}`, row.id, cleanEmail, password.trim(), now, now);
          } catch (_) {}
        }
      }

      const loggedUser = {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role as 'dealer' | 'user',
        image: row.image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        title: row.role === 'dealer' ? 'Verified Dealer Principal' : 'Verified Vehicle Buyer',
      };

      cookieStore.set('cardealer_user', JSON.stringify(loggedUser), {
        path: '/',
        httpOnly: false,
        maxAge: 60 * 60 * 24 * 7,
      });

      return NextResponse.json({ success: true, user: loggedUser });
    }

    if (action === 'logout') {
      cookieStore.delete('cardealer_user');
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
