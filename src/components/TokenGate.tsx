import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  Sun,
  Moon,
  OctagonAlert,
  ArrowRight,
  Lock,
} from 'lucide-react';

export type AuthMode = 'setup' | 'env' | 'claimed';
export type UserRole = 'owner' | 'guest';
export type TokenScope = 'all' | 'transfer';

interface TokenGateProps {
  mode: AuthMode;
  theme: 'dark' | 'light';
  noticeMessage?: string | null;
  onToggleTheme: () => void;
  onAuthenticated: (
    sessionToken: string,
    mode: AuthMode,
    role: UserRole,
    scope: TokenScope,
    tokenLabel?: string
  ) => void;
}

function generateOwnerToken(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(18);
  window.crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `CHU-${chars.slice(0, 6)}-${chars.slice(6, 12)}-${chars.slice(12, 18)}`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Thử phương án dự phòng trong iframe
    }
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export const TokenGate: React.FC<TokenGateProps> = ({
  mode,
  theme,
  noticeMessage,
  onToggleTheme,
  onAuthenticated,
}) => {
  const isSetup = mode === 'setup';
  const isTransferUrl =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'chuyen-diem';
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(isSetup);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoTriedRef = useRef(false);

  const verifyToken = async (raw: string, endpoint: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: raw }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        sessionToken?: string;
        mode?: AuthMode;
        role?: UserRole;
        scope?: TokenScope;
        tokenLabel?: string;
        error?: string;
      };

      if (!response.ok || !data.sessionToken) {
        setError(data.error || 'Không thể xác thực mã token. Vui lòng thử lại.');
        return;
      }

      onAuthenticated(
        data.sessionToken,
        data.mode ?? (isSetup ? 'claimed' : mode),
        data.role ?? (isSetup ? 'owner' : 'guest'),
        data.scope === 'transfer' ? 'transfer' : 'all',
        data.tokenLabel
      );
    } catch {
      setError('Lỗi kết nối tới máy chủ xác thực. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tự động đọc link chia sẻ dạng #ma=... (giữ nguyên ?view=chuyen-diem) rồi xóa hash khỏi thanh địa chỉ
  useEffect(() => {
    if (isSetup || autoTriedRef.current) return;
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#ma=')) return;

    const invitedToken = decodeURIComponent(hash.slice(4)).trim();
    const cleanPath = window.location.pathname.startsWith('/g/')
      ? '/'
      : window.location.pathname;
    window.history.replaceState(null, '', cleanPath + window.location.search);
    if (!invitedToken) return;

    autoTriedRef.current = true;
    setTokenInput(invitedToken);
    void verifyToken(invitedToken, '/api/auth/verify');
  }, [isSetup]);

  const handleGenerate = () => {
    const generated = generateOwnerToken();
    setTokenInput(generated);
    setShowToken(true);
    setError(null);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!tokenInput.trim()) return;
    const ok = await copyTextSafe(tokenInput.trim());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError(
        isSetup
          ? 'Vui lòng nhập hoặc tạo mã Chủ sở hữu.'
          : 'Vui lòng nhập mã token đã được chia sẻ.'
      );
      return;
    }
    if (isSetup && trimmed.length < 6) {
      setError('Mã Chủ sở hữu cần tối thiểu 6 ký tự để đảm bảo an toàn.');
      return;
    }
    await verifyToken(trimmed, isSetup ? '/api/auth/setup' : '/api/auth/verify');
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="h-14 px-5 sm:px-8 flex items-center justify-between border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[var(--accent-gold)] shrink-0" />
          <span className="font-display text-[16px] font-bold tracking-tight whitespace-nowrap">
            {isTransferUrl ? (
              <>
                V79 <span className="text-[var(--accent-gold)]">Chuyển Điểm</span>
              </>
            ) : (
              <>
                Tra Cứu <span className="text-[var(--accent-gold)]">Cổng</span>
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
          aria-label="Chuyển đổi giao diện tối và sáng"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Nền sáng' : 'Nền tối'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[460px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden"
        >
          <div className="px-6 sm:px-8 pt-8 pb-6 border-b border-[var(--border-hairline)]">
            <div className="w-12 h-12 rounded-xl bg-[var(--accent-gold-bg)] border border-[var(--border-hairline)] flex items-center justify-center mb-5">
              {isSetup ? (
                <KeyRound className="w-6 h-6 text-[var(--accent-gold)]" />
              ) : (
                <Lock className="w-6 h-6 text-[var(--accent-gold)]" />
              )}
            </div>

            <h1 className="font-display text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              {isSetup
                ? 'Thiết lập mã Chủ sở hữu'
                : isTransferUrl
                  ? 'Nhập mã để mở Chuyển điểm V79'
                  : 'Nhập mã token để truy cập'}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
              {isSetup
                ? 'Chỉ người tạo hệ thống giữ mã Chủ sở hữu này để tạo và chia sẻ token riêng hoặc link mời cho người khác.'
                : isTransferUrl
                  ? 'Nhập mã token hoặc mở đúng đường dẫn mời do Admin gửi để vào thẳng màn hình Chuyển điểm V79.'
                  : 'Liên hệ Admin để nhận mã token hoặc đường dẫn mời. Phiên đăng nhập được giữ tự động khi tách tab mới.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-6 space-y-4">
            {noticeMessage && !error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] text-[12px] text-[var(--tone-bad)]">
                <OctagonAlert className="w-4 h-4 shrink-0 mt-0.5 stroke-[2.2]" />
                <span className="leading-relaxed font-medium">{noticeMessage}</span>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="access-token-input"
                  className="text-[12px] font-semibold text-[var(--text-secondary)]"
                >
                  {isSetup ? 'Mã Chủ sở hữu (giữ bí mật)' : 'Mã token truy cập'}
                </label>

                {isSetup && (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tạo mã ngẫu nhiên</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <input
                  id="access-token-input"
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(e) => {
                    setTokenInput(e.target.value);
                    setError(null);
                  }}
                  placeholder={isSetup ? 'Ví dụ: CHU-XXXXXX-XXXXXX' : 'Dán mã token được chia sẻ...'}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  autoFocus
                  className="w-full h-11 pl-3.5 pr-20 rounded-lg text-[14px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-colors"
                />

                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {isSetup && tokenInput.trim() && (
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                      aria-label="Sao chép mã Chủ sở hữu"
                      title="Sao chép mã"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-[var(--tone-good)]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowToken((v) => !v)}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                    aria-label={showToken ? 'Ẩn mã token' : 'Hiện mã token'}
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetup && copied && (
                <p className="text-[12px] text-[var(--tone-good)] font-medium">
                  Đã sao chép mã Chủ sở hữu — hãy cất kỹ để dùng cho các lần đăng nhập sau.
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] text-[12px] text-[var(--tone-bad)]"
              >
                <OctagonAlert className="w-4 h-4 shrink-0 mt-0.5 stroke-[2.2]" />
                <span className="leading-relaxed font-medium">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] duration-150 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-gold)]"
            >
              <span>
                {submitting
                  ? 'Đang xác thực...'
                  : isSetup
                    ? 'Kích hoạt quyền Chủ sở hữu'
                    : isTransferUrl
                      ? 'Mở Chuyển điểm V79'
                      : 'Xác nhận và vào tra cứu'}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)] text-center pt-1">
              {isSetup
                ? 'Sau khi kích hoạt, bạn có thể tạo token và link mời riêng cho người khác trong mục CH.'
                : 'Nếu Admin thu hồi mã token, phiên truy cập sẽ tự động khóa ngay lập tức.'}
            </p>
          </form>
        </motion.div>
      </main>
    </div>
  );
};
