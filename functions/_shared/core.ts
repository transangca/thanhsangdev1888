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

export type AccountCheckTone = 'success' | 'warning' | 'danger' | 'info';
export type AccountMatchMode = 'exact' | 'contains' | 'prefix';

export interface AccountCheckRule {
  id: string;
  account: string;
  matchMode: AccountMatchMode;
  statusTitle: string;
  message: string;
  tone: AccountCheckTone;
  extraNote?: string;
  enabled: boolean;
}

export interface AccountCheckConfig {
  heading: string;
  subtitle: string;
  placeholder: string;
  buttonLabel: string;
  delayMinMs: number;
  delayMaxMs: number;
  defaultTitle: string;
  defaultMessage: string;
  defaultTone: AccountCheckTone;
  rules: AccountCheckRule[];
  updatedAt: number;
}

export interface WorkspaceSiteData {
  officialDomain: OfficialDomainConfig | null;
  promoBanner: PromoBannerConfig | null;
  accountCheck: AccountCheckConfig | null;
}

export interface WorkspacePortalsData {
  overrides: Record<string, PortalOverride>;
  customPortals: PortalRecord[];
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
  version: 2;
  linkGuard: LinkGuardConfig;
  workspaces: Record<string, WorkspaceSiteData>;
}

export function getWorkspaceKey(session: SessionRecord): string {
  if (session.role === 'owner' || !session.shareTokenId) return 'owner';
  return `token:${session.shareTokenId}`;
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
export const VALID_ACCOUNT_TONES = new Set<AccountCheckTone>(['success', 'warning', 'danger', 'info']);
export const VALID_MATCH_MODES = new Set<AccountMatchMode>(['exact', 'contains', 'prefix']);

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

export function normalizeAccountCheckConfig(raw: unknown): AccountCheckConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const clampDelay = (val: unknown, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(400, Math.min(4500, Math.round(n)));
  };
  const delayMinMs = clampDelay(obj.delayMinMs, 1200);
  const delayMaxMs = Math.max(delayMinMs, clampDelay(obj.delayMaxMs, 2400));
  const defaultToneRaw = typeof obj.defaultTone === 'string' ? obj.defaultTone : 'info';
  const defaultTone: AccountCheckTone = VALID_ACCOUNT_TONES.has(defaultToneRaw as AccountCheckTone)
    ? (defaultToneRaw as AccountCheckTone)
    : 'info';

  const rawRules = Array.isArray(obj.rules) ? obj.rules : [];
  const rules: AccountCheckRule[] = [];
  for (const item of rawRules.slice(0, 120)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const account = typeof r.account === 'string' ? r.account.trim().slice(0, 4000) : '';
    const statusTitle = typeof r.statusTitle === 'string' ? r.statusTitle.trim().slice(0, 100) : '';
    const message = typeof r.message === 'string' ? r.message.trim().slice(0, 400) : '';
    if (!account || !statusTitle) continue;
    const matchModeRaw = typeof r.matchMode === 'string' ? r.matchMode : 'exact';
    const matchMode: AccountMatchMode = VALID_MATCH_MODES.has(matchModeRaw as AccountMatchMode)
      ? (matchModeRaw as AccountMatchMode)
      : 'exact';
    const toneRaw = typeof r.tone === 'string' ? r.tone : 'info';
    const tone: AccountCheckTone = VALID_ACCOUNT_TONES.has(toneRaw as AccountCheckTone)
      ? (toneRaw as AccountCheckTone)
      : 'info';
    rules.push({
      id: typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 40) : randomHex(6),
      account,
      matchMode,
      statusTitle,
      message,
      tone,
      extraNote: typeof r.extraNote === 'string' ? r.extraNote.trim().slice(0, 200) : '',
      enabled: r.enabled !== false,
    });
  }

  return {
    heading:
      typeof obj.heading === 'string' && obj.heading.trim()
        ? obj.heading.trim().slice(0, 80)
        : 'Check tài khoản',
    subtitle:
      typeof obj.subtitle === 'string' && obj.subtitle.trim()
        ? obj.subtitle.trim().slice(0, 200)
        : 'Nhập tên tài khoản để kiểm tra trạng thái và nhận thông báo ngay.',
    placeholder:
      typeof obj.placeholder === 'string' && obj.placeholder.trim()
        ? obj.placeholder.trim().slice(0, 100)
        : 'Nhập tên tài khoản (ví dụ: khachhang, vip888)...',
    buttonLabel:
      typeof obj.buttonLabel === 'string' && obj.buttonLabel.trim()
        ? obj.buttonLabel.trim().slice(0, 40)
        : 'Check tài khoản',
    delayMinMs,
    delayMaxMs,
    defaultTitle:
      typeof obj.defaultTitle === 'string' && obj.defaultTitle.trim()
        ? obj.defaultTitle.trim().slice(0, 100)
        : 'Tài khoản hợp lệ',
    defaultMessage:
      typeof obj.defaultMessage === 'string' && obj.defaultMessage.trim()
        ? obj.defaultMessage.trim().slice(0, 400)
        : 'Không có cảnh báo bất thường cho tài khoản này. Bạn có thể tiếp tục sử dụng bình thường.',
    defaultTone,
    rules,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
  };
}

function hydrateWorkspaceSite(raw: Partial<WorkspaceSiteData> | null | undefined): WorkspaceSiteData {
  let officialDomain: OfficialDomainConfig | null = null;
  if (raw?.officialDomain && typeof raw.officialDomain.url === 'string') {
    const normalized = normalizeOfficialDomain(raw.officialDomain.url);
    if (normalized) {
      officialDomain = {
        domain: normalized.domain,
        url: normalized.url,
        label:
          typeof raw.officialDomain.label === 'string'
            ? raw.officialDomain.label.slice(0, 80)
            : 'Cổng tổng duy nhất',
        note: typeof raw.officialDomain.note === 'string' ? raw.officialDomain.note.slice(0, 200) : '',
        updatedAt: typeof raw.officialDomain.updatedAt === 'number' ? raw.officialDomain.updatedAt : Date.now(),
      };
    }
  }
  let promoBanner: PromoBannerConfig | null = null;
  if (raw?.promoBanner && typeof raw.promoBanner === 'object') {
    const img =
      typeof raw.promoBanner.imageUrl === 'string'
        ? normalizePromoImageUrl(raw.promoBanner.imageUrl)
        : null;
    const target =
      typeof raw.promoBanner.targetUrl === 'string'
        ? normalizeOfficialDomain(raw.promoBanner.targetUrl)
        : null;
    if (img && target) {
      promoBanner = {
        enabled: Boolean(raw.promoBanner.enabled),
        imageUrl: img,
        targetUrl: target.url,
        domain: target.domain,
        title: typeof raw.promoBanner.title === 'string' ? raw.promoBanner.title.slice(0, 120) : '',
        updatedAt: typeof raw.promoBanner.updatedAt === 'number' ? raw.promoBanner.updatedAt : Date.now(),
      };
    }
  }
  const accountCheck = raw?.accountCheck ? normalizeAccountCheckConfig(raw.accountCheck) : null;
  return { officialDomain, promoBanner, accountCheck };
}

export async function loadSiteConfig(kv: KVNamespaceLike): Promise<SiteConfigStore> {
  const raw = await kv.get(KV_SITE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<SiteConfigStore> & Partial<WorkspaceSiteData>;
      const slug =
        parsed.linkGuard && typeof parsed.linkGuard.entrySlug === 'string'
          ? normalizeEntrySlug(parsed.linkGuard.entrySlug)
          : null;
      const shareBase =
        parsed.linkGuard && typeof parsed.linkGuard.shareBaseUrl === 'string'
          ? normalizeShareBaseUrl(parsed.linkGuard.shareBaseUrl)
          : '';
      const workspaces: Record<string, WorkspaceSiteData> = {};
      if (parsed.workspaces && typeof parsed.workspaces === 'object') {
        for (const [k, v] of Object.entries(parsed.workspaces)) {
          if (k === 'owner' || k.startsWith('token:')) {
            workspaces[k] = hydrateWorkspaceSite(v);
          }
        }
      } else if (parsed.officialDomain || parsed.promoBanner || parsed.accountCheck) {
        workspaces.owner = hydrateWorkspaceSite(parsed);
      }
      return {
        version: 2,
        linkGuard: {
          enabled: Boolean(parsed.linkGuard?.enabled && slug),
          entrySlug: slug || generateEntrySlug(),
          shareBaseUrl: shareBase ?? '',
          updatedAt:
            typeof parsed.linkGuard?.updatedAt === 'number'
              ? parsed.linkGuard.updatedAt
              : Date.now(),
        },
        workspaces,
      };
    } catch {
      // Dùng cấu hình mặc định
    }
  }
  return {
    version: 2,
    linkGuard: {
      enabled: false,
      entrySlug: generateEntrySlug(),
      shareBaseUrl: '',
      updatedAt: Date.now(),
    },
    workspaces: {},
  };
}

export function getWorkspaceSite(config: SiteConfigStore, key: string): WorkspaceSiteData {
  if (!config.workspaces[key]) {
    config.workspaces[key] = { officialDomain: null, promoBanner: null, accountCheck: null };
  }
  return config.workspaces[key];
}

export async function saveSiteConfig(kv: KVNamespaceLike, config: SiteConfigStore): Promise<void> {
  await kv.put(KV_SITE_KEY, JSON.stringify({ ...config, version: 2 }));
}

export interface PortalsStore {
  version: 2;
  workspaces: Record<string, WorkspacePortalsData>;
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

function hydrateWorkspacePortals(raw: Partial<WorkspacePortalsData> | null | undefined): WorkspacePortalsData {
  const overrides =
    raw && raw.overrides && typeof raw.overrides === 'object' ? { ...raw.overrides } : {};
  const customPortals = Array.isArray(raw?.customPortals)
    ? raw.customPortals
        .filter(
          (item): item is PortalRecord =>
            Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string')
        )
        .map((item) => ({ ...item, isCustom: true }))
    : [];
  return { overrides, customPortals };
}

export async function loadPortalsStore(kv: KVNamespaceLike): Promise<PortalsStore> {
  const raw = await kv.get(KV_PORTALS_KEY);
  if (!raw) return { version: 2, workspaces: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<PortalsStore> & Partial<WorkspacePortalsData>;
    const workspaces: Record<string, WorkspacePortalsData> = {};
    if (parsed.workspaces && typeof parsed.workspaces === 'object') {
      for (const [k, v] of Object.entries(parsed.workspaces)) {
        if (k === 'owner' || k.startsWith('token:')) {
          workspaces[k] = hydrateWorkspacePortals(v);
        }
      }
    } else if (parsed.overrides || parsed.customPortals) {
      workspaces.owner = hydrateWorkspacePortals(parsed);
    }
    return { version: 2, workspaces };
  } catch {
    return { version: 2, workspaces: {} };
  }
}

export function getWorkspacePortals(store: PortalsStore, key: string): WorkspacePortalsData {
  if (!store.workspaces[key]) {
    store.workspaces[key] = { overrides: {}, customPortals: [] };
  }
  return store.workspaces[key];
}

export async function savePortalsStore(kv: KVNamespaceLike, store: PortalsStore): Promise<void> {
  await kv.put(KV_PORTALS_KEY, JSON.stringify({ ...store, version: 2 }));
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

export function getAllMergedPortals(ws: WorkspacePortalsData): PortalRecord[] {
  return [...PORTALS_DATA, ...ws.customPortals].map((p) => getMergedPortal(p, ws.overrides));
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
