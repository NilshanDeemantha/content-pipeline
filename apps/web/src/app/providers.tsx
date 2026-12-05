'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SnackbarProvider } from 'notistack';
import { setOnUnauthenticated } from '@/lib/api';
import { theme } from '@/theme';

/** Any 401 (expired session, password changed in another tab) drops the cache and goes to /login. */
function UnauthenticatedRedirect() {
  const router = useRouter();
  const client = useQueryClient();
  useEffect(() => {
    setOnUnauthenticated(() => {
      client.clear();
      router.replace('/login');
    });
    return () => setOnUnauthenticated(null);
  }, [client, router]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={client}>
          <UnauthenticatedRedirect />
          <SnackbarProvider
            maxSnack={3}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            style={{ marginTop: 56 }}
          >
            {children}
          </SnackbarProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
