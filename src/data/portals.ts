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

export const DEFAULT_ACCOUNT_CHECK_CONFIG: AccountCheckConfig = {
  heading: 'Check tài khoản',
  subtitle: 'Nhập tên tài khoản để kiểm tra trạng thái và nhận thông báo ngay.',
  placeholder: 'Nhập tên tài khoản (ví dụ: khachhang, vip888)...',
  buttonLabel: 'Check tài khoản',
  delayMinMs: 1200,
  delayMaxMs: 2400,
  defaultTitle: 'Tài khoản hợp lệ',
  defaultMessage: 'Không có cảnh báo bất thường cho tài khoản này. Bạn có thể tiếp tục sử dụng bình thường.',
  defaultTone: 'info',
  rules: [],
  updatedAt: 0,
};

export interface LookupHistoryEntry {
  id: string;
  portalId: string;
  portalName: string;
  country: string;
  rating: PortalRating;
  rate: string;
  score: string;
  checkedAt: string;
}

export type LiveGridStyle = 'mesh' | 'dots' | 'diagonal';

export interface AppSettings {
  theme: 'dark' | 'light';
  typewriterEffect: boolean;
  showDisclaimer: boolean;
  sidebarCollapsed: boolean;
  liveGrid: boolean;
  liveGridStyle: LiveGridStyle;
  liveGridOpacity: number;
  liveDesaturate: number;
  liveDim: number;
  hideLogo?: boolean;
}

export type SortField = 'name' | 'rating' | 'score' | 'rate' | 'country';
export type SortDirection = 'asc' | 'desc';

export const RATING_ORDER: Record<PortalRating, number> = {
  'Tốt': 4,
  'Cao': 3,
  'Trung bình': 2,
  'Kém': 1,
};

export const RATING_OPTIONS: PortalRating[] = ['Tốt', 'Cao', 'Trung bình', 'Kém'];

export const STORAGE_KEYS = {
  history: 'tra_cuu_cong_lich_su_v1',
  settings: 'tra_cuu_cong_cai_dat_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  typewriterEffect: true,
  showDisclaimer: true,
  sidebarCollapsed: false,
  liveGrid: false,
  liveGridStyle: 'mesh',
  liveGridOpacity: 32,
  liveDesaturate: 0,
  liveDim: 0,
  hideLogo: false,
};

export function parseNumericValue(raw: string): number {
  const cleaned = raw.replace(',', '.').replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function extractCountries(portals: PortalRecord[]): string[] {
  const set = new Set<string>();
  for (const portal of portals) {
    for (const part of portal.country.split(',')) {
      const trimmed = part.trim();
      if (trimmed) set.add(trimmed);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
}

export function getRatingToneClass(rating: PortalRating): string {
  switch (rating) {
    case 'Tốt':
      return 'text-[var(--tone-good)]';
    case 'Cao':
      return 'text-[var(--tone-high)]';
    case 'Trung bình':
      return 'text-[var(--tone-mid)]';
    case 'Kém':
      return 'text-[var(--tone-bad)]';
  }
}

export function getRatingBarColor(rating: PortalRating): string {
  switch (rating) {
    case 'Tốt':
      return 'bg-[var(--tone-good)]';
    case 'Cao':
      return 'bg-[var(--tone-high)]';
    case 'Trung bình':
      return 'bg-[var(--tone-mid)]';
    case 'Kém':
      return 'bg-[var(--tone-bad)]';
  }
}

export function getRatingHexColor(rating: PortalRating, theme: 'dark' | 'light'): string {
  if (theme === 'light') {
    switch (rating) {
      case 'Tốt':
        return '#0d7a55';
      case 'Cao':
        return '#1d4ed8';
      case 'Trung bình':
        return '#a46b0c';
      case 'Kém':
        return '#be123c';
    }
  }
  switch (rating) {
    case 'Tốt':
      return '#32d69a';
    case 'Cao':
      return '#6ea8ff';
    case 'Trung bình':
      return '#e8b65c';
    case 'Kém':
      return '#ff5b76';
  }
}

export type SeverityLevel = 'critical' | 'warning' | 'caution' | 'high' | 'safe';

export interface PortalSeverity {
  level: SeverityLevel;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  colorClass: string;
  softBgClass: string;
  borderClass: string;
}

export function isCriticalPortal(portal: PortalRecord): boolean {
  return Boolean(portal.flagged) || parseNumericValue(portal.rate) < 60;
}

export function getPortalSeverity(portal: PortalRecord): PortalSeverity {
  const rateNum = parseNumericValue(portal.rate);
  if (portal.flagged) {
    return {
      level: 'critical',
      label: 'Rủi ro cao — khuyến nghị tránh',
      shortLabel: 'Không OK',
      headline: 'CẢNH BÁO RỦI RO CAO — NÊN TRÁNH',
      description: portal.flagReason?.trim()
        ? `Máy chủ hiện đặt tại ${portal.country}. Ghi nhận tình trạng: ${portal.flagReason.trim()}. Khuyến nghị người dùng chủ động tránh truy cập.`
        : `Máy chủ hiện đặt tại ${portal.country}. Cổng đang phát sinh bất ổn về độ bảo mật và khả năng vận hành (${portal.note}), khuyến nghị nên tránh để hạn chế rủi ro.`,
      colorClass: 'text-[var(--tone-bad)]',
      softBgClass: 'bg-[var(--tone-bad-soft)]',
      borderClass: 'border-[var(--tone-bad-border)]',
    };
  }
  if (rateNum < 60) {
    return {
      level: 'critical',
      label: 'Tỷ lệ thấp — khuyến nghị tránh',
      shortLabel: 'Nguy cơ cao',
      headline: 'CẢNH BÁO RỦI RO MẠNH — NÊN TRÁNH',
      description: `Máy chủ hiện đặt tại ${portal.country}. Tỷ lệ trả ghi nhận chỉ đạt ${portal.rate} (dưới ngưỡng an toàn 60%), độ ổn định kém. Khuyến nghị nên tránh trong thời điểm hiện tại.`,
      colorClass: 'text-[var(--tone-bad)]',
      softBgClass: 'bg-[var(--tone-bad-soft)]',
      borderClass: 'border-[var(--tone-bad-border)]',
    };
  }
  if (portal.rating === 'Kém') {
    return {
      level: 'warning',
      label: 'Chưa ổn định — khuyến nghị tránh',
      shortLabel: 'Cảnh báo',
      headline: 'CẢNH BÁO CHẤT LƯỢNG KÉM — NÊN TRÁNH',
      description: `Máy chủ hiện đặt tại ${portal.country}. Đánh giá tổng thể ở mức Kém (${portal.note}). Khuyến nghị nên tránh hoặc cân nhắc kỹ trước khi nạp rút.`,
      colorClass: 'text-[var(--tone-bad)]',
      softBgClass: 'bg-[var(--tone-bad-soft)]',
      borderClass: 'border-[var(--tone-bad-border)]',
    };
  }
  if (portal.rating === 'Trung bình') {
    return {
      level: 'caution',
      label: 'Cần theo dõi thêm',
      shortLabel: 'Theo dõi',
      headline: 'MỨC ĐỘ TRUNG BÌNH',
      description: `Máy chủ hiện đặt tại ${portal.country}. Chỉ số vận hành và tỷ lệ trả ở mức trung bình, nên theo dõi thêm tốc độ nạp rút trước khi sử dụng lâu dài.`,
      colorClass: 'text-[var(--tone-mid)]',
      softBgClass: 'bg-[var(--tone-mid-soft)]',
      borderClass: 'border-[var(--border-hairline)]',
    };
  }
  if (portal.rating === 'Cao') {
    return {
      level: 'high',
      label: 'Chỉ số cao — ổn định',
      shortLabel: 'Ổn định khá',
      headline: 'CHỈ SỐ CAO — HOẠT ĐỘNG ỔN ĐỊNH',
      description: `Máy chủ hiện đặt tại ${portal.country}. Có độ nhả cao, độ bảo mật cao và thông tin nạp rút ổn định.`,
      colorClass: 'text-[var(--tone-high)]',
      softBgClass: 'bg-[var(--tone-high-soft)]',
      borderClass: 'border-[var(--border-hairline)]',
    };
  }
  return {
    level: 'safe',
    label: 'Rất ổn định',
    shortLabel: 'Ổn định',
    headline: 'TRẠNG THÁI RẤT ỔN ĐỊNH',
    description: `Máy chủ hiện đặt tại ${portal.country}. Có độ nhả cao, độ bảo mật cao và thông tin nạp rút ổn định.`,
    colorClass: 'text-[var(--tone-good)]',
    softBgClass: 'bg-[var(--tone-good-soft)]',
    borderClass: 'border-[var(--border-hairline)]',
  };
}

export function formatVietnameseDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua nếu bộ nhớ đầy
  }
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function downloadPortalsCsv(portals: PortalRecord[]): void {
  const headers = [
    'Mã cổng',
    'Trạng thái',
    'Lý do Không OK',
    'Thời gian hoạt động',
    'Quốc gia',
    'Đánh giá',
    'Điểm (trên 10)',
    'Ghi chú',
    'Tỷ lệ tham khảo',
  ];
  const rows = portals.map((p) =>
    [
      p.name.toUpperCase(),
      p.flagged ? 'Không OK' : 'Bình thường',
      p.flagReason || '',
      p.years,
      p.country,
      p.rating,
      p.score,
      p.note,
      p.rate,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  const bom = '\uFEFF';
  const csv = bom + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'danh-sach-cong-thong-tin.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
