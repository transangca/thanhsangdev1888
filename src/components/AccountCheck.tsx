import React, { useEffect, useRef, useState } from 'react';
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
import { BrandLogo } from './BrandLogo';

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
    card3d: string;
    railGradient: string;
  }
> = {
  success: {
    label: 'An toàn / Hợp lệ',
    icon: CheckCircle2,
    text: 'text-[var(--tone-good)]',
    bar: 'bg-[var(--tone-good)]',
    iconBg: 'bg-gradient-to-b from-[#e8fbf3] to-[#c7f0df] dark:from-[#124535] dark:to-[#0c2d23]',
    border: 'border-[var(--tone-good)]/45',
    card3d: 'ac-card-3d--good',
    railGradient: 'bg-gradient-to-r from-[#0a6d4c] via-[#1cc88a] to-[#0a6d4c]',
  },
  warning: {
    label: 'Cảnh báo',
    icon: AlertTriangle,
    text: 'text-[var(--accent-gold)]',
    bar: 'bg-[var(--accent-gold)]',
    iconBg: 'bg-gradient-to-b from-[#fff7e6] to-[#f4dfaf] dark:from-[#493714] dark:to-[#2c210b]',
    border: 'border-[var(--accent-gold)]/50',
    card3d: 'ac-card-3d--warning',
    railGradient: 'bg-gradient-to-r from-[#8f5b08] via-[#eab34c] to-[#8f5b08]',
  },
  danger: {
    label: 'Rủi ro cao',
    icon: OctagonAlert,
    text: 'text-[var(--tone-bad)]',
    bar: 'bg-[var(--tone-bad)]',
    iconBg: 'bg-gradient-to-b from-[#fff0f3] to-[#f9ccd6] dark:from-[#4c1524] dark:to-[#2f0c16]',
    border: 'border-[var(--tone-bad-border)]',
    card3d: 'ac-card-3d--danger',
    railGradient: 'bg-gradient-to-r from-[#9f1239] via-[#fb4f70] to-[#9f1239]',
  },
  info: {
    label: 'Thông tin',
    icon: Info,
    text: 'text-[var(--accent-gold)]',
    bar: 'bg-[var(--accent-gold)]',
    iconBg: 'bg-gradient-to-b from-[#eef4ff] to-[#d4e3ff] dark:from-[#17305a] dark:to-[#10213d]',
    border: 'border-[var(--border-hairline)]',
    card3d: 'ac-card-3d--info',
    railGradient: 'bg-gradient-to-r from-[#1e40af] via-[#38bdf8] to-[#1e40af]',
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
  const [accountInput, setAccountInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement>(null);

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
      {/* Khối nhập & kiểm tra tài khoản đồng bộ chiều sâu 3D */}
      <section className="ac-card-3d ac-card-3d--info relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]">
        <div aria-hidden="true" className="check-card-glow-bar" />
        <div className="px-5 sm:px-7 py-6 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl ac-logo-plaque flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4 text-[#0284c7]" />
              </span>
              <h2 className="font-display text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--text-primary)]">
                {activeConfig.heading || 'Check tài khoản'}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--text-muted)] max-w-2xl">
              {activeConfig.subtitle || 'Nhập tên tài khoản để kiểm tra trạng thái và nhận thông báo ngay.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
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
                className="ac-input-3d w-full h-12 pl-10 pr-4 rounded-xl text-[14px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
              />
            </div>

            <button
              type="submit"
              className="ac-btn-gold-3d h-12 px-6 rounded-xl text-[13.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeConfig.buttonLabel || 'Check tài khoản'}
            </button>
          </form>

          {inputError && (
            <p className="text-[12.5px] font-medium text-[var(--tone-bad)]">{inputError}</p>
          )}
        </div>
      </section>

      {/* Kết quả thông báo thiết kế phẳng hiện đại: luôn hiển thị logo V79 rõ nét + biểu mẫu nhập code */}
      {lastResult && activeMeta && (
        <div>
          <section
            ref={cardRef}
            aria-live="polite"
            className={`ac-card-3d ${activeMeta.card3d} relative overflow-hidden rounded-2xl bg-[var(--surface-panel)] border ${activeMeta.border}`}
          >

            {/* Thanh kim loại nhấn trạng thái 3D ở mép trên */}
            <div aria-hidden="true" className={`relative h-1.5 w-full overflow-hidden ${activeMeta.railGradient}`}>
              <div className="ac-sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
            </div>

            {/* Đầu thẻ: Bảng logo V79 nổi khối 3D (luôn hiện) + nhãn trạng thái + nút sao chép 3D */}
            <div className="relative px-5 sm:px-7 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 bg-gradient-to-b from-[var(--surface-panel)] to-[var(--surface-canvas)]/70">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="ac-logo-plaque inline-flex items-center justify-center rounded-xl px-3.5 py-2 shrink-0">
                  <BrandLogo forceShow className="h-6 sm:h-7 w-auto" />
                </div>
                <div className="h-8 w-px bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className={`text-[12.5px] font-bold tracking-tight ${activeMeta.text} truncate`}>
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
                className="ac-btn-soft-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedId === lastResult.id ? (
                  <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === lastResult.id ? 'Đã chép' : 'Sao chép kết quả'}</span>
              </button>
            </div>

            {/* Nội dung thông báo chính: Huy hiệu 3D nổi + khung thông tin khắc chìm */}
            <div className="relative px-5 sm:px-7 py-6 space-y-5 bg-[var(--surface-panel)]">
              <div className="flex items-start gap-4">
                <div
                  className={`ac-medallion-3d w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${activeMeta.iconBg} border ${activeMeta.border} ${activeMeta.text}`}
                >
                  <ActiveIcon className="w-6 h-6 stroke-[2.3]" />
                </div>
                <div className="min-w-0 space-y-1 flex-1 pt-0.5">
                  <p className="text-[12.5px] text-[var(--text-muted)]">
                    Tài khoản:{' '}
                    <span className="font-mono-num font-bold text-[var(--text-primary)] text-[14px]">
                      {lastResult.account}
                    </span>
                  </p>
                  <h3 className="font-display text-[21px] sm:text-[24px] font-extrabold tracking-tight text-[var(--text-primary)] leading-tight break-words">
                    {lastResult.title}
                  </h3>
                </div>
              </div>

              <div className="ac-well-3d rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] px-4 sm:px-6 py-4 sm:py-5 space-y-3">
                <p className="text-[15px] font-semibold leading-relaxed text-[var(--text-primary)] whitespace-pre-line break-words">
                  {lastResult.message}
                </p>

                {lastResult.extraNote && (
                  <p className="pt-3 border-t border-[var(--border-hairline)] text-[12.5px] font-medium text-[var(--text-secondary)] leading-relaxed break-words">
                    {lastResult.extraNote}
                  </p>
                )}
              </div>
            </div>

            {/* Khu vực bên dưới thông tin: Nhập tài khoản và Nhập code nổi khối 3D kèm logo V79 */}
            <div className="relative px-5 sm:px-7 py-5 border-t border-[var(--border-hairline)] bg-gradient-to-b from-[var(--surface-canvas)] to-[var(--surface-subtle)]/75 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="ac-btn-soft-3d w-7 h-7 rounded-lg bg-[var(--surface-panel)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4 text-[var(--accent-gold)]" />
                  </span>
                  <h4 className="font-display text-[14.5px] sm:text-[15px] font-bold text-[var(--text-primary)]">
                    Nhập tài khoản &amp; nhập code
                  </h4>
                </div>
                <div className="ac-logo-plaque inline-flex items-center justify-center rounded-lg px-2.5 py-1 shrink-0">
                  <BrandLogo forceShow className="h-4 w-auto" />
                </div>
              </div>

              <form
                onSubmit={handleRedeemSubmit}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end"
              >
                <label className="sm:col-span-5 block space-y-1.5">
                  <span className="text-[11.5px] font-bold text-[var(--text-secondary)]">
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
                    className="ac-input-3d w-full h-11 px-3.5 rounded-xl text-[13.5px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
                  />
                </label>

                <label className="sm:col-span-4 block space-y-1.5">
                  <span className="text-[11.5px] font-bold text-[var(--text-secondary)]">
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
                    className="ac-input-3d w-full h-11 px-3.5 rounded-xl text-[13.5px] font-mono-num uppercase bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans placeholder:normal-case focus:outline-none focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/20 transition-all"
                  />
                </label>

                <button
                  type="submit"
                  className="ac-btn-gold-3d sm:col-span-3 h-11 px-4 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span>Gửi code</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </form>

              {redeemError && (
                <p className="text-[12.5px] font-medium text-[var(--tone-bad)]">{redeemError}</p>
              )}

              {redeemSuccess && (
                <div className="ac-well-3d rounded-xl bg-[var(--surface-panel)] border border-[var(--tone-good)]/45 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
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
        </div>
      )}

      {/* Lịch sử kiểm tra tài khoản gần đây */}
      <section className="ui-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-recessed)]/75 flex flex-wrap items-center justify-between gap-3">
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
