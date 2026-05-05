'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check auth via API (cookie-based)
    fetch('/api/auth/me').then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          router.push('/dashboard');
          return;
        }
      }
      router.push('/login');
    }).catch(() => {
      router.push('/login');
    });
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
