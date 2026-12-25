import {
  GATE_COOKIE_NAME,
  GATE_COOKIE_TTL_MS,
  NEUTRAL_404_HTML,
  hasValidGateCookie,
  expectedGateSignature,
  extractSessionToken,
  loadAuthStore,
  loadSiteConfig,
  makeCookieHeader,
  safeEqualText,
  cleanupExpiredSessions,
  saveAuthStore,
} from './_shared/core';
import type { PagesFunction } from './_shared/types';

const STATIC_EXT_RE =
  /\.(js|mjs|ts|tsx|jsx|css|map|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|json|webmanifest|txt)$/i;

export const onRequest: PagesFunction = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const p = url.pathname || '/';

  // Không chặn các API, tài nguyên tĩnh hoặc khi chưa gắn KV
  if (p.startsWith('/api/') || p.startsWith('/assets/') || STATIC_EXT_RE.test(p)) {
    return context.next();
  }
  if (!env.APP_KV) {
    return context.next();
  }

  // Cổng vào bí mật: /g/:slug
  if (p.startsWith('/g/')) {
    const slug = p.slice(3).split('/')[0].trim().toLowerCase();
    const [siteConfig, authStore] = await Promise.all([
      loadSiteConfig(env.APP_KV),
      loadAuthStore(env.APP_KV),
    ]);
    if (
      !siteConfig.linkGuard.entrySlug ||
      !slug ||
      !(await safeEqualText(slug, siteConfig.linkGuard.entrySlug))
    ) {
      return new Response(NEUTRAL_404_HTML, {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    const sig = await expectedGateSignature(authStore.tokenPepperHex, siteConfig.linkGuard.entrySlug);
    const cookie = makeCookieHeader(
      request,
      GATE_COOKIE_NAME,
      sig,
      Math.floor(GATE_COOKIE_TTL_MS / 1000)
    );
    const response = await context.next(
      new Request(new URL('/', url.origin), { method: 'GET', headers: request.headers })
    );
    const headers = new Headers(response.headers);
    headers.append('Set-Cookie', cookie);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  // Chỉ kiểm tra khóa trực tiếp đối với yêu cầu trang HTML
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return context.next();
  }
  const accept = request.headers.get('accept') || '';
  if (!accept.includes('text/html')) {
    return context.next();
  }

  const siteConfig = await loadSiteConfig(env.APP_KV);
  if (!siteConfig.linkGuard.enabled) {
    return context.next();
  }

  const authStore = await loadAuthStore(env.APP_KV);
  if (cleanupExpiredSessions(authStore)) {
    await saveAuthStore(env.APP_KV, authStore);
  }
  const sessionToken = extractSessionToken(request);
  if (sessionToken && authStore.activeSessions[sessionToken]) {
    return context.next();
  }
  if (await hasValidGateCookie(request, authStore.tokenPepperHex, siteConfig.linkGuard.entrySlug)) {
    return context.next();
  }

  return new Response(NEUTRAL_404_HTML, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
