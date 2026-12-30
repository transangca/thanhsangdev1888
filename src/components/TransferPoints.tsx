import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Printer,
  Maximize2,
  ExternalLink,
  ArrowLeft,
  Trash2,
} from 'lucide-react';
import { BrandLogo, useLogoHidden } from './BrandLogo';

interface ReceiptData {
  code: string;
  source: string;
  dest: string;
  points: number;
  wish: string;
  atIso: string;
}

interface TransferPointsProps {
  standalone?: boolean;
  canReturnToSystem?: boolean;
  onToggleStandalone?: () => void;
}

const DEFAULT_WISH = 'Chúc bạn chơi game vui vẻ!';
const SOURCE_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,39}$/u;
const DEST_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,31}$/u;
const QUICK_POINTS = ['100', '200', '500', '1000', '2000', '5000'];
const HISTORY_KEY = 'v79_lich_su_bien_lai_v1';

const BUBBLES = [
  { left: '8%', size: 10, duration: '15s', delay: '-3s' },
  { left: '18%', size: 16, duration: '18s', delay: '-8s' },
  { left: '32%', size: 8, duration: '12s', delay: '-1s' },
  { left: '48%', size: 13, duration: '17s', delay: '-11s' },
  { left: '63%', size: 9, duration: '14s', delay: '-6s' },
  { left: '76%', size: 18, duration: '20s', delay: '-4s' },
  { left: '88%', size: 11, duration: '16s', delay: '-9s' },
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatWhen(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${pad(
    date.getDate()
  )}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatPoints(n: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(n)} điểm`;
}

function makeCode(): string {
  return `V79-${Math.floor(1000000 + Math.random() * 9000000)}`;
}

function digitsOnly(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

function loadHistory(): ReceiptData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ReceiptData[]) : [];
  } catch {
    return [];
  }
}

export const TransferPoints: React.FC<TransferPointsProps> = ({
  standalone = false,
  canReturnToSystem = true,
  onToggleStandalone,
}) => {
  const logoHidden = useLogoHidden();
  const [mode, setMode] = useState<'form' | 'busy' | 'receipt'>('form');
  const [source, setSource] = useState('V79');
  const [dest, setDest] = useState('khachhang');
  const [pointsRaw, setPointsRaw] = useState('500');
  const [wish, setWish] = useState('Chúc bạn chơi game vui vẻ tại V79!');
  const [errors, setErrors] = useState<Partial<Record<'source' | 'dest' | 'points' | 'wish', string>>>({});
  const [liveClock, setLiveClock] = useState(() => formatWhen(new Date()));
  const [currentReceipt, setCurrentReceipt] = useState<ReceiptData | null>(null);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<ReceiptData[]>(() => loadHistory());

  const sourceRef = useRef<HTMLInputElement>(null);
  const destRef = useRef<HTMLInputElement>(null);
  const pointsRef = useRef<HTMLInputElement>(null);
  const wishRef = useRef<HTMLInputElement>(null);
  const receiptTitleRef = useRef<HTMLHeadingElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const busyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveClock(formatWhen(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Bỏ qua nếu bộ nhớ đầy
    }
  }, [history]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'receipt') return;
    receiptTitleRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMode('form');
        destRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  const validate = () => {
    const next: Partial<Record<'source' | 'dest' | 'points' | 'wish', string>> = {};
    const s = source.trim();
    const d = dest.trim();
    const pDigits = digitsOnly(pointsRaw);
    const pNum = Number(pDigits);
    const w = wish.trim();

    if (!SOURCE_RE.test(s)) {
      next.source = 'Nhập tài khoản nguồn, từ 2 ký tự.';
    }
    if (!DEST_RE.test(d)) {
      next.dest = 'Nhập tài khoản đến, dùng chữ, số hoặc dấu chấm.';
    }
    if (!pDigits || pNum < 1) {
      next.points = 'Nhập số điểm từ 1 trở lên.';
    } else if (pNum > 10000000) {
      next.points = 'Số điểm tối đa là 10.000.000.';
    }
    if (w.length > 140) {
      next.wish = 'Lời chúc tối đa 140 ký tự.';
    }

    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.source) sourceRef.current?.focus();
      else if (validationErrors.dest) destRef.current?.focus();
      else if (validationErrors.points) pointsRef.current?.focus();
      else if (validationErrors.wish) wishRef.current?.focus();
      return;
    }

    setErrors({});
    const receipt: ReceiptData = {
      source: source.trim(),
      dest: dest.trim(),
      points: Number(digitsOnly(pointsRaw)),
      wish: wish.trim() || DEFAULT_WISH,
      atIso: new Date().toISOString(),
      code: makeCode(),
    };

    setCurrentReceipt(receipt);
    setMode('busy');

    if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    busyTimerRef.current = window.setTimeout(() => {
      setHistory((prev) => [receipt, ...prev].slice(0, 15));
      setMode('receipt');
    }, 680);
  };

  const handleCopyReceipt = async () => {
    if (!currentReceipt) return;
    const text = [
      'V79',
      'CHUYỂN THÀNH CÔNG',
      `Ngày chuyển: ${formatWhen(new Date(currentReceipt.atIso))}`,
      `Mã GD: ${currentReceipt.code}`,
      `Tài khoản nguồn: ${currentReceipt.source}`,
      `Tài khoản đến: ${currentReceipt.dest}`,
      `Số điểm chuyển: ${formatPoints(currentReceipt.points)}`,
      currentReceipt.wish,
    ].join('\n');

    let ok = false;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok) {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand('copy');
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const ribbonLabel =
    mode === 'receipt'
      ? 'BIÊN LAI ĐIỆN TỬ'
      : mode === 'busy'
        ? 'ĐANG CHUYỂN'
        : 'CHUYỂN ĐIỂM';

  const cleanedPointsDigits = digitsOnly(pointsRaw);

  const stageClasses = standalone
    ? 'relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 py-12 v79-print-stage'
    : 'relative w-full overflow-hidden rounded-2xl flex flex-col items-center justify-center px-4 py-9 sm:py-12 v79-print-stage';

  return (
    <div className={standalone ? 'min-h-screen' : 'space-y-5'}>
      {/* Thanh thao tác tách tab / toàn màn hình (khi nhúng trong menu) */}
      {!standalone && (
        <div className="no-print flex flex-wrap items-center justify-end gap-2">
          {onToggleStandalone && (
            <button
              type="button"
              onClick={onToggleStandalone}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Mở toàn màn hình</span>
            </button>
          )}
          <a
            href="/?view=chuyen-diem"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#0077b6] hover:bg-[#023e8a] text-white transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Tách tab riêng</span>
          </a>
        </div>
      )}

      {/* Sân khấu đại dương V79 */}
      <div
        className={stageClasses}
        style={{
          background:
            'radial-gradient(ellipse 90% 55% at 50% -10%, rgba(202, 240, 248, 0.38), transparent 58%), radial-gradient(ellipse 42% 32% at 8% 78%, rgba(72, 202, 228, 0.28), transparent 70%), radial-gradient(ellipse 36% 28% at 92% 62%, rgba(144, 224, 239, 0.22), transparent 72%), linear-gradient(180deg, #03045e 0%, #023e8a 34%, #0077b6 68%, #0096c7 100%)',
        }}
      >
        {/* Lớp ánh sáng trôi & bọt nước */}
        <div className="no-print pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="v79-drift absolute -inset-[18%]"
            style={{
              background:
                'radial-gradient(circle at 22% 28%, rgba(255, 255, 255, 0.16), transparent 26%), radial-gradient(circle at 74% 36%, rgba(144, 224, 239, 0.22), transparent 24%), radial-gradient(circle at 46% 78%, rgba(255, 255, 255, 0.1), transparent 22%)',
            }}
          />
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              className="v79-bubble absolute -bottom-6 rounded-full border border-white/30"
              style={{
                left: b.left,
                width: b.size,
                height: b.size,
                animationDuration: b.duration,
                animationDelay: b.delay,
                background:
                  'radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.08) 48%, transparent 70%)',
              }}
            />
          ))}
          <svg
            className="absolute left-0 right-0 bottom-0 w-full h-[140px]"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
          >
            <path
              fill="rgba(202,240,248,0.16)"
              d="M0 78c140 42 250-46 390-42s250 78 390 74 250-86 390-70 160 28 270 36v84H0Z"
            />
            <path
              fill="rgba(255,255,255,0.16)"
              d="M0 112c170 28 280-34 450-18s300 46 430 24 250-62 390-34 120 24 170 28v48H0Z"
            />
          </svg>
        </div>

        {/* Nút điều hướng khi ở chế độ tab riêng / toàn màn hình */}
        {standalone && canReturnToSystem && onToggleStandalone && (
          <div className="no-print fixed top-4 inset-x-4 z-10 flex items-center justify-start pointer-events-none">
            <button
              type="button"
              onClick={onToggleStandalone}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-sm text-white text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại hệ thống</span>
            </button>
          </div>
        )}

        {/* Biểu trưng V79 */}
        {!logoHidden && (
          <header className="relative z-[1] flex flex-col items-center mb-4 text-center">
            <div className="inline-flex items-center bg-white rounded-[16px] px-4 py-2 shadow-[0_12px_26px_rgba(3,4,94,0.22)] leading-none">
              <BrandLogo className="h-7 sm:h-9 w-auto" />
            </div>
          </header>
        )}

        {/* Thẻ chính V79 */}
        <article className="relative z-[1] w-full max-w-[400px] px-[18px] pt-[18px] pb-[16px] rounded-[30px] v79-card-border text-[#073b5a] shadow-[0_24px_50px_rgba(3,4,94,0.32),inset_0_1px_0_rgba(255,255,255,0.85)]">
          {/* Ruy-băng trạng thái */}
          <div
            className="flex items-center justify-center gap-2 min-h-[34px] mx-auto px-3.5 py-1.5 w-fit max-w-full rounded-full text-[#0077b6] text-[12px] font-extrabold tracking-[0.12em]"
            style={{
              background: 'linear-gradient(90deg, #e7f9fd, #caf0f8 50%, #e7f9fd)',
            }}
          >
            <svg viewBox="0 0 20 20" width="12" height="12" className="shrink-0" aria-hidden="true">
              <path
                fill="currentColor"
                d="M10 1.2 12.4 7l6 .5-4.6 3.8 1.5 5.7L10 13.8 4.7 17l1.5-5.7L1.6 7.5 7.6 7Z"
              />
            </svg>
            <span className="whitespace-nowrap">{ribbonLabel}</span>
            <svg viewBox="0 0 20 20" width="12" height="12" className="shrink-0" aria-hidden="true">
              <path
                fill="currentColor"
                d="M10 1.2 12.4 7l6 .5-4.6 3.8 1.5 5.7L10 13.8 4.7 17l1.5-5.7L1.6 7.5 7.6 7Z"
              />
            </svg>
          </div>

          {/* BƯỚC 1: BIỂU MẪU NHẬP */}
          {mode === 'form' && (
            <form onSubmit={handleSubmit} noValidate>
              <h2 className="mt-3.5 text-center text-[26px] leading-[1.2] font-extrabold tracking-[-0.03em] text-[#023e8a]">
                Chuyển điểm
              </h2>
              <p className="mt-1.5 mx-2 mb-4 text-center text-[#4d6f86] text-[13.5px] leading-[1.5]">
                Điểm vào tài khoản nhận ngay khi bạn xác nhận. Giờ trên biên lai khóa lại đúng lúc bấm nút.
              </p>

              {/* Tài khoản nguồn */}
              <div className="mb-3">
                <label htmlFor="v79-source" className="block mb-1.5 text-[12px] font-bold text-[#3d6278]">
                  Tài khoản nguồn
                </label>
                <input
                  ref={sourceRef}
                  id="v79-source"
                  type="text"
                  maxLength={40}
                  autoComplete="off"
                  spellCheck={false}
                  value={source}
                  onChange={(e) => {
                    setSource(e.target.value);
                    if (errors.source) setErrors((prev) => ({ ...prev, source: undefined }));
                  }}
                  aria-invalid={Boolean(errors.source)}
                  className={`w-full h-[46px] rounded-[13px] border bg-white px-3.5 text-[15px] text-[#073b5a] focus:outline-none transition-shadow ${
                    errors.source
                      ? 'border-[#fb7185] shadow-[0_0_0_4px_rgba(251,113,133,0.18)]'
                      : 'border-[#d3e8f0] focus:border-[#00b4d8] focus:shadow-[0_0_0_4px_rgba(0,180,216,0.22)]'
                  }`}
                />
                {errors.source && (
                  <p className="mt-1 text-[#be123c] text-[12px] font-semibold">{errors.source}</p>
                )}
              </div>

              {/* Tài khoản đến */}
              <div className="mb-3">
                <label htmlFor="v79-dest" className="block mb-1.5 text-[12px] font-bold text-[#3d6278]">
                  Tài khoản đến
                </label>
                <input
                  ref={destRef}
                  id="v79-dest"
                  type="text"
                  maxLength={32}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  value={dest}
                  onChange={(e) => {
                    setDest(e.target.value);
                    if (errors.dest) setErrors((prev) => ({ ...prev, dest: undefined }));
                  }}
                  aria-invalid={Boolean(errors.dest)}
                  className={`w-full h-[46px] rounded-[13px] border bg-white px-3.5 text-[15px] text-[#073b5a] focus:outline-none transition-shadow ${
                    errors.dest
                      ? 'border-[#fb7185] shadow-[0_0_0_4px_rgba(251,113,133,0.18)]'
                      : 'border-[#d3e8f0] focus:border-[#00b4d8] focus:shadow-[0_0_0_4px_rgba(0,180,216,0.22)]'
                  }`}
                />
                {errors.dest && (
                  <p className="mt-1 text-[#be123c] text-[12px] font-semibold">{errors.dest}</p>
                )}
              </div>

              {/* Số điểm chuyển */}
              <div className="mb-3">
                <label htmlFor="v79-points" className="block mb-1.5 text-[12px] font-bold text-[#3d6278]">
                  Số điểm chuyển
                </label>
                <div className="relative">
                  <input
                    ref={pointsRef}
                    id="v79-points"
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="off"
                    value={pointsRaw}
                    onChange={(e) => {
                      const clean = digitsOnly(e.target.value).replace(/^0+(?=\d)/, '');
                      setPointsRaw(clean);
                      if (errors.points) setErrors((prev) => ({ ...prev, points: undefined }));
                    }}
                    aria-invalid={Boolean(errors.points)}
                    className={`w-full h-[46px] rounded-[13px] border bg-white pl-3.5 pr-[62px] text-[15px] font-bold font-mono-num text-[#073b5a] focus:outline-none transition-shadow ${
                      errors.points
                        ? 'border-[#fb7185] shadow-[0_0_0_4px_rgba(251,113,133,0.18)]'
                        : 'border-[#d3e8f0] focus:border-[#00b4d8] focus:shadow-[0_0_0_4px_rgba(0,180,216,0.22)]'
                    }`}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4d6f86] font-bold text-[13.5px] pointer-events-none">
                    điểm
                  </span>
                </div>

                {/* Các nút chọn nhanh số điểm */}
                <div className="flex flex-wrap gap-1.5 mt-2" role="group" aria-label="Chọn nhanh số điểm">
                  {QUICK_POINTS.map((val) => {
                    const active = cleanedPointsDigits === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setPointsRaw(val);
                          if (errors.points) setErrors((prev) => ({ ...prev, points: undefined }));
                          pointsRef.current?.focus();
                        }}
                        className={`h-8 px-2.5 rounded-full border text-[12.5px] font-bold font-mono-num transition-colors ${
                          active
                            ? 'bg-[#023e8a] border-[#023e8a] text-white'
                            : 'bg-white border-[#c7e8f2] text-[#0077b6] hover:bg-[#f3fcfe]'
                        }`}
                      >
                        {Number(val).toLocaleString('vi-VN')}
                      </button>
                    );
                  })}
                </div>
                {errors.points && (
                  <p className="mt-1 text-[#be123c] text-[12px] font-semibold">{errors.points}</p>
                )}
              </div>

              {/* Nội dung chuyển điểm */}
              <div className="mb-3">
                <label htmlFor="v79-wish" className="block mb-1.5 text-[12px] font-bold text-[#3d6278]">
                  Nội dung chuyển điểm
                </label>
                <input
                  ref={wishRef}
                  id="v79-wish"
                  type="text"
                  maxLength={140}
                  autoComplete="off"
                  spellCheck={false}
                  value={wish}
                  onChange={(e) => {
                    setWish(e.target.value);
                    if (errors.wish) setErrors((prev) => ({ ...prev, wish: undefined }));
                  }}
                  aria-invalid={Boolean(errors.wish)}
                  className={`w-full h-[46px] rounded-[13px] border bg-white px-3.5 text-[14.5px] text-[#073b5a] focus:outline-none transition-shadow ${
                    errors.wish
                      ? 'border-[#fb7185] shadow-[0_0_0_4px_rgba(251,113,133,0.18)]'
                      : 'border-[#d3e8f0] focus:border-[#00b4d8] focus:shadow-[0_0_0_4px_rgba(0,180,216,0.22)]'
                  }`}
                />
                {errors.wish && (
                  <p className="mt-1 text-[#be123c] text-[12px] font-semibold">{errors.wish}</p>
                )}
              </div>

              {/* Đồng hồ thời gian thực */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2.5 mt-1 mb-3.5 px-3 py-2.5 rounded-[14px] bg-[#caf0f8] text-[#0077b6] text-[12.5px] font-semibold">
                <span>Thời gian chuyển điểm</span>
                <strong className="text-[#023e8a] font-extrabold font-mono-num sm:text-right">
                  {liveClock}
                </strong>
              </div>

              <button
                type="submit"
                className="w-full h-[50px] rounded-[15px] text-white font-extrabold text-[16px] tracking-[0.04em] shadow-[0_12px_22px_rgba(2,62,138,0.28)] hover:brightness-105 active:translate-y-[1px] transition-all cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #0077b6 0%, #023e8a 100%)',
                }}
              >
                Chuyển điểm
              </button>

              <p className="mt-3 text-center text-[11px] text-[#4d6f86]">
                Biên lai mô phỏng giao diện — không thực hiện giao dịch thật.
              </p>
            </form>
          )}

          {/* BƯỚC 2: ĐANG XỬ LÝ */}
          {mode === 'busy' && (
            <div className="min-h-[260px] flex flex-col items-center justify-center gap-3 text-[#0077b6] font-bold">
              <div
                className="w-11 h-11 rounded-full border-[3px] border-[#d5f3f9] border-t-[#0077b6] animate-spin"
                aria-hidden="true"
              />
              <p>Đang chuyển điểm…</p>
            </div>
          )}

          {/* BƯỚC 3: BIÊN LAI ĐIỆN TỬ */}
          {mode === 'receipt' && currentReceipt && (
            <section aria-live="polite" className="animate-modal-in">
              <div className="relative w-[84px] h-[84px] mx-auto mt-4 mb-2" aria-hidden="true">
                <span className="v79-ring-pulse absolute inset-0 rounded-full bg-[#00b4d8]/20" />
                <span className="absolute top-1.5 left-1 w-[7px] h-[7px] rounded-full bg-[#90e0ef]" />
                <span className="absolute top-0.5 right-3.5 w-[5px] h-[5px] rounded-full bg-[#caf0f8]" />
                <span className="absolute right-0.5 bottom-4 w-[7px] h-[7px] rounded-full bg-[#48cae4]" />
                <span
                  className="absolute inset-2 rounded-full grid place-items-center shadow-[0_10px_20px_rgba(0,119,182,0.32)]"
                  style={{
                    background: 'radial-gradient(circle at 35% 28%, #90e0ef, #0096c7 42%, #023e8a)',
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="34"
                    height="34"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path className="v79-tick" d="M5 12.6 9.2 16.8 19 7.2" />
                  </svg>
                </span>
              </div>

              <h2
                ref={receiptTitleRef}
                tabIndex={-1}
                className="text-center text-[clamp(16px,4.4vw,20px)] font-extrabold tracking-[0.06em] text-[#023e8a] outline-none whitespace-nowrap"
              >
                CHUYỂN THÀNH CÔNG
              </h2>
              <p className="mt-2 text-center text-[#4d6f86] text-[13.5px]">
                Ngày chuyển:{' '}
                <time dateTime={currentReceipt.atIso} className="text-[#073b5a] font-bold font-mono-num">
                  {formatWhen(new Date(currentReceipt.atIso))}
                </time>
              </p>
              <p className="mt-0.5 text-center text-[#4d6f86] text-[12.5px] tracking-[0.02em]">
                Mã GD: <span className="text-[#0077b6] font-extrabold font-mono-num">{currentReceipt.code}</span>
              </p>

              <div
                className="mt-3.5 px-3.5 py-0.5 rounded-[18px] border border-[#e1f3f8]"
                style={{
                  background: 'linear-gradient(180deg, #f8fdff, #eef9fc)',
                }}
              >
                <div className="flex items-center justify-between gap-3 py-3 text-[#4d6f86] text-[13.5px]">
                  <span>Tài khoản nguồn</span>
                  <strong className="text-[#073b5a] text-[14.5px] font-extrabold text-right break-all">
                    {currentReceipt.source}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-3 py-3 text-[#4d6f86] text-[13.5px] border-t border-[#e3f2f7]">
                  <span>Tài khoản đến</span>
                  <strong className="text-[#073b5a] text-[14.5px] font-extrabold text-right break-all">
                    {currentReceipt.dest}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-3 py-3 text-[#4d6f86] text-[13.5px] border-t border-[#e3f2f7]">
                  <span>Số điểm chuyển</span>
                  <strong className="text-[#0077b6] text-[18px] font-extrabold font-mono-num text-right">
                    {formatPoints(currentReceipt.points)}
                  </strong>
                </div>
              </div>

              <p className="my-3.5 mx-2 text-center text-[#0096c7] text-[14.5px] font-bold leading-[1.45] break-words">
                {currentReceipt.wish}
              </p>

              <div className="no-print flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyReceipt()}
                  className="flex-1 h-10 rounded-full border border-[#b7e4f1] bg-white hover:bg-[#f3fcfe] text-[#0077b6] text-[13.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 h-10 rounded-full border border-[#b7e4f1] bg-white hover:bg-[#f3fcfe] text-[#0077b6] text-[13.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>In biên lai</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMode('form');
                  window.setTimeout(() => destRef.current?.focus(), 0);
                }}
                className="no-print w-full h-[48px] mt-2.5 rounded-[15px] text-white text-[15px] font-extrabold tracking-[0.14em] shadow-[0_10px_20px_rgba(2,62,138,0.25)] hover:brightness-105 transition-all"
                style={{
                  background: 'linear-gradient(180deg, #0096c7 0%, #023e8a 100%)',
                }}
              >
                ĐÓNG
              </button>
            </section>
          )}
        </article>
      </div>

      {/* Lịch sử biên lai gần đây (chỉ hiện khi nhúng trong menu) */}
      {!standalone && history.length > 0 && (
        <section className="no-print bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <h3 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
              Biên lai đã tạo gần đây ({history.length})
            </h3>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa lịch sử</span>
            </button>
          </div>
          <div className="divide-y divide-[var(--border-hairline)] text-[13px]">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setCurrentReceipt(item);
                  setMode('receipt');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <div className="min-w-0">
                  <span className="font-mono-num font-bold text-[#0077b6] dark:text-[#6ea8ff] mr-2.5">
                    {item.code}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{item.source}</strong>
                    <span className="mx-1.5 text-[var(--text-muted)]">→</span>
                    <strong className="text-[var(--text-primary)]">{item.dest}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {formatWhen(new Date(item.atIso))}
                  </span>
                  <span className="font-mono-num font-bold text-[var(--tone-good)]">
                    {formatPoints(item.points)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
