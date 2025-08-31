// src/middleware.ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms-of-service',
]);

export default clerkMiddleware(async (auth, req) => {
  // NOTE: await auth() — in your version it’s a Promise
  const { userId, redirectToSignIn } = await auth();
  const url = req.nextUrl;

  // If already signed in and visiting auth pages, go to dashboard
  if (
    userId &&
    (url.pathname.startsWith('/sign-in') || url.pathname.startsWith('/sign-up'))
  ) {
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  // Protect non-public routes; only redirect when signed out
  if (!isPublicRoute(req) && !userId) {
    return redirectToSignIn({
      // rely on Clerk → Developers → Paths for /sign-in routing
      returnBackUrl: req.url,
    });
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
