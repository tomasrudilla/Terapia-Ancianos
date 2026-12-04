/** Fallback SPA: rutas como /reservar → index.html. /api lo resuelven las Serverless Functions. */
export default function middleware(request) {
  const { pathname } = new URL(request.url);

  if (pathname.startsWith('/api/') || pathname === '/api') {
    return;
  }

  const segment = pathname.split('/').pop() || '';
  if (segment.includes('.')) {
    return;
  }

  return Response.rewrite(new URL('/index.html', request.url));
}

export const config = {
  matcher: ['/((?!api/).*)'],
};