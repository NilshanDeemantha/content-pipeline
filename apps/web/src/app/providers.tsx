'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SnackbarProvider } from 'notistack';
import { setOnUnauthenticated } from '@/lib/api';
import { markSignedOut } from '@/lib/signedOut';
import { ME_KEY } from '@/lib/useRequireUser';
import { theme } from '@/theme';

/**
 * Any 401 (session expired, password changed in another tab, or the Lead deactivated the
 * account) drops the cache and goes to /login. If someone was signed in, the login page says why.
 */
function UnauthenticatedRedirect() {
  const router = useRouter();
  const client = useQueryClient();
  useEffect(() => {
    setOnUnauthenticated(() => {
      if (client.getQueryData(ME_KEY)) markSignedOut();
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
          <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
            {children}
          </SnackbarProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
