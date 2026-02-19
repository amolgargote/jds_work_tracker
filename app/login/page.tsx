'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';

export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, login } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    if (firebaseUser) {
      router.replace('/');
    }
  }, [firebaseUser, router]);

  const handleLogin = async () => {
    setError('');
    try {
      await login();
      router.replace('/');
    } catch (err) {
      setError('Unable to sign in. Please try again with a Gmail account.');
    }
  };

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <h1>JDSWorkTracker</h1>
        <p>Sign in using your Gmail account to access task tracking.</p>
        {error ? <p className="error">{error}</p> : null}
        <button onClick={handleLogin}>Sign in with Google</button>
      </section>
    </main>
  );
}
