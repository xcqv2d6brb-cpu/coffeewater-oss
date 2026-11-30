import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';
import { routing } from '@/lib/routing';

const intl = createMiddleware(routing);

export default function proxy(req: NextRequest) {
  const res = intl(req);
  // Vercel sets `x-vercel-ip-country` on incoming requests at the edge.
  const country = req.headers.get('x-vercel-ip-country')?.toUpperCase();
  if (country) {
    res.cookies.set('country', country, {
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
      sameSite: 'lax',
    });
  }
  return res;
}

export const config = {
  // opengraph-image ist eine Next-Metadata-Route ohne Dateiendung (anders als
  // robots.txt/sitemap.xml) -- ohne Ausschluss haengt next-intl ein
  // Locale-Rewrite an und die Route 404t.
  matcher: ['/((?!api|_next|_vercel|opengraph-image|.*\\..*).*)'],
};
