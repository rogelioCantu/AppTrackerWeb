import { healthResponseSchema } from '@apptracker/shared';
import { useEffect, useState } from 'react';

type ApiState = 'checking' | 'up' | 'down';

// Placeholder page: proves web → API → shared schema wiring. Replaced in Phase 6.
export function App() {
  const [api, setApi] = useState<ApiState>('checking');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((body) => setApi(healthResponseSchema.safeParse(body).success ? 'up' : 'down'))
      .catch(() => setApi('down'));
  }, []);

  return (
    <main>
      <h1>AppTracker</h1>
      <p>API: {api}</p>
    </main>
  );
}
