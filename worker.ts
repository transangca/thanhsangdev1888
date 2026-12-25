import { onRequest as apiHandler } from './functions/api/[[path]]';
import { onRequest as gateMiddleware } from './functions/_middleware';
import type { Env, PagesContext } from './functions/_shared/types';

interface FetcherLike {
  fetch(input: Request | string | URL, init?: RequestInit): Promise<Response>;
}

interface WorkerEnv extends Env {
  ASSETS: FetcherLike;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const next = (input?: Request | string): Promise<Response> => {
      if (!input) return env.ASSETS.fetch(request);
      if (typeof input === 'string') return env.ASSETS.fetch(new URL(input, url.origin));
      return env.ASSETS.fetch(input);
    };

    const context: PagesContext<WorkerEnv> = {
      request,
      env,
      params: {},
      next,
    };

    if (url.pathname.startsWith('/api/')) {
      return apiHandler(context);
    }

    return gateMiddleware(context);
  },
};
