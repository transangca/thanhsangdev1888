import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  Plus,
  Copy,
  Link2,
  Check,
  Ban,
  ShieldCheck,
  Clock,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { LinkGuardConfig, formatVietnameseDateTime } from '../data/portals';
import type { TokenScope } from './TokenGate';

export interface ShareTokenItem {
  id: string;
  label: string;
  hint: string;
  scope: TokenScope;
  createdAt: number;
  expiresAt: number | null;
  revokedAt: number | null;
  useCount: number;
  lastUsedAt: number | null;
  status: 'active' | 'revoked' | 'expired';
}

interface ShareTokenManagerProps {
  sessionToken: string | null;
  linkGuard?: LinkGuardConfig | null;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

const DURATION_OPTIONS = [
  { value: '1h', label: '1 giờ' },
  { value: '24h', label: '24 giờ' },
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: 'never', label: 'Không giới hạn' },
];

const SCOPE_OPTIONS: { value: TokenScope; label: string }[] = [
  { value: 'all', label: 'Toàn hệ thống' },
  { value: 'transfer', label: 'Chỉ Chuyển điểm V79' },
];

async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Dự phòng cho iframe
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

export const ShareTokenManager: React.FC<ShareTokenManagerProps> = ({
  sessionToken,
  linkGuard,
  onUnauthorized,
  onNotify,
}) => {
  const [tokens, setTokens] = useState<ShareTokenItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState('');
  const [customToken, setCustomToken] = useState('');
  const [scope, setScope] = useState<TokenScope>('all');
  const [duration, setDuration] = useState('24h');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newlyCreated, setNewlyCreated] = useState<{
    tokenValue: string;
    label: string;
    scope: TokenScope;
    expiresAt: number | null;
  } | null>(null);
  const [copiedType, setCopiedType] = useState<'token' | 'link-all' | 'link-v79' | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const authHeaders = useCallback(
    (extra?: Record<string, string>) => {
      const headers: Record<string, string> = { ...(extra || {}) };
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      return headers;
    },
    [sessionToken]
  );

  const loadTokens = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/owner/tokens', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { tokens?: ShareTokenItem[] };
      if (Array.isArray(data.tokens)) {
        setTokens(data.tokens);
      }
    } catch {
      setError('Không thể tải danh sách token đã tạo.');
    } finally {
      setLoading(false);
    }
  }, [authHeaders, onUnauthorized]);

  useEffect(() => {
    void loadTokens();
  }, [loadTokens]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setCopiedType(null);
    try {
      const res = await fetch('/api/owner/tokens', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          label: label.trim() || 'Khách được mời',
          scope,
          duration,
          customToken: customToken.trim(),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        tokenValue?: string;
        token?: ShareTokenItem;
        error?: string;
      };
      if (!res.ok || !data.tokenValue || !data.token) {
        setError(data.error || 'Không thể tạo token chia sẻ mới.');
        return;
      }
      setNewlyCreated({
        tokenValue: data.tokenValue,
        label: data.token.label,
        scope: data.token.scope,
        expiresAt: data.token.expiresAt,
      });
      setTokens((prev) => [data.token!, ...prev]);
      setLabel('');
      setCustomToken('');
      onNotify(`Đã tạo token chia sẻ cho "${data.token.label}".`);
    } catch {
      setError('Lỗi kết nối máy chủ khi tạo token.');
    } finally {
      setCreating(false);
    }
  };

  const isPrivateDevPreview =
    typeof window !== 'undefined' &&
    window.location.hostname.startsWith('ais-dev-') &&
    !linkGuard?.shareBaseUrl?.trim();

  const buildInviteBase = () => {
    const origin = (linkGuard?.shareBaseUrl?.trim() || window.location.origin).replace(/\/+$/, '');
    const gatePath =
      linkGuard?.enabled && linkGuard.entrySlug ? `/g/${linkGuard.entrySlug}` : '/';
    return `${origin}${gatePath}`;
  };

  const buildInviteUrl = (tokenValue: string, transferOnly: boolean) => {
    const encoded = encodeURIComponent(tokenValue);
    const base = buildInviteBase();
    return transferOnly ? `${base}?view=chuyen-diem#ma=${encoded}` : `${base}#ma=${encoded}`;
  };

  const handleCopy = async (kind: 'token' | 'link-all' | 'link-v79') => {
    if (!newlyCreated) return;
    const text =
      kind === 'token'
        ? newlyCreated.tokenValue
        : kind === 'link-v79'
          ? buildInviteUrl(newlyCreated.tokenValue, true)
          : buildInviteUrl(newlyCreated.tokenValue, false);

    const ok = await copyTextSafe(text);
    if (ok) {
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 1800);
      onNotify(
        kind === 'token'
          ? 'Đã sao chép mã token.'
          : kind === 'link-v79'
            ? 'Đã sao chép link mời Chuyển điểm V79.'
            : 'Đã sao chép link mời toàn hệ thống.'
      );
    } else {
      setError('Không thể tự sao chép. Hãy chọn và copy trực tiếp mã hoặc đường dẫn bên dưới.');
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      const res = await fetch(`/api/owner/tokens/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        token?: ShareTokenItem;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setError(data.error || 'Không thể thu hồi token này.');
        return;
      }
      setTokens((prev) => prev.map((t) => (t.id === id ? data.token! : t)));
      setConfirmRevokeId(null);
      onNotify(`Đã thu hồi token "${data.token.label}". Phiên đang mở sẽ bị khóa ngay.`);
    } catch {
      setError('Lỗi kết nối máy chủ khi thu hồi token.');
    }
  };

  const inviteAllUrl = newlyCreated ? buildInviteUrl(newlyCreated.tokenValue, false) : '';
  const inviteV79Url = newlyCreated ? buildInviteUrl(newlyCreated.tokenValue, true) : '';

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      {/* Tiêu đề khu vực */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <KeyRound className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Admin tạo token và link mời cho người khác
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Chỉ mình bạn (Chủ sở hữu) thấy mục này. Dữ liệu token được lưu bền vững, không mất khi sửa mã nguồn hoặc khởi động lại.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadTokens()}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2.5 py-1 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Cảnh báo nếu đang ở link nháp nội bộ ais-dev-... */}
      {isPrivateDevPreview && (
        <div
          role="alert"
          className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-lg bg-[var(--tone-mid-soft)] border border-[var(--border-hairline)] flex items-start gap-2.5 text-[12px] leading-relaxed text-[var(--tone-mid)]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="font-medium">
            Bạn đang copy từ link nháp nội bộ (<span className="font-mono-num">ais-dev-...</span>) nên người khác bấm vào sẽ bị lỗi <strong>404 — Không tìm thấy trang</strong>. Hãy xuất bản ứng dụng để lấy link công khai, rồi điền vào ô <strong>Domain phụ tạo link mời</strong> ở trên (hoặc copy link trực tiếp từ địa chỉ công khai).
          </p>
        </div>
      )}

      {/* Form phát hành token mới */}
      <form onSubmit={handleCreate} className="px-5 sm:px-6 py-5 border-b border-[var(--border-hairline)] space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Tên người nhận (ví dụ: Anh Minh, Khách V79...)"
            maxLength={60}
            className="sm:col-span-6 h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
          />

          <select
            value={scope}
            onChange={(e) => setScope(e.target.value === 'transfer' ? 'transfer' : 'all')}
            aria-label="Phạm vi truy cập token"
            className="sm:col-span-3 h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          >
            {SCOPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            aria-label="Thời hạn token chia sẻ"
            className="sm:col-span-3 h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          >
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={customToken}
            onChange={(e) => {
              setCustomToken(e.target.value);
              setError(null);
            }}
            placeholder="Mã token tùy chỉnh (tối thiểu 6 ký tự, để trống để tự sinh)"
            maxLength={64}
            autoComplete="off"
            spellCheck={false}
            className="sm:col-span-9 h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
          />

          <button
            type="submit"
            disabled={creating}
            className="sm:col-span-3 h-10 px-4 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{creating ? 'Đang tạo...' : 'Tạo token & link'}</span>
          </button>
        </div>

        {error && (
          <p className="text-[12px] font-medium text-[var(--tone-bad)]">{error}</p>
        )}

        {/* Hiện mã token và đường dẫn mời mới tạo */}
        {newlyCreated && (
          <div className="p-4 rounded-lg bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] space-y-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--tone-good)]">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  Đã tạo token cho "{newlyCreated.label}" (
                  {newlyCreated.scope === 'transfer' ? 'Chỉ Chuyển điểm V79' : 'Toàn hệ thống'}) — chỉ hiển thị một lần
                </span>
              </p>
              <p className="mt-1 font-mono-num text-[16px] font-bold text-[var(--text-primary)] tracking-wide break-all select-all">
                {newlyCreated.tokenValue}
              </p>
            </div>

            <div className="space-y-1.5 text-[11px] font-mono-num text-[var(--text-secondary)]">
              {newlyCreated.scope === 'all' && (
                <p className="break-all select-all">
                  <span className="font-sans font-semibold text-[var(--text-muted)] mr-1.5">Link hệ thống:</span>
                  {inviteAllUrl}
                </p>
              )}
              <p className="break-all select-all">
                <span className="font-sans font-semibold text-[var(--text-muted)] mr-1.5">Link Chuyển điểm V79:</span>
                {inviteV79Url}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('token')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-semibold bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
              >
                {copiedType === 'token' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedType === 'token' ? 'Đã chép mã' : 'Sao chép token'}</span>
              </button>

              {newlyCreated.scope === 'all' && (
                <button
                  type="button"
                  onClick={() => void handleCopy('link-all')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] whitespace-nowrap"
                >
                  {copiedType === 'link-all' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedType === 'link-all' ? 'Đã chép link' : 'Copy link hệ thống'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopy('link-v79')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-semibold bg-[#0077b6] hover:bg-[#023e8a] text-white transition-colors whitespace-nowrap"
              >
                {copiedType === 'link-v79' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                <span>{copiedType === 'link-v79' ? 'Đã chép link V79' : 'Copy link Chuyển điểm V79'}</span>
              </button>

              <a
                href="/?view=chuyen-diem"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở tab V79 riêng</span>
              </a>
            </div>
          </div>
        )}
      </form>

      {/* Danh sách token đã phát hành */}
      <div className="divide-y divide-[var(--border-hairline)]">
        {loading && tokens.length === 0 ? (
          <div className="px-6 py-8 text-center text-[13px] text-[var(--text-muted)]">
            Đang tải danh sách token...
          </div>
        ) : tokens.length === 0 ? (
          <div className="px-6 py-8 text-center text-[13px] text-[var(--text-muted)]">
            Bạn chưa phát hành token chia sẻ nào. Hãy tạo token đầu tiên ở phía trên để gửi cho người khác.
          </div>
        ) : (
          tokens.map((item) => {
            const isConfirming = confirmRevokeId === item.id;
            const statusText =
              item.status === 'active'
                ? 'Đang hoạt động'
                : item.status === 'revoked'
                  ? 'Đã thu hồi'
                  : 'Hết hạn';
            const statusClass =
              item.status === 'active'
                ? 'text-[var(--tone-good)]'
                : 'text-[var(--tone-bad)]';

            return (
              <div
                key={item.id}
                className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {item.label}
                    </span>
                    <span className="font-mono-num text-[12px] text-[var(--text-muted)]">
                      ••••{item.hint}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        item.scope === 'transfer'
                          ? 'text-[#0096c7]'
                          : 'text-[var(--accent-gold)]'
                      }`}
                    >
                      {item.scope === 'transfer' ? 'Chỉ V79' : 'Toàn hệ thống'}
                    </span>
                    <span className={`text-[12px] font-medium ${statusClass}`}>
                      {statusText}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] font-mono-num">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        {item.expiresAt
                          ? `Hết hạn: ${formatVietnameseDateTime(new Date(item.expiresAt).toISOString())}`
                          : 'Không giới hạn'}
                      </span>
                    </span>
                    <span>·</span>
                    <span>{item.useCount} lượt dùng</span>
                  </div>
                </div>

                {item.status === 'active' && (
                  <div className="shrink-0">
                    {isConfirming ? (
                      <span className="inline-flex items-center gap-3 text-[12px]">
                        <button
                          type="button"
                          onClick={() => void handleRevoke(item.id)}
                          className="font-semibold text-[var(--tone-bad)] hover:underline"
                        >
                          Xác nhận thu hồi
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeId(null)}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          Hủy
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeId(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Thu hồi</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
