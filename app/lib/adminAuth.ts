import { ref, get } from 'firebase/database';
import { database } from './firebase';
import Cookies from 'js-cookie';

const ADMIN_COOKIE_NAME = 'admin_session';
const SESSION_DURATION = 30 * 60 * 1000;

export interface AdminSession {
  adminKey: string;
  timestamp: number;
  expiresAt: number;
}

export const verifyAdminKey = async (inputKey: string): Promise<boolean> => {
  try {
    // Your key is stored at path "adminKey" (singular)
    const adminKeyRef = ref(database, 'adminKey');
    const snapshot = await get(adminKeyRef);
    
    if (!snapshot.exists()) {
      console.log('No adminKey found in database');
      return false;
    }
    
    const storedKey = snapshot.val();
    console.log('Stored key:', storedKey, 'Input key:', inputKey);
    
    // Compare the input key with the stored key
    return storedKey === inputKey;
  } catch (error) {
    console.error('Error verifying admin key:', error);
    return false;
  }
};

// ... rest of the functions remain the same
export const createAdminSession = (adminKey: string): void => {
  const timestamp = Date.now();
  const expiresAt = timestamp + SESSION_DURATION;
  
  const session: AdminSession = {
    adminKey,
    timestamp,
    expiresAt
  };
  
  Cookies.set(ADMIN_COOKIE_NAME, JSON.stringify(session), {
    expires: new Date(expiresAt),
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
};

export const getAdminSession = (): AdminSession | null => {
  try {
    const sessionCookie = Cookies.get(ADMIN_COOKIE_NAME);
    if (!sessionCookie) return null;
    
    const session: AdminSession = JSON.parse(sessionCookie);
    
    if (Date.now() > session.expiresAt) {
      clearAdminSession();
      return null;
    }
    
    return session;
  } catch (error) {
    clearAdminSession();
    return null;
  }
};

export const clearAdminSession = (): void => {
  Cookies.remove(ADMIN_COOKIE_NAME);
};

export const isAdminAuthenticated = (): boolean => {
  return getAdminSession() !== null;
};