'use client';
import { ThemeProvider } from './theme-provider';
import { Toaster } from '@/components/ui/toaster';
import RealtimeProvider from '@/components/realtime/RealtimeProvider';

function Providers({ children, userId, isAdmin }: { children: React.ReactNode; userId?: string; isAdmin?: boolean }) {
  return (
    <>
      <Toaster />
      <ThemeProvider attribute='class' defaultTheme='system' enableSystem disableTransitionOnChange>
        <RealtimeProvider userId={userId} isAdmin={isAdmin}>
          {children}
        </RealtimeProvider>
      </ThemeProvider>
    </>
  );
}
export default Providers;
