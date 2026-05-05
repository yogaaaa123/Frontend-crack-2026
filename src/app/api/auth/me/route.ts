import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8080';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    const userCookie = cookieStore.get('user')?.value;

    console.log('[me] token exists:', !!token, 'userCookie exists:', !!userCookie);

    if (!token) {
      return NextResponse.json(
        { message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Validasi token dengan backend
    let isValid = false;
    let backendReachable = false;
    let userFromBackend = null;

    // Coba endpoint /auth/me dulu untuk validasi + ambil data user
    const endpoints = [
      '/auth/me',
      '/auth/validate',
      '/users?skip=0&take=1',
      '/users',
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          isValid = true;
          backendReachable = true;
          console.log('[me] Token valid via endpoint:', endpoint);

          // Jika endpoint /auth/me, extract user dari response
          if (endpoint === '/auth/me') {
            const data = await res.json();
            const payload = data.data || data;
            userFromBackend = payload.user || payload;
          }
          break;
        }
        backendReachable = true;
        console.log('[me] Endpoint', endpoint, 'returned', res.status);
      } catch {
        console.log('[me] Endpoint', endpoint, 'failed to connect');
      }
    }

    // Jika backend tidak reachable, fallback ke cookie user
    if (!backendReachable && userCookie) {
      console.log('[me] Backend unreachable, fallback to cookie user');
      isValid = true;
      userFromBackend = JSON.parse(userCookie);
    }

    if (!isValid) {
      cookieStore.delete('token');
      cookieStore.delete('user');
      return NextResponse.json(
        { message: 'Session expired' },
        { status: 401 }
      );
    }

    // Prioritaskan user dari backend, fallback ke cookie
    const user = userFromBackend || (userCookie ? JSON.parse(userCookie) : null);

    if (!user) {
      cookieStore.delete('token');
      cookieStore.delete('user');
      return NextResponse.json(
        { message: 'Session expired' },
        { status: 401 }
      );
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
