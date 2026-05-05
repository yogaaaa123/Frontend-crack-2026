import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8080';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params, 'GET');
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params, 'POST');
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params, 'PATCH');
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params, 'DELETE');
}

async function proxyRequest(
  request: NextRequest,
  paramsPromise: Promise<{ path: string[] }>,
  method: string
) {
  try {
    const { path } = await paramsPromise;
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    // Forward query parameters
    const searchParams = request.nextUrl.searchParams.toString();
    const queryString = searchParams ? `?${searchParams}` : '';

    const backendUrl = `${API_BASE_URL}/${path.join('/')}${queryString}`;

    // Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Prepare body for methods that support it
    let body: BodyInit | undefined;
    if (method !== 'GET' && method !== 'DELETE') {
      try {
        body = JSON.stringify(await request.json());
      } catch {
        // No body
      }
    }

    const response = await fetch(backendUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    // Handle empty response
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      return new NextResponse(text, {
        status: response.status,
        headers: {
          'Content-Type': contentType || 'text/plain',
        },
      });
    }

    const data = await response.json();

    // Handle 401 - token expired
    if (response.status === 401) {
      cookieStore.delete('token');
      cookieStore.delete('user');
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error(`Proxy error [${method}]:`, error);
    return NextResponse.json(
      { message: 'Backend service unavailable' },
      { status: 503 }
    );
  }
}
