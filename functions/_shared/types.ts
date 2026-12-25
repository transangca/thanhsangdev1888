export interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  APP_KV?: KVNamespaceLike;
  OWNER_TOKEN?: string;
}

export interface PagesContext<E = Env> {
  request: Request;
  env: E;
  params: Record<string, string | string[] | undefined>;
  next: (input?: Request | string) => Promise<Response>;
}

export type PagesFunction<E = Env> = (context: PagesContext<E>) => Response | Promise<Response>;
