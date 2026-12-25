import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Copy,
  Check,
  RefreshCw,
  Save,
  Link2,
} from 'lucide-react';
import { LinkGuardConfig, formatVietnameseDateTime } from '../data/portals';

interface LinkGuardCardProps {
  config: LinkGuardConfig | null;
  sessionToken: string | null;
  onChange: (next: LinkGuardConfig) => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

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

export const LinkGuardCard: React.FC<LinkGuardCardProps> = ({
  config,
  sessionToken,
  onChange,
  onUnauthorized,
  onNotify,
}) => {
  const [enabled, setEnabled] = useState(config?.enabled ?? false);
  const [entrySlug, setEntrySlug] = useState(config?.entrySlug ?? '');
  const [shareBaseUrl, setShareBaseUrl] = useState(config?.shareBaseUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    setEnabled(config.enabled);
    setEntrySlug(config.entrySlug);
    setShareBaseUrl(config.shareBaseUrl);
  }, [config]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    return headers;
  };

  const baseOrigin = (shareBaseUrl.trim() || window.location.origin).replace(/\/+$/, '');
  const activeSlug = entrySlug.trim().toLowerCase();
  const secretEntryUrl = activeSlug ? `${baseOrigin}/g/${activeSlug}` : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/link-guard', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          enabled,
          entrySlug: activeSlug,
          shareBaseUrl: shareBaseUrl.trim(),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        linkGuard?: LinkGuardConfig;
        error?: string;
      };
      if (!res.ok || !data.linkGuard) {
        setError(data.error || 'Không thể lưu cấu hình bảo vệ đường dẫn.');
        return;
      }
      onChange(data.linkGuard);
      onNotify(
        data.linkGuard.enabled
          ? 'Đã bật khóa truy cập trực tiếp và lưu đường dẫn bí mật.'
          : 'Đã lưu cấu hình bảo vệ đường dẫn (đang tắt khóa trực tiếp).'
      );
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  const handleRotate = async () => {
    setRotating(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/link-guard/rotate', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        linkGuard?: LinkGuardConfig;
        error?: string;
      };
      if (!res.ok || !data.linkGuard) {
        setError(data.error || 'Không thể đổi mã đường dẫn bí mật.');
        return;
      }
      onChange(data.linkGuard);
      onNotify('Đã đổi mã đường dẫn bí mật mới. Mọi link cửa cũ đã bị vô hiệu hóa.');
    } catch {
      setError('Lỗi kết nối máy chủ khi đổi mã đường dẫn.');
    } finally {
      setRotating(false);
    }
  };

  const handleCopyEntry = async () => {
    if (!secretEntryUrl) return;
    const ok = await copyTextSafe(secretEntryUrl);
    if (ok) {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
      onNotify('Đã sao chép đường dẫn gốc bí mật.');
    }
  };

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Bảo vệ link gốc &amp; đường dẫn mời
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Chặn người lạ mở thẳng địa chỉ gốc (hiển thị trang 404 trung tính). Chỉ ai có link cửa bí mật mới vào được màn hình xác thực.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="px-5 sm:px-6 py-5 space-y-4">
        {/* Công tắc bật/tắt chặn truy cập trực tiếp */}
        <div className="flex items-center justify-between gap-4 p-3.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-hairline)]">
          <div>
            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
              Chặn mở trực tiếp trang gốc
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {enabled
                ? 'Đang bật — người lạ vào thẳng địa chỉ gốc sẽ thấy trang 404 không tìm thấy.'
                : 'Đang tắt — ai có link gốc đều mở tới màn hình nhập token.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((v) => !v)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
              enabled ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Link cửa bí mật hiện tại */}
        {secretEntryUrl && (
          <div className="p-3.5 rounded-lg bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--tone-good)]">
                <Link2 className="w-3.5 h-3.5" />
                <span>Link gốc bí mật của bạn</span>
              </span>
              {config?.updatedAt && (
                <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                  Cập nhật: {formatVietnameseDateTime(new Date(config.updatedAt).toISOString())}
                </span>
              )}
            </div>
            <p className="font-mono-num text-[12px] text-[var(--text-primary)] break-all select-all">
              {secretEntryUrl}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => void handleCopyEntry()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedUrl ? 'Đã chép' : 'Copy link gốc bí mật'}</span>
              </button>
              <button
                type="button"
                disabled={rotating}
                onClick={() => void handleRotate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
                <span>Đổi mã cửa mới</span>
              </button>
            </div>
          </div>
        )}

        {/* Chỉnh mã cửa bí mật & domain thay thế */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Mã đường dẫn bí mật (/g/...)
            </span>
            <input
              type="text"
              value={entrySlug}
              onChange={(e) => {
                setEntrySlug(e.target.value);
                setError(null);
              }}
              placeholder="Ví dụ: cua-rieng-88"
              maxLength={48}
              spellCheck={false}
              autoComplete="off"
              className="w-full h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Domain phụ tạo link mời (tùy chọn)
            </span>
            <input
              type="text"
              value={shareBaseUrl}
              onChange={(e) => {
                setShareBaseUrl(e.target.value);
                setError(null);
              }}
              placeholder="Ví dụ: https://tenmien-phu.com"
              maxLength={200}
              spellCheck={false}
              autoComplete="off"
              className="w-full h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>
        </div>

        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          Lưu ý: Để đổi hẳn tên miền hiển thị trên thanh địa chỉ sang một domain khác, bạn cần gắn tên miền riêng hoặc proxy (như Cloudflare) trỏ về hệ thống rồi điền vào ô <strong>Domain phụ tạo link mời</strong>. Sau khi khách bấm link có token, thanh địa chỉ sẽ tự động xóa cả mã cửa lẫn token.
        </p>

        {error && (
          <p className="text-[12px] font-medium text-[var(--tone-bad)]">{error}</p>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu bảo vệ đường dẫn'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
