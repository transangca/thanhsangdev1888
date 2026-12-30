import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

type PortalRating = 'Tốt' | 'Cao' | 'Trung bình' | 'Kém';
type UserRole = 'owner' | 'guest';
type TokenScope = 'all' | 'transfer';

interface PortalRecord {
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

interface PortalOverride {
  rating?: PortalRating;
  score?: string;
  note?: string;
  rate?: string;
  flagged?: boolean;
  flagReason?: string;
  updatedAt: number;
  updatedBy: string;
}

interface PersistedPortalsStore {
  version: 1;
  overrides: Record<string, PortalOverride>;
  customPortals?: PortalRecord[];
}

interface OfficialDomainConfig {
  domain: string;
  url: string;
  label: string;
  note: string;
  updatedAt: number;
}

interface LinkGuardConfig {
  enabled: boolean;
  entrySlug: string;
  shareBaseUrl: string;
  updatedAt: number;
}

interface PromoBannerConfig {
  enabled: boolean;
  imageUrl: string;
  targetUrl: string;
  domain: string;
  title: string;
  updatedAt: number;
}

type AccountCheckTone = 'success' | 'warning' | 'danger' | 'info';
type AccountMatchMode = 'exact' | 'contains' | 'prefix';

interface AccountCheckRule {
  id: string;
  account: string;
  matchMode: AccountMatchMode;
  statusTitle: string;
  message: string;
  tone: AccountCheckTone;
  extraNote?: string;
  enabled: boolean;
}

interface AccountCheckConfig {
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

interface WorkspacePortalsData {
  overrides: Record<string, PortalOverride>;
  customPortals: PortalRecord[];
}

interface WorkspaceSiteData {
  officialDomain: OfficialDomainConfig | null;
  promoBanner: PromoBannerConfig | null;
  accountCheck: AccountCheckConfig | null;
}

interface ShareTokenRecord {
  id: string;
  label: string;
  hint: string; // 4 ký tự cuối để chủ sở hữu dễ phân biệt
  scope: TokenScope;
  tokenHash: string;
  createdAt: number;
  expiresAt: number | null;
  revokedAt: number | null;
  useCount: number;
  lastUsedAt: number | null;
}

interface SessionRecord {
  role: UserRole;
  scope: TokenScope;
  shareTokenId: string | null;
  tokenLabel?: string;
  expiresAt: number;
}

interface PersistedAuthStore {
  version: 1;
  tokenPepperHex: string;
  claimedOwnerHash: { salt: string; hash: string } | null;
  shareTokens: ShareTokenRecord[];
  activeSessions: Array<[string, SessionRecord]>;
}

const PORTALS_DATA: PortalRecord[] = [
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

// Lưu trạng thái xác thực (chỉ chứa mã băm, không chứa token gốc) để không bị mất khi sửa mã nguồn hoặc khởi động lại
const AUTH_STORE_PATH = process.env.AUTH_STORE_PATH || path.resolve(process.cwd(), '.data', 'auth-store.json');
const PORTALS_STORE_PATH = process.env.PORTALS_STORE_PATH || path.resolve(process.cwd(), '.data', 'portals-store.json');
const SITE_CONFIG_PATH = process.env.SITE_CONFIG_PATH || path.resolve(process.cwd(), '.data', 'site-config.json');
const VALID_RATINGS = new Set<PortalRating>(['Tốt', 'Cao', 'Trung bình', 'Kém']);
const VALID_ACCOUNT_TONES = new Set<AccountCheckTone>(['success', 'warning', 'danger', 'info']);
const VALID_MATCH_MODES = new Set<AccountMatchMode>(['exact', 'contains', 'prefix']);
const portalsByWorkspace = new Map<string, { overrides: Map<string, PortalOverride>; customPortals: Map<string, PortalRecord> }>();
const siteByWorkspace = new Map<string, WorkspaceSiteData>();

function getWorkspaceKey(session?: SessionRecord): string {
  if (!session || session.role === 'owner' || !session.shareTokenId) return 'owner';
  return `token:${session.shareTokenId}`;
}

function resolveWorkspaceKey(req: AuthedRequest, res: express.Response): string | null {
  const session = req.session;
  if (!session || session.role !== 'owner') {
    return getWorkspaceKey(session);
  }
  const requested = req.header('x-workspace-token')?.trim() || '';
  if (!requested || requested === 'owner') {
    return 'owner';
  }
  if (!shareTokens.has(requested)) {
    res.status(404).json({ error: 'Không tìm thấy token cần cấu hình riêng.' });
    return null;
  }
  return `token:${requested}`;
}

function ensureWorkspacePortals(workspaceKey: string) {
  let ws = portalsByWorkspace.get(workspaceKey);
  if (!ws) {
    ws = { overrides: new Map<string, PortalOverride>(), customPortals: new Map<string, PortalRecord>() };
    portalsByWorkspace.set(workspaceKey, ws);
  }
  return ws;
}

function ensureWorkspaceSite(workspaceKey: string): WorkspaceSiteData {
  let ws = siteByWorkspace.get(workspaceKey);
  if (!ws) {
    ws = { officialDomain: null, promoBanner: null, accountCheck: null };
    siteByWorkspace.set(workspaceKey, ws);
  }
  return ws;
}
const GATE_COOKIE_NAME = 'tcg_gate';
const GATE_COOKIE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const STATIC_EXT_RE = /\.(js|mjs|ts|tsx|jsx|css|map|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|json|webmanifest|txt)$/i;
const NEUTRAL_404_HTML = `<!doctype html>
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

function generateEntrySlug(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(14);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function normalizeEntrySlug(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{5,47}$/.test(cleaned)) return null;
  return cleaned;
}

function normalizeShareBaseUrl(raw: string): string | null {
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

let linkGuardConfig: LinkGuardConfig = {
  enabled: false,
  entrySlug: generateEntrySlug(),
  shareBaseUrl: '',
  updatedAt: Date.now(),
};

function normalizeOfficialDomain(raw: string): { domain: string; url: string } | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200 || /[\s<>'"`]/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
    if (!/^[a-z0-9.-]+$/i.test(host)) return null;
    return {
      domain: host,
      url: parsed.toString(),
    };
  } catch {
    return null;
  }
}

function normalizePromoImageUrl(raw: string): string | null {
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

function normalizeAccountCheckConfig(raw: unknown): AccountCheckConfig | null {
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
      id: typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 40) : crypto.randomBytes(6).toString('hex'),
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

function hydrateWorkspaceSite(
  raw:
    | {
        officialDomain?: Partial<OfficialDomainConfig> | null;
        promoBanner?: Partial<PromoBannerConfig> | null;
        accountCheck?: AccountCheckConfig | null;
      }
    | null
    | undefined
): WorkspaceSiteData {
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
        note:
          typeof raw.officialDomain.note === 'string'
            ? raw.officialDomain.note.slice(0, 200)
            : '',
        updatedAt:
          typeof raw.officialDomain.updatedAt === 'number'
            ? raw.officialDomain.updatedAt
            : Date.now(),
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
        title:
          typeof raw.promoBanner.title === 'string'
            ? raw.promoBanner.title.slice(0, 120)
            : '',
        updatedAt:
          typeof raw.promoBanner.updatedAt === 'number'
            ? raw.promoBanner.updatedAt
            : Date.now(),
      };
    }
  }
  const accountCheck = raw?.accountCheck ? normalizeAccountCheckConfig(raw.accountCheck) : null;
  return { officialDomain, promoBanner, accountCheck };
}

function loadSiteConfig(): void {
  try {
    if (!fs.existsSync(SITE_CONFIG_PATH)) return;
    const raw = fs.readFileSync(SITE_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as {
      officialDomain?: Partial<OfficialDomainConfig> | null;
      linkGuard?: Partial<LinkGuardConfig> | null;
      promoBanner?: Partial<PromoBannerConfig> | null;
      accountCheck?: AccountCheckConfig | null;
      workspaces?: Record<string, Partial<WorkspaceSiteData>>;
    };
    siteByWorkspace.clear();
    if (parsed.workspaces && typeof parsed.workspaces === 'object') {
      for (const [key, value] of Object.entries(parsed.workspaces)) {
        if (!key || (key !== 'owner' && !key.startsWith('token:'))) continue;
        siteByWorkspace.set(key, hydrateWorkspaceSite(value));
      }
    } else if (parsed.officialDomain || parsed.promoBanner || parsed.accountCheck) {
      // Di chuyển dữ liệu cũ về không gian riêng của Chủ sở hữu
      siteByWorkspace.set('owner', hydrateWorkspaceSite(parsed));
    }
    if (parsed.linkGuard && typeof parsed.linkGuard === 'object') {
      const slug =
        typeof parsed.linkGuard.entrySlug === 'string'
          ? normalizeEntrySlug(parsed.linkGuard.entrySlug)
          : null;
      const base =
        typeof parsed.linkGuard.shareBaseUrl === 'string'
          ? normalizeShareBaseUrl(parsed.linkGuard.shareBaseUrl)
          : '';
      linkGuardConfig = {
        enabled: Boolean(parsed.linkGuard.enabled && slug),
        entrySlug: slug || generateEntrySlug(),
        shareBaseUrl: base ?? '',
        updatedAt:
          typeof parsed.linkGuard.updatedAt === 'number'
            ? parsed.linkGuard.updatedAt
            : Date.now(),
      };
    }
  } catch (err) {
    console.warn('Could not load site config:', err);
  }
}

function saveSiteConfig(): void {
  try {
    const dir = path.dirname(SITE_CONFIG_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    const workspacesObj: Record<string, WorkspaceSiteData> = {};
    for (const [key, value] of siteByWorkspace.entries()) {
      workspacesObj[key] = value;
    }
    const payload = {
      version: 2,
      linkGuard: linkGuardConfig,
      workspaces: workspacesObj,
    };
    const tempPath = `${SITE_CONFIG_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(payload), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tempPath, SITE_CONFIG_PATH);
  } catch (err) {
    console.warn('Could not save site config:', err);
  }
}

loadSiteConfig();

function findBasePortal(workspaceKey: string, id: string): PortalRecord | undefined {
  const ws = ensureWorkspacePortals(workspaceKey);
  return PORTALS_DATA.find((p) => p.id === id) ?? ws.customPortals.get(id);
}

function makePortalId(name: string): string {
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

function hydrateWorkspacePortals(raw: Partial<WorkspacePortalsData> | null | undefined) {
  const overrides = new Map<string, PortalOverride>();
  const customPortals = new Map<string, PortalRecord>();
  if (Array.isArray(raw?.customPortals)) {
    for (const item of raw.customPortals) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || typeof item.name !== 'string') {
        continue;
      }
      const id = item.id.trim().toLowerCase();
      if (!id || PORTALS_DATA.some((p) => p.id === id)) continue;
      customPortals.set(id, {
        id,
        name: item.name.trim().slice(0, 40),
        years: typeof item.years === 'string' && item.years.trim() ? item.years.trim().slice(0, 30) : 'Mới ra mắt',
        country: typeof item.country === 'string' && item.country.trim() ? item.country.trim().slice(0, 60) : 'Quốc tế',
        rating: item.rating && VALID_RATINGS.has(item.rating) ? item.rating : 'Trung bình',
        score: typeof item.score === 'string' && item.score.trim() ? item.score.trim().slice(0, 10) : '7',
        rate: typeof item.rate === 'string' && item.rate.trim() ? item.rate.trim().slice(0, 12) : '70%',
        note: typeof item.note === 'string' && item.note.trim() ? item.note.trim().slice(0, 240) : 'Chưa có ghi chú',
        isCustom: true,
      });
    }
  }
  if (raw?.overrides && typeof raw.overrides === 'object') {
    for (const [id, entry] of Object.entries(raw.overrides)) {
      if (!entry || typeof entry !== 'object') continue;
      if (!PORTALS_DATA.some((p) => p.id === id) && !customPortals.has(id)) continue;
      const clean: PortalOverride = {
        updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
        updatedBy: typeof entry.updatedBy === 'string' ? entry.updatedBy.slice(0, 60) : 'Người dùng',
      };
      if (entry.rating && VALID_RATINGS.has(entry.rating)) clean.rating = entry.rating;
      if (typeof entry.score === 'string') clean.score = entry.score.slice(0, 10);
      if (typeof entry.note === 'string') clean.note = entry.note.slice(0, 240);
      if (typeof entry.rate === 'string') clean.rate = entry.rate.slice(0, 12);
      if (typeof entry.flagged === 'boolean') clean.flagged = entry.flagged;
      if (typeof entry.flagReason === 'string') clean.flagReason = entry.flagReason.slice(0, 200);
      overrides.set(id, clean);
    }
  }
  return { overrides, customPortals };
}

function loadPortalsStore(): void {
  try {
    if (!fs.existsSync(PORTALS_STORE_PATH)) return;
    const raw = fs.readFileSync(PORTALS_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedPortalsStore> & {
      workspaces?: Record<string, Partial<WorkspacePortalsData>>;
    };
    portalsByWorkspace.clear();
    if (parsed.workspaces && typeof parsed.workspaces === 'object') {
      for (const [key, value] of Object.entries(parsed.workspaces)) {
        if (!key || (key !== 'owner' && !key.startsWith('token:'))) continue;
        portalsByWorkspace.set(key, hydrateWorkspacePortals(value));
      }
    } else if (parsed.overrides || parsed.customPortals) {
      // Di chuyển dữ liệu cổng cũ về không gian riêng của Chủ sở hữu
      portalsByWorkspace.set('owner', hydrateWorkspacePortals(parsed));
    }
  } catch (err) {
    console.warn('Could not load persisted portals store:', err);
  }
}

function savePortalsStore(): void {
  try {
    const dir = path.dirname(PORTALS_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    const workspacesObj: Record<string, WorkspacePortalsData> = {};
    for (const [key, ws] of portalsByWorkspace.entries()) {
      const overridesObj: Record<string, PortalOverride> = {};
      for (const [id, value] of ws.overrides.entries()) {
        overridesObj[id] = value;
      }
      workspacesObj[key] = {
        overrides: overridesObj,
        customPortals: Array.from(ws.customPortals.values()),
      };
    }
    const tempPath = `${PORTALS_STORE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify({ version: 2, workspaces: workspacesObj }), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tempPath, PORTALS_STORE_PATH);
  } catch (err) {
    console.warn('Could not save portals store:', err);
  }
}

function getMergedPortal(workspaceKey: string, base: PortalRecord): PortalRecord {
  const ws = ensureWorkspacePortals(workspaceKey);
  const override = ws.overrides.get(base.id);
  if (!override) return { ...base };
  return {
    ...base,
    rating: override.rating ?? base.rating,
    score: override.score ?? base.score,
    note: override.note ?? base.note,
    rate: override.rate ?? base.rate,
    flagged: Boolean(override.flagged),
    flagReason: override.flagReason ?? '',
    updatedAt: override.updatedAt,
    updatedBy: override.updatedBy,
  };
}

function getMergedPortals(workspaceKey: string): PortalRecord[] {
  const ws = ensureWorkspacePortals(workspaceKey);
  return [...PORTALS_DATA, ...Array.from(ws.customPortals.values())].map((p) =>
    getMergedPortal(workspaceKey, p)
  );
}

function getActorDisplayName(session?: SessionRecord): string {
  if (!session) return 'Người dùng';
  if (session.role === 'owner') return 'Chủ sở hữu';
  return (session.tokenLabel || 'Khách được mời').slice(0, 60);
}

function normalizeRateInput(raw: string): string | null {
  const cleaned = raw.trim().replace(',', '.').replace(/%$/, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  const rounded = Math.round(num * 10) / 10;
  return `${rounded}%`;
}

loadPortalsStore();

const SESSION_COOKIE_NAME = 'tcg_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Mã Chủ sở hữu: ưu tiên biến môi trường OWNER_TOKEN (hoặc ACCESS_TOKEN)
const ENV_OWNER_TOKEN = (process.env.OWNER_TOKEN || process.env.ACCESS_TOKEN || '').trim();

let tokenPepper = crypto.randomBytes(32);
let claimedOwnerHash: { salt: string; hash: string } | null = null;
const shareTokens = new Map<string, ShareTokenRecord>();
const activeSessions = new Map<string, SessionRecord>();

// Giới hạn số lần nhập sai theo địa chỉ IP
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

const DURATION_OPTIONS_MS: Record<string, number | null> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  never: null,
};

function loadAuthStore(): void {
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) return;
    const raw = fs.readFileSync(AUTH_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedAuthStore>;

    if (typeof parsed.tokenPepperHex === 'string' && parsed.tokenPepperHex.length === 64) {
      tokenPepper = Buffer.from(parsed.tokenPepperHex, 'hex');
    }
    if (
      parsed.claimedOwnerHash &&
      typeof parsed.claimedOwnerHash.salt === 'string' &&
      typeof parsed.claimedOwnerHash.hash === 'string'
    ) {
      claimedOwnerHash = {
        salt: parsed.claimedOwnerHash.salt,
        hash: parsed.claimedOwnerHash.hash,
      };
    }
    if (Array.isArray(parsed.shareTokens)) {
      shareTokens.clear();
      for (const item of parsed.shareTokens) {
        if (!item || typeof item.id !== 'string' || typeof item.tokenHash !== 'string') continue;
        shareTokens.set(item.id, {
          id: item.id,
          label: typeof item.label === 'string' ? item.label : 'Khách được mời',
          hint: typeof item.hint === 'string' ? item.hint : '••••',
          scope: item.scope === 'transfer' ? 'transfer' : 'all',
          tokenHash: item.tokenHash,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          expiresAt: typeof item.expiresAt === 'number' ? item.expiresAt : null,
          revokedAt: typeof item.revokedAt === 'number' ? item.revokedAt : null,
          useCount: typeof item.useCount === 'number' ? item.useCount : 0,
          lastUsedAt: typeof item.lastUsedAt === 'number' ? item.lastUsedAt : null,
        });
      }
    }
    if (Array.isArray(parsed.activeSessions)) {
      activeSessions.clear();
      const now = Date.now();
      for (const entry of parsed.activeSessions) {
        if (!Array.isArray(entry) || entry.length !== 2) continue;
        const [sessionKey, session] = entry;
        if (typeof sessionKey !== 'string' || !session || typeof session.expiresAt !== 'number') continue;
        if (session.expiresAt <= now) continue;
        activeSessions.set(sessionKey, {
          role: session.role === 'owner' ? 'owner' : 'guest',
          scope: session.scope === 'transfer' ? 'transfer' : 'all',
          shareTokenId: typeof session.shareTokenId === 'string' ? session.shareTokenId : null,
          tokenLabel: typeof session.tokenLabel === 'string' ? session.tokenLabel : undefined,
          expiresAt: session.expiresAt,
        });
      }
    }
  } catch (err) {
    console.warn('Could not load persisted auth store:', err);
  }
}

function saveAuthStore(): void {
  try {
    const dir = path.dirname(AUTH_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    const payload: PersistedAuthStore = {
      version: 1,
      tokenPepperHex: tokenPepper.toString('hex'),
      claimedOwnerHash,
      shareTokens: Array.from(shareTokens.values()),
      activeSessions: Array.from(activeSessions.entries()),
    };
    const tempPath = `${AUTH_STORE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(payload), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tempPath, AUTH_STORE_PATH);
  } catch (err) {
    console.warn('Could not save auth store:', err);
  }
}

loadAuthStore();

function hashOwnerToken(rawToken: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(rawToken, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function hashShareToken(rawToken: string): string {
  return crypto.createHmac('sha256', tokenPepper).update(rawToken, 'utf8').digest('hex');
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function generateShareTokenValue(scope: TokenScope): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  const prefix = scope === 'transfer' ? 'V79' : 'TCG';
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function getAuthMode(): 'env' | 'claimed' | 'setup' {
  if (ENV_OWNER_TOKEN.length > 0) return 'env';
  if (claimedOwnerHash !== null) return 'claimed';
  return 'setup';
}

function isOwnerTokenValid(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  if (ENV_OWNER_TOKEN.length > 0) {
    return safeEqualText(trimmed, ENV_OWNER_TOKEN);
  }
  if (!claimedOwnerHash) return false;
  const computed = hashOwnerToken(trimmed, claimedOwnerHash.salt).hash;
  return safeEqualText(computed, claimedOwnerHash.hash);
}

function findValidShareToken(candidate: string): ShareTokenRecord | null {
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;

  const candidateHash = hashShareToken(trimmed);
  const now = Date.now();
  let matched: ShareTokenRecord | null = null;

  for (const record of shareTokens.values()) {
    if (safeEqualText(candidateHash, record.tokenHash)) {
      if (record.revokedAt !== null) return null;
      if (record.expiresAt !== null && record.expiresAt <= now) return null;
      matched = record;
    }
  }

  return matched;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || proto === 'https';
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header || typeof header !== 'string') return {};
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

function setSessionCookie(req: Request, res: Response, sessionToken: string, expiresAt: number): void {
  const maxAgeSec = Math.max(60, Math.floor((expiresAt - Date.now()) / 1000));
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

function expectedGateSignature(): string {
  return crypto
    .createHmac('sha256', tokenPepper)
    .update(`gate:${linkGuardConfig.entrySlug}`, 'utf8')
    .digest('hex');
}

function setGateCookie(req: Request, res: Response): void {
  if (!linkGuardConfig.entrySlug) return;
  const maxAgeSec = Math.floor(GATE_COOKIE_TTL_MS / 1000);
  const https = isHttpsRequest(req);
  const attrs = [
    `${GATE_COOKIE_NAME}=${encodeURIComponent(expectedGateSignature())}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

function hasValidGateCookie(req: Request): boolean {
  if (!linkGuardConfig.entrySlug) return false;
  const cookies = parseCookies(req);
  const value = cookies[GATE_COOKIE_NAME];
  if (!value) return false;
  return safeEqualText(value, expectedGateSignature());
}

function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

function cleanupExpiredSessions(): boolean {
  const now = Date.now();
  let changed = false;
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
      changed = true;
      continue;
    }
    if (session.shareTokenId) {
      const share = shareTokens.get(session.shareTokenId);
      if (!share || share.revokedAt !== null || (share.expiresAt !== null && share.expiresAt <= now)) {
        activeSessions.delete(token);
        changed = true;
      }
    }
  }
  return changed;
}

function issueSession(
  role: UserRole,
  scope: TokenScope = 'all',
  shareTokenId: string | null = null,
  tokenLabel?: string,
  maxExpiresAt?: number | null
): {
  sessionToken: string;
  expiresAt: number;
} {
  cleanupExpiredSessions();
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const defaultExpiry = Date.now() + SESSION_TTL_MS;
  const expiresAt =
    typeof maxExpiresAt === 'number' ? Math.min(defaultExpiry, maxExpiresAt) : defaultExpiry;
  activeSessions.set(sessionToken, { role, scope, shareTokenId, tokenLabel, expiresAt });
  saveAuthStore();
  return { sessionToken, expiresAt };
}

function extractSessionToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token.length > 0) return token;
  }
  const cookies = parseCookies(req);
  const fromCookie = cookies[SESSION_COOKIE_NAME];
  return fromCookie && fromCookie.length > 0 ? fromCookie : null;
}

function getSessionFromRequest(req: Request): SessionRecord | null {
  const token = extractSessionToken(req);
  if (!token) return null;
  if (cleanupExpiredSessions()) saveAuthStore();
  return activeSessions.get(token) ?? null;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const record = failedAttempts.get(clientKey);
  if (!record || record.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((record.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailure(clientKey: string): number {
  const now = Date.now();
  const existing = failedAttempts.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    failedAttempts.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return MAX_FAILED_ATTEMPTS - 1;
  }
  existing.count += 1;
  return Math.max(0, MAX_FAILED_ATTEMPTS - existing.count);
}

function clearFailures(clientKey: string): void {
  failedAttempts.delete(clientKey);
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

interface AuthedRequest extends Request {
  session?: SessionRecord;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({
      error: 'Phiên truy cập đã hết hạn hoặc token đã bị chủ sở hữu thu hồi.',
    });
    return;
  }
  req.session = session;
  next();
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({
      error: 'Phiên truy cập chưa được xác thực.',
    });
    return;
  }
  if (session.role !== 'owner') {
    res.status(403).json({
      error: 'Chỉ chủ sở hữu mới có quyền tạo và quản lý token chia sẻ.',
    });
    return;
  }
  req.session = session;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    if (
      (req.method === 'PUT' && req.path === '/api/config/promo-banner') ||
      (req.method === 'PUT' && req.path === '/api/config/account-check')
    ) {
      next();
      return;
    }
    express.json({ limit: '16kb' })(req, res, next);
  });

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Kiểm tra trạng thái hệ thống & khôi phục phiên từ cookie HttpOnly (dùng chung giữa các tab)
  app.get('/api/auth/status', (req, res) => {
    const session = getSessionFromRequest(req);
    res.json({
      mode: getAuthMode(),
      authenticated: Boolean(session),
      role: session ? session.role : null,
      scope: session ? session.scope : null,
      tokenLabel: session?.tokenLabel ?? null,
    });
  });

  // Lần đầu: chỉ người tạo thiết lập mã Chủ sở hữu (lưu băm ra đĩa để không mất khi sửa mã nguồn)
  app.post('/api/auth/setup', (req, res) => {
    if (getAuthMode() !== 'setup') {
      res.status(409).json({
        error: 'Hệ thống đã có chủ sở hữu. Vui lòng nhập mã token được cấp để truy cập.',
      });
      return;
    }

    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (rawToken.length < 6 || rawToken.length > 128) {
      res.status(400).json({
        error: 'Mã chủ sở hữu cần có độ dài từ 6 đến 128 ký tự.',
      });
      return;
    }

    claimedOwnerHash = hashOwnerToken(rawToken);
    const session = issueSession('owner', 'all');
    setSessionCookie(req, res, session.sessionToken, session.expiresAt);
    res.status(201).json({
      mode: 'claimed',
      role: 'owner',
      scope: 'all',
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
    });
  });

  // Xác thực token: tự phân biệt Chủ sở hữu (owner) và Khách được chia sẻ (guest)
  app.post('/api/auth/verify', (req, res) => {
    if (getAuthMode() === 'setup') {
      res.status(400).json({
        error: 'Hệ thống chưa được chủ sở hữu kích hoạt.',
      });
      return;
    }

    const clientKey = getClientKey(req);
    const limit = checkRateLimit(clientKey);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.retryAfterSec} giây.`,
      });
      return;
    }

    const candidate = typeof req.body?.token === 'string' ? req.body.token : '';

    // 1. Kiểm tra mã Chủ sở hữu
    if (isOwnerTokenValid(candidate)) {
      clearFailures(clientKey);
      const session = issueSession('owner', 'all');
      setSessionCookie(req, res, session.sessionToken, session.expiresAt);
      setGateCookie(req, res);
      res.json({
        role: 'owner',
        scope: 'all',
        sessionToken: session.sessionToken,
        expiresAt: session.expiresAt,
      });
      return;
    }

    // 2. Kiểm tra token chia sẻ còn hiệu lực cho khách
    const shareRecord = findValidShareToken(candidate);
    if (shareRecord) {
      clearFailures(clientKey);
      shareRecord.useCount += 1;
      shareRecord.lastUsedAt = Date.now();
      const session = issueSession(
        'guest',
        shareRecord.scope,
        shareRecord.id,
        shareRecord.label,
        shareRecord.expiresAt
      );
      setSessionCookie(req, res, session.sessionToken, session.expiresAt);
      res.json({
        role: 'guest',
        scope: shareRecord.scope,
        sessionToken: session.sessionToken,
        expiresAt: session.expiresAt,
        tokenLabel: shareRecord.label,
      });
      return;
    }

    const remaining = recordFailure(clientKey);
    res.status(401).json({
      error:
        remaining > 0
          ? `Mã token không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Còn ${remaining} lần thử.`
          : 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 5 phút.',
    });
  });

  // Đăng xuất / khóa phiên (xóa cả session server và cookie HttpOnly)
  app.post('/api/auth/logout', (req, res) => {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7).trim()
      : null;
    const cookieToken = parseCookies(req)[SESSION_COOKIE_NAME] || null;
    let deleted = false;
    if (bearer && activeSessions.delete(bearer)) deleted = true;
    if (cookieToken && activeSessions.delete(cookieToken)) deleted = true;
    if (deleted) saveAuthStore();
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Chỉ Chủ sở hữu: đổi mã Chủ sở hữu (khi không dùng OWNER_TOKEN từ env)
  app.post('/api/owner/rotate', requireOwner, (req, res) => {
    if (ENV_OWNER_TOKEN.length > 0) {
      res.status(403).json({
        error: 'Mã chủ sở hữu hiện đang do biến môi trường OWNER_TOKEN quản lý.',
      });
      return;
    }

    const currentToken = typeof req.body?.currentToken === 'string' ? req.body.currentToken : '';
    const newToken = typeof req.body?.newToken === 'string' ? req.body.newToken.trim() : '';

    if (!isOwnerTokenValid(currentToken)) {
      res.status(401).json({
        error: 'Mã chủ sở hữu hiện tại không chính xác.',
      });
      return;
    }
    if (newToken.length < 6 || newToken.length > 128) {
      res.status(400).json({
        error: 'Mã chủ sở hữu mới cần từ 6 đến 128 ký tự.',
      });
      return;
    }

    claimedOwnerHash = hashOwnerToken(newToken);
    // Thu hồi toàn bộ phiên chủ sở hữu cũ nhưng giữ lại phiên khách hợp lệ nếu chưa thu hồi
    for (const [k, s] of activeSessions.entries()) {
      if (s.role === 'owner') activeSessions.delete(k);
    }
    const freshSession = issueSession('owner', 'all');
    setSessionCookie(req, res, freshSession.sessionToken, freshSession.expiresAt);
    res.json({
      ok: true,
      sessionToken: freshSession.sessionToken,
      expiresAt: freshSession.expiresAt,
    });
  });

  // Chỉ Chủ sở hữu: liệt kê các token chia sẻ đã phát hành
  app.get('/api/owner/tokens', requireOwner, (_req, res) => {
    const list = Array.from(shareTokens.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(serializeShareToken);
    res.json({ tokens: list });
  });

  // Chỉ Chủ sở hữu: tạo token chia sẻ mới (tự sinh hoặc mã tùy chỉnh) kèm phạm vi toàn hệ thống hoặc chỉ Chuyển điểm V79
  app.post('/api/owner/tokens', requireOwner, (req, res) => {
    const rawLabel = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
    const label = rawLabel.slice(0, 60) || 'Khách được mời';
    const scope: TokenScope = req.body?.scope === 'transfer' ? 'transfer' : 'all';
    const durationKey =
      typeof req.body?.duration === 'string' && req.body.duration in DURATION_OPTIONS_MS
        ? req.body.duration
        : '24h';
    const customTokenRaw =
      typeof req.body?.customToken === 'string' ? req.body.customToken.trim() : '';

    let rawShareToken = '';
    if (customTokenRaw.length > 0) {
      if (customTokenRaw.length < 6 || customTokenRaw.length > 64) {
        res.status(400).json({
          error: 'Mã token tùy chỉnh cần có từ 6 đến 64 ký tự.',
        });
        return;
      }
      if (/\s/.test(customTokenRaw)) {
        res.status(400).json({
          error: 'Mã token tùy chỉnh không được chứa khoảng trắng.',
        });
        return;
      }
      if (isOwnerTokenValid(customTokenRaw)) {
        res.status(400).json({
          error: 'Không được dùng trùng với mã Chủ sở hữu.',
        });
        return;
      }
      const existingHash = hashShareToken(customTokenRaw);
      for (const existing of shareTokens.values()) {
        if (existing.revokedAt === null && safeEqualText(existingHash, existing.tokenHash)) {
          res.status(409).json({
            error: 'Mã token này đã tồn tại. Vui lòng nhập mã khác.',
          });
          return;
        }
      }
      rawShareToken = customTokenRaw;
    } else {
      rawShareToken = generateShareTokenValue(scope);
    }

    const durationMs = DURATION_OPTIONS_MS[durationKey];
    const now = Date.now();
    const id = crypto.randomBytes(8).toString('hex');

    const record: ShareTokenRecord = {
      id,
      label,
      hint: rawShareToken.slice(-4),
      scope,
      tokenHash: hashShareToken(rawShareToken),
      createdAt: now,
      expiresAt: durationMs === null ? null : now + durationMs,
      revokedAt: null,
      useCount: 0,
      lastUsedAt: null,
    };

    shareTokens.set(id, record);
    saveAuthStore();

    // Trả về token gốc duy nhất một lần lúc tạo để Chủ sở hữu sao chép mã và đường dẫn mời
    res.status(201).json({
      tokenValue: rawShareToken,
      token: serializeShareToken(record),
    });
  });

  // Chỉ Chủ sở hữu: tạo hàng loạt token chia sẻ theo danh sách tên tài khoản (tối đa 50 tài khoản/lần)
  app.post('/api/owner/tokens/batch', requireOwner, (req, res) => {
    const rawInput = Array.isArray(req.body?.labels)
      ? req.body.labels.filter((item: unknown): item is string => typeof item === 'string')
      : typeof req.body?.labels === 'string'
        ? req.body.labels.split(/[\r\n,;]+/)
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
      res.status(400).json({ error: 'Vui lòng nhập ít nhất 1 tên tài khoản hợp lệ.' });
      return;
    }
    if (labels.length > 50) {
      res.status(400).json({ error: 'Mỗi lần chỉ tạo tối đa 50 tài khoản. Vui lòng chia nhỏ danh sách.' });
      return;
    }

    const scope: TokenScope = req.body?.scope === 'transfer' ? 'transfer' : 'all';
    const durationKey =
      typeof req.body?.duration === 'string' && req.body.duration in DURATION_OPTIONS_MS
        ? req.body.duration
        : '24h';
    const durationMs = DURATION_OPTIONS_MS[durationKey];
    const now = Date.now();

    const activeHashes = new Set<string>();
    for (const existing of shareTokens.values()) {
      if (existing.revokedAt === null && (existing.expiresAt === null || existing.expiresAt > now)) {
        activeHashes.add(existing.tokenHash);
      }
    }

    const created: { tokenValue: string; token: ReturnType<typeof serializeShareToken> }[] = [];
    for (const label of labels) {
      let rawShareToken = '';
      let tokenHash = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateShareTokenValue(scope);
        const hash = hashShareToken(candidate);
        if (!activeHashes.has(hash)) {
          rawShareToken = candidate;
          tokenHash = hash;
          activeHashes.add(hash);
          break;
        }
      }
      if (!rawShareToken) continue;

      let id = crypto.randomBytes(8).toString('hex');
      while (shareTokens.has(id)) {
        id = crypto.randomBytes(8).toString('hex');
      }

      const record: ShareTokenRecord = {
        id,
        label,
        hint: rawShareToken.slice(-4),
        scope,
        tokenHash,
        createdAt: now,
        expiresAt: durationMs === null ? null : now + durationMs,
        revokedAt: null,
        useCount: 0,
        lastUsedAt: null,
      };

      shareTokens.set(id, record);
      created.push({
        tokenValue: rawShareToken,
        token: serializeShareToken(record),
      });
    }

    saveAuthStore();
    res.status(201).json({
      created,
      skippedCount,
    });
  });

  // Chỉ Chủ sở hữu: thu hồi token chia sẻ (đá ngay mọi phiên khách đang dùng token đó)
  app.delete('/api/owner/tokens/:id', requireOwner, (req, res) => {
    const id = String(req.params.id || '');
    const record = shareTokens.get(id);
    if (!record) {
      res.status(404).json({ error: 'Không tìm thấy token cần thu hồi.' });
      return;
    }

    record.revokedAt = Date.now();
    for (const [sessionKey, session] of activeSessions.entries()) {
      if (session.shareTokenId === id) {
        activeSessions.delete(sessionKey);
      }
    }
    saveAuthStore();

    res.json({
      ok: true,
      token: serializeShareToken(record),
    });
  });

  // Dữ liệu cổng: tách biệt hoàn toàn theo từng token (owner hoặc token:<id>)
  app.get('/api/portals', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    res.json({ portals: getMergedPortals(wsKey) });
  });

  // Thêm cổng mới (chỉ lưu trong không gian riêng của token đang đăng nhập)
  app.post('/api/portals', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspacePortals(wsKey);

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    if (!rawName || rawName.length > 40) {
      res.status(400).json({ error: 'Vui lòng nhập tên/mã cổng hợp lệ (1–40 ký tự).' });
      return;
    }
    const id = makePortalId(rawName);
    if (!id) {
      res.status(400).json({ error: 'Mã cổng chỉ nên chứa chữ cái hoặc chữ số.' });
      return;
    }
    if (findBasePortal(wsKey, id)) {
      res.status(409).json({ error: `Cổng "${rawName.toUpperCase()}" đã tồn tại trong danh sách của bạn.` });
      return;
    }

    const ratingRaw = typeof body.rating === 'string' ? body.rating : 'Trung bình';
    if (!VALID_RATINGS.has(ratingRaw as PortalRating)) {
      res.status(400).json({ error: 'Mức xếp loại không hợp lệ.' });
      return;
    }

    const normalizedRate = normalizeRateInput(typeof body.rate === 'string' ? body.rate : '70');
    if (!normalizedRate) {
      res.status(400).json({ error: 'Tỷ lệ phần trăm cần nằm trong khoảng 0 đến 100%.' });
      return;
    }

    const cleanedScore = String(typeof body.score === 'string' ? body.score : '7').trim().replace(',', '.');
    const numScore = Number(cleanedScore);
    if (!cleanedScore || !Number.isFinite(numScore) || numScore < 0 || numScore > 10) {
      res.status(400).json({ error: 'Điểm tham khảo cần nằm trong khoảng 0 đến 10.' });
      return;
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

    ws.customPortals.set(id, created);
    ws.overrides.set(id, {
      updatedAt: Date.now(),
      updatedBy: getActorDisplayName(req.session),
    });
    savePortalsStore();

    res.status(201).json({
      portal: getMergedPortal(wsKey, created),
      portals: getMergedPortals(wsKey),
    });
  });

  // Xóa cổng tự thêm trong không gian riêng của token hiện tại
  app.delete('/api/portals/:id', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspacePortals(wsKey);
    const id = String(req.params.id || '').trim().toLowerCase();
    if (!ws.customPortals.has(id)) {
      res.status(404).json({ error: 'Chỉ có thể xóa các cổng được thêm mới trong phiên của bạn.' });
      return;
    }
    ws.customPortals.delete(id);
    ws.overrides.delete(id);
    savePortalsStore();
    res.json({ portals: getMergedPortals(wsKey) });
  });

  // Chỉnh sửa trạng thái cổng — tách biệt hoàn toàn theo từng token
  app.patch('/api/portals/:id', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspacePortals(wsKey);

    const id = String(req.params.id || '').trim();
    const base = findBasePortal(wsKey, id);
    if (!base) {
      res.status(404).json({ error: 'Không tìm thấy mã cổng cần chỉnh sửa.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const existing = ws.overrides.get(id);
    const nextOverride: PortalOverride = {
      ...(existing || {}),
      updatedAt: Date.now(),
      updatedBy: getActorDisplayName(req.session),
    };

    if ('flagged' in body) {
      if (typeof body.flagged !== 'boolean') {
        res.status(400).json({ error: 'Trạng thái Không OK không hợp lệ.' });
        return;
      }
      nextOverride.flagged = body.flagged;
      if (!body.flagged && !('flagReason' in body)) {
        nextOverride.flagReason = '';
      }
    }

    if ('flagReason' in body) {
      if (typeof body.flagReason !== 'string') {
        res.status(400).json({ error: 'Lý do Không OK không hợp lệ.' });
        return;
      }
      nextOverride.flagReason = body.flagReason.trim().slice(0, 200);
    }

    if ('rating' in body) {
      if (typeof body.rating !== 'string' || !VALID_RATINGS.has(body.rating as PortalRating)) {
        res.status(400).json({ error: 'Mức xếp loại không hợp lệ.' });
        return;
      }
      nextOverride.rating = body.rating as PortalRating;
    }

    if ('rate' in body) {
      if (typeof body.rate !== 'string') {
        res.status(400).json({ error: 'Tỷ lệ phần trăm không hợp lệ.' });
        return;
      }
      const normalized = normalizeRateInput(body.rate);
      if (!normalized) {
        res.status(400).json({ error: 'Tỷ lệ phần trăm cần nằm trong khoảng 0 đến 100%.' });
        return;
      }
      nextOverride.rate = normalized;
    }

    if ('score' in body) {
      if (typeof body.score !== 'string') {
        res.status(400).json({ error: 'Điểm tham khảo không hợp lệ.' });
        return;
      }
      const cleanedScore = body.score.trim().replace(',', '.');
      const numScore = Number(cleanedScore);
      if (!cleanedScore || !Number.isFinite(numScore) || numScore < 0 || numScore > 10) {
        res.status(400).json({ error: 'Điểm tham khảo cần nằm trong khoảng 0 đến 10.' });
        return;
      }
      nextOverride.score = String(Math.round(numScore * 10) / 10);
    }

    if ('note' in body) {
      if (typeof body.note !== 'string') {
        res.status(400).json({ error: 'Ghi chú không hợp lệ.' });
        return;
      }
      nextOverride.note = body.note.trim().slice(0, 240) || 'Chưa có ghi chú';
    }

    ws.overrides.set(id, nextOverride);
    savePortalsStore();

    res.json({
      portal: getMergedPortal(wsKey, base),
      portals: getMergedPortals(wsKey),
    });
  });

  // Khôi phục một cổng về dữ liệu gốc (chỉ trong không gian của token hiện tại)
  app.post('/api/portals/:id/reset', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspacePortals(wsKey);

    const id = String(req.params.id || '').trim();
    const base = findBasePortal(wsKey, id);
    if (!base) {
      res.status(404).json({ error: 'Không tìm thấy mã cổng cần khôi phục.' });
      return;
    }

    ws.overrides.delete(id);
    savePortalsStore();

    res.json({
      portal: getMergedPortal(wsKey, base),
      portals: getMergedPortals(wsKey),
    });
  });

  // Khôi phục toàn bộ cổng về dữ liệu gốc (chỉ trong không gian của token hiện tại)
  app.post('/api/portals/reset-all', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspacePortals(wsKey);
    ws.overrides.clear();
    savePortalsStore();
    res.json({ portals: getMergedPortals(wsKey) });
  });

  // Domain uy tín riêng theo từng token (mỗi token chỉnh riêng, không đồng bộ nhau)
  app.get('/api/config/official-domain', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    res.json({ officialDomain: ws.officialDomain });
  });

  app.put('/api/config/official-domain', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    const normalized = normalizeOfficialDomain(rawDomain);
    if (!normalized) {
      res.status(400).json({
        error: 'Domain không hợp lệ. Vui lòng nhập đúng tên miền (ví dụ: v79.com hoặc https://v79.com).',
      });
      return;
    }

    const rawLabel = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
    const rawNote = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    ws.officialDomain = {
      domain: normalized.domain,
      url: normalized.url,
      label: rawLabel.slice(0, 80) || 'Cổng tổng duy nhất',
      note: rawNote.slice(0, 200),
      updatedAt: Date.now(),
    };
    saveSiteConfig();
    res.json({ officialDomain: ws.officialDomain });
  });

  app.delete('/api/config/official-domain', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    ws.officialDomain = null;
    saveSiteConfig();
    res.json({ officialDomain: null });
  });

  // Banner quảng cáo riêng theo từng token (cả Admin và người dùng token đều tự up riêng)
  app.get('/api/config/promo-banner', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    res.json({ promoBanner: ws.promoBanner });
  });

  app.put(
    '/api/config/promo-banner',
    requireAuth,
    express.json({ limit: '1.5mb' }),
    (req: AuthedRequest, res) => {
      if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
        res.status(403).json({
          error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
        });
        return;
      }
      const rawImage = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : '';
      const rawTarget = typeof req.body?.targetUrl === 'string' ? req.body.targetUrl : '';
      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const enabled = req.body?.enabled !== false;

      const safeImage = normalizePromoImageUrl(rawImage);
      if (!safeImage) {
        res.status(400).json({
          error: 'Ảnh banner không hợp lệ hoặc quá lớn. Vui lòng chọn ảnh PNG/JPG/WebP/GIF (dưới ~700KB sau nén) hoặc dán link ảnh https://.',
        });
        return;
      }

      const normalizedTarget = normalizeOfficialDomain(rawTarget);
      if (!normalizedTarget) {
        res.status(400).json({
          error: 'Link domain đích không hợp lệ. Ví dụ: v79.com hoặc https://v79.com.',
        });
        return;
      }

      const wsKey = resolveWorkspaceKey(req, res);
      if (!wsKey) return;
      const ws = ensureWorkspaceSite(wsKey);
      ws.promoBanner = {
        enabled,
        imageUrl: safeImage,
        targetUrl: normalizedTarget.url,
        domain: normalizedTarget.domain,
        title: rawTitle.slice(0, 120),
        updatedAt: Date.now(),
      };
      saveSiteConfig();
      res.json({ promoBanner: ws.promoBanner });
    }
  );

  app.delete('/api/config/promo-banner', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    ws.promoBanner = null;
    saveSiteConfig();
    res.json({ promoBanner: null });
  });

  // Cấu hình Check tài khoản riêng theo từng token
  app.get('/api/config/account-check', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    res.json({ accountCheck: ws.accountCheck });
  });

  app.put(
    '/api/config/account-check',
    requireAuth,
    express.json({ limit: '256kb' }),
    (req: AuthedRequest, res) => {
      if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
        res.status(403).json({
          error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
        });
        return;
      }
      const normalized = normalizeAccountCheckConfig(req.body);
      if (!normalized) {
        res.status(400).json({ error: 'Cấu hình Check tài khoản không hợp lệ.' });
        return;
      }
      normalized.updatedAt = Date.now();
      const wsKey = resolveWorkspaceKey(req, res);
      if (!wsKey) return;
      const ws = ensureWorkspaceSite(wsKey);
      ws.accountCheck = normalized;
      saveSiteConfig();
      res.json({ accountCheck: ws.accountCheck });
    }
  );

  app.delete('/api/config/account-check', requireAuth, (req: AuthedRequest, res) => {
    if (req.session?.scope === 'transfer' && req.session.role !== 'owner') {
      res.status(403).json({
        error: 'Token này chỉ được phép truy cập trang Chuyển điểm V79.',
      });
      return;
    }
    const wsKey = resolveWorkspaceKey(req, res);
    if (!wsKey) return;
    const ws = ensureWorkspaceSite(wsKey);
    ws.accountCheck = null;
    saveSiteConfig();
    res.json({ accountCheck: null });
  });

  // Chỉ Chủ sở hữu: lấy cấu hình bảo vệ link gốc & domain chia sẻ thay thế
  app.get('/api/owner/link-guard', requireOwner, (_req, res) => {
    if (!linkGuardConfig.entrySlug) {
      linkGuardConfig.entrySlug = generateEntrySlug();
      linkGuardConfig.updatedAt = Date.now();
      saveSiteConfig();
    }
    res.json({ linkGuard: linkGuardConfig });
  });

  // Chỉ Chủ sở hữu: cập nhật chế độ chặn truy cập trực tiếp /, mã cửa bí mật & domain mời thay thế
  app.put('/api/owner/link-guard', requireOwner, (req, res) => {
    const enabled = Boolean(req.body?.enabled);
    const rawSlug = typeof req.body?.entrySlug === 'string' ? req.body.entrySlug : linkGuardConfig.entrySlug;
    const slug = normalizeEntrySlug(rawSlug);
    if (!slug) {
      res.status(400).json({
        error: 'Mã đường dẫn bí mật cần dài 6–48 ký tự, chỉ gồm chữ thường a-z, số 0-9, gạch nối (-) hoặc gạch dưới (_).',
      });
      return;
    }

    const rawShareBase = typeof req.body?.shareBaseUrl === 'string' ? req.body.shareBaseUrl : '';
    const shareBase = normalizeShareBaseUrl(rawShareBase);
    if (shareBase === null) {
      res.status(400).json({
        error: 'Domain thay thế không hợp lệ. Ví dụ đúng: https://tenmien-rieng.com',
      });
      return;
    }

    linkGuardConfig = {
      enabled,
      entrySlug: slug,
      shareBaseUrl: shareBase,
      updatedAt: Date.now(),
    };
    saveSiteConfig();
    setGateCookie(req, res);
    res.json({ linkGuard: linkGuardConfig });
  });

  // Chỉ Chủ sở hữu: đổi mã đường dẫn bí mật mới (vô hiệu hóa mọi link cửa cũ)
  app.post('/api/owner/link-guard/rotate', requireOwner, (req, res) => {
    linkGuardConfig = {
      ...linkGuardConfig,
      entrySlug: generateEntrySlug(),
      updatedAt: Date.now(),
    };
    saveSiteConfig();
    setGateCookie(req, res);
    res.json({ linkGuard: linkGuardConfig });
  });

  // Cổng vào bí mật: /g/<entrySlug> cấp cookie HttpOnly rồi chuyển tiếp SPA (giữ nguyên #ma=... để tự xác thực token)
  app.get('/g/:slug', (req, res, next) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!linkGuardConfig.entrySlug || !safeEqualText(slug, linkGuardConfig.entrySlug)) {
      res.status(404).type('html').send(NEUTRAL_404_HTML);
      return;
    }
    setGateCookie(req, res);
    next();
  });

  // Chặn người ngoài mở trực tiếp / hoặc đường dẫn lạ khi bật chế độ bảo vệ link gốc
  app.use((req, res, next) => {
    if (!linkGuardConfig.enabled) {
      next();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const p = req.path || '/';
    if (
      p.startsWith('/api/') ||
      p.startsWith('/@') ||
      p.startsWith('/src/') ||
      p.startsWith('/node_modules/') ||
      p.startsWith('/assets/') ||
      p.startsWith('/public/') ||
      p.startsWith('/g/') ||
      STATIC_EXT_RE.test(p)
    ) {
      next();
      return;
    }
    const accept = String(req.headers.accept || '');
    if (!accept.includes('text/html')) {
      next();
      return;
    }
    if (getSessionFromRequest(req) || hasValidGateCookie(req)) {
      next();
      return;
    }
    res.status(404).type('html').send(NEUTRAL_404_HTML);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
