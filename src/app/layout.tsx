// src/app/layout.tsx (Server Component)
import { ClerkProvider, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import { AppStateProvider } from '@/context/AppStateContext';
import Header from '@/components/layout/Header';
import localFont from 'next/font/local';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});

const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      // Make these deterministic on both server and client
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignInUrl="/dashboard"
      afterSignUpUrl="/dashboard"
    >
      <html lang="en">
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#14171F]`}>
          {/* Prevent hydration mismatch by waiting for Clerk */}
          <ClerkLoading>
            <div className="min-h-screen flex items-center justify-center text-gray-300">
              Loading…
            </div>
          </ClerkLoading>
          <ClerkLoaded>
            <AppStateProvider>
              <Header />
              <main className="flex min-h-screen flex-col pt-20">
                {children}
              </main>
            </AppStateProvider>
          </ClerkLoaded>
        </body>
      </html>
    </ClerkProvider>
  );
}
