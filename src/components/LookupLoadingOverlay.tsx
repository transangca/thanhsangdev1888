import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, AlertCircle, OctagonAlert, X } from 'lucide-react';
import { CountryFlag } from './CountryFlag';
import type { PortalRating } from '../data/portals';

export interface LookupJob {
  id: number;
  label: string;
  country?: string;
  durationMs: number;
  found: boolean;
  rating?: PortalRating;
  rate?: string;
  flagged?: boolean;
  mode?: 'portal' | 'account';
  outcomeTone?: 'success' | 'warning' | 'danger' | 'info';
  outcomeText?: string;
}

interface LookupLoadingOverlayProps {
  job: LookupJob | null;
  onComplete: (job: LookupJob) => void;
  onCancel: () => void;
}

const PORTAL_STEP_LABELS = [
  'Xác nhận mã cổng tra cứu',
  'Đối chiếu mức đánh giá và tỷ lệ',
  'Tổng hợp hồ sơ hiển thị',
];

const ACCOUNT_STEP_LABELS = [
  'Xác nhận tên tài khoản kiểm tra',
  'Đối chiếu trạng thái tài khoản',
  'Tổng hợp thông báo kết quả',
];

const DIAL_RADIUS = 46;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;
const TICK_ANGLES = Array.from({ length: 24 }, (_, idx) => idx * 15);

export const LookupLoadingOverlay: React.FC<LookupLoadingOverlayProps> = ({
  job,
  onComplete,
  onCancel,
}) => {
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState('0.0');
  const [stage, setStage] = useState<'scanning' | 'done'>('scanning');

  useEffect(() => {
    if (!job) {
      setProgress(0);
      setElapsedSec('0.0');
      setStage('scanning');
      return;
    }

    setProgress(0);
    setElapsedSec('0.0');
    setStage('scanning');

    let cancelled = false;
    let completeTimer: number | null = null;
    const startAt = performance.now();

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startAt;
      const linear = Math.min(1, elapsed / job.durationMs);
      // Tăng mượt theo ease-out tự nhiên nhưng vẫn thấy nhịp chuyển động ở giữa
      const eased =
        linear < 0.72
          ? Math.pow(linear / 0.72, 0.88) * 0.78
          : 0.78 + (1 - Math.pow(1 - (linear - 0.72) / 0.28, 2.2)) * 0.22;
      const pct = Math.min(100, Math.round(eased * 100));

      setProgress(pct);
      setElapsedSec((Math.min(elapsed, job.durationMs) / 1000).toFixed(1));

      if (linear < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setStage('done');
        completeTimer = window.setTimeout(() => {
          if (!cancelled) onComplete(job);
        }, 620);
      }
    };

    let rafId = window.requestAnimationFrame(tick);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (completeTimer !== null) window.clearTimeout(completeTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [job, onComplete, onCancel]);

  const isAccountMode = job?.mode === 'account';
  const stepLabels = isAccountMode ? ACCOUNT_STEP_LABELS : PORTAL_STEP_LABELS;

  const activeStep = stage === 'done' ? 3 : progress < 34 ? 0 : progress < 72 ? 1 : 2;

  const isRiskOutcome = isAccountMode
    ? job?.outcomeTone === 'danger'
    : Boolean(job?.flagged) || job?.rating === 'Kém';
  const isCautionOutcome = isAccountMode
    ? job?.outcomeTone === 'warning'
    : job?.rating === 'Trung bình' && !isRiskOutcome;

  const outcomeTone = isAccountMode
    ? job?.outcomeTone === 'danger'
      ? 'bad'
      : job?.outcomeTone === 'warning'
        ? 'mid'
        : 'good'
    : !job?.found
      ? 'bad'
      : isRiskOutcome
        ? 'bad'
        : isCautionOutcome
          ? 'mid'
          : 'good';

  const arcStroke =
    stage === 'done'
      ? outcomeTone === 'bad'
        ? 'var(--tone-bad)'
        : outcomeTone === 'mid'
          ? 'var(--accent-gold)'
          : 'var(--tone-good)'
      : 'url(#lookupArcGrad)';

  const dashOffset = DIAL_CIRCUMFERENCE * (1 - progress / 100);

  return (
    <AnimatePresence>
      {job && (
        <motion.div
          key={job.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={isAccountMode ? 'Đang kiểm tra tài khoản' : 'Đang tra cứu mã cổng'}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/62 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="lookup-card-ambient relative w-full max-w-[440px] rounded-2xl bg-[var(--surface-panel)]/96 backdrop-blur-xl border border-[var(--border-hairline)] overflow-hidden shadow-[0_32px_80px_-24px_rgba(0,0,0,0.65)]"
          >
            {/* Tia sáng mảnh trượt ngang dọc mép trên */}
            <div aria-hidden="true" className="check-card-glow-bar" />

            {/* Đầu hộp thoại */}
            <div className="px-6 pt-5 pb-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {stage === 'done' && job.found && job.country && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-flex shrink-0"
                  >
                    <CountryFlag country={job.country} size="md" />
                  </motion.span>
                )}
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-[var(--text-muted)]">
                    {stage === 'scanning'
                      ? isAccountMode
                        ? 'Đang kiểm tra tài khoản'
                        : 'Đang kiểm tra hồ sơ'
                      : isAccountMode
                        ? 'Hoàn tất kiểm tra'
                        : job.found
                          ? 'Hoàn tất tra cứu'
                          : 'Không có trong danh sách'}
                  </p>
                  <h3 className="font-display text-[17px] font-bold tracking-tight text-[var(--accent-gold)] uppercase truncate leading-tight">
                    {job.label}
                  </h3>
                </div>
              </div>

              {stage === 'scanning' && (
                <button
                  type="button"
                  onClick={onCancel}
                  aria-label="Hủy tra cứu"
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Vùng trung tâm: Vòng đồng hồ SVG đa lớp + phần trăm */}
            <div className="px-6 pt-6 pb-5 space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  {/* Vòng sáng nhẹ lan ra khi hoàn tất */}
                  {stage === 'done' && (
                    <span
                      aria-hidden="true"
                      className={`lookup-ring-burst absolute inset-3 rounded-full border-2 pointer-events-none ${
                        outcomeTone === 'bad'
                          ? 'border-[var(--tone-bad)]'
                          : outcomeTone === 'mid'
                            ? 'border-[var(--accent-gold)]'
                            : 'border-[var(--tone-good)]'
                      }`}
                    />
                  )}

                  {/* SVG đồng hồ tiến độ chính xác */}
                  <svg
                    viewBox="0 0 120 120"
                    className="w-full h-full overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="lookupArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--accent-gold)" />
                        <stop offset="100%" stopColor="var(--tone-good)" />
                      </linearGradient>
                    </defs>

                    {/* Vạch chia nhỏ xung quanh */}
                    <g opacity="0.32">
                      {TICK_ANGLES.map((angle) => {
                        const isMajor = angle % 90 === 0;
                        return (
                          <line
                            key={angle}
                            x1="60"
                            y1={isMajor ? 2 : 5}
                            x2="60"
                            y2={isMajor ? 8 : 8.5}
                            stroke="var(--text-muted)"
                            strokeWidth={isMajor ? 1.6 : 1}
                            strokeLinecap="round"
                            transform={`rotate(${angle} 60 60)`}
                          />
                        );
                      })}
                    </g>

                    {/* Vòng nét đứt xoay chậm bên trong */}
                    {stage === 'scanning' && (
                      <circle
                        cx="60"
                        cy="60"
                        r="36"
                        fill="none"
                        stroke="var(--accent-gold)"
                        strokeOpacity="0.28"
                        strokeWidth="1.25"
                        strokeDasharray="4 6"
                        className="lookup-dial-spin-rev"
                        style={{ transformOrigin: '60px 60px' }}
                      />
                    )}

                    {/* Rãnh nền */}
                    <circle
                      cx="60"
                      cy="60"
                      r={DIAL_RADIUS}
                      fill="none"
                      stroke="var(--surface-subtle)"
                      strokeWidth="5"
                    />

                    {/* Cung tiến độ mượt */}
                    <circle
                      cx="60"
                      cy="60"
                      r={DIAL_RADIUS}
                      fill="none"
                      stroke={arcStroke}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={DIAL_CIRCUMFERENCE}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 60 60)"
                      style={{ transition: 'stroke-dashoffset 80ms linear, stroke 200ms ease' }}
                    />

                    {/* Điểm sáng quay dẫn đầu khi đang tra cứu */}
                    {stage === 'scanning' && (
                      <circle
                        cx="60"
                        cy={60 - DIAL_RADIUS}
                        r="2.6"
                        fill="var(--accent-gold)"
                        className="lookup-dial-spin"
                        style={{ transformOrigin: '60px 60px' }}
                      />
                    )}
                  </svg>

                  {/* Con số phần trăm / biểu tượng kết thúc ở tâm */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <AnimatePresence mode="wait">
                      {stage === 'scanning' ? (
                        <motion.div
                          key="pct"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.16 }}
                          className="flex flex-col items-center leading-none"
                        >
                          <span className="font-mono-num text-[26px] font-bold text-[var(--text-primary)] tracking-tight">
                            {progress}
                            <span className="text-[13px] font-semibold text-[var(--accent-gold)] ml-0.5">
                              %
                            </span>
                          </span>
                          <span className="mt-1 font-mono-num text-[11px] text-[var(--text-muted)]">
                            {elapsedSec}s
                          </span>
                        </motion.div>
                      ) : !job.found ? (
                        <motion.div
                          key="not-found"
                          initial={{ scale: 0.65, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                          className="w-14 h-14 rounded-full bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] flex items-center justify-center text-[var(--tone-bad)]"
                        >
                          <AlertCircle className="w-7 h-7 stroke-[2.2]" />
                        </motion.div>
                      ) : isRiskOutcome ? (
                        <motion.div
                          key="risk"
                          initial={{ scale: 0.65, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                          className="w-14 h-14 rounded-full bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] flex items-center justify-center text-[var(--tone-bad)]"
                        >
                          <OctagonAlert className="w-7 h-7 stroke-[2.2]" />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="ok"
                          initial={{ scale: 0.65, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                          className={`w-14 h-14 rounded-full border flex items-center justify-center ${
                            outcomeTone === 'mid'
                              ? 'bg-[var(--tone-mid-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                              : 'bg-[var(--tone-good-soft)] border-[var(--tone-good)]/40 text-[var(--tone-good)]'
                          }`}
                        >
                          <svg
                            viewBox="0 0 28 28"
                            className="w-7 h-7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M6 14.5l5.5 5.5L22 9" className="lookup-check-draw" />
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Dòng tóm tắt trạng thái ngay dưới đồng hồ */}
                <p
                  className={`mt-3 text-[13px] font-semibold ${
                    stage === 'done'
                      ? outcomeTone === 'bad'
                        ? 'text-[var(--tone-bad)]'
                        : outcomeTone === 'mid'
                          ? 'text-[var(--accent-gold)]'
                          : 'text-[var(--tone-good)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {stage === 'done'
                    ? isAccountMode
                      ? job.outcomeText || 'Đã hoàn tất kiểm tra · Đang mở thông báo…'
                      : !job.found
                        ? 'Không tìm thấy mã cổng phù hợp'
                        : job.flagged
                          ? 'Phát hiện cảnh báo rủi ro · Đang mở hồ sơ…'
                          : job.rating && job.rate
                            ? `Mức ${job.rating} (${job.rate}) · Đang mở chi tiết…`
                            : 'Đã đối chiếu xong · Đang mở chi tiết…'
                    : stepLabels[Math.min(activeStep, stepLabels.length - 1)]}
                </p>
                {stage === 'done' && !isAccountMode && job.found && job.country && (
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    Khu vực máy chủ: {job.country}
                  </p>
                )}
              </div>

              {/* Thanh tiến trình có dải bóng trượt mượt */}
              <div className="space-y-1.5">
                <div className="relative h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-75 ${
                      stage === 'done'
                        ? outcomeTone === 'bad'
                          ? 'bg-[var(--tone-bad)]'
                          : outcomeTone === 'mid'
                            ? 'bg-[var(--accent-gold)]'
                            : 'bg-[var(--tone-good)]'
                        : 'bg-gradient-to-r from-[var(--accent-gold)] to-[var(--tone-good)]'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                  {stage === 'scanning' && (
                    <div
                      aria-hidden="true"
                      className="lookup-bar-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none"
                    />
                  )}
                </div>
              </div>

              {/* Danh sách 3 bước đối chiếu trực quan */}
              <ol className="divide-y divide-[var(--border-hairline)]/80 border-t border-b border-[var(--border-hairline)]/80">
                {stepLabels.map((label, idx) => {
                  const isDone = idx < activeStep;
                  const isCurrent = stage === 'scanning' && idx === activeStep;
                  return (
                    <li
                      key={label}
                      className="py-2.5 flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${
                            isDone
                              ? 'bg-[var(--tone-good-soft)] text-[var(--tone-good)] border border-[var(--tone-good)]/35'
                              : isCurrent
                                ? 'border-2 border-[var(--accent-gold)] border-t-transparent animate-spin'
                                : 'border border-[var(--border-hairline)] text-[var(--text-muted)]'
                          }`}
                        >
                          {isDone && <Check className="w-3 h-3 stroke-[2.6]" />}
                        </span>
                        <span
                          className={`truncate transition-colors duration-200 ${
                            isDone
                              ? 'text-[var(--text-primary)] font-medium'
                              : isCurrent
                                ? 'text-[var(--text-primary)] font-semibold'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {label}
                        </span>
                      </div>

                      <span
                        className={`text-[11px] font-mono-num shrink-0 ${
                          isDone
                            ? 'text-[var(--tone-good)] font-semibold'
                            : isCurrent
                              ? 'text-[var(--accent-gold)] font-semibold'
                              : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {isDone ? 'Xong' : isCurrent ? 'Đang xử lý' : 'Chờ'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Chân hộp thoại gọn gàng */}
            <div className="px-6 py-3.5 bg-[var(--surface-subtle)]/55 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3 text-[12px]">
              <span className="text-[var(--text-muted)]">
                Nhấn <kbd className="px-1.5 py-0.5 mx-0.5 rounded border border-[var(--border-hairline)] bg-[var(--surface-panel)] font-mono-num text-[11px] text-[var(--text-secondary)]">Esc</kbd> để hủy
              </span>
              {stage === 'scanning' ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3 py-1.5 rounded-lg font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-panel)] transition-colors whitespace-nowrap"
                >
                  Hủy tra cứu
                </button>
              ) : (
                <span className="font-semibold text-[var(--text-primary)]">
                  Đang hiển thị kết quả
                </span>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
