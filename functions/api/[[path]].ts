import {
  DURATION_OPTIONS_MS,
  GATE_COOKIE_NAME,
  GATE_COOKIE_TTL_MS,
  KV_RATE_PREFIX,
  MAX_FAILED_ATTEMPTS,
  PORTALS_DATA,
  RATE_WINDOW_MS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  VALID_RATINGS,
  cleanupExpiredSessions,
  expectedGateSignature,
  extractSessionToken,
  generateEntrySlug,
  generateShareTokenValue,
  getAllMergedPortals,
  getAuthMode,
  getMergedPortal,
  getWorkspaceKey,
  getWorkspacePortals,
  getWorkspaceSite,
  hashOwnerToken,
  hmacSha256Hex,
  isOwnerTokenValid,
  loadAuthStore,
  loadPortalsStore,
  loadSiteConfig,
  makeCookieHeader,
  makePortalId,
  normalizeAccountCheckConfig,
  normalizeEntrySlug,
  normalizeOfficialDomain,
  normalizePromoImageUrl,
  normalizeRateInput,
  normalizeShareBaseUrl,
  parseCookies,
  randomHex,
  safeEqualText,
  saveAuthStore,
  savePortalsStore,
  saveSiteConfig,
} from '../_shared/core';
import type { PortalOverride, PortalRating, PortalRecord, SessionRecord, ShareTokenRecord, TokenScope } from '../_shared/core';
import type { Env, KVNamespaceLike, PagesFunction } from '../_shared/types';

function json(data: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  for (const cookie of cookies) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = (await request.json()) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function serializeShareToken(record: ShareTokenRecord) {
  const now = Date.now();
  let status: 'active' | 'revoked' | 'expired' = 'active';
  if (record.revokedAt !== null) {
    status = 'revoked';
  } else if (record.expiresAt !== null && record.expiresAt <= now) {
    status = 'expired';
  }
  return {
    id: record.id,
    label: record.label,
    hint: record.hint,
    scope: record.scope,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    revokedAt: record.revokedAt,
    useCount: record.useCount,
    lastUsedAt: record.lastUsedAt,
    status,
  };
}

function getClientKey(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
}

async function checkRateLimit(kv: KVNamespaceLike, clientKey: string) {
  const raw = await kv.get(`${KV_RATE_PREFIX}${clientKey}`);
  if (!raw) return { allowed: true, retryAfterSec: 0 };
  try {
    const rec = JSON.parse(raw) as { count: number; resetAt: number };
    const now = Date.now();
    if (!rec || rec.resetAt <= now) return { allowed: true, retryAfterSec: 0 };
    if (rec.count >= MAX_FAILED_ATTEMPTS) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)) };
    }
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}

async function recordFailure(kv: KVNamespaceLike, clientKey: string): Promise<number> {
  const now = Date.now();
  const key = `${KV_RATE_PREFIX}${clientKey}`;
  const raw = await kv.get(key);
  let count = 1;
  let resetAt = now + RATE_WINDOW_MS;
  if (raw) {
    try {
      const existing = JSON.parse(raw) as { count: number; resetAt: number };
      if (existing && existing.resetAt > now) {
        count = existing.count + 1;
        resetAt = existing.resetAt;
      }
    } catch {
      // Dùng bộ đếm mới
    }
  }
  const ttl = Math.max(60, Math.ceil((resetAt - now) / 1000));
  await kv.put(key, JSON.stringify({ count, resetAt }), { expirationTtl: ttl });
  return Math.max(0, MAX_FAILED_ATTEMPTS - count);
}

async function requireSession(
  request: Request,
  kv: KVNamespaceLike
): Promise<{ session: SessionRecord; store: Awaited<ReturnType<typeof loadAuthStore>> } | null> {
  const token = extractSessionToken(request);
  if (!token) return null;
  const store = await loadAuthStore(kv);
  if (cleanupExpiredSessions(store)) {
    await saveAuthStore(kv, store);
  }
  const session = store.activeSessions[token] ?? null;
  if (!session) return null;
  return { session, store };
}

function getActorDisplayName(session: SessionRecord): string {
  if (session.role === 'owner') return 'Chủ sở hữu';
  return session.tokenLabel || 'Khách được chia sẻ';
}

function resolveWorkspaceKey(
  request: Request,
  session: SessionRecord,
  store: Awaited<ReturnType<typeof loadAuthStore>>
): string | null {
  if (session.role !== 'owner') {
    return getWorkspaceKey(session);
  }
  const requested = request.headers.get('x-workspace-token')?.trim() || '';
  if (!requested || requested === 'owner') {
    return 'owner';
  }
  const exists = store.shareTokens.some((t) => t.id === requested);
  return exists ? `token:${requested}` : null;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const kv = env.APP_KV;
  if (!kv) {
    return json(
      {
        error:
          'Chưa gắn bộ nhớ KV cho Worker. Vào Cloudflare → Workers & Pages → Settings → Bindings → Add → KV namespace → đặt tên biến là APP_KV rồi bấm Deploy.',
      },
      503
    );
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();

  // 1. Trạng thái xác thực
  if (method === 'GET' && path === '/api/auth/status') {
    const store = await loadAuthStore(kv);
    if (cleanupExpiredSessions(store)) {
      await saveAuthStore(kv, store);
    }
    const token = extractSessionToken(request);
    const session = token ? store.activeSessions[token] ?? null : null;
    return json({
      mode: getAuthMode(env, store),
      authenticated: Boolean(session),
      role: session ? session.role : null,
      scope: session ? session.scope : null,
      tokenLabel: session?.tokenLabel ?? null,
    });
  }

  // 2. Thiết lập mã Chủ sở hữu lần đầu
  if (method === 'POST' && path === '/api/auth/setup') {
    const store = await loadAuthStore(kv);
    if (getAuthMode(env, store) !== 'setup') {
      return json(
        { error: 'Hệ thống đã có chủ sở hữu. Vui lòng nhập mã token được cấp để truy cập.' },
        409
      );
    }
    const body = await readBody(request);
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    if (rawToken.length < 6 || rawToken.length > 128) {
      return json({ error: 'Mã chủ sở hữu cần có độ dài từ 6 đến 128 ký tự.' }, 400);
    }
    store.claimedOwnerHash = await hashOwnerToken(rawToken);
    const sessionToken = randomHex(32);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    store.activeSessions[sessionToken] = {
      role: 'owner',
      scope: 'all',
      shareTokenId: null,
      expiresAt,
    };
    await saveAuthStore(kv, store);
    const siteConfig = await loadSiteConfig(kv);
    const gateSig = await expectedGateSignature(store.tokenPepperHex, siteConfig.linkGuard.entrySlug);
    return json(
      { mode: 'claimed', role: 'owner', scope: 'all', sessionToken, expiresAt },
      201,
      [
        makeCookieHeader(request, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000)),
        makeCookieHeader(request, GATE_COOKIE_NAME, gateSig, Math.floor(GATE_COOKIE_TTL_MS / 1000)),
      ]
    );
  }

  // 3. Xác thực token (Owner hoặc Guest share token)
  if (method === 'POST' && path === '/api/auth/verify') {
    const store = await loadAuthStore(kv);
    if (getAuthMode(env, store) === 'setup') {
      return json({ error: 'Hệ thống chưa được chủ sở hữu kích hoạt.' }, 400);
    }
    const clientKey = getClientKey(request);
    const limit = await checkRateLimit(kv, clientKey);
    if (!limit.allowed) {
      return json(
        { error: `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.retryAfterSec} giây.` },
        429
      );
    }
    const body = await readBody(request);
    const candidate = typeof body.token === 'string' ? body.token : '';

    if (await isOwnerTokenValid(env, store, candidate)) {
      await kv.delete(`${KV_RATE_PREFIX}${clientKey}`);
      cleanupExpiredSessions(store);
      const sessionToken = randomHex(32);
      const expiresAt = Date.now() + SESSION_TTL_MS;
      store.activeSessions[sessionToken] = {
        role: 'owner',
        scope: 'all',
        shareTokenId: null,
        expiresAt,
      };
      await saveAuthStore(kv, store);
      const siteConfig = await loadSiteConfig(kv);
      const gateSig = await expectedGateSignature(store.tokenPepperHex, siteConfig.linkGuard.entrySlug);
      return json(
        { role: 'owner', scope: 'all', sessionToken, expiresAt },
        200,
        [
          makeCookieHeader(request, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000)),
          makeCookieHeader(request, GATE_COOKIE_NAME, gateSig, Math.floor(GATE_COOKIE_TTL_MS / 1000)),
        ]
      );
    }

    const trimmed = candidate.trim();
    if (trimmed) {
      const candidateHash = await hmacSha256Hex(store.tokenPepperHex, trimmed);
      const now = Date.now();
      let matched: ShareTokenRecord | null = null;
      for (const rec of store.shareTokens) {
        if (await safeEqualText(candidateHash, rec.tokenHash)) {
          if (rec.revokedAt !== null || (rec.expiresAt !== null && rec.expiresAt <= now)) {
            matched = null;
            break;
          }
          matched = rec;
        }
      }
      if (matched) {
        await kv.delete(`${KV_RATE_PREFIX}${clientKey}`);
        cleanupExpiredSessions(store);
        matched.useCount += 1;
        matched.lastUsedAt = now;
        const sessionToken = randomHex(32);
        const defaultExpiry = now + SESSION_TTL_MS;
        const expiresAt =
          typeof matched.expiresAt === 'number'
            ? Math.min(defaultExpiry, matched.expiresAt)
            : defaultExpiry;
        store.activeSessions[sessionToken] = {
          role: 'guest',
          scope: matched.scope,
          shareTokenId: matched.id,
          tokenLabel: matched.label,
          expiresAt,
        };
        await saveAuthStore(kv, store);
        return json(
          {
            role: 'guest',
            scope: matched.scope,
            sessionToken,
            expiresAt,
            tokenLabel: matched.label,
          },
          200,
          [
            makeCookieHeader(
              request,
              SESSION_COOKIE_NAME,
              sessionToken,
              Math.max(60, Math.floor((expiresAt - now) / 1000))
            ),
          ]
        );
      }
    }

    const remaining = await recordFailure(kv, clientKey);
    return json(
      {
        error:
          remaining > 0
            ? `Mã token không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Còn ${remaining} lần thử.`
            : 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 5 phút.',
      },
      401
    );
  }

  // 4. Đăng xuất / khóa phiên
  if (method === 'POST' && path === '/api/auth/logout') {
    const store = await loadAuthStore(kv);
    const auth = request.headers.get('authorization');
    const bearer = auth && auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    const cookieToken = parseCookies(request)[SESSION_COOKIE_NAME] || null;
    let deleted = false;
    if (bearer && store.activeSessions[bearer]) {
      delete store.activeSessions[bearer];
      deleted = true;
    }
    if (cookieToken && store.activeSessions[cookieToken]) {
      delete store.activeSessions[cookieToken];
      deleted = true;
    }
    if (deleted) await saveAuthStore(kv, store);
    return json({ ok: true }, 200, [makeCookieHeader(request, SESSION_COOKIE_NAME, '', 0)]);
  }

  // Kiểm tra phiên cho các route cần đăng nhập
  const authed = await requireSession(request, kv);
  if (!authed) {
    return json({ error: 'Phiên truy cập đã hết hạn hoặc token đã bị chủ sở hữu thu hồi.' }, 401);
  }
  const { session, store } = authed;

  // 5. Đổi mã Chủ sở hữu
  if (method === 'POST' && path === '/api/owner/rotate') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền đổi mã.' }, 403);
    }
    if (typeof env.OWNER_TOKEN === 'string' && env.OWNER_TOKEN.trim().length > 0) {
      return json({ error: 'Mã chủ sở hữu hiện đang do biến môi trường OWNER_TOKEN quản lý.' }, 403);
    }
    const body = await readBody(request);
    const currentToken = typeof body.currentToken === 'string' ? body.currentToken : '';
    const newToken = typeof body.newToken === 'string' ? body.newToken.trim() : '';
    if (!(await isOwnerTokenValid(env, store, currentToken))) {
      return json({ error: 'Mã chủ sở hữu hiện tại không chính xác.' }, 401);
    }
    if (newToken.length < 6 || newToken.length > 128) {
      return json({ error: 'Mã chủ sở hữu mới cần từ 6 đến 128 ký tự.' }, 400);
    }
    store.claimedOwnerHash = await hashOwnerToken(newToken);
    for (const [k, s] of Object.entries(store.activeSessions)) {
      if (s.role === 'owner') delete store.activeSessions[k];
    }
    const sessionToken = randomHex(32);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    store.activeSessions[sessionToken] = {
      role: 'owner',
      scope: 'all',
      shareTokenId: null,
      expiresAt,
    };
    await saveAuthStore(kv, store);
    return json(
      { ok: true, sessionToken, expiresAt },
      200,
      [makeCookieHeader(request, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000))]
    );
  }

  // 6. Danh sách token chia sẻ
  if (method === 'GET' && path === '/api/owner/tokens') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền quản lý token chia sẻ.' }, 403);
    }
    const list = [...store.shareTokens]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(serializeShareToken);
    return json({ tokens: list });
  }

  // 7. Tạo token chia sẻ mới
  if (method === 'POST' && path === '/api/owner/tokens') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền tạo token chia sẻ.' }, 403);
    }
    const body = await readBody(request);
    const rawLabel = typeof body.label === 'string' ? body.label.trim() : '';
    const label = rawLabel.slice(0, 60) || 'Khách được mời';
    const scope: TokenScope = body.scope === 'transfer' ? 'transfer' : 'all';
    const durationKey =
      typeof body.duration === 'string' && body.duration in DURATION_OPTIONS_MS
        ? body.duration
        : '24h';
    const customTokenRaw = typeof body.customToken === 'string' ? body.customToken.trim() : '';

    let rawTokenValue: string;
    if (customTokenRaw.length > 0) {
      if (customTokenRaw.length < 4 || customTokenRaw.length > 64) {
        return json({ error: 'Mã token tùy chỉnh cần dài từ 4 đến 64 ký tự.' }, 400);
      }
      if (/\s/.test(customTokenRaw)) {
        return json({ error: 'Mã token tùy chỉnh không được chứa khoảng trắng.' }, 400);
      }
      if (await isOwnerTokenValid(env, store, customTokenRaw)) {
        return json({ error: 'Không được đặt token chia sẻ trùng với mã Chủ sở hữu.' }, 400);
      }
      rawTokenValue = customTokenRaw;
    } else {
      rawTokenValue = generateShareTokenValue(scope);
    }

    const tokenHash = await hmacSha256Hex(store.tokenPepperHex, rawTokenValue);
    const now = Date.now();
    for (const existing of store.shareTokens) {
      const stillActive =
        existing.revokedAt === null && (existing.expiresAt === null || existing.expiresAt > now);
      if (stillActive && (await safeEqualText(existing.tokenHash, tokenHash))) {
        return json({ error: 'Mã token này đang tồn tại và còn hiệu lực. Vui lòng chọn mã khác.' }, 409);
      }
    }

    const durationMs = DURATION_OPTIONS_MS[durationKey];
    const record: ShareTokenRecord = {
      id: randomHex(8),
      label,
      hint: rawTokenValue.slice(-4),
      scope,
      tokenHash,
      createdAt: now,
      expiresAt: durationMs === null ? null : now + durationMs,
      revokedAt: null,
      useCount: 0,
      lastUsedAt: null,
    };
    store.shareTokens.push(record);
    await saveAuthStore(kv, store);
    return json({ tokenValue: rawTokenValue, token: serializeShareToken(record) }, 201);
  }

  // 7b. Tạo hàng loạt token chia sẻ theo danh sách tên tài khoản (tối đa 50 tài khoản/lần)
  if (method === 'POST' && path === '/api/owner/tokens/batch') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền tạo token chia sẻ.' }, 403);
    }
    const body = await readBody(request);
    const rawInput = Array.isArray(body.labels)
      ? body.labels.filter((item: unknown): item is string => typeof item === 'string')
      : typeof body.labels === 'string'
        ? body.labels.split(/[\r\n,;]+/)
        : [];

    const seen = new Set<string>();
    const labels: string[] = [];
    let skippedCount = 0;

    for (const part of rawInput) {
      const cleaned = part.trim().slice(0, 60);
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) {
        skippedCount += 1;
        continue;
      }
      seen.add(key);
      labels.push(cleaned);
    }

    if (labels.length === 0) {
      return json({ error: 'Vui lòng nhập ít nhất 1 tên tài khoản hợp lệ.' }, 400);
    }
    if (labels.length > 50) {
      return json({ error: 'Mỗi lần chỉ tạo tối đa 50 tài khoản. Vui lòng chia nhỏ danh sách.' }, 400);
    }

    const scope: TokenScope = body.scope === 'transfer' ? 'transfer' : 'all';
    const durationKey =
      typeof body.duration === 'string' && body.duration in DURATION_OPTIONS_MS
        ? body.duration
        : '24h';
    const durationMs = DURATION_OPTIONS_MS[durationKey];
    const now = Date.now();

    const activeHashes = new Set<string>();
    for (const existing of store.shareTokens) {
      if (existing.revokedAt === null && (existing.expiresAt === null || existing.expiresAt > now)) {
        activeHashes.add(existing.tokenHash);
      }
    }
    const existingIds = new Set(store.shareTokens.map((t) => t.id));

    const created: { tokenValue: string; token: ReturnType<typeof serializeShareToken> }[] = [];
    for (const label of labels) {
      let rawTokenValue = '';
      let tokenHash = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateShareTokenValue(scope);
        const hash = await hmacSha256Hex(store.tokenPepperHex, candidate);
        if (!activeHashes.has(hash)) {
          rawTokenValue = candidate;
          tokenHash = hash;
          activeHashes.add(hash);
          break;
        }
      }
      if (!rawTokenValue) continue;

      let id = randomHex(8);
      while (existingIds.has(id)) {
        id = randomHex(8);
      }
      existingIds.add(id);

      const record: ShareTokenRecord = {
        id,
        label,
        hint: rawTokenValue.slice(-4),
        scope,
        tokenHash,
        createdAt: now,
        expiresAt: durationMs === null ? null : now + durationMs,
        revokedAt: null,
        useCount: 0,
        lastUsedAt: null,
      };
      store.shareTokens.push(record);
      created.push({
        tokenValue: rawTokenValue,
        token: serializeShareToken(record),
      });
    }

    await saveAuthStore(kv, store);
    return json({ created, skippedCount }, 201);
  }

  // 8. Thu hồi token chia sẻ
  if (method === 'DELETE' && path.startsWith('/api/owner/tokens/')) {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền thu hồi token.' }, 403);
    }
    const id = decodeURIComponent(path.slice('/api/owner/tokens/'.length));
    const record = store.shareTokens.find((t) => t.id === id);
    if (!record) {
      return json({ error: 'Không tìm thấy token cần thu hồi.' }, 404);
    }
    if (record.revokedAt === null) {
      record.revokedAt = Date.now();
    }
    for (const [sessionKey, s] of Object.entries(store.activeSessions)) {
      if (s.shareTokenId === id) delete store.activeSessions[sessionKey];
    }
    await saveAuthStore(kv, store);
    return json({ token: serializeShareToken(record) });
  }

  // 9. Danh sách cổng (riêng theo từng workspace)
  if (method === 'GET' && path === '/api/portals') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    return json({ portals: getAllMergedPortals(ws) });
  }

  // 9b. Thêm cổng mới (chỉ lưu trong workspace của token/owner hiện tại)
  if (method === 'POST' && path === '/api/portals') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const body = await readBody(request);
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    if (!rawName || rawName.length > 40) {
      return json({ error: 'Vui lòng nhập tên/mã cổng hợp lệ (1–40 ký tự).' }, 400);
    }
    const id = makePortalId(rawName);
    if (!id) {
      return json({ error: 'Mã cổng chỉ nên chứa chữ cái hoặc chữ số.' }, 400);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    if (PORTALS_DATA.some((p) => p.id === id) || ws.customPortals.some((p) => p.id === id)) {
      return json({ error: `Cổng "${rawName.toUpperCase()}" đã tồn tại trong danh sách.` }, 409);
    }
    const ratingRaw = typeof body.rating === 'string' ? body.rating : 'Trung bình';
    if (!VALID_RATINGS.has(ratingRaw as PortalRating)) {
      return json({ error: 'Mức xếp loại không hợp lệ.' }, 400);
    }
    const normalizedRate = normalizeRateInput(typeof body.rate === 'string' ? body.rate : '70');
    if (!normalizedRate) {
      return json({ error: 'Tỷ lệ phần trăm cần nằm trong khoảng 0 đến 100%.' }, 400);
    }
    const cleanedScore = String(typeof body.score === 'string' ? body.score : '7').trim().replace(',', '.');
    const numScore = Number(cleanedScore);
    if (!cleanedScore || !Number.isFinite(numScore) || numScore < 0 || numScore > 10) {
      return json({ error: 'Điểm tham khảo cần nằm trong khoảng 0 đến 10.' }, 400);
    }
    const created: PortalRecord = {
      id,
      name: rawName.toLowerCase(),
      years: typeof body.years === 'string' && body.years.trim() ? body.years.trim().slice(0, 30) : 'Mới ra mắt',
      country: typeof body.country === 'string' && body.country.trim() ? body.country.trim().slice(0, 60) : 'Quốc tế',
      rating: ratingRaw as PortalRating,
      score: String(Math.round(numScore * 10) / 10),
      rate: normalizedRate,
      note:
        typeof body.note === 'string' && body.note.trim()
          ? body.note.trim().slice(0, 240)
          : ratingRaw === 'Tốt' || ratingRaw === 'Cao'
            ? 'Độ nhả cao, độ bảo mật cao, thông tin nạp rút ổn định'
            : ratingRaw === 'Kém'
              ? 'Tỷ lệ trả thấp — khuyến nghị nên tránh'
              : 'Mới cập nhật, nên theo dõi thêm',
      isCustom: true,
    };
    ws.customPortals.push(created);
    ws.overrides[id] = {
      updatedAt: Date.now(),
      updatedBy: getActorDisplayName(session),
    };
    await savePortalsStore(kv, pStore);
    return json({ portal: getMergedPortal(created, ws.overrides), portals: getAllMergedPortals(ws) }, 201);
  }

  // 9c. Xóa cổng tự thêm trong workspace hiện tại
  if (method === 'DELETE' && path.startsWith('/api/portals/')) {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const id = decodeURIComponent(path.slice('/api/portals/'.length)).toLowerCase();
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    const idx = ws.customPortals.findIndex((p) => p.id === id);
    if (idx === -1) {
      return json({ error: 'Chỉ có thể xóa các cổng được thêm mới.' }, 404);
    }
    ws.customPortals.splice(idx, 1);
    delete ws.overrides[id];
    await savePortalsStore(kv, pStore);
    return json({ portals: getAllMergedPortals(ws) });
  }

  // 10. Khôi phục toàn bộ chỉnh sửa cổng trong workspace hiện tại
  if (method === 'POST' && path === '/api/portals/reset-all') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    ws.overrides = {};
    await savePortalsStore(kv, pStore);
    return json({ portals: getAllMergedPortals(ws) });
  }

  // 11. Khôi phục một cổng trong workspace hiện tại
  if (method === 'POST' && path.startsWith('/api/portals/') && path.endsWith('/reset')) {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const id = decodeURIComponent(
      path.slice('/api/portals/'.length, path.length - '/reset'.length)
    );
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    const base =
      PORTALS_DATA.find((p) => p.id === id) ?? ws.customPortals.find((p) => p.id === id);
    if (!base) {
      return json({ error: 'Không tìm thấy mã cổng cần khôi phục.' }, 404);
    }
    delete ws.overrides[id];
    await savePortalsStore(kv, pStore);
    return json({
      portal: getMergedPortal(base, ws.overrides),
      portals: getAllMergedPortals(ws),
    });
  }

  // 12. Chỉnh sửa trạng thái một cổng trong workspace hiện tại
  if (method === 'PATCH' && path.startsWith('/api/portals/')) {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const id = decodeURIComponent(path.slice('/api/portals/'.length));
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    const pStore = await loadPortalsStore(kv);
    const ws = getWorkspacePortals(pStore, wsKey);
    const base =
      PORTALS_DATA.find((p) => p.id === id) ?? ws.customPortals.find((p) => p.id === id);
    if (!base) {
      return json({ error: 'Không tìm thấy mã cổng cần chỉnh sửa.' }, 404);
    }
    const body = await readBody(request);
    const nextOverride: PortalOverride = {
      ...(ws.overrides[id] || {}),
      updatedAt: Date.now(),
      updatedBy: getActorDisplayName(session),
    };

    if ('flagged' in body) {
      if (typeof body.flagged !== 'boolean') {
        return json({ error: 'Trạng thái Không OK không hợp lệ.' }, 400);
      }
      nextOverride.flagged = body.flagged;
      if (!body.flagged && !('flagReason' in body)) nextOverride.flagReason = '';
    }
    if ('flagReason' in body) {
      if (typeof body.flagReason !== 'string') {
        return json({ error: 'Lý do Không OK không hợp lệ.' }, 400);
      }
      nextOverride.flagReason = body.flagReason.trim().slice(0, 200);
    }
    if ('rating' in body) {
      if (typeof body.rating !== 'string' || !VALID_RATINGS.has(body.rating as PortalRating)) {
        return json({ error: 'Mức xếp loại không hợp lệ.' }, 400);
      }
      nextOverride.rating = body.rating as PortalRating;
    }
    if ('rate' in body) {
      if (typeof body.rate !== 'string') {
        return json({ error: 'Tỷ lệ phần trăm không hợp lệ.' }, 400);
      }
      const normalized = normalizeRateInput(body.rate);
      if (!normalized) {
        return json({ error: 'Tỷ lệ phần trăm cần nằm trong khoảng 0 đến 100%.' }, 400);
      }
      nextOverride.rate = normalized;
    }
    if ('score' in body) {
      if (typeof body.score !== 'string') {
        return json({ error: 'Điểm tham khảo không hợp lệ.' }, 400);
      }
      const cleanedScore = body.score.trim().replace(',', '.');
      const numScore = Number(cleanedScore);
      if (!cleanedScore || !Number.isFinite(numScore) || numScore < 0 || numScore > 10) {
        return json({ error: 'Điểm tham khảo cần nằm trong khoảng 0 đến 10.' }, 400);
      }
      nextOverride.score = String(Math.round(numScore * 10) / 10);
    }
    if ('note' in body) {
      if (typeof body.note !== 'string') {
        return json({ error: 'Ghi chú không hợp lệ.' }, 400);
      }
      nextOverride.note = body.note.trim().slice(0, 240) || 'Chưa có ghi chú';
    }

    ws.overrides[id] = nextOverride;
    await savePortalsStore(kv, pStore);
    return json({
      portal: getMergedPortal(base, ws.overrides),
      portals: getAllMergedPortals(ws),
    });
  }

  // 13–15. Domain uy tín — cổng tổng riêng theo từng workspace
  if (path === '/api/config/official-domain') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    if (method === 'GET') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      return json({ officialDomain: ws.officialDomain });
    }
    if (method === 'PUT') {
      const body = await readBody(request);
      const normalized = normalizeOfficialDomain(typeof body.domain === 'string' ? body.domain : '');
      if (!normalized) {
        return json(
          { error: 'Domain không hợp lệ. Vui lòng nhập đúng tên miền (ví dụ: v79.com hoặc https://v79.com).' },
          400
        );
      }
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.officialDomain = {
        domain: normalized.domain,
        url: normalized.url,
        label:
          typeof body.label === 'string' && body.label.trim()
            ? body.label.trim().slice(0, 80)
            : 'Cổng tổng duy nhất',
        note: typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '',
        updatedAt: Date.now(),
      };
      await saveSiteConfig(kv, siteConfig);
      return json({ officialDomain: ws.officialDomain });
    }
    if (method === 'DELETE') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.officialDomain = null;
      await saveSiteConfig(kv, siteConfig);
      return json({ officialDomain: null });
    }
  }

  // 15b. Banner quảng cáo riêng theo từng workspace
  if (path === '/api/config/promo-banner') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    if (method === 'GET') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      return json({ promoBanner: ws.promoBanner });
    }
    if (method === 'PUT') {
      const body = await readBody(request);
      const safeImage = normalizePromoImageUrl(typeof body.imageUrl === 'string' ? body.imageUrl : '');
      if (!safeImage) {
        return json(
          { error: 'Ảnh banner không hợp lệ hoặc quá lớn. Vui lòng chọn ảnh PNG/JPG/WebP/GIF (dưới ~700KB sau nén) hoặc dán link ảnh https://.' },
          400
        );
      }
      const normalizedTarget = normalizeOfficialDomain(typeof body.targetUrl === 'string' ? body.targetUrl : '');
      if (!normalizedTarget) {
        return json(
          { error: 'Link domain đích không hợp lệ. Ví dụ: v79.com hoặc https://v79.com.' },
          400
        );
      }
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.promoBanner = {
        enabled: body.enabled !== false,
        imageUrl: safeImage,
        targetUrl: normalizedTarget.url,
        domain: normalizedTarget.domain,
        title: typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '',
        updatedAt: Date.now(),
      };
      await saveSiteConfig(kv, siteConfig);
      return json({ promoBanner: ws.promoBanner });
    }
    if (method === 'DELETE') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.promoBanner = null;
      await saveSiteConfig(kv, siteConfig);
      return json({ promoBanner: null });
    }
  }

  // 15c. Cấu hình Check tài khoản riêng theo từng workspace
  if (path === '/api/config/account-check') {
    if (session.scope === 'transfer' && session.role !== 'owner') {
      return json({ error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.' }, 403);
    }
    const wsKey = resolveWorkspaceKey(request, session, store);
    if (!wsKey) return json({ error: 'Không tìm thấy token cần cấu hình riêng.' }, 404);
    if (method === 'GET') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      return json({ accountCheck: ws.accountCheck ?? null });
    }
    if (method === 'PUT') {
      const body = await readBody(request);
      const normalized = normalizeAccountCheckConfig(body);
      if (!normalized) {
        return json({ error: 'Cấu hình Check tài khoản không hợp lệ. Vui lòng kiểm tra lại dữ liệu nhập.' }, 400);
      }
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.accountCheck = normalized;
      await saveSiteConfig(kv, siteConfig);
      return json({ accountCheck: ws.accountCheck });
    }
    if (method === 'DELETE') {
      const siteConfig = await loadSiteConfig(kv);
      const ws = getWorkspaceSite(siteConfig, wsKey);
      ws.accountCheck = null;
      await saveSiteConfig(kv, siteConfig);
      return json({ accountCheck: null });
    }
  }

  // 16–18. Link Guard (bảo vệ đường dẫn gốc & domain phụ)
  if (method === 'GET' && path === '/api/owner/link-guard') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền xem cấu hình đường dẫn.' }, 403);
    }
    const siteConfig = await loadSiteConfig(kv);
    await saveSiteConfig(kv, siteConfig);
    return json({ linkGuard: siteConfig.linkGuard });
  }

  if (method === 'PUT' && path === '/api/owner/link-guard') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền sửa cấu hình đường dẫn.' }, 403);
    }
    const body = await readBody(request);
    const siteConfig = await loadSiteConfig(kv);
    const slug = normalizeEntrySlug(
      typeof body.entrySlug === 'string' ? body.entrySlug : siteConfig.linkGuard.entrySlug
    );
    if (!slug) {
      return json(
        {
          error:
            'Mã đường dẫn bí mật cần dài 6–48 ký tự, chỉ gồm chữ thường a-z, số 0-9, gạch nối (-) hoặc gạch dưới (_).',
        },
        400
      );
    }
    const shareBase = normalizeShareBaseUrl(
      typeof body.shareBaseUrl === 'string' ? body.shareBaseUrl : ''
    );
    if (shareBase === null) {
      return json({ error: 'Domain thay thế không hợp lệ. Ví dụ đúng: https://tenmien-rieng.com' }, 400);
    }
    siteConfig.linkGuard = {
      enabled: Boolean(body.enabled),
      entrySlug: slug,
      shareBaseUrl: shareBase,
      updatedAt: Date.now(),
    };
    await saveSiteConfig(kv, siteConfig);
    const gateSig = await expectedGateSignature(store.tokenPepperHex, siteConfig.linkGuard.entrySlug);
    return json(
      { linkGuard: siteConfig.linkGuard },
      200,
      [makeCookieHeader(request, GATE_COOKIE_NAME, gateSig, Math.floor(GATE_COOKIE_TTL_MS / 1000))]
    );
  }

  if (method === 'POST' && path === '/api/owner/link-guard/rotate') {
    if (session.role !== 'owner') {
      return json({ error: 'Chỉ chủ sở hữu mới có quyền đổi mã cửa bí mật.' }, 403);
    }
    const siteConfig = await loadSiteConfig(kv);
    siteConfig.linkGuard = {
      ...siteConfig.linkGuard,
      entrySlug: generateEntrySlug(),
      updatedAt: Date.now(),
    };
    await saveSiteConfig(kv, siteConfig);
    const gateSig = await expectedGateSignature(store.tokenPepperHex, siteConfig.linkGuard.entrySlug);
    return json(
      { linkGuard: siteConfig.linkGuard },
      200,
      [makeCookieHeader(request, GATE_COOKIE_NAME, gateSig, Math.floor(GATE_COOKIE_TTL_MS / 1000))]
    );
  }

  return json({ error: 'Không tìm thấy endpoint API.' }, 404);
};
