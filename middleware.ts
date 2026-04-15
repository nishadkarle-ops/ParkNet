import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const authRole = request.cookies.get('auth_role')?.value;
  const customerId = request.cookies.get('customer_id')?.value;
  const path = request.nextUrl.pathname;

  // Protect Owner Dashboard Routes
  if (path.startsWith('/dashboard')) {
    if (authRole !== 'owner') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // Protect Customer Routes
  if (path.startsWith('/customer') && 
      !path.startsWith('/customer/login') && 
      !path.startsWith('/customer/register') && 
      !path.startsWith('/customer/forgot-password')) {
    if (!customerId) {
        return NextResponse.redirect(new URL('/customer/login', request.url));
    }
  }

  // Protect Admin Dashboard Routes
  if (path.startsWith('/admin') && path !== '/admin/login') {
    if (authRole !== 'admin') {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  // Redirect authenticated owner away from login
  if (path === '/login') {
    if (authRole === 'owner') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Redirect authenticated admin away from admin login
  if (path === '/admin/login') {
    if (authRole === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  // Redirect authenticated customer away from customer login/register
  if (path === '/customer/login' || path === '/customer/register') {
      if (customerId) {
          return NextResponse.redirect(new URL('/customer/dashboard', request.url));
      }
  }

  // Redirect owner from root to dashboard
  if (path === '/') {
    if (authRole === 'owner') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/customer/:path*', '/admin/:path*', '/login', '/'],
};

