import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Copy,
  Check,
  RefreshCw,
  Save,
  Link2,
  Users,
  Download,
  Trash2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { LinkGuardConfig, formatVietnameseDateTime } from '../data/portals';
import { BouncingDots } from './BouncingDots';
import type { TokenScope } from './TokenGate';
import type { ShareTokenItem } from './ShareTokenManager';

interface LinkGuardCardProps {
  config: LinkGuardConfig | null;
  sessionToken: string | null;
  onChange: (next: LinkGuardConfig) => void;
  onTokensCreated?: () => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

interface BatchCreatedEntry {
  tokenValue: string;
  token: ShareTokenItem;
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

const MAX_BATCH_ACCOUNTS = 50;

function parseAccountNames(raw: string): { names: string[]; duplicates: number } {
  const parts = raw.split(/[\r\n,;]+/);
  const seen = new Set<string>();
  const names: string[] = [];
  let duplicates = 0;

  for (const part of parts) {
    const cleaned = part.trim().slice(0, 60);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    names.push(cleaned);
  }
  return { names, duplicates };
}

function csvSafeCell(value: string): string {
  const normalized = value.replace(/"/g, '""');
  const needsPrefix = /^[=+\-@\t\r]/.test(normalized);
  return `"${needsPrefix ? "'" : ''}${normalized}"`;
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
  onTokensCreated,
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

  // Tạo hàng loạt theo danh sách tên tài khoản
  const [bulkInput, setBulkInput] = useState('');
  const [bulkScope, setBulkScope] = useState<TokenScope>('all');
  const [bulkDuration, setBulkDuration] = useState('24h');
  const [bulkLinkType, setBulkLinkType] = useState<'all' | 'transfer'>('all');
  const [bulkCreating, setBulkCreating] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [batchResults, setBatchResults] = useState<BatchCreatedEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    setEnabled(config.enabled);
    setEntrySlug(config.entrySlug);
    setShareBaseUrl(config.shareBaseUrl);
  }, [config]);

  const parsedBulk = useMemo(() => parseAccountNames(bulkInput), [bulkInput]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    return headers;
  };

  const safeOrigin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const baseOrigin = (shareBaseUrl.trim() || safeOrigin).replace(/\/+$/, '');
  const activeSlug = entrySlug.trim().toLowerCase();
  const secretEntryUrl = activeSlug ? `${baseOrigin}/g/${activeSlug}` : '';

  const isPrivateDevPreview =
    typeof window !== 'undefined' &&
    window.location.hostname.startsWith('ais-dev-') &&
    !shareBaseUrl.trim();

  // Dùng mã cửa bí mật đã lưu trên máy chủ để đảm bảo mọi link mời đều mở được ngay
  const buildInviteUrl = (tokenValue: string, scope: TokenScope) => {
    const encoded = encodeURIComponent(tokenValue);
    const serverSlug = (config?.entrySlug || activeSlug).trim().toLowerCase();
    const gatePath = serverSlug ? `/g/${serverSlug}` : '/';
    const useTransfer = scope === 'transfer' || bulkLinkType === 'transfer';
    const base = `${baseOrigin}${gatePath}`;
    return useTransfer ? `${base}?view=chuyen-diem#ma=${encoded}` : `${base}#ma=${encoded}`;
  };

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

  const flashCopied = (key: string, msg: string) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
    onNotify(msg);
  };

  const handleBulkCreate = async () => {
    setBulkError(null);
    if (parsedBulk.names.length === 0) {
      setBulkError('Vui lòng nhập ít nhất 1 tên tài khoản (mỗi dòng 1 tên).');
      return;
    }
    if (parsedBulk.names.length > MAX_BATCH_ACCOUNTS) {
      setBulkError(`Mỗi lần tạo tối đa ${MAX_BATCH_ACCOUNTS} tài khoản (hiện đang có ${parsedBulk.names.length}).`);
      return;
    }

    setBulkCreating(true);
    try {
      const res = await fetch('/api/owner/tokens/batch', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          labels: parsedBulk.names,
          scope: bulkScope,
          duration: bulkDuration,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        created?: BatchCreatedEntry[];
        skippedCount?: number;
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.created)) {
        setBulkError(data.error || 'Không thể tạo hàng loạt link mời.');
        return;
      }
      setBatchResults(data.created);
      setBulkInput('');
      setCopiedKey(null);
      onTokensCreated?.();
      const extra =
        data.skippedCount && data.skippedCount > 0
          ? ` (bỏ qua ${data.skippedCount} tên trùng)`
          : '';
      onNotify(`Đã tạo thành công ${data.created.length} tài khoản kèm link mời riêng${extra}.`);
    } catch {
      setBulkError('Lỗi kết nối máy chủ khi tạo hàng loạt.');
    } finally {
      setBulkCreating(false);
    }
  };

  const handleCopyAllLinks = async () => {
    if (batchResults.length === 0) return;
    const text = batchResults
      .map((entry) => buildInviteUrl(entry.tokenValue, entry.token.scope))
      .join('\n');
    const ok = await copyTextSafe(text);
    if (ok) flashCopied('all-links', `Đã sao chép ${batchResults.length} link mời.`);
  };

  const handleCopyAllFull = async () => {
    if (batchResults.length === 0) return;
    const text = batchResults
      .map(
        (entry) =>
          `${entry.token.label} | ${entry.tokenValue} | ${buildInviteUrl(
            entry.tokenValue,
            entry.token.scope
          )}`
      )
      .join('\n');
    const ok = await copyTextSafe(text);
    if (ok) {
      flashCopied('all-full', `Đã sao chép đầy đủ ${batchResults.length} dòng (Tên TK | Token | Link).`);
    }
  };

  const handleExportCsv = () => {
    if (batchResults.length === 0) return;
    const header = ['Tên tài khoản', 'Phạm vi', 'Mã token', 'Link mời', 'Hết hạn']
      .map(csvSafeCell)
      .join(',');
    const rows = batchResults.map((entry) => {
      const scopeLabel =
        entry.token.scope === 'transfer' ? 'Chỉ Chuyển điểm V79' : 'Toàn hệ thống';
      const expiresText = entry.token.expiresAt
        ? formatVietnameseDateTime(new Date(entry.token.expiresAt).toISOString())
        : 'Không giới hạn';
      return [
        entry.token.label,
        scopeLabel,
        entry.tokenValue,
        buildInviteUrl(entry.tokenValue, entry.token.scope),
        expiresText,
      ]
        .map(csvSafeCell)
        .join(',');
    });
    const csv = `\uFEFF${header}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `danh-sach-link-moi-${batchResults.length}-tk.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Đã tải xuống CSV gồm ${batchResults.length} tài khoản.`);
  };

  return (
    <section className="ui-card rounded-2xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/35 flex flex-wrap items-start justify-between gap-3">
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
        <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)]">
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
          <div className="p-3.5 rounded-xl bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] space-y-2">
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
                className="ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[var(--text-primary)] whitespace-nowrap"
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
                className="ui-pill-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-60 whitespace-nowrap"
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
              className="ac-input-3d w-full h-10 px-3 rounded-xl text-[13px] font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans"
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
              className="ac-input-3d w-full h-10 px-3 rounded-xl text-[13px] font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans"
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
            className="ac-btn-gold-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span className="inline-flex items-center">
              {saving ? (
                <>
                  <span>Đang lưu</span>
                  <BouncingDots size="xs" tone="current" />
                </>
              ) : (
                'Lưu bảo vệ đường dẫn'
              )}
            </span>
          </button>
        </div>
      </form>

      {/* Tạo hàng loạt link & token theo danh sách tên tài khoản */}
      <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)]/30 px-5 sm:px-6 py-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Users className="w-4 h-4 text-[var(--accent-gold)] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Tạo hàng loạt link &amp; token theo tên tài khoản
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Nhập danh sách tên tài khoản (mỗi dòng 1 tên, hoặc cách nhau bằng dấu phẩy). Hệ thống tự tạo mỗi tài khoản 1 token &amp; link mời riêng gắn với đường dẫn bí mật ở trên.
              </p>
            </div>
          </div>

          {parsedBulk.names.length > 0 && (
            <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-gold)] whitespace-nowrap">
              {parsedBulk.names.length}/{MAX_BATCH_ACCOUNTS} tài khoản
              {parsedBulk.duplicates > 0 ? ` · bỏ ${parsedBulk.duplicates} trùng` : ''}
            </span>
          )}
        </div>

        {isPrivateDevPreview && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--tone-mid-soft)] border border-[var(--border-hairline)] flex items-start gap-2 text-[11.5px] leading-relaxed text-[var(--tone-mid)]"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Đang dùng địa chỉ nháp nội bộ (<span className="font-mono-num">ais-dev-...</span>). Muốn gửi link cho người khác mở được, hãy điền <strong>Domain phụ tạo link mời</strong> ở trên trước khi copy.
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div className="relative">
            <textarea
              value={bulkInput}
              onChange={(e) => {
                setBulkInput(e.target.value);
                setBulkError(null);
              }}
              rows={4}
              placeholder={'Ví dụ:\nanhminh01\nngochuyen99\nkhachvip_03\nhiep110303'}
              spellCheck={false}
              className="ac-input-3d w-full px-3.5 py-2.5 rounded-xl text-[13px] font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans resize-y min-h-[96px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <label className="sm:col-span-3 block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Phạm vi truy cập
              </span>
              <select
                value={bulkScope}
                onChange={(e) => {
                  const next = e.target.value === 'transfer' ? 'transfer' : 'all';
                  setBulkScope(next);
                  if (next === 'transfer') setBulkLinkType('transfer');
                }}
                className="ac-input-3d w-full h-10 px-3 rounded-xl text-[13px] text-[var(--text-primary)]"
              >
                {SCOPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-3 block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Thời hạn hiệu lực
              </span>
              <select
                value={bulkDuration}
                onChange={(e) => setBulkDuration(e.target.value)}
                className="ac-input-3d w-full h-10 px-3 rounded-xl text-[13px] text-[var(--text-primary)]"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-3 block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Định dạng link mời
              </span>
              <select
                value={bulkScope === 'transfer' ? 'transfer' : bulkLinkType}
                disabled={bulkScope === 'transfer'}
                onChange={(e) =>
                  setBulkLinkType(e.target.value === 'transfer' ? 'transfer' : 'all')
                }
                className="ac-input-3d w-full h-10 px-3 rounded-xl text-[13px] text-[var(--text-primary)] disabled:opacity-60"
              >
                <option value="all">Link vào hệ thống</option>
                <option value="transfer">Link Chuyển điểm V79</option>
              </select>
            </label>

            <div className="sm:col-span-3 flex items-center gap-2">
              {bulkInput.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setBulkInput('');
                    setBulkError(null);
                  }}
                  title="Xóa danh sách đã nhập"
                  className="ui-pill-btn h-10 w-10 rounded-xl inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--tone-bad)] shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                disabled={bulkCreating || parsedBulk.names.length === 0}
                onClick={() => void handleBulkCreate()}
                className="ac-btn-gold-3d flex-1 h-10 px-3.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-55 whitespace-nowrap"
              >
                <Sparkles className={`w-3.5 h-3.5 shrink-0 ${bulkCreating ? 'animate-pulse' : ''}`} />
                <span className="inline-flex items-center">
                  {bulkCreating ? (
                    <>
                      <span>Đang tạo</span>
                      <BouncingDots size="xs" tone="current" />
                    </>
                  ) : parsedBulk.names.length > 0 ? (
                    `Tạo ${parsedBulk.names.length} link`
                  ) : (
                    'Tạo hàng loạt'
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>

        {bulkError && (
          <p className="text-[12px] font-medium text-[var(--tone-bad)]">{bulkError}</p>
        )}

        {/* Bảng kết quả sau khi tạo hàng loạt */}
        {batchResults.length > 0 && (
          <div className="ac-well-3d rounded-xl overflow-hidden space-y-0">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-[12px] font-semibold text-[var(--tone-good)]">
                Đã tạo {batchResults.length} link &amp; token riêng (chỉ hiển thị mã gốc một lần)
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyAllLinks()}
                  className="ui-pill-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap"
                >
                  {copiedKey === 'all-links' ? (
                    <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'all-links' ? 'Đã chép' : 'Copy tất cả link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyAllFull()}
                  className="ui-pill-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap"
                >
                  {copiedKey === 'all-full' ? (
                    <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'all-full' ? 'Đã chép' : 'Copy TK | Token | Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="ui-pill-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[var(--accent-gold)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải CSV</span>
                </button>
              </div>
            </div>

            <div className="max-h-[320px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
              {batchResults.map((entry) => {
                const inviteUrl = buildInviteUrl(entry.tokenValue, entry.token.scope);
                const rowLinkKey = `link-${entry.token.id}`;
                const rowFullKey = `full-${entry.token.id}`;
                return (
                  <div
                    key={entry.token.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[var(--surface-subtle)]/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-bold text-[var(--text-primary)]">
                          {entry.token.label}
                        </span>
                        <span className="font-mono-num text-[11.5px] font-semibold text-[var(--accent-gold)] select-all">
                          {entry.tokenValue}
                        </span>
                      </div>
                      <p className="font-mono-num text-[11px] text-[var(--text-muted)] break-all select-all">
                        {inviteUrl}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextSafe(inviteUrl);
                          if (ok) flashCopied(rowLinkKey, `Đã chép link cho "${entry.token.label}".`);
                        }}
                        className="ui-pill-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap"
                      >
                        {copiedKey === rowLinkKey ? (
                          <Check className="w-3 h-3 text-[var(--tone-good)]" />
                        ) : (
                          <Link2 className="w-3 h-3" />
                        )}
                        <span>{copiedKey === rowLinkKey ? 'Đã chép' : 'Copy link'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextSafe(
                            `${entry.token.label} | ${entry.tokenValue} | ${inviteUrl}`
                          );
                          if (ok) flashCopied(rowFullKey, `Đã chép đủ thông tin "${entry.token.label}".`);
                        }}
                        className="ui-pill-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                      >
                        {copiedKey === rowFullKey ? (
                          <Check className="w-3 h-3 text-[var(--tone-good)]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === rowFullKey ? 'Đã chép' : 'TK+Link'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-panel)]/50 text-[11px] text-[var(--text-muted)]">
              Tất cả tài khoản vừa tạo đã tự đồng bộ vào danh sách bên dưới và mục chọn không gian riêng ở đầu trang CH để bạn chỉnh banner, domain &amp; cổng riêng cho từng người.
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
