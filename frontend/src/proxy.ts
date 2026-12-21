import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';

export function proxy(request: NextRequest) {
  if (isAdminRequest(request.headers.get('authorization'))) {
    return NextResponse.next();
  }
  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="admin"' },
  });
}

export const config = {
  matcher: ['/pradeepadmingill', '/pradeepadmingill/:path*'],
};
