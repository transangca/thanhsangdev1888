import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Link2,
  Save,
  Trash2,
  ExternalLink,
  Upload,
  Globe,
} from 'lucide-react';
import { PromoBannerConfig, formatVietnameseDateTime } from '../data/portals';

interface PromoBannerCardProps {
  config: PromoBannerConfig | null;
  sessionToken: string | null;
  isOwner: boolean;
  canEdit?: boolean;
  workspaceTokenId?: string | null;
  workspaceLabel?: string;
  onChange: (next: PromoBannerConfig | null) => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

/**
 * Nén ảnh về JPEG/WebP chiều rộng tối đa 1400px để lưu gọn và tải nhanh trên cả server lẫn Cloudflare KV.
 */
async function compressImageToDataUrl(file: File): Promise<string> {
  if (file.type === 'image/gif') {
    if (file.size > 680_000) {
      throw new Error('Ảnh GIF cần nhỏ hơn 680KB. Bạn có thể chọn ảnh tĩnh PNG/JPG hoặc dán link ảnh.');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh GIF.'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxWidth = 1400;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Trình duyệt không hỗ trợ nén ảnh.'));
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      let dataUrl = canvas.toDataURL('image/webp', 0.82);
      if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 900_000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      }
      if (dataUrl.length > 900_000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.65);
      }
      if (dataUrl.length > 950_000) {
        reject(new Error('Ảnh sau khi nén vẫn quá lớn. Vui lòng chọn ảnh nhẹ hơn hoặc dán link ảnh https://.'));
        return;
      }
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể mở tệp ảnh này. Vui lòng chọn PNG, JPG, WebP hoặc GIF.'));
    };
    img.src = objectUrl;
  });
}

export const PromoBannerCard: React.FC<PromoBannerCardProps> = ({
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
  const [imageUrl, setImageUrl] = useState(config?.imageUrl || '');
  const [targetUrl, setTargetUrl] = useState(config?.targetUrl || '');
  const [title, setTitle] = useState(config?.title || '');
  const [enabled, setEnabled] = useState(config ? config.enabled : true);
  const [saving, setSaving] = useState(false);
  const [processingImg, setProcessingImg] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setImageUrl(config?.imageUrl || '');
    setTargetUrl(config?.targetUrl || '');
    setTitle(config?.title || '');
    setEnabled(config ? config.enabled : true);
  }, [config]);

  useEffect(() => {
    setError(null);
    setConfirmDelete(false);
  }, [workspaceTokenId]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    if (workspaceTokenId) headers['X-Workspace-Token'] = workspaceTokenId;
    return headers;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      setError('Vui lòng chọn tệp ảnh PNG, JPG, WebP hoặc GIF.');
      return;
    }
    setProcessingImg(true);
    setError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      onNotify('Đã tải và tối ưu ảnh banner. Nhấn "Lưu banner" để áp dụng.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh.');
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) {
      setError('Vui lòng tải ảnh banner lên hoặc dán link ảnh https://.');
      return;
    }
    if (!targetUrl.trim()) {
      setError('Vui lòng nhập link domain sẽ hiển thị trên đầu banner.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/promo-banner', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          enabled,
          imageUrl: imageUrl.trim(),
          targetUrl: targetUrl.trim(),
          title: title.trim(),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        promoBanner?: PromoBannerConfig | null;
        error?: string;
      };
      if (!res.ok || !data.promoBanner) {
        setError(data.error || 'Không thể lưu banner quảng cáo.');
        return;
      }
      onChange(data.promoBanner);
      onNotify(
        data.promoBanner.enabled
          ? `Đã lưu banner quảng cáo — domain ${data.promoBanner.domain} đã hiện trên đầu trang.`
          : 'Đã lưu banner quảng cáo ở trạng thái tạm ẩn.'
      );
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/promo-banner', {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || 'Không thể gỡ banner quảng cáo.');
        return;
      }
      onChange(null);
      setImageUrl('');
      setTargetUrl('');
      setTitle('');
      setConfirmDelete(false);
      onNotify('Đã gỡ banner quảng cáo khỏi đầu trang.');
    } catch {
      setError('Lỗi kết nối máy chủ khi gỡ banner.');
    } finally {
      setSaving(false);
    }
  };

  // Bản xem trước domain trên đầu banner
  const previewDomain = (() => {
    const raw = targetUrl.trim();
    if (!raw) return '';
    try {
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      return u.hostname.toLowerCase();
    } catch {
      return raw;
    }
  })();

  if (!allowEdit) {
    if (!config || !config.enabled) return null;
    return (
      <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Banner quảng cáo đang hiển thị
              </h2>
              <p className="text-[12px] text-[var(--text-muted)] font-mono-num">
                {config.domain}
              </p>
            </div>
          </div>
          <a
            href={config.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Mở link</span>
          </a>
        </div>
        <div className="p-4">
          <img
            src={config.imageUrl}
            alt={config.title || config.domain}
            className="w-full max-h-48 object-cover rounded-lg border border-[var(--border-hairline)]"
          />
        </div>
      </section>
    );
  }

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ImagePlus className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Banner quảng cáo trên đầu trang
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {workspaceTokenId
                ? `Đang chỉnh banner riêng cho token "${workspaceLabel || workspaceTokenId}" — không đồng bộ sang Admin hoặc token khác.`
                : isOwner
                  ? 'Tải ảnh banner và link domain riêng cho phiên quản trị. Mỗi token chia sẻ có banner và domain hoàn toàn khác nhau.'
                  : 'Banner và domain này chỉ áp dụng riêng cho token của bạn — không trùng hay ảnh hưởng tới Admin hoặc token khác.'}
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text-secondary)] cursor-pointer select-none shrink-0">
          <span>{enabled ? 'Đang bật' : 'Tạm ẩn'}</span>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((v) => !v)}
            className={`w-10 h-5 rounded-full transition-colors p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
              enabled ? 'bg-[var(--accent-gold)]' : 'bg-[var(--border-hairline)]'
            }`}
          >
            <span
              className={`block w-4 h-4 rounded-full bg-white transition-transform duration-150 ${
                enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </label>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="px-5 sm:px-6 py-5 space-y-4">
        {/* Khu vực tải ảnh & dán link */}
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3 items-end">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={processingImg}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg text-[12.5px] font-semibold border border-[var(--accent-gold)]/70 text-[var(--accent-gold)] hover:bg-[var(--surface-subtle)] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{processingImg ? 'Đang nén ảnh...' : 'Tải ảnh từ máy'}</span>
            </button>
          </div>

          <label className="block space-y-1 min-w-0">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Hoặc dán đường dẫn ảnh (https://...)
            </span>
            <input
              type="text"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder={
                imageUrl.startsWith('data:')
                  ? 'Đã chọn ảnh từ máy tính (dán link mới nếu muốn thay)'
                  : 'https://example.com/banner.jpg'
              }
              className="w-full h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)]">
              <Link2 className="w-3 h-3" />
              <span>Link domain hiển thị trên đầu banner *</span>
            </span>
            <input
              type="text"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="Ví dụ: tenmien.com hoặc https://tenmien.com"
              className="w-full h-10 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Tiêu đề ngắn (tùy chọn)
            </span>
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Trang chủ chính thức"
              className="w-full h-10 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>
        </div>

        {/* Xem trước banner đúng như sẽ hiện trên đầu trang */}
        {imageUrl && (
          <div className="rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--surface-canvas)]">
            <div className="px-4 py-2 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 bg-[var(--surface-subtle)]/60">
              <span className="inline-flex items-center gap-2 text-[12px] font-mono-num font-bold text-[var(--accent-gold)] truncate">
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{previewDomain || 'domain-quang-cao.com'}</span>
                {title.trim() && (
                  <span className="font-sans font-medium text-[var(--text-secondary)] truncate">
                    · {title.trim()}
                  </span>
                )}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                Xem trước đầu trang
              </span>
            </div>
            <img
              src={imageUrl}
              alt={title || previewDomain || 'Xem trước banner'}
              className="w-full max-h-44 object-cover block"
            />
          </div>
        )}

        {error && (
          <p className="text-[12px] font-medium text-[var(--tone-bad)]">{error}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11.5px] text-[var(--text-muted)] font-mono-num">
            {config?.updatedAt
              ? `Cập nhật: ${formatVietnameseDateTime(new Date(config.updatedAt).toISOString())}`
              : 'Chưa có banner nào đang lưu.'}
          </div>

          <div className="flex items-center gap-2">
            {config &&
              (confirmDelete ? (
                <span className="inline-flex items-center gap-2 text-[12px]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete()}
                    className="font-semibold text-[var(--tone-bad)] hover:underline whitespace-nowrap"
                  >
                    Xác nhận gỡ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Hủy
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Gỡ banner</span>
                </button>
              ))}

            <button
              type="submit"
              disabled={saving || processingImg}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Đang lưu...' : 'Lưu banner'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};
