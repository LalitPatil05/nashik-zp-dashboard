'use client';

import { SessionProvider } from 'next-auth/react';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { Toaster } from 'sonner';

export default function Providers({ children }) {
  return (
    <SessionProvider>
      <Provider store={store}>
        {children}
        <Toaster position="top-right" richColors />
      </Provider>
    </SessionProvider>
  );
}
