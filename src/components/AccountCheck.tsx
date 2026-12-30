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
  Ticket,
  ArrowRight,
} from 'lucide-react';
import {
  AccountCheckConfig,
  AccountCheckRule,
  AccountCheckTone,
  DEFAULT_ACCOUNT_CHECK_CONFIG,
  formatVietnameseDateTime,
} from '../data/portals';
import { BrandLogo, useLogoHidden } from './BrandLogo';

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
  onCodeSubmit?: (payload: { account: string; code: string }) => void;
}

export function parseAccountList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[\n,;]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}

export function matchAccountRule(
  rawInput: string,
  rules: AccountCheckRule[]
): AccountCheckRule | null {
  const needle = rawInput.trim().toLowerCase();
  if (!needle) return null;
  // Ưu tiên khớp chính xác trước, rồi bắt đầu bằng, sau cùng chứa từ khóa
  const enabledRules = rules.filter(
    (r) => r.enabled && parseAccountList(r.account).length > 0
  );
  const exact = enabledRules.find(
    (r) => r.matchMode === 'exact' && parseAccountList(r.account).includes(needle)
  );
  if (exact) return exact;
  const prefix = enabledRules.find(
    (r) =>
      r.matchMode === 'prefix' &&
      parseAccountList(r.account).some((token) => needle.startsWith(token))
  );
  if (prefix) return prefix;
  const contains = enabledRules.find(
    (r) =>
      r.matchMode === 'contains' &&
      parseAccountList(r.account).some((token) => needle.includes(token))
  );
  return contains ?? null;
}

const TONE_META: Record<
  AccountCheckTone,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    text: string;
    bar: string;
    iconBg: string;
    border: string;
  }
> = {
  success: {
    label: 'An toàn / Hợp lệ',
    icon: CheckCircle2,
    text: 'text-[var(--tone-good)]',
    bar: 'bg-[var(--tone-good)]',
    iconBg: 'bg-[var(--tone-good-soft)]',
    border: 'border-[var(--tone-good)]/40',
  },
  warning: {
    label: 'Cảnh báo',
    icon: AlertTriangle,
    text: 'text-[var(--accent-gold)]',
    bar: 'bg-[var(--accent-gold)]',
    iconBg: 'bg-[var(--tone-mid-soft)]',
    border: 'border-[var(--accent-gold)]/45',
  },
  danger: {
    label: 'Rủi ro cao',
    icon: OctagonAlert,
    text: 'text-[var(--tone-bad)]',
    bar: 'bg-[var(--tone-bad)]',
    iconBg: 'bg-[var(--tone-bad-soft)]',
    border: 'border-[var(--tone-bad-border)]',
  },
  info: {
    label: 'Thông tin',
    icon: Info,
    text: 'text-[var(--accent-gold)]',
    bar: 'bg-[var(--accent-gold)]',
    iconBg: 'bg-[var(--surface-subtle)]',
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
  onCodeSubmit,
}) => {
  const activeConfig = config ?? DEFAULT_ACCOUNT_CHECK_CONFIG;
  const logoHidden = useLogoHidden();
  const [accountInput, setAccountInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Biểu mẫu Nhập tài khoản & Nhập code bên dưới phần thông tin kết quả
  const [redeemAccount, setRedeemAccount] = useState('');
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<{
    account: string;
    code: string;
    atIso: string;
  } | null>(null);

  useEffect(() => {
    setInputError(null);
  }, [activeConfig.updatedAt]);

  useEffect(() => {
    if (lastResult?.account) {
      setRedeemAccount(lastResult.account);
    }
    setRedeemError(null);
    setRedeemSuccess(null);
  }, [lastResult?.id, lastResult?.account]);

  const handleRedeemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const acc = redeemAccount.trim();
    const code = redeemCode.trim();
    if (!acc) {
      setRedeemError('Vui lòng nhập tên tài khoản.');
      return;
    }
    if (!code) {
      setRedeemError('Vui lòng nhập mã code.');
      return;
    }
    if (code.length < 3 || code.length > 64) {
      setRedeemError('Mã code cần từ 3 đến 64 ký tự.');
      return;
    }
    setRedeemError(null);
    const payload = { account: acc, code, atIso: new Date().toISOString() };
    setRedeemSuccess(payload);
    setRedeemCode('');
    onCodeSubmit?.({ account: acc, code });
  };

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

      {/* Kết quả thông báo chuẩn UI: nền đặc sạch sẽ, có logo V79 nổi bật & biểu mẫu nhập tài khoản + code bên dưới */}
      {lastResult && activeMeta && (
        <section
          aria-live="polite"
          className={`relative overflow-hidden rounded-2xl bg-[var(--surface-panel)] border ${activeMeta.border} shadow-[0_18px_42px_-20px_rgba(0,0,0,0.28)]`}
        >
          {/* Thanh nhấn màu theo trạng thái ở mép trên */}
          <div aria-hidden="true" className={`h-1 w-full ${activeMeta.bar}`} />

          {/* Đầu thẻ: Logo V79 + nhãn trạng thái + nút sao chép */}
          <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-panel)]">
            <div className="flex items-center gap-3 min-w-0">
              {!logoHidden && (
                <>
                  <div className="inline-flex items-center justify-center rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] px-3 py-1.5 shrink-0">
                    <BrandLogo className="h-5 sm:h-6 w-auto" />
                  </div>
                  <div className="h-7 w-px bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />
                </>
              )}
              <div className="min-w-0">
                <p className={`text-[12px] font-semibold ${activeMeta.text} truncate`}>
                  {activeMeta.label}
                </p>
                <p className="text-[11.5px] text-[var(--text-muted)] font-mono-num truncate">
                  {formatVietnameseDateTime(lastResult.checkedAtIso)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy(lastResult)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
            >
              {copiedId === lastResult.id ? (
                <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === lastResult.id ? 'Đã chép' : 'Sao chép kết quả'}</span>
            </button>
          </div>

          {/* Nội dung thông báo chính trên nền đặc không bị lộ chấm nền */}
          <div className="px-5 sm:px-7 py-6 space-y-4 bg-[var(--surface-panel)]">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${activeMeta.iconBg} border ${activeMeta.border} ${activeMeta.text}`}
              >
                <ActiveIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1 flex-1">
                <p className="text-[12.5px] text-[var(--text-muted)]">
                  Tài khoản:{' '}
                  <span className="font-mono-num font-bold text-[var(--text-primary)]">
                    {lastResult.account}
                  </span>
                </p>
                <h3 className="font-display text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--text-primary)] leading-snug break-words">
                  {lastResult.title}
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] px-4 sm:px-5 py-4 space-y-2.5">
              <p className="text-[14.5px] font-medium leading-relaxed text-[var(--text-primary)] whitespace-pre-line break-words">
                {lastResult.message}
              </p>

              {lastResult.extraNote && (
                <p className="pt-2.5 border-t border-[var(--border-hairline)] text-[12.5px] text-[var(--text-secondary)] leading-relaxed break-words">
                  {lastResult.extraNote}
                </p>
              )}
            </div>
          </div>

          {/* Khu vực bên dưới thông tin: Nhập tài khoản và Nhập code */}
          <div className="px-5 sm:px-7 py-5 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                <h4 className="font-display text-[14.5px] font-bold text-[var(--text-primary)]">
                  Nhập tài khoản &amp; nhập code
                </h4>
              </div>
              <BrandLogo className="h-4 w-auto opacity-85 shrink-0" />
            </div>

            <form
              onSubmit={handleRedeemSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <label className="sm:col-span-5 block space-y-1.5">
                <span className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  Tài khoản
                </span>
                <input
                  type="text"
                  value={redeemAccount}
                  onChange={(e) => {
                    setRedeemAccount(e.target.value);
                    if (redeemError) setRedeemError(null);
                  }}
                  maxLength={80}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Nhập tên tài khoản..."
                  className="w-full h-11 px-3.5 rounded-xl text-[13.5px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
                />
              </label>

              <label className="sm:col-span-4 block space-y-1.5">
                <span className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  Mã code
                </span>
                <input
                  type="text"
                  value={redeemCode}
                  onChange={(e) => {
                    setRedeemCode(e.target.value);
                    if (redeemError) setRedeemError(null);
                  }}
                  maxLength={64}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Nhập mã code..."
                  className="w-full h-11 px-3.5 rounded-xl text-[13.5px] font-mono-num uppercase bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans placeholder:normal-case focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
                />
              </label>

              <button
                type="submit"
                className="sm:col-span-3 h-11 px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[13px] font-semibold hover:brightness-105 active:translate-y-px transition-[filter,transform] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>Gửi code</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </form>

            {redeemError && (
              <p className="text-[12.5px] font-medium text-[var(--tone-bad)]">{redeemError}</p>
            )}

            {redeemSuccess && (
              <div className="rounded-xl bg-[var(--surface-panel)] border border-[var(--tone-good)]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span className="inline-flex items-center gap-2 text-[var(--tone-good)] font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Đã ghi nhận mã{' '}
                    <span className="font-mono-num text-[var(--text-primary)]">
                      {redeemSuccess.code.toUpperCase()}
                    </span>{' '}
                    cho tài khoản{' '}
                    <span className="font-mono-num text-[var(--text-primary)]">
                      {redeemSuccess.account}
                    </span>
                  </span>
                </span>
                <span className="font-mono-num text-[11.5px] text-[var(--text-muted)]">
                  {formatVietnameseDateTime(redeemSuccess.atIso)}
                </span>
              </div>
            )}
          </div>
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
