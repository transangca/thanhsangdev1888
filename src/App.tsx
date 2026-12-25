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
  LogOut,
  Loader2,
  Globe,
  ExternalLink,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  RATING_OPTIONS,
  RATING_ORDER,
  PortalRecord,
  OfficialDomainConfig,
  LinkGuardConfig,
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
import { ShareTokenManager } from './components/ShareTokenManager';
import { PortalStatusManager } from './components/PortalStatusManager';
import { OfficialDomainCard } from './components/OfficialDomainCard';
import { LinkGuardCard } from './components/LinkGuardCard';
import { TransferPoints } from './components/TransferPoints';

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Tổng quan',
  check: 'Kiểm tra cổng',
  database: 'Cơ sở dữ liệu',
  transfer: 'Chuyển điểm',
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
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [history, setHistory] = useState<LookupHistoryEntry[]>(() =>
    loadFromStorage<LookupHistoryEntry[]>(STORAGE_KEYS.history, [])
  );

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
  const [linkGuard, setLinkGuard] = useState<LinkGuardConfig | null>(null);
  const [portalsLoading, setPortalsLoading] = useState(false);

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
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Đổi mã token trong mục CH
  const [currentTokenInput, setCurrentTokenInput] = useState('');
  const [newTokenInput, setNewTokenInput] = useState('');
  const [rotateStatus, setRotateStatus] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);
  const [rotatingToken, setRotatingToken] = useState(false);

  const checkInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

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

  // Tải danh sách cổng và cấu hình domain cổng tổng duy nhất từ máy chủ
  const fetchOfficialDomain = useCallback(async (token: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/config/official-domain', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { officialDomain?: OfficialDomainConfig | null };
      setOfficialDomain(data.officialDomain ?? null);
    } catch {
      // Giữ trạng thái hiện có nếu mất kết nối tạm thời
    }
  }, []);

  const fetchLinkGuard = useCallback(async (token: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/owner/link-guard', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { linkGuard?: LinkGuardConfig };
      if (data.linkGuard) setLinkGuard(data.linkGuard);
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }, []);

  const fetchProtectedPortals = useCallback(async (token: string | null, silent = false) => {
    if (!silent) setPortalsLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/portals', {
        credentials: 'include',
        headers,
      });
      if (res.status === 403) {
        setPortals([]);
        return;
      }
      if (res.status === 401) {
        setIsAuthenticated(false);
        setSessionToken(null);
        setSessionScope('all');
        setPortals([]);
        setOfficialDomain(null);
        setSelectedPortal(null);
        setGateNotice('Mã token của bạn đã bị chủ sở hữu thu hồi hoặc đã hết hạn.');
        return;
      }
      const data = (await res.json()) as { portals?: PortalRecord[] };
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
  }, []);

  useEffect(() => {
    if (isAuthenticated && (userRole === 'owner' || sessionScope === 'all')) {
      void fetchProtectedPortals(sessionToken);
      void fetchOfficialDomain(sessionToken);
      if (userRole === 'owner') {
        void fetchLinkGuard(sessionToken);
      }
    }
  }, [isAuthenticated, userRole, sessionScope, sessionToken, fetchProtectedPortals, fetchOfficialDomain, fetchLinkGuard]);

  // Tự động đồng bộ thay đổi cổng và domain cổng tổng giữa Admin và mọi người có token/link
  useEffect(() => {
    if (!isAuthenticated || (userRole !== 'owner' && sessionScope !== 'all')) return;
    const syncAll = () => {
      void fetchProtectedPortals(sessionToken, true);
      void fetchOfficialDomain(sessionToken);
    };
    window.addEventListener('focus', syncAll);
    const interval = window.setInterval(syncAll, 15000);
    return () => {
      window.removeEventListener('focus', syncAll);
      window.clearInterval(interval);
    };
  }, [isAuthenticated, userRole, sessionScope, sessionToken, fetchProtectedPortals, fetchOfficialDomain]);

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
          setPortals([]);
          setOfficialDomain(null);
          setSelectedPortal(null);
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
  }, [isAuthenticated, sessionToken, userRole]);

  // Phím tắt "/" để tập trung nhanh vào ô kiểm tra
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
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
  }, [activeSection, isAuthenticated]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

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
    setPortals([]);
    setOfficialDomain(null);
    setLinkGuard(null);
    setSelectedPortal(null);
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

  const openPortalResult = (portal: PortalRecord) => {
    setSelectedPortal(portal);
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
  };

  const handleCheckSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = checkQuery.trim().toLowerCase();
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
    setCheckFeedback({
      type: 'not-found',
      message: `Không tìm thấy mã cổng "${checkQuery.trim()}" trong danh sách hiện có.`,
      suggestions: partials.slice(0, 4),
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

  const handleClearHistory = () => {
    setHistory([]);
    setConfirmClearHistory(false);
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
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[14px] text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-gold)]" />
          <span>Đang kiểm tra bảo mật phiên truy cập...</span>
        </div>
      </div>
    );
  }

  // Màn hình khóa bảo mật bằng token riêng
  if (!isAuthenticated) {
    return (
      <MotionConfig reducedMotion="user">
        <TokenGate
          mode={authMode}
          theme={settings.theme}
          noticeMessage={gateNotice}
          onToggleTheme={handleToggleTheme}
          onAuthenticated={(token, nextMode, nextRole, nextScope, nextLabel) => {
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
    );
  }

  // Chế độ tách tab riêng / toàn màn hình cho giao diện Chuyển điểm V79
  const isTransferOnlyGuest = userRole !== 'owner' && sessionScope === 'transfer';
  if (isStandaloneTransfer || isTransferOnlyGuest) {
    return (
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
        {toast && (
          <div
            role="status"
            className="no-print fixed bottom-6 right-6 z-40 px-4 py-2.5 rounded-lg bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--text-primary)] animate-modal-in"
          >
            {toast}
          </div>
        )}
      </MotionConfig>
    );
  }

  const renderCheckCard = () => (
    <section
      aria-label="Biểu mẫu kiểm tra cổng"
      className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-5 sm:p-7 space-y-5"
    >
      <div className="max-w-2xl">
        <h2 className="font-display text-[17px] sm:text-[18px] font-semibold text-[var(--text-primary)]">
          Kiểm tra mã cổng thông tin
        </h2>
        <p className="mt-1.5 text-[13px] text-[var(--text-muted)] leading-relaxed">
          Nhập mã cổng hoặc chọn trực tiếp từ danh sách bên dưới kèm quốc kì từng quốc gia.
        </p>
      </div>

      <form onSubmit={handleCheckSubmit} className="relative">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              className="w-full h-11 pl-10 pr-10 rounded-lg text-[14px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-colors"
            />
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
                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Gợi ý tự động kèm quốc kì */}
            {isSuggestOpen && autocompleteMatches.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 z-30 bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-lg overflow-hidden divide-y divide-[var(--border-hairline)]">
                {autocompleteMatches.map((match) => (
                  <button
                    key={match.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setCheckQuery(match.name.toUpperCase());
                      openPortalResult(match);
                    }}
                    className="w-full flex items-center justify-between gap-4 px-3.5 py-2.5 text-left hover:bg-[var(--surface-subtle)] transition-colors text-[13px]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag country={match.country} size="md" />
                      <span className="font-display font-bold text-[var(--accent-gold)] uppercase shrink-0">
                        {match.name}
                      </span>
                      <span className="text-[var(--text-muted)] truncate">
                        {match.country}
                      </span>
                    </span>
                    <span className="flex items-center gap-4 shrink-0">
                      <RatingText rating={match.rating} critical={isCriticalPortal(match)} />
                      <span className="font-mono-num font-semibold text-[var(--text-primary)] w-11 text-right">
                        {match.rate}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="h-11 px-6 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-gold)]"
          >
            Kiểm tra ngay
          </button>
        </div>
      </form>

      {checkFeedback && (
        <div className="p-3.5 rounded-lg bg-[var(--surface-subtle)] text-[13px]">
          <p className="font-medium text-[var(--tone-bad)]">{checkFeedback.message}</p>
          {checkFeedback.suggestions && checkFeedback.suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[var(--text-secondary)]">
              <span>Gợi ý gần đúng:</span>
              {checkFeedback.suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openPortalResult(item)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-gold)] hover:underline underline-offset-2 uppercase"
                >
                  <CountryFlag country={item.country} size="sm" />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bộ chọn quốc gia kèm quốc kì + Lưới nút chọn cổng có quốc kì */}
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                checkCountryQuickFilter === country
                  ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <CountryFlag country={country} size="sm" />
              <span>{country}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
          {quickPickPortals.map((portal) => {
            const isCritical = isCriticalPortal(portal);
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => {
                  setCheckQuery(portal.name.toUpperCase());
                  openPortalResult(portal);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                  isCritical
                    ? 'bg-[var(--tone-bad-soft)]/70 border-[var(--tone-bad-border)] hover:bg-[var(--tone-bad-soft)]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] hover:border-[var(--accent-gold)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <CountryFlag country={portal.country} size="sm" />
                  <span className="font-display text-[12px] font-bold text-[var(--text-primary)] uppercase truncate">
                    {portal.name}
                  </span>
                </span>
                <span
                  className={`font-mono-num text-[11px] font-semibold shrink-0 ${
                    isCritical
                      ? 'text-[var(--tone-bad)]'
                      : portal.rating === 'Tốt'
                        ? 'text-[var(--tone-good)]'
                        : portal.rating === 'Cao'
                          ? 'text-[var(--tone-high)]'
                          : 'text-[var(--text-muted)]'
                  }`}
                >
                  {portal.rate}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );

  const renderDatabaseTable = (limitRows?: number) => {
    const rows = limitRows ? filteredPortals.slice(0, limitRows) : filteredPortals;
    const hasActiveFilters = Boolean(tableSearch.trim() || countryFilter || ratingFilter);

    return (
      <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                    countryFilter === c
                      ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <CountryFlag country={c} size="sm" />
                  <span>{c}</span>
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
              <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-muted)]">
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
                    <p className="text-[14px] font-medium text-[var(--text-primary)]">
                      {portalsLoading
                        ? 'Đang tải dữ liệu cổng...'
                        : 'Không có hồ sơ cổng phù hợp'}
                    </p>
                    {!portalsLoading && (
                      <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Hãy thử đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc hiện tại.
                      </p>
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

                  return (
                    <tr
                      key={portal.id}
                      onClick={() => openPortalResult(portal)}
                      className={`cursor-pointer transition-colors duration-100 hover:bg-[var(--surface-subtle)] ${
                        isLowRate ? 'bg-[var(--tone-bad-soft)]/50' : ''
                      }`}
                    >
                      <td className="py-3 pl-5 sm:pl-6 pr-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {isLowRate && (
                            <OctagonAlert
                              className="w-4 h-4 text-[var(--tone-bad)] shrink-0 stroke-[2.25]"
                              aria-label="Cảnh báo tỷ lệ thấp"
                            />
                          )}
                          <span className="font-display font-bold text-[var(--accent-gold)] uppercase">
                            {portal.name}
                          </span>
                          {portal.flagged && (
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
                        <span className="inline-flex items-center gap-2">
                          <CountryFlag country={portal.country} size="sm" />
                          <span>{portal.country}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <RatingText rating={portal.rating} critical={isLowRate} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[var(--text-primary)] whitespace-nowrap">
                        {portal.score}/10
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)] max-w-[230px] truncate">
                        {portal.flagged && portal.flagReason ? (
                          <span className="text-[var(--tone-bad)] font-medium">
                            {portal.flagReason}
                          </span>
                        ) : (
                          portal.note
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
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
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <Sidebar
          activeSection={activeSection}
          onSelect={(section) => {
            setActiveSection(section);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          totalCount={portals.length}
          historyCount={history.length}
        />

        <div className="lg:pl-64 pb-20 lg:pb-10">
          {/* Thanh tiêu đề trên cùng: đổi giao diện sáng/tối nhanh & khóa phiên trên di động */}
          <header className="app-topbar sticky top-0 z-10 h-14 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[var(--surface-canvas)]/95 backdrop-blur-sm border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)] lg:hidden shrink-0" />
              <p className="text-[13px] text-[var(--text-muted)] truncate">
                <span className="font-display font-semibold text-[var(--text-primary)]">
                  Tra Cứu Cổng
                </span>
                <span aria-hidden="true" className="mx-2">/</span>
                <span>{SECTION_LABELS[activeSection]}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                aria-label="Đổi giao diện tối và sáng"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                )}
                <span>{settings.theme === 'dark' ? 'Nền sáng' : 'Nền tối'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleLogout();
                }}
                className="lg:hidden inline-flex items-center gap-1.5 p-2 rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors shrink-0"
                aria-label="Khóa phiên truy cập"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Nội dung chính */}
          <motion.main
            key={activeSection}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[1220px] mx-auto px-4 sm:px-8 py-7 sm:py-9 space-y-6"
          >
            {/* Tiêu đề trang */}
            <div>
              <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--text-primary)] text-balance">
                {activeSection === 'overview' && 'Tra cứu và đánh giá cổng thông tin'}
                {activeSection === 'check' && 'Kiểm tra nhanh mã cổng'}
                {activeSection === 'database' && 'Cơ sở dữ liệu cổng thông tin'}
                {activeSection === 'transfer' && 'Chuyển điểm V79'}
                {activeSection === 'history' && 'Lịch sử tra cứu gần đây'}
                {activeSection === 'settings' && 'CH — Cấu hình và bảo mật token'}
              </h1>
              {activeSection !== 'transfer' && (
                <p className="mt-1.5 text-[14px] text-[var(--text-muted)] max-w-2xl">
                  {activeSection === 'overview' &&
                    'Theo dõi tỷ lệ phần trăm, mức độ rủi ro và cảnh báo nổi bật của từng cổng thông tin.'}
                  {activeSection === 'check' &&
                    'Chọn cổng kèm quốc kì từng quốc gia hoặc nhập mã trực tiếp để xem tỷ lệ tham khảo.'}
                  {activeSection === 'database' &&
                    'Tìm kiếm, lọc theo quốc gia và sắp xếp toàn bộ hồ sơ cổng thông tin.'}
                  {activeSection === 'history' &&
                    'Danh sách các mã cổng bạn đã mở xem gần đây trên trình duyệt này.'}
                  {activeSection === 'settings' &&
                    'Đổi giao diện tối sáng, tùy chỉnh hiển thị và quản lý mã token truy cập riêng.'}
                </p>
              )}
            </div>

            {/* Mục: TỔNG QUAN */}
            {activeSection === 'overview' && (
              <>
                {officialDomain && (
                  <section
                    aria-label="Domain uy tín cổng tổng duy nhất"
                    className="bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[var(--tone-good)] text-[#062419] flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 stroke-[2.25]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[var(--tone-good)]">
                          {officialDomain.label || 'Cổng tổng duy nhất'}
                        </p>
                        <p className="font-mono-num text-[15px] font-bold text-[var(--text-primary)] truncate">
                          {officialDomain.domain}
                        </p>
                        {officialDomain.note && (
                          <p className="text-[12px] text-[var(--text-secondary)] truncate">
                            {officialDomain.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <a
                      href={officialDomain.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-semibold bg-[var(--tone-good)] text-[#062419] hover:brightness-105 transition-[filter] whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mở cổng tổng</span>
                    </a>
                  </section>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  <div className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-medium text-[var(--text-muted)]">
                        Tổng số cổng
                      </p>
                      <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                    </div>
                    <p className="mt-2.5 font-mono-num text-[28px] font-bold text-[var(--accent-gold)] leading-none">
                      {stats.total}
                    </p>
                    <div className="mt-3">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-gold)]"
                          style={{ width: `${Math.min(100, stats.avgRate)}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--text-muted)] font-mono-num">
                        Tỷ lệ TB: {stats.avgRate}%
                      </p>
                    </div>
                  </div>

                  <div className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-medium text-[var(--text-muted)]">
                        Mức tốt và cao
                      </p>
                      <TrendingUp className="w-4 h-4 text-[var(--tone-good)] shrink-0" />
                    </div>
                    <p className="mt-2.5 font-mono-num text-[28px] font-bold text-[var(--tone-good)] leading-none">
                      {stats.good + stats.high}
                    </p>
                    <div className="mt-3">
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

                  <div className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-medium text-[var(--text-muted)]">
                        Mức trung bình
                      </p>
                      <AlertTriangle className="w-4 h-4 text-[var(--tone-mid)] shrink-0" />
                    </div>
                    <p className="mt-2.5 font-mono-num text-[28px] font-bold text-[var(--tone-mid)] leading-none">
                      {stats.medium}
                    </p>
                    <div className="mt-3">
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

                  <div className="bg-[var(--surface-panel)] border border-[var(--tone-bad-border)] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-semibold text-[var(--tone-bad)]">
                        Cần cảnh báo
                      </p>
                      <OctagonAlert className="w-5 h-5 text-[var(--tone-bad)] shrink-0 stroke-[2.2]" />
                    </div>
                    <p className="mt-2.5 font-mono-num text-[28px] font-bold text-[var(--tone-bad)] leading-none">
                      {stats.poor}
                    </p>
                    <div className="mt-3">
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stats.poorPct}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[var(--tone-bad)]"
                        />
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--tone-bad)] tabular-nums font-medium">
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
                    className="bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] rounded-xl px-5 py-4 flex flex-col gap-3.5 overflow-hidden"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        <motion.span
                          aria-hidden="true"
                          animate={{ scale: [1, 1.35, 1], opacity: [0.55, 0, 0.55] }}
                          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                          className="absolute inset-0 rounded-full bg-[var(--tone-bad)]"
                        />
                        <div className="relative w-10 h-10 rounded-full bg-[var(--tone-bad)] text-white flex items-center justify-center">
                          <OctagonAlert className="w-5 h-5 stroke-[2.3]" />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-[14px] font-bold text-[var(--tone-bad)] leading-snug">
                          {stats.flaggedCount > 0
                            ? `Cảnh báo ${stats.criticalPortals.length} cổng rủi ro cao (${stats.flaggedCount} cổng không ổn định)`
                            : `Phát hiện ${stats.criticalPortals.length} cổng dưới ngưỡng cảnh báo 60%`}
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                          Bấm vào từng mã bên dưới để kiểm tra chi tiết rủi ro và ghi chú.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full pt-3 border-t border-[var(--tone-bad-border)]/45">
                      {stats.criticalPortals.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => openPortalResult(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors whitespace-nowrap ${
                            p.flagged
                              ? 'bg-[var(--tone-bad)] border-[var(--tone-bad)] text-white hover:brightness-110'
                              : 'bg-[var(--surface-panel)] border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad)] hover:text-white'
                          }`}
                        >
                          <CountryFlag country={p.country} size="sm" />
                          <span className="uppercase">{p.name}</span>
                          <span className="font-mono-num">{p.flagged ? 'Không OK' : p.rate}</span>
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
                  <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
                      <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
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

            {/* Mục: CƠ SỞ DỮ LIỆU */}
            {activeSection === 'database' && renderDatabaseTable()}

            {/* Mục: CHUYỂN ĐIỂM */}
            {activeSection === 'transfer' && (
              <TransferPoints
                onToggleStandalone={() => setIsStandaloneTransfer(true)}
              />
            )}

            {/* Mục: LỊCH SỬ TRA CỨU */}
            {activeSection === 'history' && (
              <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-[var(--text-muted)] tabular-nums">
                    {history.length === 0
                      ? 'Chưa có lượt tra cứu nào được lưu.'
                      : `Đã lưu ${history.length} lượt tra cứu gần nhất trên thiết bị này.`}
                  </p>

                  {history.length > 0 && (
                    confirmClearHistory ? (
                      <span className="inline-flex items-center gap-3 text-[12px]">
                        <button
                          type="button"
                          onClick={handleClearHistory}
                          className="font-semibold text-[var(--tone-bad)] hover:underline"
                        >
                          Xác nhận xóa hết
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearHistory(false)}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          Hủy
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(true)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa lịch sử</span>
                      </button>
                    )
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
                      className="mt-5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)]"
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

            {/* Mục: CH (Domain cổng tổng, Chỉnh cổng Không OK, Cấu hình & Bảo mật token) */}
            {activeSection === 'settings' && (
              <div className="space-y-6 max-w-4xl">
                {/* Cấu hình domain uy tín — cổng tổng duy nhất */}
                <OfficialDomainCard
                  config={officialDomain}
                  sessionToken={sessionToken}
                  isOwner={userRole === 'owner'}
                  onChange={setOfficialDomain}
                  onUnauthorized={() => {
                    void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                  }}
                  onNotify={showToast}
                />

                {/* Bảng chỉnh sửa cổng Không OK — mở cho cả Admin và khách được cấp token/link */}
                <PortalStatusManager
                  portals={portals}
                  sessionToken={sessionToken}
                  isOwner={userRole === 'owner'}
                  onPortalsChange={(nextPortals) => {
                    setPortals(nextPortals);
                    setSelectedPortal((curr) =>
                      curr ? nextPortals.find((p) => p.id === curr.id) ?? null : null
                    );
                  }}
                  onRefresh={() => {
                    void fetchProtectedPortals(sessionToken, true);
                    showToast('Đã đồng bộ dữ liệu cổng mới nhất.');
                  }}
                  onUnauthorized={() => {
                    void handleLogout('Phiên truy cập đã hết hạn hoặc token đã bị thu hồi.');
                  }}
                  onNotify={showToast}
                />

                <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)]">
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
                      onUnauthorized={() => {
                        void handleLogout('Phiên Chủ sở hữu đã hết hạn. Vui lòng đăng nhập lại.');
                      }}
                      onNotify={showToast}
                    />
                    <ShareTokenManager
                      sessionToken={sessionToken}
                      linkGuard={linkGuard}
                      onUnauthorized={() => {
                        void handleLogout('Phiên Chủ sở hữu đã hết hạn. Vui lòng đăng nhập lại.');
                      }}
                      onNotify={showToast}
                    />
                  </>
                )}

                {/* Bảo mật phiên truy cập */}
                <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)]">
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

                    <button
                      type="button"
                      onClick={() => {
                        void handleLogout();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12px] font-semibold border border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Khóa phiên ngay</span>
                    </button>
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
                        className="px-4 py-2 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter]"
                      >
                        {rotatingToken ? 'Đang cập nhật...' : 'Cập nhật mã Chủ sở hữu'}
                      </button>
                    </form>
                  )}
                </section>

                {/* Tải dữ liệu */}
                <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

        {/* Hộp thoại kết quả tra cứu */}
        <ResultModal
          portal={selectedPortal}
          theme={settings.theme}
          onClose={() => setSelectedPortal(null)}
          typewriterEffect={settings.typewriterEffect}
          showDisclaimer={settings.showDisclaimer}
        />

        {/* Thông báo ngắn góc màn hình */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 px-4 py-2.5 rounded-lg bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--text-primary)] animate-modal-in"
          >
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
