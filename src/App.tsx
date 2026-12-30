import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import {
  Search,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Sun,
  Moon,
  OctagonAlert,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  Clock,
  ChevronRight,
  X,
  Lock,
  KeyRound,
  Loader2,
  Globe,
  ExternalLink,
  Grid3x3,
  EyeOff,
  Eye,
  BookOpenCheck,
  ArrowRight,
  RefreshCw,
  Layers,
  UserCheck,
  ArrowLeftRight,
  Zap,
} from './components/Icons3D';
import vipLobbyHeroBg from './assets/images/vip_lobby_hero_bg_1798620132168.jpg';
import vipVaultCardBg from './assets/images/vip_vault_card_bg_1798620132337.jpg';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  RATING_OPTIONS,
  RATING_ORDER,
  PortalRecord,
  OfficialDomainConfig,
  LinkGuardConfig,
  PromoBannerConfig,
  AccountCheckConfig,
  DEFAULT_ACCOUNT_CHECK_CONFIG,
  PortalRating,
  LookupHistoryEntry,
  AppSettings,
  SortField,
  SortDirection,
  parseNumericValue,
  extractCountries,
  getRatingToneClass,
  getRatingHexColor,
  isCriticalPortal,
  formatVietnameseDateTime,
  loadFromStorage,
  saveToStorage,
  downloadPortalsCsv,
} from './data/portals';
import { Sidebar, NavSection } from './components/Sidebar';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { ResultModal } from './components/ResultModal';
import { CountryFlag } from './components/CountryFlag';
import { TokenGate, AuthMode, UserRole, TokenScope } from './components/TokenGate';
import { ShareTokenManager, ShareTokenItem } from './components/ShareTokenManager';
import { PortalStatusManager } from './components/PortalStatusManager';
import { OfficialDomainCard } from './components/OfficialDomainCard';
import { LinkGuardCard } from './components/LinkGuardCard';
import { TransferPoints } from './components/TransferPoints';
import { ScamAwarenessDemo } from './components/ScamAwarenessDemo';
import { CleanPresentationMode } from './components/CleanPresentationMode';
import { NodeNetworkBackdrop } from './components/NodeNetworkBackdrop';
import { PromoBannerCard } from './components/PromoBannerCard';
import { BrandLogo, LogoVisibilityProvider } from './components/BrandLogo';
import {
  AccountCheck,
  AccountCheckResult,
  matchAccountRule,
} from './components/AccountCheck';
import { AccountCheckManagerCard } from './components/AccountCheckManagerCard';
import { LookupLoadingOverlay, LookupJob } from './components/LookupLoadingOverlay';
import { BouncingDots } from './components/BouncingDots';
import {
  fireSweetAlert,
  confirmSweetAlert,
  NotificationInput,
  ToastTone,
} from './utils/swal';

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Tổng quan',
  check: 'Kiểm tra cổng',
  'account-check': 'Check tài khoản',
  database: 'Cơ sở dữ liệu',
  transfer: 'Chuyển điểm',
  simulation: 'Mô phỏng cảnh báo',
  history: 'Lịch sử tra cứu',
  settings: 'CH',
};

function RatingText({
  rating,
  critical = false,
}: {
  rating: PortalRating;
  critical?: boolean;
}) {
  const Icon = critical
    ? OctagonAlert
    : rating === 'Tốt'
      ? ShieldCheck
      : rating === 'Cao'
        ? TrendingUp
        : rating === 'Kém'
          ? ShieldAlert
          : AlertTriangle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
        critical ? 'text-[var(--tone-bad)]' : getRatingToneClass(rating)
      }`}
    >
      <Icon className={`shrink-0 ${critical ? 'w-4 h-4 stroke-[2.3]' : 'w-3.5 h-3.5'}`} />
      <span>{critical ? `${rating} · Nguy cơ cao` : rating}</span>
    </span>
  );
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const raw = loadFromStorage<unknown>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    const safe = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<AppSettings>) : {};
    return { ...DEFAULT_SETTINGS, ...safe };
  });
  const [history, setHistory] = useState<LookupHistoryEntry[]>(() => {
    const raw = loadFromStorage<unknown>(STORAGE_KEYS.history, []);
    return Array.isArray(raw) ? (raw as LookupHistoryEntry[]) : [];
  });

  // Trạng thái xác thực (cookie HttpOnly giữ phiên giữa các tab, Bearer giữ trong bộ nhớ React cho iframe)
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('setup');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('guest');
  const [sessionScope, setSessionScope] = useState<TokenScope>('all');
  const [tokenLabel, setTokenLabel] = useState<string | undefined>(undefined);
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [portals, setPortals] = useState<PortalRecord[]>([]);
  const [officialDomain, setOfficialDomain] = useState<OfficialDomainConfig | null>(null);
  const [promoBanner, setPromoBanner] = useState<PromoBannerConfig | null>(null);
  const [accountCheck, setAccountCheck] = useState<AccountCheckConfig | null>(null);
  const [lastAccountResult, setLastAccountResult] = useState<AccountCheckResult | null>(null);
  const [accountCheckHistory, setAccountCheckHistory] = useState<AccountCheckResult[]>([]);
  const [linkGuard, setLinkGuard] = useState<LinkGuardConfig | null>(null);
  const [portalsLoading, setPortalsLoading] = useState(false);
  const [ownerTokens, setOwnerTokens] = useState<ShareTokenItem[]>([]);
  const [ownerTokensLoading, setOwnerTokensLoading] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('owner');

  const activeWorkspaceTokenId =
    userRole === 'owner' && selectedWorkspaceId !== 'owner' ? selectedWorkspaceId : null;
  const activeWorkspaceTokenRef = useRef<string | null>(activeWorkspaceTokenId);
  activeWorkspaceTokenRef.current = activeWorkspaceTokenId;

  const selectedWorkspaceToken = useMemo(
    () => ownerTokens.find((t) => t.id === selectedWorkspaceId) ?? null,
    [ownerTokens, selectedWorkspaceId]
  );
  const editableShareTokens = useMemo(
    () => ownerTokens.filter((t) => t.scope === 'all'),
    [ownerTokens]
  );

  const [isStandaloneTransfer, setIsStandaloneTransfer] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('view') === 'chuyen-diem'
  );
  const [activeSection, setActiveSection] = useState<NavSection>(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'chuyen-diem'
      ? 'transfer'
      : 'overview'
  );
  const NAV_ORDER: NavSection[] = [
    'overview',
    'check',
    'account-check',
    'database',
    'transfer',
    'simulation',
    'history',
    'settings',
  ];
  const prevSectionRef = useRef<NavSection>(activeSection);
  const navDirectionRef = useRef<number>(1);
  if (prevSectionRef.current !== activeSection) {
    const prevIdx = NAV_ORDER.indexOf(prevSectionRef.current);
    const nextIdx = NAV_ORDER.indexOf(activeSection);
    navDirectionRef.current = nextIdx >= prevIdx ? 1 : -1;
    prevSectionRef.current = activeSection;
  }
  const [checkQuery, setCheckQuery] = useState('');
  const [checkCountryQuickFilter, setCheckCountryQuickFilter] = useState('');
  const [checkFeedback, setCheckFeedback] = useState<{
    type: 'empty' | 'not-found';
    message: string;
    suggestions?: PortalRecord[];
  } | null>(null);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);

  const [tableSearch, setTableSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState<PortalRating | ''>('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [selectedPortal, setSelectedPortal] = useState<PortalRecord | null>(null);
  const [revealedPortalIds, setRevealedPortalIds] = useState<string[]>([]);
  const [lookupJob, setLookupJob] = useState<LookupJob | null>(null);
  const pendingLookupRef = useRef<{
    portal?: PortalRecord;
    notFoundQuery?: string;
    suggestions?: PortalRecord[];
    accountResult?: AccountCheckResult;
  } | null>(null);
  const lookupSeqRef = useRef(1);
  const [privacyCurtain, setPrivacyCurtain] = useState(false);
  const [showCleanPresentation, setShowCleanPresentation] = useState(false);

  // Đổi mã token trong mục CH
  const [currentTokenInput, setCurrentTokenInput] = useState('');
  const [newTokenInput, setNewTokenInput] = useState('');
  const [rotateStatus, setRotateStatus] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);
  const [rotatingToken, setRotatingToken] = useState(false);
  const [tokensRefreshKey, setTokensRefreshKey] = useState(0);

  const checkInputRef = useRef<HTMLInputElement>(null);

  // Đồng bộ giao diện tối / sáng với lớp dark trên <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveToStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.history, history);
  }, [history]);

  // Kiểm tra trạng thái token trên máy chủ và khôi phục phiên qua cookie HttpOnly (dùng chung khi tách tab riêng)
  useEffect(() => {
    let active = true;
    const hasInviteHash =
      typeof window !== 'undefined' && window.location.hash.startsWith('#ma=');
    // Ẩn ngay mã cửa bí mật /g/... khỏi thanh địa chỉ sau khi máy chủ đã cấp cookie truy cập
    if (
      typeof window !== 'undefined' &&
      !hasInviteHash &&
      window.location.pathname.startsWith('/g/')
    ) {
      window.history.replaceState(null, '', '/' + window.location.search);
    }
    (async () => {
      try {
        const res = await fetch('/api/auth/status', { credentials: 'include' });
        const data = (await res.json()) as {
          mode?: AuthMode;
          authenticated?: boolean;
          role?: UserRole | null;
          scope?: TokenScope | null;
          tokenLabel?: string | null;
        };
        if (!active) return;
        if (data.mode) {
          setAuthMode(data.mode);
        }
        if (!hasInviteHash && data.authenticated && data.role) {
          const restoredScope: TokenScope = data.scope === 'transfer' ? 'transfer' : 'all';
          setUserRole(data.role);
          setSessionScope(restoredScope);
          setTokenLabel(data.tokenLabel ?? undefined);
          setIsAuthenticated(true);
          if (restoredScope === 'transfer' && data.role !== 'owner') {
            setIsStandaloneTransfer(true);
            setActiveSection('transfer');
          }
        }
      } catch {
        // Giữ mặc định setup nếu chưa phản hồi kịp
      } finally {
        if (active) setAuthStatusLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Xóa tạm dữ liệu không gian cũ trước khi nạp không gian khác để không bao giờ trộn lẫn banner/cấu hình
  const clearWorkspaceData = useCallback(() => {
    setPortals([]);
    setOfficialDomain(null);
    setPromoBanner(null);
    setAccountCheck(null);
    setLastAccountResult(null);
    setAccountCheckHistory([]);
    setSelectedPortal(null);
    setRevealedPortalIds([]);
  }, []);

  // Tải danh sách token để Chủ sở hữu chọn và chỉnh cấu hình riêng cho từng token
  const fetchOwnerTokens = useCallback(async (token: string | null) => {
    setOwnerTokensLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/owner/tokens', {
        credentials: 'include',
        cache: 'no-store',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { tokens?: ShareTokenItem[] };
      if (Array.isArray(data.tokens)) {
        setOwnerTokens(data.tokens);
        setSelectedWorkspaceId((curr) =>
          curr === 'owner' || data.tokens!.some((t) => t.id === curr && t.scope === 'all')
            ? curr
            : 'owner'
        );
      }
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    } finally {
      setOwnerTokensLoading(false);
    }
  }, []);

  // Tải danh sách cổng và cấu hình riêng của đúng không gian (owner hoặc từng token) từ máy chủ
  const fetchOfficialDomain = useCallback(
    async (token: string | null, wsTokenId: string | null = null) => {
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (wsTokenId) headers['X-Workspace-Token'] = wsTokenId;
        const res = await fetch('/api/config/official-domain', {
          credentials: 'include',
          cache: 'no-store',
          headers,
        });
        if (!res.ok || activeWorkspaceTokenRef.current !== wsTokenId) return;
        const data = (await res.json()) as { officialDomain?: OfficialDomainConfig | null };
        if (activeWorkspaceTokenRef.current !== wsTokenId) return;
        setOfficialDomain(data.officialDomain ?? null);
      } catch {
        // Giữ trạng thái hiện có nếu mất kết nối tạm thời
      }
    },
    []
  );

  const fetchPromoBanner = useCallback(
    async (token: string | null, wsTokenId: string | null = null) => {
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (wsTokenId) headers['X-Workspace-Token'] = wsTokenId;
        const res = await fetch('/api/config/promo-banner', {
          credentials: 'include',
          cache: 'no-store',
          headers,
        });
        if (!res.ok || activeWorkspaceTokenRef.current !== wsTokenId) return;
        const data = (await res.json()) as { promoBanner?: PromoBannerConfig | null };
        if (activeWorkspaceTokenRef.current !== wsTokenId) return;
        setPromoBanner(data.promoBanner ?? null);
      } catch {
        // Giữ trạng thái hiện có nếu mất kết nối tạm thời
      }
    },
    []
  );

  const fetchAccountCheck = useCallback(
    async (token: string | null, wsTokenId: string | null = null) => {
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (wsTokenId) headers['X-Workspace-Token'] = wsTokenId;
        const res = await fetch('/api/config/account-check', {
          credentials: 'include',
          cache: 'no-store',
          headers,
        });
        if (!res.ok || activeWorkspaceTokenRef.current !== wsTokenId) return;
        const data = (await res.json()) as { accountCheck?: AccountCheckConfig | null };
        if (activeWorkspaceTokenRef.current !== wsTokenId) return;
        setAccountCheck(data.accountCheck ?? null);
      } catch {
        // Giữ trạng thái hiện có nếu mất kết nối tạm thời
      }
    },
    []
  );

  const fetchLinkGuard = useCallback(async (token: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/owner/link-guard', {
        credentials: 'include',
        cache: 'no-store',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { linkGuard?: LinkGuardConfig };
      if (data.linkGuard) setLinkGuard(data.linkGuard);
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }, []);

  const fetchProtectedPortals = useCallback(
    async (token: string | null, silent = false, wsTokenId: string | null = null) => {
      if (!silent) setPortalsLoading(true);
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (wsTokenId) headers['X-Workspace-Token'] = wsTokenId;
        const res = await fetch('/api/portals', {
          credentials: 'include',
          cache: 'no-store',
          headers,
        });
        if (activeWorkspaceTokenRef.current !== wsTokenId) return;
        if (res.status === 404 && wsTokenId) {
          setSelectedWorkspaceId('owner');
          return;
        }
        if (res.status === 403) {
          setPortals([]);
          return;
        }
        if (res.status === 401) {
          setIsAuthenticated(false);
          setSessionToken(null);
          setSessionScope('all');
          setOwnerTokens([]);
          setSelectedWorkspaceId('owner');
          clearWorkspaceData();
          setGateNotice('Mã token của bạn đã bị chủ sở hữu thu hồi hoặc đã hết hạn.');
          return;
        }
        const data = (await res.json()) as { portals?: PortalRecord[] };
        if (activeWorkspaceTokenRef.current !== wsTokenId) return;
        if (Array.isArray(data.portals)) {
          setPortals(data.portals);
          setSelectedPortal((curr) =>
            curr ? data.portals!.find((p) => p.id === curr.id) ?? curr : null
          );
        }
      } catch {
        // Giữ danh sách hiện có nếu mất kết nối tạm thời
      } finally {
        if (!silent) setPortalsLoading(false);
      }
    },
    [clearWorkspaceData]
  );

  useEffect(() => {
    if (isAuthenticated && (userRole === 'owner' || sessionScope === 'all')) {
      void fetchProtectedPortals(sessionToken, false, activeWorkspaceTokenId);
      void fetchOfficialDomain(sessionToken, activeWorkspaceTokenId);
      void fetchPromoBanner(sessionToken, activeWorkspaceTokenId);
      void fetchAccountCheck(sessionToken, activeWorkspaceTokenId);
      if (userRole === 'owner') {
        void fetchLinkGuard(sessionToken);
        void fetchOwnerTokens(sessionToken);
      }
    }
  }, [
    isAuthenticated,
    userRole,
    sessionScope,
    sessionToken,
    activeWorkspaceTokenId,
    fetchProtectedPortals,
    fetchOfficialDomain,
    fetchPromoBanner,
    fetchAccountCheck,
    fetchLinkGuard,
    fetchOwnerTokens,
  ]);

  // Tự động đồng bộ dữ liệu riêng của phiên token/owner đang chọn
  useEffect(() => {
    if (!isAuthenticated || (userRole !== 'owner' && sessionScope !== 'all')) return;
    const syncAll = () => {
      void fetchProtectedPortals(sessionToken, true, activeWorkspaceTokenId);
      void fetchOfficialDomain(sessionToken, activeWorkspaceTokenId);
      void fetchPromoBanner(sessionToken, activeWorkspaceTokenId);
      void fetchAccountCheck(sessionToken, activeWorkspaceTokenId);
    };
    window.addEventListener('focus', syncAll);
    const interval = window.setInterval(syncAll, 15000);
    return () => {
      window.removeEventListener('focus', syncAll);
      window.clearInterval(interval);
    };
  }, [
    isAuthenticated,
    userRole,
    sessionScope,
    sessionToken,
    activeWorkspaceTokenId,
    fetchProtectedPortals,
    fetchOfficialDomain,
    fetchPromoBanner,
    fetchAccountCheck,
  ]);

  // Kiểm tra lại phiên khách khi quay lại tab để áp dụng thu hồi tức thì
  useEffect(() => {
    if (!isAuthenticated || userRole !== 'guest') return;
    const recheck = async () => {
      try {
        const headers: Record<string, string> = {};
        if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
        const res = await fetch('/api/auth/status', {
          credentials: 'include',
          headers,
        });
        const data = (await res.json()) as { authenticated?: boolean };
        if (!data.authenticated) {
          setIsAuthenticated(false);
          setSessionToken(null);
          setSessionScope('all');
          setOwnerTokens([]);
          setSelectedWorkspaceId('owner');
          clearWorkspaceData();
          setGateNotice('Mã token chia sẻ của bạn đã bị chủ sở hữu thu hồi hoặc đã hết hạn.');
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      }
    };
    const onFocus = () => void recheck();
    window.addEventListener('focus', onFocus);
    const interval = window.setInterval(onFocus, 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
    };
  }, [isAuthenticated, sessionToken, userRole, clearWorkspaceData]);

  // Phím tắt "/" để tập trung nhanh vào ô kiểm tra
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && privacyCurtain) {
        setPrivacyCurtain(false);
        return;
      }
      if (
        isAuthenticated &&
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        if (activeSection === 'overview' || activeSection === 'check') {
          e.preventDefault();
          checkInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeSection, isAuthenticated, privacyCurtain]);

  const showToast = useCallback((input: string | NotificationInput) => {
    fireSweetAlert(input);
  }, []);

  const handleToggleTheme = () => {
    setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleLogout = async (notice?: string) => {
    const current = sessionToken;
    const stayOnTransferUrl =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('view') === 'chuyen-diem';
    setIsAuthenticated(false);
    setSessionToken(null);
    setUserRole('guest');
    setSessionScope('all');
    setTokenLabel(undefined);
    setOwnerTokens([]);
    setSelectedWorkspaceId('owner');
    clearWorkspaceData();
    setLinkGuard(null);
    setIsStandaloneTransfer(stayOnTransferUrl);
    setActiveSection(stayOnTransferUrl ? 'transfer' : 'overview');
    setRotateStatus(null);
    setCurrentTokenInput('');
    setNewTokenInput('');
    setGateNotice(notice ?? null);
    try {
      const headers: Record<string, string> = {};
      if (current) headers.Authorization = `Bearer ${current}`;
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    }
  };

  const handleRotateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || userRole !== 'owner') return;
    if (!currentTokenInput.trim() || newTokenInput.trim().length < 6) {
      setRotateStatus({
        type: 'error',
        message: 'Nhập mã Chủ sở hữu hiện tại và mã mới tối thiểu 6 ký tự.',
      });
      return;
    }

    setRotatingToken(true);
    setRotateStatus(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      const res = await fetch('/api/owner/rotate', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          currentToken: currentTokenInput,
          newToken: newTokenInput.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        sessionToken?: string;
        error?: string;
      };
      if (!res.ok || !data.sessionToken) {
        setRotateStatus({
          type: 'error',
          message: data.error || 'Không thể đổi mã token. Vui lòng thử lại.',
        });
        return;
      }
      setSessionToken(data.sessionToken);
      setCurrentTokenInput('');
      setNewTokenInput('');
      setRotateStatus({
        type: 'success',
        message: 'Đã cập nhật mã token mới và làm mới phiên truy cập.',
      });
      showToast('Đã đổi mã token truy cập thành công.');
    } catch {
      setRotateStatus({
        type: 'error',
        message: 'Lỗi kết nối máy chủ khi đổi mã token.',
      });
    } finally {
      setRotatingToken(false);
    }
  };

  const stats = useMemo(() => {
    const total = portals.length;
    const good = portals.filter((p) => p.rating === 'Tốt').length;
    const high = portals.filter((p) => p.rating === 'Cao').length;
    const medium = portals.filter((p) => p.rating === 'Trung bình').length;
    const poor = portals.filter((p) => p.rating === 'Kém').length;
    const flaggedCount = portals.filter((p) => Boolean(p.flagged)).length;
    const criticalPortals = portals
      .filter((p) => isCriticalPortal(p))
      .sort((a, b) => {
        if (Boolean(a.flagged) !== Boolean(b.flagged)) return a.flagged ? -1 : 1;
        return parseNumericValue(a.rate) - parseNumericValue(b.rate);
      });
    const avgRate =
      total > 0
        ? Math.round(
            (portals.reduce((acc, p) => acc + parseNumericValue(p.rate), 0) / total) * 10
          ) / 10
        : 0;
    const pctOf = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);
    return {
      total,
      good,
      high,
      medium,
      poor,
      flaggedCount,
      criticalPortals,
      avgRate,
      goodHighPct: pctOf(good + high),
      mediumPct: pctOf(medium),
      poorPct: pctOf(poor),
    };
  }, [portals]);

  const countries = useMemo(() => extractCountries(portals), [portals]);

  const quickPickPortals = useMemo(() => {
    if (!checkCountryQuickFilter) return portals;
    return portals.filter((p) => p.country.includes(checkCountryQuickFilter));
  }, [portals, checkCountryQuickFilter]);

  const autocompleteMatches = useMemo(() => {
    const q = checkQuery.trim().toLowerCase();
    if (!q) return [];
    return portals
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [checkQuery, portals]);

  const filteredPortals = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const list = portals.filter((p) => {
      const matchesText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q);
      const matchesCountry = !countryFilter || p.country.includes(countryFilter);
      const matchesRating = !ratingFilter || p.rating === ratingFilter;
      return matchesText && matchesCountry && matchesRating;
    });

    return [...list].sort((a, b) => {
      let compare = 0;
      switch (sortField) {
        case 'name':
          compare = a.name.localeCompare(b.name, 'vi');
          break;
        case 'country':
          compare = a.country.localeCompare(b.country, 'vi');
          break;
        case 'rating':
          compare = RATING_ORDER[a.rating] - RATING_ORDER[b.rating];
          break;
        case 'score':
          compare = parseNumericValue(a.score) - parseNumericValue(b.score);
          break;
        case 'rate':
          compare = parseNumericValue(a.rate) - parseNumericValue(b.rate);
          break;
      }
      return sortDirection === 'asc' ? compare : -compare;
    });
  }, [portals, tableSearch, countryFilter, ratingFilter, sortField, sortDirection]);

  const finalizePortalResult = useCallback((portal: PortalRecord) => {
    setSelectedPortal(portal);
    setRevealedPortalIds((prev) =>
      prev.includes(portal.id) ? prev : [...prev, portal.id]
    );
    setCheckFeedback(null);
    setIsSuggestOpen(false);
    setHistory((prev) => {
      const entry: LookupHistoryEntry = {
        id: `${portal.id}-${Date.now()}`,
        portalId: portal.id,
        portalName: portal.name,
        country: portal.country,
        rating: portal.rating,
        rate: portal.rate,
        score: portal.score,
        checkedAt: new Date().toISOString(),
      };
      return [entry, ...prev].slice(0, 40);
    });
    const isCritical = isCriticalPortal(portal);
    const tone: ToastTone =
      isCritical || portal.rating === 'Kém'
        ? 'danger'
        : portal.rating === 'Trung bình'
          ? 'warning'
          : 'success';
    const summaryText = [
      `Mã cổng: ${portal.name.toUpperCase()}`,
      `Đánh giá: ${portal.rating} (${portal.rate})`,
      `Điểm tham khảo: ${portal.score}/10`,
      `Quốc gia: ${portal.country}`,
      ...(portal.flagged && portal.flagReason ? [`Lưu ý: ${portal.flagReason}`] : []),
    ].join('\n');

    showToast({
      title: isCritical
        ? `Cảnh báo rủi ro: ${portal.name.toUpperCase()}`
        : `Kiểm tra hoàn tất: ${portal.name.toUpperCase()}`,
      message: isCritical
        ? portal.flagReason?.trim() ||
          'Cổng đang có dấu hiệu rủi ro cao, khuyến nghị nên thận trọng.'
        : portal.rating === 'Trung bình'
          ? 'Mức ổn định ở ngưỡng trung bình, nên theo dõi thêm trước khi lựa chọn.'
          : 'Đã đối chiếu đầy đủ hồ sơ và mở bảng kết quả chi tiết.',
      meta: `${portal.rating} · ${portal.rate} · ${portal.score}/10 · ${portal.country}`,
      country: portal.country,
      tone,
      durationMs: isCritical ? 6800 : 5200,
      copyText: summaryText,
    });
  }, [showToast]);

  const openPortalResult = (portal: PortalRecord) => {
    setCheckFeedback(null);
    setIsSuggestOpen(false);
    setSelectedPortal(null);
    const durationMs = 1500 + Math.floor(Math.random() * 1900); // 1.5s – 3.4s
    pendingLookupRef.current = { portal };
    setLookupJob({
      id: lookupSeqRef.current++,
      label: portal.name,
      country: portal.country,
      durationMs,
      found: true,
      rating: portal.rating,
      rate: portal.rate,
      flagged: Boolean(portal.flagged),
    });
  };

  const handleCheckAccount = useCallback(
    (rawAccount: string) => {
      const activeCfg = accountCheck ?? DEFAULT_ACCOUNT_CHECK_CONFIG;
      const matched = matchAccountRule(rawAccount, activeCfg.rules);
      const minMs = Math.max(0, Math.min(8000, activeCfg.delayMinMs));
      const maxMs = Math.max(minMs, Math.min(10000, activeCfg.delayMaxMs));
      const durationMs =
        maxMs > minMs
          ? minMs + Math.floor(Math.random() * (maxMs - minMs))
          : minMs;

      const result: AccountCheckResult = matched
        ? {
            id: `acct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            account: rawAccount,
            matchedRule: true,
            tone: matched.tone,
            title: matched.statusTitle || 'Kết quả kiểm tra tài khoản',
            message: matched.message,
            extraNote: matched.extraNote,
            checkedAtIso: new Date().toISOString(),
          }
        : {
            id: `acct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            account: rawAccount,
            matchedRule: false,
            tone: activeCfg.defaultTone,
            title: activeCfg.defaultTitle || 'Thông báo kiểm tra tài khoản',
            message: activeCfg.defaultMessage,
            checkedAtIso: new Date().toISOString(),
          };

      if (durationMs <= 100) {
        setLastAccountResult(result);
        setAccountCheckHistory((prev) => [result, ...prev].slice(0, 20));
        showToast({
          title: `${result.title} · ${result.account}`,
          message: result.message,
          meta: result.extraNote || undefined,
          tone: result.tone,
          durationMs: result.tone === 'danger' ? 7200 : 5800,
          copyText: `Tài khoản: ${result.account}\nTrạng thái: ${result.title}\n${result.message}`,
          asModal: true,
        });
        return;
      }

      pendingLookupRef.current = { accountResult: result };
      setLookupJob({
        id: lookupSeqRef.current++,
        label: rawAccount,
        durationMs,
        found: true,
        mode: 'account',
        outcomeTone: result.tone,
        outcomeText: `${result.title} · Đang hiển thị thông báo…`,
      });
    },
    [accountCheck, showToast]
  );

  const handleLookupComplete = useCallback(() => {
    const pending = pendingLookupRef.current;
    pendingLookupRef.current = null;
    setLookupJob(null);
    if (!pending) return;

    if (pending.accountResult) {
      const result = pending.accountResult;
      setLastAccountResult(result);
      setAccountCheckHistory((prev) => [result, ...prev].slice(0, 20));
      showToast({
        title: `${result.title} · ${result.account}`,
        message: result.message,
        meta: result.extraNote || undefined,
        tone: result.tone,
        durationMs: result.tone === 'danger' ? 7200 : 5800,
        copyText: `Tài khoản: ${result.account}\nTrạng thái: ${result.title}\n${result.message}${result.extraNote ? `\nGhi chú: ${result.extraNote}` : ''}`,
        asModal: true,
      });
      return;
    }

    if (pending.portal) {
      finalizePortalResult(pending.portal);
      return;
    }

    if (pending.notFoundQuery) {
      const suggestionCount = pending.suggestions?.length ?? 0;
      setCheckFeedback({
        type: 'not-found',
        message: `Không tìm thấy mã cổng "${pending.notFoundQuery}" trong danh sách hiện có.`,
        suggestions: pending.suggestions ?? [],
      });
      showToast({
        title: `Không tìm thấy "${pending.notFoundQuery.toUpperCase()}"`,
        message:
          suggestionCount > 0
            ? `Đã hiển thị ${suggestionCount} gợi ý gần đúng ngay dưới ô tìm kiếm.`
            : 'Vui lòng kiểm tra lại chính tả hoặc chọn trực tiếp từ danh sách cổng.',
        tone: 'warning',
        durationMs: 5200,
        asModal: true,
      });
    }
  }, [finalizePortalResult, showToast]);

  const handleLookupCancel = useCallback(() => {
    pendingLookupRef.current = null;
    setLookupJob(null);
  }, []);

  const handleCheckSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = checkQuery.trim();
    const cleaned = trimmed.toLowerCase();
    if (!cleaned) {
      setCheckFeedback({
        type: 'empty',
        message: 'Vui lòng nhập tên hoặc mã cổng trước khi kiểm tra.',
      });
      checkInputRef.current?.focus();
      return;
    }

    const exact = portals.find((p) => p.name.toLowerCase() === cleaned);
    if (exact) {
      openPortalResult(exact);
      return;
    }

    const partials = portals.filter((p) => p.name.toLowerCase().includes(cleaned));
    if (partials.length === 1) {
      openPortalResult(partials[0]);
      return;
    }

    setIsSuggestOpen(false);
    setCheckFeedback(null);
    const durationMs = 1300 + Math.floor(Math.random() * 600); // 1.3s – 1.9s
    pendingLookupRef.current = {
      notFoundQuery: trimmed,
      suggestions: partials.slice(0, 4),
    };
    setLookupJob({
      id: lookupSeqRef.current++,
      label: trimmed,
      durationMs,
      found: false,
    });
  };

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'score' || field === 'rate' || field === 'rating' ? 'desc' : 'asc');
    }
  };

  const handleFilterByRating = (rating: PortalRating) => {
    setRatingFilter(rating);
    setActiveSection('database');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = async () => {
    const ok = await confirmSweetAlert({
      title: 'Xóa toàn bộ lịch sử tra cứu?',
      text: 'Thao tác này sẽ xóa sạch các lượt tra cứu đã lưu trên thiết bị này.',
      confirmText: 'Xóa tất cả',
      cancelText: 'Hủy',
      tone: 'danger',
    });
    if (!ok) return;
    setHistory([]);
    showToast('Đã xóa toàn bộ lịch sử tra cứu.');
  };

  const handleClearFilters = () => {
    setTableSearch('');
    setCountryFilter('');
    setRatingFilter('');
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-[var(--text-muted)] shrink-0" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[var(--accent-gold)] shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[var(--accent-gold)] shrink-0" />
    );
  };

  // Màn hình chờ kiểm tra trạng thái token
  if (authStatusLoading) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center p-6">
        <div className="flex flex-col items-center gap-5 w-full max-w-[320px]">
          <img
            src="/assets/tra-cuu-cong-loading.gif"
            alt="Tra Cứu Cổng"
            className="w-full max-w-[270px] h-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_24px_rgba(240,185,73,0.22)]"
          />
          <div className="relative h-1.5 w-48 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div className="lookup-bar-shimmer absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--accent-gold)] to-transparent" />
          </div>
          <span className="text-[13px] font-medium text-[var(--text-muted)] inline-flex items-center">
            <span>Đang kiểm tra bảo mật phiên truy cập</span>
            <BouncingDots size="xs" />
          </span>
        </div>
      </div>
    );
  }

  // Màn hình khóa bảo mật bằng token riêng
  if (!isAuthenticated) {
    return (
      <LogoVisibilityProvider hidden={Boolean(settings.hideLogo)}>
        <MotionConfig reducedMotion="user">
          <TokenGate
            mode={authMode}
            theme={settings.theme}
            noticeMessage={gateNotice}
            onToggleTheme={handleToggleTheme}
            onAuthenticated={(token, nextMode, nextRole, nextScope, nextLabel) => {
              clearWorkspaceData();
              setOwnerTokens([]);
              setSelectedWorkspaceId('owner');
              setAuthMode(nextMode);
              setUserRole(nextRole);
              setSessionScope(nextScope);
              setTokenLabel(nextLabel);
              setGateNotice(null);
              setSessionToken(token);
              setIsAuthenticated(true);
              if (nextScope === 'transfer' && nextRole !== 'owner') {
                setIsStandaloneTransfer(true);
                setActiveSection('transfer');
              }
              showToast(
                nextRole === 'owner'
                  ? 'Đã mở khóa với quyền Chủ sở hữu.'
                  : nextScope === 'transfer'
                    ? 'Đã mở quyền truy cập Chuyển điểm V79.'
                    : 'Xác thực token chia sẻ thành công.'
              );
            }}
          />
        </MotionConfig>
      </LogoVisibilityProvider>
    );
  }

  const liveDesaturate = Math.max(0, Math.min(100, Number(settings.liveDesaturate) || 0));
  const liveDim = Math.max(0, Math.min(45, Number(settings.liveDim) || 0));
  const liveGridOpacity = Math.max(10, Math.min(80, Number(settings.liveGridOpacity) || 32));
  const liveGridPatternClass =
    settings.liveGridStyle === 'dots'
      ? 'live-dots-pattern'
      : settings.liveGridStyle === 'diagonal'
        ? 'live-diagonal-pattern'
        : 'live-mesh-pattern';
  const hasLiveFilter = liveDesaturate > 0 || liveDim > 0;
  const isLiveShieldActive = Boolean(settings.liveGrid) || hasLiveFilter;

  const renderLiveShield = () => (
    <>
      {isLiveShieldActive && (
        <div
          aria-hidden="true"
          className="live-shield-layer pointer-events-none fixed inset-0 z-[55]"
          style={
            hasLiveFilter
              ? {
                  backdropFilter: `saturate(${100 - liveDesaturate}%) brightness(${100 - liveDim}%)`,
                  WebkitBackdropFilter: `saturate(${100 - liveDesaturate}%) brightness(${100 - liveDim}%)`,
                }
              : undefined
          }
        >
          {settings.liveGrid && (
            <div
              className={`absolute inset-0 ${liveGridPatternClass}`}
              style={{ opacity: liveGridOpacity / 100 }}
            />
          )}
        </div>
      )}

      {privacyCurtain && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Màn hình đang tạm che"
          onClick={() => setPrivacyCurtain(false)}
          className="live-shield-layer fixed inset-0 z-[70] flex items-center justify-center p-6 bg-[var(--surface-canvas)]/88 backdrop-blur-2xl cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ui-modal-3d max-w-sm w-full text-center rounded-2xl bg-[var(--surface-panel)] p-6 space-y-4 cursor-default"
          >
            <div className="mx-auto w-11 h-11 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-gold)]">
              <EyeOff className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-[17px] font-bold text-[var(--text-primary)]">
                Đang tạm che màn hình
              </h2>
              <p className="text-[12.5px] text-[var(--text-muted)] leading-relaxed">
                Nội dung phía sau đã được làm mờ để tránh lộ thông tin khi bạn trao đổi hoặc chuyển mục.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPrivacyCurtain(false)}
              className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[13px] font-semibold hover:brightness-105 transition-[filter]"
            >
              <Eye className="w-4 h-4" />
              <span>Hiện lại màn hình (Esc)</span>
            </button>
          </div>
        </div>
      )}
    </>
  );

  // Chế độ tách tab riêng / toàn màn hình cho giao diện Chuyển điểm V79
  const isTransferOnlyGuest = userRole !== 'owner' && sessionScope === 'transfer';
  if (isStandaloneTransfer || isTransferOnlyGuest) {
    return (
      <LogoVisibilityProvider hidden={Boolean(settings.hideLogo)}>
        <MotionConfig reducedMotion="user">
          <TransferPoints
            standalone
            canReturnToSystem={!isTransferOnlyGuest}
            onToggleStandalone={() => {
              if (isTransferOnlyGuest) return;
              setIsStandaloneTransfer(false);
              setActiveSection('transfer');
              if (window.location.search.includes('view=chuyen-diem')) {
                window.history.replaceState(
                  null,
                  '',
                  window.location.pathname + window.location.hash
                );
              }
            }}
          />
          {renderLiveShield()}
        </MotionConfig>
      </LogoVisibilityProvider>
    );
  }

  const renderCheckCard = () => (
    <section
      aria-label="Biểu mẫu kiểm tra cổng"
      className="ac-card-3d ac-card-3d--info relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 sm:p-7 space-y-5"
    >
      {/* Tia sáng mảnh trượt mượt dọc mép trên khung */}
      <div aria-hidden="true" className="check-card-glow-bar" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="relative mt-0.5 w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--accent-gold)]/35 flex items-center justify-center text-[var(--accent-gold)] shrink-0">
            <span
              aria-hidden="true"
              className="gate-icon-ring absolute inset-0 rounded-xl border border-[var(--accent-gold)]/35 pointer-events-none"
            />
            <Search className="w-4 h-4 stroke-[2.25]" />
          </div>
          <div>
            <h2 className="font-display text-[18px] sm:text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
              Kiểm tra mã cổng thông tin
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-muted)] leading-relaxed">
              Nhập mã cổng hoặc chọn trực tiếp từ danh sách bên dưới để kiểm tra.
            </p>
          </div>
        </div>

        <p className="text-[12px] text-[var(--text-muted)] font-mono-num whitespace-nowrap shrink-0 sm:text-right">
          <span className="font-semibold text-[var(--accent-gold)]">{portals.length}</span> cổng
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span className="font-semibold text-[var(--text-primary)]">{countries.length}</span> quốc gia
        </p>
      </div>

      <form onSubmit={handleCheckSubmit} className="relative">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="check-search-box relative flex-1 min-w-0 rounded-xl transition-shadow duration-200">
            <Search className="w-4 h-4 text-[var(--accent-gold)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={checkInputRef}
              type="text"
              value={checkQuery}
              onChange={(e) => {
                setCheckQuery(e.target.value);
                setCheckFeedback(null);
                setIsSuggestOpen(true);
              }}
              onFocus={() => {
                if (checkQuery.trim()) setIsSuggestOpen(true);
              }}
              onBlur={() => {
                window.setTimeout(() => setIsSuggestOpen(false), 150);
              }}
              placeholder="Nhập tên hoặc mã cổng (ví dụ: v79, e39, sunwin)..."
              autoComplete="off"
              className="ac-input-3d w-full h-12 pl-11 pr-16 rounded-xl text-[14px] font-medium bg-[var(--surface-recessed)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] transition-colors"
            />
            {!checkQuery && (
              <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[11px] font-mono-num text-[var(--text-muted)] border border-[var(--border-hairline)] bg-[var(--surface-panel)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                /
              </kbd>
            )}
            {checkQuery && (
              <button
                type="button"
                onClick={() => {
                  setCheckQuery('');
                  setCheckFeedback(null);
                  setIsSuggestOpen(false);
                  checkInputRef.current?.focus();
                }}
                aria-label="Xóa nội dung nhập"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Gợi ý tự động (ẩn quốc kì và % trước khi kiểm tra) */}
            {isSuggestOpen && autocompleteMatches.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 z-30 bg-[var(--surface-panel)]/95 backdrop-blur-md border border-[var(--border-hairline)] rounded-xl overflow-hidden divide-y divide-[var(--border-hairline)] shadow-xl animate-modal-in">
                {autocompleteMatches.map((match) => (
                  <button
                    key={match.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setCheckQuery(match.name.toUpperCase());
                      openPortalResult(match);
                    }}
                    className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[var(--surface-subtle)] transition-colors text-[13px]"
                  >
                    <span className="font-display font-bold text-[var(--accent-gold)] uppercase truncate">
                      {match.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] shrink-0">
                      <span>Kiểm tra</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="ac-btn-gold-3d inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl text-[13.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-gold)]"
          >
            <span>Kiểm tra ngay</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </form>

      {checkFeedback && (
        <div
          role="alert"
          className="rounded-xl bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] p-4 flex items-start gap-3 animate-modal-in"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--surface-panel)]/85 border border-[var(--tone-bad-border)] flex items-center justify-center text-[var(--tone-bad)] shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-[13px] font-bold text-[var(--tone-bad)]">
                  {checkFeedback.type === 'empty'
                    ? 'Chưa nhập mã cổng'
                    : 'Không tìm thấy kết quả khớp'}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                  {checkFeedback.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckFeedback(null)}
                aria-label="Đóng thông báo tìm kiếm"
                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-panel)]/70 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {checkFeedback.suggestions && checkFeedback.suggestions.length > 0 && (
              <div className="pt-2 border-t border-[var(--tone-bad-border)]/50 flex flex-wrap items-center gap-2 text-[12px]">
                <span className="text-[var(--text-muted)]">Gợi ý gần đúng:</span>
                {checkFeedback.suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openPortalResult(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-panel)] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] font-semibold text-[var(--accent-gold)] uppercase transition-colors"
                  >
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bộ lọc khu vực và lưới chọn cổng (ẩn lá cờ và % cho tới khi kiểm tra) */}
      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc nút chọn cổng theo quốc gia">
          <button
            type="button"
            onClick={() => setCheckCountryQuickFilter('')}
            className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
              checkCountryQuickFilter === ''
                ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tất cả ({portals.length})
          </button>
          {countries.map((country) => (
            <button
              key={country}
              type="button"
              onClick={() => setCheckCountryQuickFilter(country)}
              className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                checkCountryQuickFilter === country
                  ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {country}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3">
          {quickPickPortals.map((portal) => (
            <button
              key={portal.id}
              type="button"
              onClick={() => {
                setCheckQuery(portal.name.toUpperCase());
                openPortalResult(portal);
              }}
              className="ui-tile-btn group flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-[var(--accent-gold)]/12 border border-[var(--accent-gold)]/30 flex items-center justify-center shrink-0 text-[var(--accent-gold)] group-hover:bg-[var(--accent-gold)] group-hover:text-[var(--accent-gold-fg)] transition-colors">
                  <Zap className="w-3 h-3 stroke-[2.5]" />
                </span>
                <span className="font-display text-[13px] font-extrabold tracking-wide text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] uppercase truncate transition-colors">
                  {portal.name}
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:text-[var(--accent-gold)] shrink-0 transition-all" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );

  const renderDatabaseTable = (limitRows?: number) => {
    const rows = limitRows ? filteredPortals.slice(0, limitRows) : filteredPortals;
    const hasActiveFilters = Boolean(tableSearch.trim() || countryFilter || ratingFilter);

    return (
      <section className="ui-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-recessed)]/65 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
              {limitRows ? 'Danh sách cổng tham khảo' : 'Cơ sở dữ liệu cổng thông tin'}
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)] tabular-nums">
              {limitRows
                ? `Hiển thị ${rows.length} trên tổng số ${portals.length} hồ sơ`
                : `Hiển thị ${filteredPortals.length} trên tổng số ${portals.length} hồ sơ`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {limitRows ? (
              <button
                type="button"
                onClick={() => setActiveSection('database')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[var(--accent-gold)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Xem tất cả</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  downloadPortalsCsv(filteredPortals);
                  showToast(`Đã tải xuống ${filteredPortals.length} hồ sơ cổng.`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải danh sách</span>
              </button>
            )}
          </div>
        </div>

        {/* Thanh tìm kiếm và lọc cho trang cơ sở dữ liệu */}
        {!limitRows && (
          <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--border-hairline)] space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Tìm theo mã cổng, quốc gia hoặc ghi chú..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>

              <div
                className="flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-hairline)] self-start"
                role="group"
                aria-label="Lọc theo mức đánh giá"
              >
                <button
                  type="button"
                  onClick={() => setRatingFilter('')}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    ratingFilter === ''
                      ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Tất cả
                </button>
                {RATING_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRatingFilter(opt)}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      ratingFilter === opt
                        ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Nút lọc theo quốc gia kèm quốc kì */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCountryFilter('')}
                className={`px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                  countryFilter === ''
                    ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                Mọi quốc gia
              </button>
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountryFilter(c)}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                    countryFilter === c
                      ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {c}
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-1 whitespace-nowrap"
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bảng dữ liệu chỉ đọc, rõ ràng, dễ quét */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-recessed)]/50 text-[11.5px] font-bold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                <th className="py-3 pl-5 sm:pl-6 pr-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Cổng</span>
                    {renderSortIcon('name')}
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">Thời gian</th>
                <th className="py-3 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('country')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Quốc gia</span>
                    {renderSortIcon('country')}
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('rating')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Đánh giá</span>
                    {renderSortIcon('rating')}
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('score')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors ml-auto"
                  >
                    <span>Điểm</span>
                    {renderSortIcon('score')}
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">Ghi chú</th>
                <th className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('rate')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors ml-auto"
                  >
                    <span>Tỷ lệ</span>
                    {renderSortIcon('rate')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    {portalsLoading ? (
                      <div className="flex flex-col items-center gap-3">
                        <img
                          src="/assets/tra-cuu-cong-loading.gif"
                          alt="Tra Cứu Cổng"
                          className="w-44 h-auto object-contain select-none pointer-events-none"
                        />
                        <p className="text-[13px] font-medium text-[var(--text-muted)] inline-flex items-center">
                          <span>Đang tải dữ liệu cổng</span>
                          <BouncingDots size="xs" />
                        </p>
                      </div>
                    ) : (
                      <>
                        <p className="text-[14px] font-medium text-[var(--text-primary)]">
                          Không có hồ sơ cổng phù hợp
                        </p>
                        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                          Hãy thử đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc hiện tại.
                        </p>
                      </>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="mt-4 px-4 py-2 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)]"
                      >
                        Đặt lại bộ lọc
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                rows.map((portal) => {
                  const rateNum = parseNumericValue(portal.rate);
                  const clampedRate = Math.max(0, Math.min(100, rateNum));
                  const isLowRate = isCriticalPortal(portal);
                  const barColor = isLowRate
                    ? getRatingHexColor('Kém', settings.theme)
                    : getRatingHexColor(portal.rating, settings.theme);

                  const isRevealed = revealedPortalIds.includes(portal.id);

                  return (
                    <tr
                      key={portal.id}
                      onClick={() => openPortalResult(portal)}
                      className={`cursor-pointer transition-colors duration-100 hover:bg-[var(--surface-subtle)] ${
                        isRevealed && isLowRate ? 'bg-[var(--tone-bad-soft)]/50' : ''
                      }`}
                    >
                      <td className="py-3 pl-5 sm:pl-6 pr-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {isRevealed && isLowRate && (
                            <OctagonAlert
                              className="w-4 h-4 text-[var(--tone-bad)] shrink-0 stroke-[2.25]"
                              aria-label="Cảnh báo tỷ lệ thấp"
                            />
                          )}
                          <span className="font-display font-bold text-[var(--accent-gold)] uppercase">
                            {portal.name}
                          </span>
                          {isRevealed && portal.flagged && (
                            <span className="text-[11px] font-bold text-[var(--tone-bad)]">
                              Không OK
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                        {portal.years}
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                        {isRevealed ? (
                          <span className="inline-flex items-center gap-2">
                            <CountryFlag country={portal.country} size="sm" />
                            <span>{portal.country}</span>
                          </span>
                        ) : (
                          <span>{portal.country}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {isRevealed ? (
                          <RatingText rating={portal.rating} critical={isLowRate} />
                        ) : (
                          <span className="text-[12px] text-[var(--text-muted)]">
                            Chưa kiểm tra
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[var(--text-primary)] whitespace-nowrap">
                        {isRevealed ? `${portal.score}/10` : '—'}
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)] max-w-[230px] truncate">
                        {isRevealed ? (
                          portal.flagged && portal.flagReason ? (
                            <span className="text-[var(--tone-bad)] font-medium">
                              {portal.flagReason}
                            </span>
                          ) : (
                            portal.note
                          )
                        ) : (
                          <span className="text-[var(--text-muted)]">Bấm để kiểm tra</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
                        {isRevealed ? (
                          <div className="inline-flex items-center justify-end gap-2.5">
                            <div className="hidden sm:block w-16 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden shrink-0">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${clampedRate}%`,
                                  backgroundColor: barColor,
                                }}
                              />
                            </div>
                            <span
                              className={`font-mono-num font-bold w-11 text-right ${
                                isLowRate ? 'text-[var(--tone-bad)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {portal.rate}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[12px] font-medium text-[var(--accent-gold)]">
                            Kiểm tra
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <LogoVisibilityProvider hidden={Boolean(settings.hideLogo)}>
      <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]">
          {/* Nền ánh sáng dịu nhẹ */}
          <div aria-hidden="true" className="vip-arena-backdrop" />
          {/* Hiệu ứng chuyển động mạng lưới chạy xuyên suốt nền web */}
          <NodeNetworkBackdrop theme={settings.theme} />

          <Sidebar
            activeSection={activeSection}
            onSelect={(section) => {
              setActiveSection(section);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            totalCount={portals.length}
            historyCount={history.length}
            collapsed={Boolean(settings.sidebarCollapsed)}
            onToggleCollapse={() =>
              setSettings((s) => ({ ...s, sidebarCollapsed: !s.sidebarCollapsed }))
            }
            hideLogo={Boolean(settings.hideLogo)}
            onToggleHideLogo={() =>
              setSettings((s) => ({ ...s, hideLogo: !s.hideLogo }))
            }
          />

        <div
          className={`relative z-[1] overflow-x-clip transition-[padding] duration-200 ease-out pb-20 lg:pb-10 ${
            settings.sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[272px]'
          }`}
        >
          {/* Thanh tiêu đề trên cùng nổi nhẹ, nút điều khiển 3D sắc nét */}
          <header className="app-topbar ui-topbar sticky top-0 z-10 h-15 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[var(--surface-panel)]/88 backdrop-blur-xl border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2.5 min-w-0">
              {!settings.hideLogo && (
                <span className="ac-logo-plaque inline-flex items-center justify-center rounded-lg px-2 py-1 lg:hidden shrink-0">
                  <BrandLogo className="h-4 w-auto" />
                </span>
              )}
              <p className="text-[13px] text-[var(--text-muted)] truncate flex items-center gap-1.5">
                <span className="font-display font-bold text-[var(--text-primary)] tracking-tight">
                  Tra Cứu <span className="text-[var(--accent-gold)]">Cổng</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]/70 shrink-0" aria-hidden="true" />
                <span className="font-medium text-[var(--text-secondary)] truncate">
                  {SECTION_LABELS[activeSection]}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCleanPresentation(true)}
                title="Mở chế độ trình chiếu bài giảng sạch (chỉ chữ và sơ đồ, ẩn toàn bộ dữ liệu)"
                className="ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-[var(--accent-gold)] border-[var(--accent-gold)]/45 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Bài giảng sạch</span>
              </button>

              <button
                type="button"
                onClick={() => setPrivacyCurtain(true)}
                title="Làm mờ tạm toàn màn hình để tránh lộ thông tin (nhấn Esc để mở lại)"
                className="ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Che tạm</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSettings((s) => ({ ...s, liveGrid: !s.liveGrid }))
                }
                aria-pressed={Boolean(settings.liveGrid)}
                title="Bật/tắt lưới phủ dịu mắt khi chia sẻ màn hình"
                className={`ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                  isLiveShieldActive
                    ? 'border-[var(--accent-gold)] text-[var(--accent-gold)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {settings.liveGrid ? 'Đang bật lưới' : 'Lưới Live'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleTheme}
                className="ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                aria-label="Đổi giao diện tối và sáng"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                )}
                <span>{settings.theme === 'dark' ? 'Nền sáng' : 'Nền tối'}</span>
              </button>
            </div>
          </header>

          {/* Nội dung chính với hiệu ứng chuyển tab trượt ngang mượt như ứng dụng điện thoại */}
          <motion.main
            key={activeSection}
            initial={{
              opacity: 0.01,
              x: navDirectionRef.current * 28,
              scale: 0.994,
            }}
            animate={{
              opacity: 1,
              x: 0,
              scale: 1,
            }}
            transition={{
              x: { type: 'spring', stiffness: 400, damping: 34, mass: 0.8 },
              opacity: { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
            }}
            className="max-w-[1220px] mx-auto px-4 sm:px-8 py-7 sm:py-9 space-y-6 will-change-transform"
          >
            {/* Banner quảng cáo trên đầu trang: khi có ảnh banner, domain tự hiện nổi bật ngay phía trên ảnh */}
            {promoBanner && promoBanner.enabled && activeSection !== 'transfer' && (
              <a
                href={promoBanner.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Banner quảng cáo ${promoBanner.domain}`}
                className="ui-banner-frame group block rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-panel)] transition-[border-color,transform] duration-200 hover:border-[var(--accent-gold)]"
              >
                <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 bg-[var(--surface-recessed)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Globe className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                    <span className="font-mono-num text-[13px] sm:text-[14px] font-bold text-[var(--accent-gold)] truncate">
                      {promoBanner.domain}
                    </span>
                    {promoBanner.title && (
                      <span className="hidden sm:inline text-[12.5px] font-medium text-[var(--text-secondary)] truncate">
                        · {promoBanner.title}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors whitespace-nowrap shrink-0">
                    <span>Truy cập</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
                <img
                  src={promoBanner.imageUrl}
                  alt={promoBanner.title || promoBanner.domain}
                  className="w-full max-h-[210px] sm:max-h-[240px] object-cover block"
                />
              </a>
            )}

            {/* Tiêu đề trang (mục Tổng quan hiển thị sân khấu Hero 3D riêng nổi bật bên dưới) */}
            {activeSection !== 'account-check' && activeSection !== 'overview' && (
              <div>
                <h1 className="font-display text-[25px] sm:text-[31px] font-extrabold tracking-tight text-[var(--text-primary)] text-balance leading-tight">
                  {activeSection === 'check' && 'Kiểm tra nhanh mã cổng'}
                  {activeSection === 'database' && 'Cơ sở dữ liệu cổng thông tin'}
                  {activeSection === 'transfer' && 'Chuyển điểm V79'}
                  {activeSection === 'simulation' && 'Mô phỏng cảnh báo gian lận'}
                  {activeSection === 'history' && 'Lịch sử tra cứu gần đây'}
                  {activeSection === 'settings' && 'CH — Cấu hình và bảo mật token'}
                </h1>
                {activeSection !== 'transfer' && (
                  <p className="mt-1.5 text-[14px] text-[var(--text-muted)] max-w-2xl leading-relaxed">
                    {activeSection === 'check' &&
                      'Chọn cổng hoặc nhập mã trực tiếp để kiểm tra tỷ lệ và thông tin chi tiết.'}
                    {activeSection === 'database' &&
                      'Tìm kiếm, lọc theo quốc gia và sắp xếp toàn bộ hồ sơ cổng thông tin.'}
                    {activeSection === 'simulation' &&
                      'Hoạt ảnh tự chạy minh họa các kịch bản bẫy tâm lý và rào cản rút tiền để mọi người nhận diện và né tránh.'}
                    {activeSection === 'history' &&
                      'Danh sách các mã cổng bạn đã mở xem gần đây trên trình duyệt này.'}
                    {activeSection === 'settings' &&
                      'Tùy chỉnh banner riêng, domain riêng, kịch bản check tài khoản và phân quyền token.'}
                  </p>
                )}
              </div>
            )}

            {/* Mục: TỔNG QUAN */}
            {activeSection === 'overview' && (
              <>
                {/* Khung Hero phẳng hiện đại: ảnh nền tối obsidian + nút tắt thao tác nhanh */}
                <section
                  aria-label="Sảnh điều khiển trung tâm"
                  className="vip-hero-stage rounded-2xl"
                >
                  <img
                    src={vipLobbyHeroBg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#04070e]/95 via-[#060d18]/80 to-[#04070e]/50"
                  />
                  <div
                    aria-hidden="true"
                    className="check-card-glow-bar"
                  />

                  <div className="relative z-10 px-6 sm:px-9 py-7 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-xl space-y-3">
                      <div className="flex items-center gap-3">
                        {!settings.hideLogo && (
                          <span className="ac-logo-plaque inline-flex items-center justify-center rounded-xl px-3 py-1.5 shrink-0">
                            <BrandLogo className="h-5 w-auto" />
                          </span>
                        )}
                        <span className="text-[12px] font-semibold tracking-wide text-[#f4c563]">
                          Trung tâm tra cứu &amp; kiểm tra
                        </span>
                      </div>

                      <h1 className="font-display text-[26px] sm:text-[34px] font-extrabold tracking-tight text-white leading-[1.12] text-balance">
                        Tra cứu cổng thông tin nhanh, rõ ràng &amp; chính xác
                      </h1>
                      <p className="text-[13.5px] sm:text-[14.5px] text-slate-300 leading-relaxed max-w-lg">
                        Theo dõi cảnh báo rủi ro, kiểm tra trạng thái tài khoản và mở nhanh dữ liệu từng cổng chỉ với một chạm.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSection('check');
                            window.setTimeout(() => checkInputRef.current?.focus(), 100);
                          }}
                          className="ac-btn-gold-3d inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13.5px] font-extrabold whitespace-nowrap cursor-pointer"
                        >
                          <Search className="w-4 h-4 stroke-[2.5]" />
                          <span>Kiểm tra cổng</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('account-check')}
                          className="vip-btn-glass inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold whitespace-nowrap cursor-pointer"
                        >
                          <UserCheck className="w-4 h-4 text-[#f4c563]" />
                          <span>Check tài khoản</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('transfer')}
                          className="vip-btn-glass inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold whitespace-nowrap cursor-pointer"
                        >
                          <ArrowLeftRight className="w-4 h-4 text-[#2ee6a6]" />
                          <span>Chuyển điểm V79</span>
                        </button>
                      </div>
                    </div>

                    {/* Khối thống kê nổi nhỏ bên phải trên sân khấu 3D */}
                    <div className="grid grid-cols-2 gap-3 lg:w-[270px] shrink-0">
                      <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-[#f4c563]/30 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                        <p className="text-[11px] font-semibold text-slate-300">
                          Tổng số cổng
                        </p>
                        <p className="mt-1 font-mono-num text-[26px] font-extrabold text-[#f4c563] leading-none">
                          {stats.total}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-[#2ee6a6]/30 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                        <p className="text-[11px] font-semibold text-slate-300">
                          Khu vực
                        </p>
                        <p className="mt-1 font-mono-num text-[26px] font-extrabold text-[#2ee6a6] leading-none">
                          {countries.length}
                        </p>
                      </div>
                      <div className="col-span-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 px-4 py-3 flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                        <span className="text-[11.5px] font-semibold text-slate-300">
                          Tỷ lệ cảnh báo đầu vào
                        </span>
                        <span className="font-mono-num text-[14px] font-extrabold text-[#ff5c7c]">
                          {stats.poor} cổng
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Thẻ Domain uy tín — thiết kế két sắt carbon-ngọc lục bảo-vàng 3D */}
                {officialDomain && (
                  <section
                    aria-label="Domain uy tín cổng tổng duy nhất"
                    className="ac-card-3d ac-card-3d--good relative overflow-hidden rounded-2xl border border-[#2ee6a6]/45 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <img
                      src={vipVaultCardBg}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-[#051410]/92 via-[#071a15]/82 to-[#051410]/68"
                    />
                    <div className="relative z-10 flex items-start sm:items-center gap-4 min-w-0">
                      <div className="ac-medallion-3d w-11 h-11 rounded-xl bg-gradient-to-b from-[#31e6a6] to-[#057a52] text-[#032116] flex items-center justify-center shrink-0">
                        <Globe className="w-5 h-5 stroke-[2.4]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#2ee6a6]">
                          {officialDomain.label || 'Cổng tổng duy nhất'}
                        </p>
                        <p className="font-mono-num text-[17px] sm:text-[18px] font-extrabold text-white truncate">
                          {officialDomain.domain}
                        </p>
                        {officialDomain.note && (
                          <p className="text-[12px] text-slate-300 truncate">
                            {officialDomain.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <a
                      href={officialDomain.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vip-btn-emerald relative z-10 self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-extrabold whitespace-nowrap"
                    >
                      <ExternalLink className="w-4 h-4 stroke-[2.4]" />
                      <span>Mở cổng tổng</span>
                    </a>
                  </section>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  <div className="ui-kpi-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[var(--accent-gold)]/70 via-[var(--accent-gold)] to-transparent" />
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-semibold text-[var(--text-muted)]">
                        Tổng số cổng
                      </p>
                      <span className="w-8 h-8 rounded-xl bg-[var(--accent-gold-bg)] border border-[var(--accent-gold)]/25 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)]" />
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono-num text-[30px] font-bold text-[var(--accent-gold)] leading-none tracking-tight">
                      {stats.total}
                    </p>
                    <div className="mt-3.5">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-gold)]"
                          style={{ width: `${Math.min(100, stats.avgRate)}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--text-muted)] font-mono-num">
                        Tỷ lệ TB: <strong className="text-[var(--text-secondary)]">{stats.avgRate}%</strong>
                      </p>
                    </div>
                  </div>

                  <div className="ui-kpi-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[var(--tone-good)]/70 via-[var(--tone-good)] to-transparent" />
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-semibold text-[var(--text-muted)]">
                        Mức tốt và cao
                      </p>
                      <span className="w-8 h-8 rounded-xl bg-[var(--tone-good-soft)] border border-[var(--tone-good)]/25 flex items-center justify-center shrink-0">
                        <TrendingUp className="w-4 h-4 text-[var(--tone-good)]" />
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono-num text-[30px] font-bold text-[var(--tone-good)] leading-none tracking-tight">
                      {stats.good + stats.high}
                    </p>
                    <div className="mt-3.5">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stats.goodHighPct}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[var(--tone-good)]"
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--text-muted)] tabular-nums">
                        {stats.goodHighPct}% · {stats.good} tốt, {stats.high} cao
                      </p>
                    </div>
                  </div>

                  <div className="ui-kpi-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[var(--tone-mid)]/70 via-[var(--tone-mid)] to-transparent" />
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-semibold text-[var(--text-muted)]">
                        Mức trung bình
                      </p>
                      <span className="w-8 h-8 rounded-xl bg-[var(--tone-mid-soft)] border border-[var(--tone-mid)]/25 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-4 h-4 text-[var(--tone-mid)]" />
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono-num text-[30px] font-bold text-[var(--tone-mid)] leading-none tracking-tight">
                      {stats.medium}
                    </p>
                    <div className="mt-3.5">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stats.mediumPct}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[var(--tone-mid)]"
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--text-muted)] tabular-nums">
                        {stats.mediumPct}% tổng danh sách
                      </p>
                    </div>
                  </div>

                  <div className="ui-kpi-card ui-kpi-card--bad rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[var(--tone-bad)] via-[var(--tone-bad)]/80 to-transparent" />
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-bold text-[var(--tone-bad)]">
                        Cần cảnh báo
                      </p>
                      <span className="w-8 h-8 rounded-xl bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] flex items-center justify-center shrink-0">
                        <OctagonAlert className="w-4 h-4 text-[var(--tone-bad)] stroke-[2.2]" />
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono-num text-[30px] font-bold text-[var(--tone-bad)] leading-none tracking-tight">
                      {stats.poor}
                    </p>
                    <div className="mt-3.5">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stats.poorPct}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[var(--tone-bad)]"
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--tone-bad)] tabular-nums font-semibold">
                        {stats.poorPct}% mức kém đầu vào
                      </p>
                    </div>
                  </div>
                </div>

                {/* Khối kiểm tra cổng kèm lưới chọn có quốc kì */}
                {renderCheckCard()}

                {/* Dải cảnh báo siêu nổi bật cho các cổng Không OK và tỷ lệ dưới 60% */}
                {stats.criticalPortals.length > 0 && (
                  <section
                    aria-label="Cảnh báo cổng Không OK và tỷ lệ thấp dưới 60%"
                    className="ac-card-3d ac-card-3d--danger bg-[var(--surface-panel)] border border-[var(--tone-bad-border)] rounded-2xl px-5 py-4 flex flex-col gap-3.5 overflow-hidden"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        <motion.span
                          aria-hidden="true"
                          animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                          className="absolute inset-0 rounded-xl bg-[var(--tone-bad)]"
                        />
                        <div className="relative w-10 h-10 rounded-xl bg-gradient-to-b from-[#e11d48] to-[#9f1239] text-white flex items-center justify-center shadow-[0_3px_0_#6f0b27]">
                          <OctagonAlert className="w-5 h-5 stroke-[2.3]" />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-[14.5px] font-bold text-[var(--tone-bad)] leading-snug">
                          {stats.flaggedCount > 0
                            ? `Cảnh báo ${stats.criticalPortals.length} cổng rủi ro cao (${stats.flaggedCount} cổng không ổn định)`
                            : `Phát hiện ${stats.criticalPortals.length} cổng dưới ngưỡng cảnh báo 60%`}
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                          Bấm vào từng mã bên dưới để kiểm tra chi tiết rủi ro và ghi chú.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full pt-3 border-t border-[var(--tone-bad-border)]/40">
                      {stats.criticalPortals.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => openPortalResult(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold border transition-all whitespace-nowrap cursor-pointer ${
                            p.flagged
                              ? 'bg-gradient-to-b from-[#e11d48] to-[#be123c] border-[#9f1239] text-white shadow-[0_2px_0_#7c0d2c] hover:brightness-110 active:translate-y-[1px]'
                              : 'ui-pill-btn border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad)] hover:text-white'
                          }`}
                        >
                          <span className="uppercase">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Biểu đồ phần trăm tương tác */}
                {portals.length > 0 && (
                  <AnalyticsCharts
                    portals={portals}
                    theme={settings.theme}
                    onSelectPortal={openPortalResult}
                    onFilterByRating={handleFilterByRating}
                  />
                )}

                {/* Bảng xem nhanh */}
                {renderDatabaseTable(6)}
              </>
            )}

            {/* Mục: KIỂM TRA CỔNG */}
            {activeSection === 'check' && (
              <>
                {renderCheckCard()}

                {history.length > 0 && (
                  <section className="ui-card rounded-2xl overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/35 flex items-center justify-between gap-3">
                      <h2 className="font-display text-[15px] font-bold text-[var(--text-primary)] tracking-[-0.015em]">
                        Vừa tra cứu gần đây
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveSection('history')}
                        className="text-[12px] font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap"
                      >
                        Xem toàn bộ
                      </button>
                    </div>
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {history.slice(0, 5).map((item) => {
                        const portal = portals.find((p) => p.id === item.portalId);
                        const itemCountry = portal?.country || item.country || '';
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => portal && openPortalResult(portal)}
                            disabled={!portal}
                            className="w-full px-5 sm:px-6 py-3 flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors disabled:opacity-50"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {itemCountry && <CountryFlag country={itemCountry} size="sm" />}
                              <span className="font-display font-bold text-[14px] text-[var(--accent-gold)] uppercase">
                                {item.portalName}
                              </span>
                              <span className="text-[12px] text-[var(--text-muted)] truncate">
                                {formatVietnameseDateTime(item.checkedAt)}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 shrink-0 text-[13px]">
                              <RatingText rating={item.rating} critical={portal ? isCriticalPortal(portal) : false} />
                              <span className="font-mono-num font-semibold text-[var(--text-primary)] w-12 text-right">
                                {item.rate}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Mục: CHECK TÀI KHOẢN */}
            {activeSection === 'account-check' && (
              <AccountCheck
                config={accountCheck}
                lastResult={lastAccountResult}
                history={accountCheckHistory}
                onCheckAccount={handleCheckAccount}
                onSelectHistory={(item) => setLastAccountResult(item)}
                onClearHistory={() => {
                  setAccountCheckHistory([]);
                  setLastAccountResult(null);
                }}
                onCodeSubmit={({ account, code }) => {
                  showToast({
                    title: 'Đã ghi nhận mã code',
                    message: `Tài khoản ${account} đã gửi mã ${code.toUpperCase()}.`,
                    tone: 'success',
                    durationMs: 4600,
                    copyText: `Tài khoản: ${account}\nMã code: ${code.toUpperCase()}`,
                    asModal: true,
                  });
                }}
              />
            )}

            {/* Mục: CƠ SỞ DỮ LIỆU */}
            {activeSection === 'database' && renderDatabaseTable()}

            {/* Mục: CHUYỂN ĐIỂM */}
            {activeSection === 'transfer' && (
              <TransferPoints
                onToggleStandalone={() => setIsStandaloneTransfer(true)}
              />
            )}

            {/* Mục: MÔ PHỎNG CẢNH BÁO */}
            {activeSection === 'simulation' && <ScamAwarenessDemo />}

            {/* Mục: LỊCH SỬ TRA CỨU */}
            {activeSection === 'history' && (
              <section className="ui-card rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/35 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {history.length === 0
                      ? 'Chưa có lượt tra cứu nào được lưu.'
                      : `Đã lưu ${history.length} lượt tra cứu gần nhất trên thiết bị này.`}
                  </p>

                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearHistory()}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa lịch sử</span>
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <Clock className="w-7 h-7 text-[var(--text-muted)] mx-auto mb-3" />
                    <p className="text-[14px] font-medium text-[var(--text-primary)]">
                      Lịch sử tra cứu đang trống
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                      Mỗi khi bạn kiểm tra một mã cổng, kết quả sẽ được lưu tại đây để xem lại nhanh.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSection('check')}
                      className="ac-btn-gold-3d mt-5 px-5 py-2.5 rounded-xl text-[13px] font-semibold"
                    >
                      Đi tới kiểm tra cổng
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {history.map((item) => {
                      const portal = portals.find((p) => p.id === item.portalId);
                      const itemCountry = portal?.country || item.country || '';
                      return (
                        <div
                          key={item.id}
                          className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 hover:bg-[var(--surface-subtle)] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {itemCountry && <CountryFlag country={itemCountry} size="sm" />}
                            <span className="font-display font-bold text-[14px] text-[var(--accent-gold)] uppercase">
                              {item.portalName}
                            </span>
                            <span className="text-[var(--border-hairline)]">·</span>
                            <span className="text-[12px] text-[var(--text-muted)] font-mono-num truncate">
                              {formatVietnameseDateTime(item.checkedAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-5 shrink-0 text-[13px]">
                            <RatingText rating={item.rating} critical={portal ? isCriticalPortal(portal) : false} />
                            <span className="font-mono-num text-[var(--text-secondary)]">
                              {item.score}/10
                            </span>
                            <span className="font-mono-num font-semibold text-[var(--text-primary)] w-12 text-right">
                              {item.rate}
                            </span>
                            <button
                              type="button"
                              disabled={!portal}
                              onClick={() => portal && openPortalResult(portal)}
                              className="text-[12px] font-medium text-[var(--accent-gold)] hover:underline disabled:opacity-40 whitespace-nowrap"
                            >
                              Xem lại
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Mục: CH (Banner riêng, Domain riêng, Cổng riêng, Check tài khoản & Bảo mật token) */}
            {activeSection === 'settings' && (
              <div className="space-y-6 max-w-4xl">
                {userRole === 'owner' ? (
                  <section className="ui-card rounded-2xl px-5 sm:px-6 py-5 space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Layers className="w-4 h-4 text-[var(--accent-gold)] mt-0.5 shrink-0" />
                        <div>
                          <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                            Không gian cấu hình riêng
                          </h2>
                          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                            Mỗi tài khoản / token có banner, domain, danh sách cổng và kịch bản Check tài khoản hoàn toàn tách lẻ — không đồng bộ hệ thống.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void fetchOwnerTokens(sessionToken)}
                        disabled={ownerTokensLoading}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors disabled:opacity-60 whitespace-nowrap"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${ownerTokensLoading ? 'animate-spin' : ''}`}
                        />
                        <span>Làm mới danh sách</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="text-[12px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                        Đang chỉnh cho:
                      </label>
                      <select
                        value={selectedWorkspaceId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          if (nextId === selectedWorkspaceId) return;
                          clearWorkspaceData();
                          setSelectedWorkspaceId(nextId);
                        }}
                        className="ac-input-3d flex-1 min-w-0 h-10 px-3.5 rounded-xl text-[13px] text-[var(--text-primary)]"
                      >
                        <option value="owner">Quản trị (Admin — riêng)</option>
                        {editableShareTokens.map((t) => {
                          const statusText =
                            t.status === 'active'
                              ? 'Đang bật'
                              : t.status === 'revoked'
                                ? 'Đã thu hồi'
                                : 'Hết hạn';
                          return (
                            <option key={t.id} value={t.id}>
                              Token: {t.label} ({statusText} · {t.hint})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {activeWorkspaceTokenId && selectedWorkspaceToken && (
                      <p className="text-[12px] text-[var(--accent-gold)] font-medium">
                        Mọi thay đổi banner, domain, cổng và Check tài khoản bên dưới chỉ lưu riêng cho token &ldquo;{selectedWorkspaceToken.label}&rdquo;.
                      </p>
                    )}
                  </section>
                ) : (
                  <div className="ui-card rounded-2xl border-[var(--accent-gold)]/40 px-5 py-4 text-[12.5px] text-[var(--text-secondary)]">
                    Cấu hình riêng cho token này{tokenLabel ? ` (${tokenLabel})` : ''} — banner, domain, danh sách cổng và kịch bản Check tài khoản hoàn toàn tách biệt, không ảnh hưởng tới Admin hoặc token khác.
                  </div>
                )}

                {/* Banner quảng cáo riêng theo token / owner */}
                <PromoBannerCard
                  key={`banner-${activeWorkspaceTokenId ?? 'owner'}`}
                  config={promoBanner}
                  sessionToken={sessionToken}
                  isOwner={userRole === 'owner'}
                  canEdit={userRole === 'owner' || sessionScope === 'all'}
                  workspaceTokenId={activeWorkspaceTokenId}
                  workspaceLabel={selectedWorkspaceToken?.label}
                  onChange={setPromoBanner}
                  onUnauthorized={() => {
                    void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                  }}
                  onNotify={showToast}
                />

                {/* Cấu hình domain uy tín riêng theo token / owner */}
                <OfficialDomainCard
                  key={`domain-${activeWorkspaceTokenId ?? 'owner'}`}
                  config={officialDomain}
                  sessionToken={sessionToken}
                  isOwner={userRole === 'owner'}
                  canEdit={userRole === 'owner' || sessionScope === 'all'}
                  workspaceTokenId={activeWorkspaceTokenId}
                  workspaceLabel={selectedWorkspaceToken?.label}
                  onChange={setOfficialDomain}
                  onUnauthorized={() => {
                    void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                  }}
                  onNotify={showToast}
                />

                {/* Cấu hình tab Check tài khoản riêng theo token / owner */}
                {(userRole === 'owner' || sessionScope === 'all') && (
                  <AccountCheckManagerCard
                    key={`account-${activeWorkspaceTokenId ?? 'owner'}`}
                    config={accountCheck}
                    sessionToken={sessionToken}
                    isGuestWorkspace={userRole !== 'owner'}
                    workspaceTokenId={activeWorkspaceTokenId}
                    workspaceLabel={selectedWorkspaceToken?.label}
                    onChange={setAccountCheck}
                    onUnauthorized={() => {
                      void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                    }}
                    onNotify={showToast}
                  />
                )}

                {/* Bảng chỉnh sửa & thêm cổng riêng theo token / owner */}
                <PortalStatusManager
                  key={`portals-${activeWorkspaceTokenId ?? 'owner'}`}
                  portals={portals}
                  sessionToken={sessionToken}
                  isOwner={userRole === 'owner'}
                  canEdit={userRole === 'owner' || sessionScope === 'all'}
                  workspaceTokenId={activeWorkspaceTokenId}
                  workspaceLabel={selectedWorkspaceToken?.label}
                  onPortalsChange={(nextPortals) => {
                    setPortals(nextPortals);
                    setSelectedPortal((curr) =>
                      curr ? nextPortals.find((p) => p.id === curr.id) ?? null : null
                    );
                  }}
                  onRefresh={() => {
                    void fetchProtectedPortals(sessionToken, true, activeWorkspaceTokenId);
                    showToast('Đã đồng bộ dữ liệu cổng mới nhất.');
                  }}
                  onUnauthorized={() => {
                    void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                  }}
                  onNotify={showToast}
                />

                {/* Chế độ hiển thị khi Live / chia sẻ màn hình */}
                <section className="ui-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                  <div className="px-5 sm:px-6 py-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Grid3x3 className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
                      <div>
                        <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                          Chế độ hiển thị Live / bảo vệ mắt
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                          Phủ lớp lưới dịu nhẹ, giảm bão hòa màu và hạ độ sáng toàn giao diện khi chia sẻ màn hình hoặc lên live.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            liveGrid: true,
                            liveGridOpacity: 28,
                            liveDesaturate: 0,
                            liveDim: 0,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                      >
                        Lưới nhẹ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            liveGrid: true,
                            liveGridOpacity: 42,
                            liveDesaturate: 65,
                            liveDim: 12,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                      >
                        Lưới + giảm màu
                      </button>
                      {isLiveShieldActive && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({
                              ...s,
                              liveGrid: false,
                              liveGridOpacity: DEFAULT_SETTINGS.liveGridOpacity,
                              liveDesaturate: 0,
                              liveDim: 0,
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
                        >
                          Tắt hết
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Bật lưới phủ màn hình
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Thêm lớp lưới mảnh xuyên suốt (không cản thao tác bấm nút).
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(settings.liveGrid)}
                      onClick={() =>
                        setSettings((s) => ({ ...s, liveGrid: !s.liveGrid }))
                      }
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        settings.liveGrid ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                          settings.liveGrid ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-5 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <label className="block space-y-2">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Độ đậm lưới
                        </span>
                        <span className="font-mono-num text-[var(--accent-gold)]">
                          {liveGridOpacity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={80}
                        step={2}
                        value={liveGridOpacity}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            liveGridOpacity: Number(e.target.value),
                            liveGrid: true,
                          }))
                        }
                        className="w-full accent-[var(--accent-gold)] cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-2">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Giảm bão hòa màu
                        </span>
                        <span className="font-mono-num text-[var(--accent-gold)]">
                          {liveDesaturate}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={liveDesaturate}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            liveDesaturate: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[var(--accent-gold)] cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-2">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Giảm độ sáng dịu mắt
                        </span>
                        <span className="font-mono-num text-[var(--accent-gold)]">
                          {liveDim}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={3}
                        value={liveDim}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            liveDim: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[var(--accent-gold)] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Kiểu họa tiết phủ
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Chọn mẫu phủ dịu mắt, hạn chế lóa khi quay hoặc chia sẻ màn hình.
                      </p>
                    </div>

                    <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-hairline)] shrink-0 self-start sm:self-auto">
                      {(
                        [
                          { id: 'mesh', label: 'Lưới ô' },
                          { id: 'dots', label: 'Chấm mịn' },
                          { id: 'diagonal', label: 'Sọc chéo' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({
                              ...s,
                              liveGridStyle: opt.id,
                              liveGrid: true,
                            }))
                          }
                          className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                            (settings.liveGridStyle || 'mesh') === opt.id
                              ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-canvas)]/50">
                    <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
                      Lưu ý: lớp phủ và bộ lọc màu chỉ giúp dịu mắt và che thông tin tạm thời khi chia sẻ, không thể đảm bảo tránh vi phạm nguyên tắc của nền tảng phát trực tiếp.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setShowCleanPresentation(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] whitespace-nowrap"
                      >
                        <BookOpenCheck className="w-3.5 h-3.5" />
                        <span>Mở bài giảng sạch</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrivacyCurtain(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Che tạm ngay</span>
                      </button>
                    </div>
                  </div>
                </section>

                <section className="ui-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                  <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Chế độ giao diện tối / sáng
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Chuyển đổi tức thì giữa nền tối mặc định và nền sáng rõ nét.
                      </p>
                    </div>

                    <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-hairline)] shrink-0 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, theme: 'dark' }))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                          settings.theme === 'dark'
                            ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Nền tối</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, theme: 'light' }))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                          settings.theme === 'light'
                            ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" />
                        <span>Nền sáng</span>
                      </button>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Hiệu ứng hiển thị từng ký tự
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Chạy chữ nhẹ cho phần ghi chú khi mở kết quả kiểm tra cổng.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.typewriterEffect}
                      onClick={() =>
                        setSettings((s) => ({ ...s, typewriterEffect: !s.typewriterEffect }))
                      }
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        settings.typewriterEffect ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                          settings.typewriterEffect ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Hiển thị logo V79
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Bật hoặc tắt nhanh logo V79 trên toàn giao diện (cũng có nút con mắt ngay ở thanh menu).
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!settings.hideLogo}
                      onClick={() =>
                        setSettings((s) => ({ ...s, hideLogo: !s.hideLogo }))
                      }
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        !settings.hideLogo ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                          !settings.hideLogo ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Hiển thị dòng lưu ý trạng thái
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        Hiện ghi chú ngắn về độ ổn định ở cuối hộp thoại kết quả kiểm tra.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.showDisclaimer}
                      onClick={() =>
                        setSettings((s) => ({ ...s, showDisclaimer: !s.showDisclaimer }))
                      }
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        settings.showDisclaimer ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                          settings.showDisclaimer ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </section>

                {/* Khu vực dành riêng cho Chủ sở hữu: bảo vệ đường dẫn gốc, tạo và thu hồi token chia sẻ */}
                {userRole === 'owner' && isAuthenticated && (
                  <>
                    <LinkGuardCard
                      config={linkGuard}
                      sessionToken={sessionToken}
                      onChange={setLinkGuard}
                      onTokensCreated={() => {
                        setTokensRefreshKey((k) => k + 1);
                        void fetchOwnerTokens(sessionToken);
                      }}
                      onUnauthorized={() => {
                        void handleLogout('Phiên Chủ sở hữu đã hết hạn. Vui lòng đăng nhập lại.');
                      }}
                      onNotify={showToast}
                    />
                    <ShareTokenManager
                      sessionToken={sessionToken}
                      linkGuard={linkGuard}
                      refreshKey={tokensRefreshKey}
                      onUnauthorized={() => {
                        void handleLogout('Phiên Chủ sở hữu đã hết hạn. Vui lòng đăng nhập lại.');
                      }}
                      onNotify={showToast}
                    />
                  </>
                )}

                {/* Bảo mật phiên truy cập */}
                <section className="ui-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                  <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Lock className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
                      <div>
                        <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {userRole === 'owner'
                            ? 'Mã Chủ sở hữu hệ thống'
                            : 'Quyền truy cập bằng token chia sẻ'}
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                          {userRole === 'owner'
                            ? authMode === 'env'
                              ? 'Mã Chủ sở hữu đang do biến môi trường OWNER_TOKEN quản lý.'
                              : 'Bạn đang giữ toàn quyền phát hành và thu hồi token cho người khác.'
                            : 'Bạn đang dùng mã token do Chủ sở hữu cấp. Chỉ Chủ sở hữu mới có quyền tạo hoặc thu hồi token.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {userRole === 'owner' && authMode !== 'env' && (
                    <form onSubmit={handleRotateToken} className="px-5 sm:px-6 py-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[var(--accent-gold)]" />
                        <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                          Đổi mã Chủ sở hữu
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <input
                          type="password"
                          value={currentTokenInput}
                          onChange={(e) => {
                            setCurrentTokenInput(e.target.value);
                            setRotateStatus(null);
                          }}
                          placeholder="Mã Chủ sở hữu hiện tại"
                          autoComplete="current-password"
                          className="h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
                        />
                        <input
                          type="password"
                          value={newTokenInput}
                          onChange={(e) => {
                            setNewTokenInput(e.target.value);
                            setRotateStatus(null);
                          }}
                          placeholder="Mã Chủ sở hữu mới (tối thiểu 6 ký tự)"
                          autoComplete="new-password"
                          className="h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
                        />
                      </div>

                      {rotateStatus && (
                        <p
                          className={`text-[12px] font-medium ${
                            rotateStatus.type === 'success'
                              ? 'text-[var(--tone-good)]'
                              : 'text-[var(--tone-bad)]'
                          }`}
                        >
                          {rotateStatus.message}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={rotatingToken}
                        className="px-4 py-2 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] inline-flex items-center"
                      >
                        {rotatingToken ? (
                          <>
                            <span>Đang cập nhật</span>
                            <BouncingDots size="xs" tone="current" />
                          </>
                        ) : (
                          'Cập nhật mã Chủ sở hữu'
                        )}
                      </button>
                    </form>
                  )}
                </section>

                {/* Tải dữ liệu */}
                <section className="ui-card rounded-2xl px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                      Tải xuống danh sách cổng
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                      Xuất toàn bộ {portals.length} hồ sơ đang lưu ra tệp bảng tính có dấu tiếng Việt.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadPortalsCsv(portals);
                      showToast(`Đã tải xuống ${portals.length} hồ sơ cổng.`);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12px] font-semibold border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải danh sách</span>
                  </button>
                </section>
              </div>
            )}

            {/* Chân trang gọn gàng */}
            <footer className="app-footer pt-6 border-t border-[var(--border-hairline)] text-[12px] text-[var(--text-muted)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>Tra Cứu Cổng © 2026</span>
              <span>Cập nhật trực tiếp theo trạng thái máy chủ các cổng.</span>
            </footer>
          </motion.main>
        </div>

        {/* Màn hình loading chuyên nghiệp 1–4s khi tra cứu mã cổng */}
        <LookupLoadingOverlay
          job={lookupJob}
          onComplete={handleLookupComplete}
          onCancel={handleLookupCancel}
        />

        {/* Hộp thoại kết quả tra cứu */}
        <ResultModal
          portal={selectedPortal}
          theme={settings.theme}
          onClose={() => setSelectedPortal(null)}
          typewriterEffect={settings.typewriterEffect}
          showDisclaimer={settings.showDisclaimer}
        />

        {showCleanPresentation && (
          <CleanPresentationMode
            onClose={() => setShowCleanPresentation(false)}
          />
        )}

        {renderLiveShield()}
      </div>
    </MotionConfig>
    </LogoVisibilityProvider>
  );
}
