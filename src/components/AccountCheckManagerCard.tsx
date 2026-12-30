import React, { useEffect, useState } from 'react';
import {
  UserCheck,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Copy,
} from 'lucide-react';
import {
  AccountCheckConfig,
  AccountCheckRule,
  AccountCheckTone,
  AccountMatchMode,
  DEFAULT_ACCOUNT_CHECK_CONFIG,
  formatVietnameseDateTime,
} from '../data/portals';
import { parseAccountList } from './AccountCheck';

interface AccountCheckManagerCardProps {
  config: AccountCheckConfig | null;
  sessionToken: string | null;
  isGuestWorkspace: boolean;
  workspaceTokenId?: string | null;
  workspaceLabel?: string;
  onChange: (next: AccountCheckConfig | null) => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

const TONE_OPTIONS: { value: AccountCheckTone; label: string }[] = [
  { value: 'success', label: 'Xanh — Hợp lệ / OK' },
  { value: 'info', label: 'Trung tính — Thông tin' },
  { value: 'warning', label: 'Vàng — Cảnh báo' },
  { value: 'danger', label: 'Đỏ — Rủi ro cao' },
];

const MATCH_OPTIONS: { value: AccountMatchMode; label: string }[] = [
  { value: 'exact', label: 'Khớp đúng tên' },
  { value: 'prefix', label: 'Bắt đầu bằng' },
  { value: 'contains', label: 'Chứa từ khóa' },
];

function makeRuleId(): string {
  return `rule-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const AccountCheckManagerCard: React.FC<AccountCheckManagerCardProps> = ({
  config,
  sessionToken,
  isGuestWorkspace,
  workspaceTokenId,
  workspaceLabel,
  onChange,
  onUnauthorized,
  onNotify,
}) => {
  const effective = config ?? DEFAULT_ACCOUNT_CHECK_CONFIG;

  const [heading, setHeading] = useState(effective.heading);
  const [subtitle, setSubtitle] = useState(effective.subtitle);
  const [placeholder, setPlaceholder] = useState(effective.placeholder);
  const [buttonLabel, setButtonLabel] = useState(effective.buttonLabel);
  const [delayMinSec, setDelayMinSec] = useState(
    String(Math.round((effective.delayMinMs / 1000) * 10) / 10)
  );
  const [delayMaxSec, setDelayMaxSec] = useState(
    String(Math.round((effective.delayMaxMs / 1000) * 10) / 10)
  );
  const [defaultTone, setDefaultTone] = useState<AccountCheckTone>(effective.defaultTone);
  const [defaultTitle, setDefaultTitle] = useState(effective.defaultTitle);
  const [defaultMessage, setDefaultMessage] = useState(effective.defaultMessage);
  const [rules, setRules] = useState<AccountCheckRule[]>(effective.rules);

  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = config ?? DEFAULT_ACCOUNT_CHECK_CONFIG;
    setHeading(next.heading);
    setSubtitle(next.subtitle);
    setPlaceholder(next.placeholder);
    setButtonLabel(next.buttonLabel);
    setDelayMinSec(String(Math.round((next.delayMinMs / 1000) * 10) / 10));
    setDelayMaxSec(String(Math.round((next.delayMaxMs / 1000) * 10) / 10));
    setDefaultTone(next.defaultTone);
    setDefaultTitle(next.defaultTitle);
    setDefaultMessage(next.defaultMessage);
    setRules(next.rules);
  }, [config]);

  useEffect(() => {
    setError(null);
    setConfirmReset(false);
  }, [workspaceTokenId]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    if (workspaceTokenId) headers['X-Workspace-Token'] = workspaceTokenId;
    return headers;
  };

  const addRule = () => {
    setRules((prev) => [
      {
        id: makeRuleId(),
        account: '',
        matchMode: 'exact',
        tone: 'success',
        statusTitle: 'Tài khoản hợp lệ',
        message: 'Đã xác nhận thông tin tài khoản.',
        extraNote: '',
        enabled: true,
      },
      ...prev,
    ]);
  };

  const updateRule = (id: string, patch: Partial<AccountCheckRule>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const duplicateRule = (rule: AccountCheckRule) => {
    setRules((prev) => {
      const idx = prev.findIndex((r) => r.id === rule.id);
      const copy: AccountCheckRule = {
        ...rule,
        id: makeRuleId(),
        account: '',
      };
      if (idx === -1) return [copy, ...prev];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const minSecNum = Number(delayMinSec.replace(',', '.'));
    const maxSecNum = Number(delayMaxSec.replace(',', '.'));
    const safeMinMs = Number.isFinite(minSecNum)
      ? Math.max(0, Math.min(8000, Math.round(minSecNum * 1000)))
      : 1200;
    const safeMaxMs = Number.isFinite(maxSecNum)
      ? Math.max(safeMinMs, Math.min(10000, Math.round(maxSecNum * 1000)))
      : Math.max(safeMinMs, 2400);

    const cleanedRules = rules
      .map((r) => ({
        ...r,
        account: r.account.trim().slice(0, 4000),
        statusTitle: r.statusTitle.trim(),
        message: r.message.trim(),
        extraNote: (r.extraNote || '').trim(),
      }))
      .filter((r) => parseAccountList(r.account).length > 0 && r.message.length > 0);

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/account-check', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          heading: heading.trim(),
          subtitle: subtitle.trim(),
          placeholder: placeholder.trim(),
          buttonLabel: buttonLabel.trim(),
          delayMinMs: safeMinMs,
          delayMaxMs: safeMaxMs,
          defaultTone,
          defaultTitle: defaultTitle.trim(),
          defaultMessage: defaultMessage.trim(),
          rules: cleanedRules,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        accountCheck?: AccountCheckConfig | null;
        error?: string;
      };
      if (!res.ok || !data.accountCheck) {
        setError(data.error || 'Không thể lưu cấu hình Check tài khoản.');
        return;
      }
      onChange(data.accountCheck);
      onNotify('Đã lưu cấu hình tab Check tài khoản cho riêng phiên token này.');
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu cấu hình Check tài khoản.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/config/account-check', {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setError('Không thể đặt lại cấu hình Check tài khoản.');
        return;
      }
      onChange(null);
      setConfirmReset(false);
      onNotify('Đã đặt lại cấu hình Check tài khoản về mặc định.');
    } catch {
      setError('Lỗi kết nối máy chủ khi đặt lại cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <UserCheck className="w-4 h-4 text-[var(--accent-gold)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Cấu hình tab Check tài khoản
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {workspaceTokenId
                ? `Đang chỉnh kịch bản Check tài khoản riêng cho token "${workspaceLabel || workspaceTokenId}" — không đồng bộ sang Admin hoặc token khác.`
                : isGuestWorkspace
                  ? 'Tùy chỉnh giao diện, thời gian quét và nội dung thông báo riêng cho token của bạn — không ảnh hưởng tới tài khoản khác.'
                  : 'Tùy chỉnh kiểu kiểm tra, thời gian chờ và kịch bản thông báo riêng cho từng tài khoản khi nhập kiểm tra.'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="px-5 sm:px-6 py-5 space-y-5">
        {/* Cài đặt hiển thị chung */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Tiêu đề trang
            </span>
            <input
              type="text"
              maxLength={80}
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="Check tài khoản"
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Tên nút kiểm tra
            </span>
            <input
              type="text"
              maxLength={40}
              value={buttonLabel}
              onChange={(e) => setButtonLabel(e.target.value)}
              placeholder="Check tài khoản"
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            Mô tả ngắn dưới tiêu đề
          </span>
          <input
            type="text"
            maxLength={180}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Nhập tên tài khoản để kiểm tra trạng thái và nhận thông báo ngay."
            className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <label className="sm:col-span-6 block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Gợi ý trong ô nhập
            </span>
            <input
              type="text"
              maxLength={100}
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              placeholder="Nhập tên tài khoản..."
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <label className="sm:col-span-3 block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Chờ tối thiểu (giây)
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={delayMinSec}
              onChange={(e) => setDelayMinSec(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <label className="sm:col-span-3 block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Chờ tối đa (giây)
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={delayMaxSec}
              onChange={(e) => setDelayMaxSec(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>
        </div>

        {/* Thông báo mặc định khi không khớp quy tắc riêng */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 p-4 space-y-3">
          <h3 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            Thông báo mặc định (khi tài khoản không nằm trong danh sách bên dưới)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-5 block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Mức thông báo
              </span>
              <select
                value={defaultTone}
                onChange={(e) => setDefaultTone(e.target.value as AccountCheckTone)}
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-7 block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Tiêu đề mặc định
              </span>
              <input
                type="text"
                maxLength={100}
                value={defaultTitle}
                onChange={(e) => setDefaultTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Nội dung thông báo mặc định
            </span>
            <textarea
              rows={2}
              maxLength={500}
              value={defaultMessage}
              onChange={(e) => setDefaultMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)] resize-y"
            />
          </label>
        </div>

        {/* Danh sách quy tắc riêng theo tài khoản */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Kịch bản thông báo theo danh sách tài khoản ({rules.length} quy tắc)
              </h3>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                Mỗi quy tắc hỗ trợ nhập nhiều tài khoản (mỗi dòng một tên, hoặc ngăn cách bằng dấu phẩy / chấm phẩy).
              </p>
            </div>
            <button
              type="button"
              onClick={addRule}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[var(--accent-gold)]/70 text-[var(--accent-gold)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm quy tắc</span>
            </button>
          </div>

          {rules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] px-4 py-6 text-center text-[12.5px] text-[var(--text-muted)]">
              Chưa có quy tắc nào. Bấm "Thêm quy tắc" để dán nhiều tài khoản áp dụng cùng một thông báo.
            </div>
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => {
                const accountCount = parseAccountList(rule.account).length;
                return (
                <div
                  key={rule.id}
                  className={`rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 ${
                    rule.enabled
                      ? 'bg-[var(--surface-canvas)]/70'
                      : 'bg-[var(--surface-canvas)]/35 opacity-70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text-secondary)] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                          className="w-4 h-4 accent-[var(--accent-gold)]"
                        />
                        <span>{rule.enabled ? 'Đang bật' : 'Tạm tắt'}</span>
                      </label>
                      <span className="font-mono-num text-[11.5px] text-[var(--text-muted)]">
                        {accountCount} tài khoản
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => duplicateRule(rule)}
                        className="inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Nhân bản</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRule(rule.id)}
                        className="inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Danh sách tài khoản / từ khóa *
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Xuống dòng, dấu phẩy (,) hoặc (;)
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={4000}
                      value={rule.account}
                      onChange={(e) => updateRule(rule.id, { account: e.target.value })}
                      spellCheck={false}
                      placeholder={'Ví dụ:\nvip888\nkhach01, khach02\nHiep110303; user999'}
                      className="w-full px-3 py-2 rounded-lg text-[13px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)] resize-y leading-relaxed"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Kiểu check
                      </span>
                      <select
                        value={rule.matchMode}
                        onChange={(e) =>
                          updateRule(rule.id, { matchMode: e.target.value as AccountMatchMode })
                        }
                        className="w-full h-9 px-2.5 rounded-lg text-[12.5px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                      >
                        {MATCH_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Màu thông báo
                      </span>
                      <select
                        value={rule.tone}
                        onChange={(e) =>
                          updateRule(rule.id, { tone: e.target.value as AccountCheckTone })
                        }
                        className="w-full h-9 px-2.5 rounded-lg text-[12.5px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                      >
                        {TONE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Tiêu đề thông báo
                    </span>
                    <input
                      type="text"
                      maxLength={100}
                      value={rule.statusTitle}
                      onChange={(e) => updateRule(rule.id, { statusTitle: e.target.value })}
                      placeholder="Ví dụ: Tài khoản VIP đang hoạt động tốt"
                      className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Nội dung thông báo khi check ra *
                    </span>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={rule.message}
                      onChange={(e) => updateRule(rule.id, { message: e.target.value })}
                      placeholder="Nhập nội dung sẽ hiển thị khi kiểm tra trúng tài khoản này..."
                      className="w-full px-3 py-2 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)] resize-y"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Ghi chú phụ (tùy chọn)
                    </span>
                    <input
                      type="text"
                      maxLength={240}
                      value={rule.extraNote || ''}
                      onChange={(e) => updateRule(rule.id, { extraNote: e.target.value })}
                      placeholder="Ví dụ: Liên hệ hỗ trợ nếu cần xác minh thêm"
                      className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                    />
                  </label>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <p className="text-[12px] font-medium text-[var(--tone-bad)]">{error}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11.5px] font-mono-num text-[var(--text-muted)]">
            {config?.updatedAt
              ? `Cập nhật: ${formatVietnameseDateTime(new Date(config.updatedAt).toISOString())}`
              : 'Đang dùng cấu hình mặc định.'}
          </div>

          <div className="flex items-center gap-2">
            {config &&
              (confirmReset ? (
                <span className="inline-flex items-center gap-2 text-[12px]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleReset()}
                    className="font-semibold text-[var(--tone-bad)] hover:underline whitespace-nowrap"
                  >
                    Xác nhận đặt lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Hủy
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đặt lại mặc định</span>
                </button>
              ))}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter] whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình Check tài khoản'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};
