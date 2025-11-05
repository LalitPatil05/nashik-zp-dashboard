import { Outfit } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';
import { ThemeProvider } from '@/context/ThemeContext';
import { SidebarProvider } from '@/context/SidebarContext';

const outfit = Outfit({ subsets: ['latin'] });

export const metadata = {
  title: 'Nashik Zilla Parishad Dashboard',
  description: 'Government dashboard for monitoring social welfare, water quality, JJM schemes and farmer subsidies',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${outfit.className} dark:bg-gray-900`}>
        <ThemeProvider>
          <SidebarProvider>
            <Providers>{children}</Providers>
          </SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
