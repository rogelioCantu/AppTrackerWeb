import Fastify from 'fastify';
import type { HealthResponse } from '@apptracker/shared';

// Build the app without listening, so tests can use app.inject()
// and the Lambda handler (Phase 7) can reuse the same instance.
export function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  // All routes live under /api so CloudFront can route /api/* here (ADR-0002).
  app.register(
    async (api) => {
      api.get('/health', async (): Promise<HealthResponse> => ({
        status: 'ok',
        time: new Date().toISOString(),
      }));
    },
    { prefix: '/api' },
  );

  return app;
}
