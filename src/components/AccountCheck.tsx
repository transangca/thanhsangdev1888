import React, { useEffect, useState } from 'react';
import {
  UserCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  Info,
  Copy,
  Check,
  Clock,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AccountCheckConfig,
  AccountCheckRule,
  AccountCheckTone,
  DEFAULT_ACCOUNT_CHECK_CONFIG,
  formatVietnameseDateTime,
} from '../data/portals';

export interface AccountCheckResult {
  id: string;
  account: string;
  matchedRule: boolean;
  tone: AccountCheckTone;
  title: string;
  message: string;
  extraNote?: string;
  checkedAtIso: string;
}

interface AccountCheckProps {
  config: AccountCheckConfig | null;
  lastResult: AccountCheckResult | null;
  history: AccountCheckResult[];
  onCheckAccount: (accountName: string) => void;
  onSelectHistory: (result: AccountCheckResult) => void;
  onClearHistory: () => void;
  onOpenSettings?: () => void;
}

export function matchAccountRule(
  rawInput: string,
  rules: AccountCheckRule[]
): AccountCheckRule | null {
  const needle = rawInput.trim().toLowerCase();
  if (!needle) return null;
  // Ưu tiên khớp chính xác trước, rồi bắt đầu bằng, sau cùng chứa từ khóa
  const enabledRules = rules.filter((r) => r.enabled && r.account.trim().length > 0);
  const exact = enabledRules.find(
    (r) => r.matchMode === 'exact' && r.account.trim().toLowerCase() === needle
  );
  if (exact) return exact;
  const prefix = enabledRules.find(
    (r) => r.matchMode === 'prefix' && needle.startsWith(r.account.trim().toLowerCase())
  );
  if (prefix) return prefix;
  const contains = enabledRules.find(
    (r) => r.matchMode === 'contains' && needle.includes(r.account.trim().toLowerCase())
  );
  return contains ?? null;
}

const TONE_META: Record<
  AccountCheckTone,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    text: string;
    bg: string;
    border: string;
  }
> = {
  success: {
    label: 'An toàn / Hợp lệ',
    icon: CheckCircle2,
    text: 'text-[var(--tone-good)]',
    bg: 'bg-[var(--tone-good-soft)]',
    border: 'border-[var(--tone-good)]/35',
  },
  warning: {
    label: 'Cảnh báo',
    icon: AlertTriangle,
    text: 'text-[var(--accent-gold)]',
    bg: 'bg-[var(--tone-mid-soft)]',
    border: 'border-[var(--accent-gold)]/40',
  },
  danger: {
    label: 'Rủi ro cao',
    icon: OctagonAlert,
    text: 'text-[var(--tone-bad)]',
    bg: 'bg-[var(--tone-bad-soft)]',
    border: 'border-[var(--tone-bad-border)]',
  },
  info: {
    label: 'Thông tin',
    icon: Info,
    text: 'text-[var(--accent-gold)]',
    bg: 'bg-[var(--surface-subtle)]',
    border: 'border-[var(--border-hairline)]',
  },
};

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

export const AccountCheck: React.FC<AccountCheckProps> = ({
  config,
  lastResult,
  history,
  onCheckAccount,
  onSelectHistory,
  onClearHistory,
  onOpenSettings,
}) => {
  const activeConfig = config ?? DEFAULT_ACCOUNT_CHECK_CONFIG;
  const [accountInput, setAccountInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setInputError(null);
  }, [activeConfig.updatedAt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = accountInput.trim();
    if (!cleaned) {
      setInputError('Vui lòng nhập tên tài khoản trước khi kiểm tra.');
      return;
    }
    if (cleaned.length > 80) {
      setInputError('Tên tài khoản tối đa 80 ký tự.');
      return;
    }
    setInputError(null);
    onCheckAccount(cleaned);
  };

  const handleCopy = async (item: AccountCheckResult) => {
    const lines = [
      `Tài khoản: ${item.account}`,
      `Trạng thái: ${item.title}`,
      item.message,
      ...(item.extraNote ? [`Ghi chú: ${item.extraNote}`] : []),
      `Thời gian: ${formatVietnameseDateTime(item.checkedAtIso)}`,
    ].join('\n');
    const ok = await copyTextSafe(lines);
    if (ok) {
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 1800);
    }
  };

  const activeMeta = lastResult ? TONE_META[lastResult.tone] : null;
  const ActiveIcon = activeMeta?.icon ?? Info;

  return (
    <div className="space-y-6">
      {/* Khối nhập & kiểm tra tài khoản đồng bộ ngôn ngữ thị giác với Kiểm tra cổng */}
      <section className="check-card-shell relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-md">
        <div aria-hidden="true" className="check-card-glow-bar" />
        <div className="px-5 sm:px-7 py-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                <h2 className="font-display text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--text-primary)]">
                  {activeConfig.heading || 'Check tài khoản'}
                </h2>
              </div>
              <p className="text-[13px] text-[var(--text-muted)] max-w-2xl">
                {activeConfig.subtitle || 'Nhập tên tài khoản để kiểm tra trạng thái và nhận thông báo ngay.'}
              </p>
            </div>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Chỉnh trong CH</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={accountInput}
                onChange={(e) => {
                  setAccountInput(e.target.value);
                  if (inputError) setInputError(null);
                }}
                maxLength={80}
                spellCheck={false}
                autoComplete="off"
                placeholder={activeConfig.placeholder || 'Nhập tên tài khoản cần kiểm tra...'}
                className="w-full h-12 pl-10 pr-4 rounded-xl text-[14px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
              />
            </div>

            <button
              type="submit"
              className="h-12 px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[13.5px] font-semibold hover:brightness-105 active:translate-y-px transition-[filter,transform] whitespace-nowrap shrink-0"
            >
              {activeConfig.buttonLabel || 'Check tài khoản'}
            </button>
          </form>

          {inputError && (
            <p className="text-[12.5px] font-medium text-[var(--tone-bad)]">{inputError}</p>
          )}
        </div>
      </section>

      {/* Kết quả thông báo ngay sau khi kiểm tra */}
      {lastResult && activeMeta && (
        <section
          aria-live="polite"
          className={`rounded-2xl border ${activeMeta.border} ${activeMeta.bg} p-5 sm:p-6 space-y-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[var(--surface-panel)]/80 border ${activeMeta.border} ${activeMeta.text}`}
              >
                <ActiveIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className={`text-[12px] font-semibold ${activeMeta.text}`}>
                  {activeMeta.label} · Tài khoản{' '}
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {lastResult.account}
                  </span>
                </p>
                <h3 className="font-display text-[19px] font-bold tracking-tight text-[var(--text-primary)] break-words">
                  {lastResult.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy(lastResult)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[var(--surface-panel)]/85 border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-panel)] transition-colors whitespace-nowrap shrink-0"
            >
              {copiedId === lastResult.id ? (
                <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === lastResult.id ? 'Đã chép' : 'Sao chép kết quả'}</span>
            </button>
          </div>

          <p className="text-[14px] leading-relaxed text-[var(--text-primary)] whitespace-pre-line break-words">
            {lastResult.message}
          </p>

          {lastResult.extraNote && (
            <div className="rounded-xl bg-[var(--surface-panel)]/75 border border-[var(--border-hairline)] px-4 py-3 text-[12.5px] text-[var(--text-secondary)] leading-relaxed break-words">
              {lastResult.extraNote}
            </div>
          )}

          <p className="text-[11.5px] font-mono-num text-[var(--text-muted)]">
            Kiểm tra lúc: {formatVietnameseDateTime(lastResult.checkedAtIso)}
          </p>
        </section>
      )}

      {/* Lịch sử kiểm tra tài khoản gần đây */}
      <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Lịch sử check tài khoản gần đây ({history.length})
            </h3>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa lịch sử</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-10 text-center text-[13px] text-[var(--text-muted)]">
            Chưa có lượt kiểm tra tài khoản nào. Nhập tên tài khoản ở khung trên để bắt đầu.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {history.map((item) => {
              const meta = TONE_META[item.tone];
              const RowIcon = meta.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectHistory(item)}
                  className="w-full px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <RowIcon className={`w-4 h-4 shrink-0 ${meta.text}`} />
                    <span className="font-mono-num text-[13.5px] font-bold text-[var(--text-primary)] truncate">
                      {item.account}
                    </span>
                    <span className="text-[var(--border-hairline)]">·</span>
                    <span className={`text-[12.5px] font-medium truncate ${meta.text}`}>
                      {item.title}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-mono-num text-[var(--text-muted)] shrink-0">
                    {formatVietnameseDateTime(item.checkedAtIso)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
