'use client';

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider as Provider } from '@tanstack/react-query';

export default function QueryClientProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
        staleTime: 5000,
      },
    },
  }));

  return <Provider client={queryClient}>{children}</Provider>;
}
