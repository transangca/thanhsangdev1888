import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Globe,
  ExternalLink,
  Copy,
  Check,
  Save,
  Trash2,
} from 'lucide-react';
import { OfficialDomainConfig, formatVietnameseDateTime } from '../data/portals';

interface OfficialDomainCardProps {
  config: OfficialDomainConfig | null;
  sessionToken: string | null;
  isOwner: boolean;
  canEdit?: boolean;
  workspaceTokenId?: string | null;
  workspaceLabel?: string;
  onChange: (next: OfficialDomainConfig | null) => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Dự phòng trong iframe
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

export const OfficialDomainCard: React.FC<OfficialDomainCardProps> = ({
  config,
  sessionToken,
  isOwner,
  canEdit,
  workspaceTokenId,
  workspaceLabel,
  onChange,
  onUnauthorized,
  onNotify,
}) => {
  const allowEdit = canEdit ?? isOwner;
  const [domainInput, setDomainInput] = useState(config?.url || '');
  const [labelInput, setLabelInput] = useState(config?.label || 'Cổng tổng duy nhất');
  const [noteInput, setNoteInput] = useState(
    config?.note || 'Địa chỉ chính thức duy nhất — độ nhả cao, độ bảo mật cao, nạp rút ổn định.'
  );
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDomainInput(config?.url || '');
    setLabelInput(config?.label || 'Cổng tổng duy nhất');
    setNoteInput(
      config?.note ||
        (config ? '' : 'Địa chỉ chính thức duy nhất — độ nhả cao, độ bảo mật cao, nạp rút ổn định.')
    );
  }, [config]);

  useEffect(() => {
    setError(null);
    setConfirmClear(false);
  }, [workspaceTokenId]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    if (workspaceTokenId) headers['X-Workspace-Token'] = workspaceTokenId;
    return headers;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) {
      setError('Vui lòng nhập domain hoặc đường dẫn chính thức của cổng tổng.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/official-domain', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          domain: domainInput.trim(),
          label: labelInput.trim() || 'Cổng tổng duy nhất',
          note: noteInput.trim(),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        officialDomain?: OfficialDomainConfig | null;
        error?: string;
      };
      if (!res.ok || !data.officialDomain) {
        setError(data.error || 'Không thể lưu cấu hình domain uy tín.');
        return;
      }
      onChange(data.officialDomain);
      onNotify(`Đã lưu domain cổng tổng duy nhất: ${data.officialDomain.domain}`);
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu domain.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/official-domain', {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setError('Không thể gỡ cấu hình domain hiện tại.');
        return;
      }
      onChange(null);
      setConfirmClear(false);
      setDomainInput('');
      onNotify('Đã gỡ cấu hình domain cổng tổng.');
    } catch {
      setError('Lỗi kết nối máy chủ khi gỡ cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!config?.url) return;
    const ok = await copyTextSafe(config.url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onNotify(`Đã sao chép domain cổng tổng: ${config.domain}`);
    }
  };

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[var(--tone-good)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Domain uy tín — Cổng tổng duy nhất
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {allowEdit
                ? workspaceTokenId
                  ? `Đang chỉnh domain riêng cho token "${workspaceLabel || workspaceTokenId}" — không đồng bộ sang Admin hoặc token khác.`
                  : isOwner
                    ? 'Cấu hình địa chỉ chính thức riêng cho phiên quản trị của bạn. Mỗi token chia sẻ có domain hoàn toàn độc lập.'
                    : 'Cấu hình domain riêng chỉ hiển thị cho token của bạn — không ảnh hưởng tới Admin hoặc token khác.'
                : 'Địa chỉ chính thức duy nhất được xác thực trên hệ thống.'}
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 sm:px-6 py-5 space-y-5">
        {/* Khối hiển thị cổng tổng hiện tại */}
        {config ? (
          <div className="p-4 rounded-xl bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--tone-good)] shrink-0" />
                <span className="text-[12px] font-semibold text-[var(--tone-good)]">
                  {config.label || 'Cổng tổng duy nhất'}
                </span>
              </div>
              <p className="font-mono-num text-[17px] font-bold text-[var(--text-primary)] break-all">
                {config.domain}
              </p>
              {config.note && (
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  {config.note}
                </p>
              )}
              <p className="text-[11px] font-mono-num text-[var(--text-muted)]">
                Cập nhật: {formatVietnameseDateTime(new Date(config.updatedAt).toISOString())}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-semibold bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>

              <a
                href={config.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-semibold bg-[var(--tone-good)] text-[#062419] hover:brightness-105 transition-[filter] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở cổng tổng</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[var(--surface-canvas)] border border-dashed border-[var(--border-hairline)] text-[13px] text-[var(--text-muted)] text-center">
            {allowEdit
              ? 'Chưa cấu hình domain riêng. Nhập tên miền ở biểu mẫu bên dưới để hiển thị trên phiên của bạn.'
              : 'Hiện chưa có domain cổng tổng duy nhất được công bố.'}
          </div>
        )}

        {/* Biểu mẫu cấu hình riêng theo từng token/owner */}
        {allowEdit && (
          <form onSubmit={handleSave} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <label className="sm:col-span-7 block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  Tên miền / URL cổng tổng duy nhất
                </span>
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => {
                    setDomainInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="Ví dụ: https://v79.com hoặc v79.com"
                  maxLength={200}
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </label>

              <label className="sm:col-span-5 block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  Tên hiển thị
                </span>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="Cổng tổng duy nhất"
                  maxLength={80}
                  className="w-full h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Mô tả xác thực ngắn
              </span>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Ví dụ: Địa chỉ chính thức duy nhất — độ nhả cao, độ bảo mật cao, nạp rút ổn định."
                maxLength={200}
                className="w-full h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>

            {error && (
              <p className="text-[12px] font-medium text-[var(--tone-bad)]">{error}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                {config &&
                  (confirmClear ? (
                    <span className="inline-flex items-center gap-3 text-[12px]">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleClear()}
                        className="font-semibold text-[var(--tone-bad)] hover:underline"
                      >
                        Xác nhận gỡ domain
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Hủy
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Gỡ cấu hình</span>
                    </button>
                  ))}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Đang lưu...' : 'Lưu cổng tổng duy nhất'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
