import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8080';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { message: 'Username and password are required' },
        { status: 400 }
      );
    }

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const raw = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: raw.message || 'Login failed' },
        { status: response.status }
      );
    }

    // Forward Set-Cookie dari backend ke browser
    const setCookieHeader = response.headers.get('set-cookie');
    const headers = new Headers();
    if (setCookieHeader) {
      headers.append('Set-Cookie', setCookieHeader);
    }

    const payload = raw.data || raw;
    const user = payload.user;

    return NextResponse.json({ user, message: 'Login successful' }, { headers });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
