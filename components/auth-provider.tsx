'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import type { AppUser, UserRole } from '@/types';

interface AuthContextValue {
  firebaseUser: User | null;
  appUser: AppUser | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const normalizeRole = (role: unknown): UserRole =>
  role === 'admin' ? 'admin' : 'member';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAppUser(null);
        setLoading(false);
        return;
      }

      if (!user.email?.endsWith('@gmail.com')) {
        await signOut(auth);
        setAppUser(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName ?? 'Unknown User',
          email: user.email,
          role: 'member',
          createdAt: serverTimestamp(),
          isActive: true,
        });
      }

      const freshSnap = await getDoc(userRef);
      const data = freshSnap.data();
      if (!data) {
        setAppUser(null);
        setLoading(false);
        return;
      }

      setAppUser({
        uid: data.uid,
        name: data.name,
        email: data.email,
        role: normalizeRole(data.role),
        createdAt: data.createdAt,
        isActive: Boolean(data.isActive),
      });
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = useMemo(
    () => ({
      firebaseUser,
      appUser,
      loading,
      login,
      logout,
      isAdmin: appUser?.role === 'admin',
    }),
    [firebaseUser, appUser, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
