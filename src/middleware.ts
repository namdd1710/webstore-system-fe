import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const accessToken = request.cookies.get('admin_access_token')?.value;
  if (accessToken) return NextResponse.next();

  const login = new URL('/dang-nhap', request.url);
  login.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/quan-tri/:path*'],
};
