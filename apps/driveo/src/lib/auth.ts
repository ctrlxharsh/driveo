import { createAuthClient } from 'better-auth/react';

const MCP_SERVER_URL = (import.meta as any).env?.VITE_MCP_SERVER_URL || 'http://localhost:4000';
const AUTH_API_URL = `${MCP_SERVER_URL}/api/auth`;

export const authClient = createAuthClient({
  baseURL: MCP_SERVER_URL
});

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'dealer' | 'user';
  image?: string;
}

const LOCAL_USER_KEY = 'car_matchmaker_active_user';

export function getStoredUser(): UserAccount {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  // Default user from Dealership database
  return {
    id: 'usr_buyer_sarah_chen',
    name: 'Sarah Chen (Vehicle Buyer)',
    email: 'harsh.awasthik@gmail.com',
    role: 'user',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  };
}

export function setStoredUser(user: UserAccount | null) {
  if (!user) {
    localStorage.removeItem(LOCAL_USER_KEY);
  } else {
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  }
}

export async function fetchRegisteredAccounts(): Promise<UserAccount[]> {
  try {
    const res = await fetch(`${AUTH_API_URL}/users`);
    const data = await res.json();
    if (data.success && data.users?.length > 0) return data.users;
  } catch (err) {
    console.warn('Failed to fetch registered accounts from Dealership auth server:', err);
  }
  return [
    {
      id: 'usr_buyer_sarah_chen',
      name: 'Sarah Chen (Vehicle Buyer)',
      email: 'harsh.awasthik@gmail.com',
      role: 'user',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    },
    {
      id: 'usr_dealer_alex_vance',
      name: 'Alex Vance (Dealer Principal)',
      email: 'ctrlxharsh@gmail.com',
      role: 'dealer',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    }
  ];
}

export async function loginOrRegisterUser(name: string, email: string): Promise<UserAccount> {
  try {
    const res = await fetch(`${AUTH_API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email })
    });
    const data = await res.json();
    if (data.success) {
      setStoredUser(data.user);
      return data.user;
    }
  } catch (err) {
    console.warn('Offline fallback for auth login:', err);
  }
  const fallbackUser: UserAccount = {
    id: `usr_${Date.now().toString(36)}`,
    name,
    email,
    role: 'user',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  };
  setStoredUser(fallbackUser);
  return fallbackUser;
}
