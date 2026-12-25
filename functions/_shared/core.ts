import type { Env, KVNamespaceLike } from './types';

export type UserRole = 'owner' | 'guest';
export type TokenScope = 'all' | 'transfer';
export type PortalRating = 'Tốt' | 'Cao' | 'Trung bình' | 'Kém';

export interface PortalRecord {
  id: string;
  name: string;
  years: string;
  country: string;
  rating: PortalRating;
  score: string;
  note: string;
  rate: string;
  flagged?: boolean;
  flagReason?: string;
  updatedAt?: number;
  updatedBy?: string;
  isCustom?: boolean;
}

export interface PortalOverride {
  rating?: PortalRating;
  score?: string;
  note?: string;
  rate?: string;
  flagged?: boolean;
  flagReason?: string;
  updatedAt: number;
  updatedBy: string;
}

export interface OfficialDomainConfig {
  domain: string;
  url: string;
  label: string;
  note: string;
  updatedAt: number;
}

export interface LinkGuardConfig {
  enabled: boolean;
  entrySlug: string;
  shareBaseUrl: string;
  updatedAt: number;
}

export interface PromoBannerConfig {
  enabled: boolean;
  imageUrl: string;
  targetUrl: string;
  domain: string;
  title: string;
  updatedAt: number;
}

export interface ShareTokenRecord {
  id: string;
  label: string;
  hint: string;
  scope: TokenScope;
  tokenHash: string;
  createdAt: number;
  expiresAt: number | null;
  revokedAt: number | null;
  useCount: number;
  lastUsedAt: number | null;
}

export interface SessionRecord {
  role: UserRole;
  scope: TokenScope;
  shareTokenId: string | null;
  tokenLabel?: string;
  expiresAt: number;
}

export interface AuthStore {
  version: 1;
  tokenPepperHex: string;
  claimedOwnerHash: { salt: string; hash: string; algo?: 'pbkdf2' } | null;
  shareTokens: ShareTokenRecord[];
  activeSessions: Record<string, SessionRecord>;
}

export interface SiteConfigStore {
  version: 1;
  officialDomain: OfficialDomainConfig | null;
  linkGuard: LinkGuardConfig;
  promoBanner: PromoBannerConfig | null;
}

export const SESSION_COOKIE_NAME = 'tcg_session';
export const GATE_COOKIE_NAME = 'tcg_gate';
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
export const GATE_COOKIE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_FAILED_ATTEMPTS = 5;
export const RATE_WINDOW_MS = 5 * 60 * 1000;

export const KV_AUTH_KEY = 'tcg:auth_store';
export const KV_PORTALS_KEY = 'tcg:portals_overrides';
export const KV_SITE_KEY = 'tcg:site_config';
export const KV_RATE_PREFIX = 'tcg:rate:';

export const VALID_RATINGS = new Set<PortalRating>(['Tốt', 'Cao', 'Trung bình', 'Kém']);

export const DURATION_OPTIONS_MS: Record<string, number | null> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  never: null,
};

export const PORTALS_DATA: PortalRecord[] = [
  { id: 'rr88', name: 'rr88', years: '3 năm', country: 'Sri Lanka', rating: 'Trung bình', score: '7', note: 'Tỷ lệ trả trung bình thấp, nên theo dõi thêm', rate: '70%' },
  { id: 'xx88', name: 'xx88', years: '3 năm', country: 'Sri Lanka', rating: 'Trung bình', score: '7.5', note: 'Tỷ lệ trả thấp, khuyến nghị nên tránh', rate: '7.5%' },
  { id: 'gg88', name: 'gg88', years: '2 năm', country: 'Sri Lanka', rating: 'Trung bình', score: '7', note: 'Tỷ lệ trả trung bình thấp, nên theo dõi thêm', rate: '70%' },
  { id: 'llwin', name: 'llwin', years: '1 năm', country: 'Sri Lanka', rating: 'Cao', score: '7.5', note: 'Độ nhả cao, độ bảo mật cao, thông tin nạp rút ổn định', rate: '78%' },
  { id: 'f168', name: 'f168', years: '3 năm', country: 'Campuchia', rating: 'Kém', score: '7', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '65%' },
  { id: 'c168', name: 'c168', years: '3 năm', country: 'Campuchia', rating: 'Kém', score: '7.2', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '60%' },
  { id: 'cm88', name: 'cm88', years: '2 năm', country: 'Campuchia', rating: 'Kém', score: '7', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '65%' },
  { id: 'fly88', name: 'fly88', years: '2 năm', country: 'Campuchia', rating: 'Kém', score: '7.3', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '75%' },
  { id: 'hi88', name: 'hi88', years: '5 năm', country: 'Campuchia', rating: 'Kém', score: '6', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '60%' },
  { id: 'new88', name: 'new88', years: '5 năm', country: 'Campuchia', rating: 'Kém', score: '5', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '62%' },
  { id: 'sunwin', name: 'sunwin', years: '8 năm', country: 'Campuchia, Việt Nam', rating: 'Kém', score: '7', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '65%' },
  { id: 'u888', name: 'u888', years: '4 năm', country: 'Campuchia', rating: 'Kém', score: '5', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '60%' },
  { id: 'jun88', name: 'jun88', years: '4 năm', country: 'Campuchia', rating: 'Kém', score: '5', note: 'Tỷ lệ trả thấp, lộ thông tin — khuyến nghị nên tránh', rate: '62%' },
  { id: 'shbet', name: 'shbet', years: '7 năm', country: 'Campuchia, Philippines', rating: 'Kém', score: '5', note: 'Đang bị rà soát, rủi ro cao — khuyến nghị nên tránh', rate: '55%' },
  { id: 'kubet', name: 'kubet', years: '10 năm', country: 'Campuchia, Philippines', rating: 'Kém', score: '5', note: 'Đang bị rà soát, rủi ro cao — khuyến nghị nên tránh', rate: '55%' },
  { id: 'lu88', name: 'lu88', years: '2 năm', country: 'Campuchia, Việt Nam', rating: 'Kém', score: '6', note: 'Nguy cơ lộ thông tin — khuyến nghị nên tránh', rate: '65%' },
  { id: 'e39', name: 'e39', years: '2 tháng', country: 'Singapore', rating: 'Tốt', score: '8', note: 'Độ nhả cao, độ bảo mật cao, thông tin nạp rút ổn định', rate: '75%' },
  { id: 'v79', name: 'v79', years: '1 tháng', country: 'Hoa Kỳ', rating: 'Tốt', score: '8', note: 'Độ nhả cao, độ bảo mật cao, thông tin nạp rút ổn định', rate: '88%' },
  { id: 'b33', name: 'b33', years: '2 tháng', country: 'Campuchia', rating: 'Trung bình', score: '8', note: 'Nguy cơ lộ thông tin — nên thận trọng theo dõi', rate: '70%' },
  { id: 'hay88', name: 'hay88', years: '1.5 năm', country: 'Việt Nam', rating: 'Kém', score: '6', note: 'Đang bị rà soát, rủi ro cao — khuyến nghị nên tránh', rate: '50%' },
];

export const NEUTRAL_404_HTML = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>404 — Không tìm thấy trang</title>
    <style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f1115;color:#cbd5e1;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
      h1{margin:0 0 8px;font-size:28px;color:#f8fafc;font-weight:700}
      p{margin:0;font-size:14px;color:#94a3b8}
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>Không tìm thấy trang bạn yêu cầu.</p>
    </main>
  </body>
</html>`;

const encoder = new TextEncoder();

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function generateEntrySlug(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generateShareTokenValue(scope: TokenScope): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  const prefix = scope === 'transfer' ? 'V79' : 'TCG';
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function normalizeEntrySlug(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{5,47}$/.test(cleaned)) return null;
  return cleaned;
}

export function normalizeShareBaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 200 || /[\s<>'"`]/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
    if (!/^[a-z0-9.-]+$/i.test(host)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function normalizeOfficialDomain(raw: string): { domain: string; url: string } | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200 || /[\s<>'"`]/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
    if (!/^[a-z0-9.-]+$/i.test(host)) return null;
    return { domain: host, url: parsed.toString() };
  } catch {
    return null;
  }
}

export function normalizePromoImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 950_000 ? trimmed : null;
  }
  if (trimmed.length > 500 || /[\s<>'"`]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeRateInput(raw: string): string | null {
  const cleaned = raw.trim().replace('%', '').replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  const rounded = Math.round(num * 10) / 10;
  return `${rounded}%`;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

export async function safeEqualText(a: string, b: string): Promise<boolean> {
  const ha = fromHex(await sha256Hex(a));
  const hb = fromHex(await sha256Hex(b));
  let diff = ha.length ^ hb.length;
  for (let i = 0; i < ha.length; i += 1) {
    diff |= ha[i] ^ hb[i];
  }
  return diff === 0;
}

export async function hashOwnerToken(
  rawToken: string,
  saltHex?: string
): Promise<{ salt: string; hash: string; algo: 'pbkdf2' }> {
  const salt = saltHex ?? randomHex(16);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(rawToken),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: fromHex(salt) as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return { salt, hash: toHex(new Uint8Array(derived)), algo: 'pbkdf2' };
}

export async function hmacSha256Hex(pepperHex: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    fromHex(pepperHex) as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return toHex(new Uint8Array(sig));
}

export function getEnvOwnerToken(env: Env): string {
  return typeof env.OWNER_TOKEN === 'string' ? env.OWNER_TOKEN.trim() : '';
}

export function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get('cookie');
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function isHttpsRequest(request: Request): boolean {
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return request.headers.get('x-forwarded-proto') === 'https';
  }
}

export function makeCookieHeader(
  request: Request,
  name: string,
  value: string,
  maxAgeSec: number
): string {
  const https = isHttpsRequest(request);
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
    'SameSite=Lax',
  ];
  if (https) attrs.push('Secure');
  return attrs.join('; ');
}

export function extractSessionToken(request: Request): string | null {
  const auth = request.headers.get('authorization');
  if (auth && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  const fromCookie = parseCookies(request)[SESSION_COOKIE_NAME];
  return fromCookie && fromCookie.length > 0 ? fromCookie : null;
}

export async function loadAuthStore(kv: KVNamespaceLike): Promise<AuthStore> {
  const raw = await kv.get(KV_AUTH_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<AuthStore>;
      if (parsed && typeof parsed.tokenPepperHex === 'string' && parsed.tokenPepperHex.length === 64) {
        return {
          version: 1,
          tokenPepperHex: parsed.tokenPepperHex,
          claimedOwnerHash: parsed.claimedOwnerHash ?? null,
          shareTokens: Array.isArray(parsed.shareTokens) ? parsed.shareTokens : [],
          activeSessions:
            parsed.activeSessions && typeof parsed.activeSessions === 'object'
              ? parsed.activeSessions
              : {},
        };
      }
    } catch {
      // Khởi tạo lại nếu dữ liệu lỗi định dạng
    }
  }
  const fresh: AuthStore = {
    version: 1,
    tokenPepperHex: randomHex(32),
    claimedOwnerHash: null,
    shareTokens: [],
    activeSessions: {},
  };
  await saveAuthStore(kv, fresh);
  return fresh;
}

export async function saveAuthStore(kv: KVNamespaceLike, store: AuthStore): Promise<void> {
  await kv.put(KV_AUTH_KEY, JSON.stringify(store));
}

export async function loadSiteConfig(kv: KVNamespaceLike): Promise<SiteConfigStore> {
  const raw = await kv.get(KV_SITE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<SiteConfigStore>;
      const slug =
        parsed.linkGuard && typeof parsed.linkGuard.entrySlug === 'string'
          ? normalizeEntrySlug(parsed.linkGuard.entrySlug)
          : null;
      const shareBase =
        parsed.linkGuard && typeof parsed.linkGuard.shareBaseUrl === 'string'
          ? normalizeShareBaseUrl(parsed.linkGuard.shareBaseUrl)
          : '';
      const rawBanner = parsed.promoBanner;
      let validBanner: PromoBannerConfig | null = null;
      if (rawBanner && typeof rawBanner === 'object') {
        const img = typeof rawBanner.imageUrl === 'string' ? normalizePromoImageUrl(rawBanner.imageUrl) : null;
        const target = typeof rawBanner.targetUrl === 'string' ? normalizeOfficialDomain(rawBanner.targetUrl) : null;
        if (img && target) {
          validBanner = {
            enabled: Boolean(rawBanner.enabled),
            imageUrl: img,
            targetUrl: target.url,
            domain: target.domain,
            title: typeof rawBanner.title === 'string' ? rawBanner.title.slice(0, 120) : '',
            updatedAt: typeof rawBanner.updatedAt === 'number' ? rawBanner.updatedAt : Date.now(),
          };
        }
      }
      return {
        version: 1,
        officialDomain: parsed.officialDomain ?? null,
        linkGuard: {
          enabled: Boolean(parsed.linkGuard?.enabled && slug),
          entrySlug: slug || generateEntrySlug(),
          shareBaseUrl: shareBase ?? '',
          updatedAt:
            typeof parsed.linkGuard?.updatedAt === 'number'
              ? parsed.linkGuard.updatedAt
              : Date.now(),
        },
        promoBanner: validBanner,
      };
    } catch {
      // Dùng cấu hình mặc định
    }
  }
  return {
    version: 1,
    officialDomain: null,
    linkGuard: {
      enabled: false,
      entrySlug: generateEntrySlug(),
      shareBaseUrl: '',
      updatedAt: Date.now(),
    },
    promoBanner: null,
  };
}

export async function saveSiteConfig(kv: KVNamespaceLike, config: SiteConfigStore): Promise<void> {
  await kv.put(KV_SITE_KEY, JSON.stringify(config));
}

export interface PortalsStore {
  version: 1;
  overrides: Record<string, PortalOverride>;
  customPortals: PortalRecord[];
}

export function makePortalId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export async function loadPortalsStore(kv: KVNamespaceLike): Promise<PortalsStore> {
  const raw = await kv.get(KV_PORTALS_KEY);
  if (!raw) return { version: 1, overrides: {}, customPortals: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<PortalsStore>;
    const overrides =
      parsed && parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {};
    const customPortals = Array.isArray(parsed?.customPortals)
      ? parsed.customPortals
          .filter(
            (item): item is PortalRecord =>
              Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string')
          )
          .map((item) => ({ ...item, isCustom: true }))
      : [];
    return { version: 1, overrides, customPortals };
  } catch {
    return { version: 1, overrides: {}, customPortals: [] };
  }
}

export async function savePortalsStore(kv: KVNamespaceLike, store: PortalsStore): Promise<void> {
  await kv.put(KV_PORTALS_KEY, JSON.stringify({ ...store, version: 1 }));
}

export async function loadPortalOverrides(
  kv: KVNamespaceLike
): Promise<Record<string, PortalOverride>> {
  return (await loadPortalsStore(kv)).overrides;
}

export async function savePortalOverrides(
  kv: KVNamespaceLike,
  overrides: Record<string, PortalOverride>
): Promise<void> {
  const current = await loadPortalsStore(kv);
  await savePortalsStore(kv, { ...current, overrides });
}

export function getMergedPortal(
  base: PortalRecord,
  overrides: Record<string, PortalOverride>
): PortalRecord {
  const ov = overrides[base.id];
  if (!ov) return base;
  return {
    ...base,
    rating: ov.rating && VALID_RATINGS.has(ov.rating) ? ov.rating : base.rating,
    score: typeof ov.score === 'string' && ov.score ? ov.score : base.score,
    note: typeof ov.note === 'string' && ov.note ? ov.note : base.note,
    rate: typeof ov.rate === 'string' && ov.rate ? ov.rate : base.rate,
    flagged: Boolean(ov.flagged),
    flagReason: typeof ov.flagReason === 'string' ? ov.flagReason : '',
    updatedAt: ov.updatedAt,
    updatedBy: ov.updatedBy,
  };
}

export function getAllMergedPortals(store: PortalsStore): PortalRecord[] {
  return [...PORTALS_DATA, ...store.customPortals].map((p) => getMergedPortal(p, store.overrides));
}

export function cleanupExpiredSessions(store: AuthStore): boolean {
  const now = Date.now();
  let changed = false;
  const shareMap = new Map(store.shareTokens.map((t) => [t.id, t]));
  for (const [token, session] of Object.entries(store.activeSessions)) {
    if (!session || session.expiresAt <= now) {
      delete store.activeSessions[token];
      changed = true;
      continue;
    }
    if (session.shareTokenId) {
      const share = shareMap.get(session.shareTokenId);
      if (!share || share.revokedAt !== null || (share.expiresAt !== null && share.expiresAt <= now)) {
        delete store.activeSessions[token];
        changed = true;
      }
    }
  }
  return changed;
}

export async function expectedGateSignature(
  pepperHex: string,
  entrySlug: string
): Promise<string> {
  return hmacSha256Hex(pepperHex, `gate:${entrySlug}`);
}

export async function hasValidGateCookie(
  request: Request,
  pepperHex: string,
  entrySlug: string
): Promise<boolean> {
  if (!entrySlug) return false;
  const value = parseCookies(request)[GATE_COOKIE_NAME];
  if (!value) return false;
  return safeEqualText(value, await expectedGateSignature(pepperHex, entrySlug));
}

export function getAuthMode(env: Env, store: AuthStore): 'env' | 'claimed' | 'setup' {
  if (getEnvOwnerToken(env).length > 0) return 'env';
  if (store.claimedOwnerHash !== null) return 'claimed';
  return 'setup';
}

export async function isOwnerTokenValid(
  env: Env,
  store: AuthStore,
  candidate: string
): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const envToken = getEnvOwnerToken(env);
  if (envToken.length > 0) {
    return safeEqualText(trimmed, envToken);
  }
  if (!store.claimedOwnerHash) return false;
  const computed = await hashOwnerToken(trimmed, store.claimedOwnerHash.salt);
  return safeEqualText(computed.hash, store.claimedOwnerHash.hash);
}
