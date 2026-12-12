import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import NavBar from '@/components/navbar/NavBar';
import Container from '@/components/global/Container';
import Providers from './provireds';
import Footer from '@/components/global/Footer';
import ShoppingAssistant from '@/components/ai/ShoppingAssistant';
import { getCurrentUser } from '@/lib/session';

const sans = Plus_Jakarta_Sans({ subsets: ['latin', 'cyrillic-ext'], variable: '--font-sans', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-display', axes: ['opsz', 'SOFT'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Hearth — modern furniture', template: '%s · Hearth' },
  description: 'Timeless sofas, beds, chairs and lighting. Free returns, 5-year warranty and a friendly AI shopping assistant.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang='en' suppressHydrationWarning>
      <body className={`${sans.variable} ${fraunces.variable} font-sans antialiased min-h-screen flex flex-col`}>
        <Providers userId={user?.id} isAdmin={user?.role === 'ADMIN'}>
          <NavBar />
          <Container className='py-10 md:py-14 flex-1 w-full'>{children}</Container>
          <Footer />
          <ShoppingAssistant />
        </Providers>
      </body>
    </html>
  );
}
