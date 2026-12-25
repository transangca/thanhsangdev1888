import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck,
  AlertTriangle,
  OctagonAlert,
  Info,
  X,
  Copy,
  Check,
} from 'lucide-react';
import { CountryFlag } from './CountryFlag';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  country?: string;
  durationMs?: number;
  meta?: string;
  copyText?: string;
  action?: NotificationAction;
}

export interface ToastItem extends NotificationInput {
  id: number;
  tone: ToastTone;
  durationMs: number;
  createdAt: string;
}

interface NotificationStackProps {
  items: ToastItem[];
  onDismiss: (id: number) => void;
}

const TONE_STYLES: Record<
  ToastTone,
  {
    icon: React.FC<{ className?: string }>;
    iconBox: string;
    title: string;
    bar: string;
    border: string;
    glow: string;
  }
> = {
  success: {
    icon: ShieldCheck,
    iconBox:
      'bg-[var(--tone-good-soft)] text-[var(--tone-good)] border-[var(--tone-good)]/30',
    title: 'text-[var(--text-primary)]',
    bar: 'bg-[var(--tone-good)]',
    border: 'border-[var(--tone-good)]/35',
    glow: 'shadow-[0_18px_40px_-18px_rgba(13,122,85,0.45)]',
  },
  warning: {
    icon: AlertTriangle,
    iconBox:
      'bg-[var(--tone-mid-soft)] text-[var(--tone-mid)] border-[var(--tone-mid)]/35',
    title: 'text-[var(--text-primary)]',
    bar: 'bg-[var(--accent-gold)]',
    border: 'border-[var(--accent-gold)]/40',
    glow: 'shadow-[0_18px_40px_-18px_rgba(164,107,12,0.42)]',
  },
  danger: {
    icon: OctagonAlert,
    iconBox:
      'bg-[var(--tone-bad-soft)] text-[var(--tone-bad)] border-[var(--tone-bad-border)]',
    title: 'text-[var(--tone-bad)]',
    bar: 'bg-[var(--tone-bad)]',
    border: 'border-[var(--tone-bad-border)]',
    glow: 'shadow-[0_18px_40px_-18px_rgba(190,18,60,0.5)]',
  },
  info: {
    icon: Info,
    iconBox:
      'bg-[var(--surface-subtle)] text-[var(--accent-gold)] border-[var(--accent-gold)]/30',
    title: 'text-[var(--text-primary)]',
    bar: 'bg-[var(--accent-gold)]',
    border: 'border-[var(--border-hairline)]',
    glow: 'shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)]',
  },
};

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ratio, setRatio] = useState(1);
  const remainingRef = useRef(item.durationMs);
  const lastTickRef = useRef<number>(performance.now());
  const dismissedRef = useRef(false);

  useEffect(() => {
    lastTickRef.current = performance.now();
    if (paused) return;

    let rafId = 0;
    const step = (now: number) => {
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      remainingRef.current = Math.max(0, remainingRef.current - delta);
      setRatio(remainingRef.current / item.durationMs);

      if (remainingRef.current <= 0) {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDismiss(item.id);
        }
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [paused, item.id, item.durationMs, onDismiss]);

  const handleCopy = async () => {
    if (!item.copyText) return;
    try {
      await navigator.clipboard.writeText(item.copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const style = TONE_STYLES[item.tone];
  const Icon = style.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 28, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.96 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role={item.tone === 'danger' ? 'alert' : 'status'}
      aria-live={item.tone === 'danger' ? 'assertive' : 'polite'}
      className={`pointer-events-auto relative w-full max-w-[380px] rounded-xl bg-[var(--surface-panel)]/95 backdrop-blur-xl border ${style.border} ${style.glow} overflow-hidden`}
    >
      {/* Dải sáng rất mảnh chạy dọc mép trên */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-gold)]/55 to-transparent"
      />

      <div className="p-4 flex items-start gap-3.5">
        {/* Biểu tượng trạng thái */}
        <div
          className={`mt-0.5 w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${style.iconBox}`}
        >
          <Icon className="w-[18px] h-[18px] stroke-[2.2]" />
        </div>

        {/* Nội dung chính */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={`font-display text-[13.5px] font-bold leading-snug ${style.title}`}>
              {item.title}
            </h4>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Đóng thông báo"
              className="-mt-1 -mr-1.5 w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {item.message && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
              {item.message}
            </p>
          )}

          {(item.country || item.meta) && (
            <div className="mt-1.5 flex items-center gap-2 text-[11.5px] text-[var(--text-muted)] font-mono-num">
              {item.country && <CountryFlag country={item.country} size="sm" />}
              {item.meta && <span className="truncate">{item.meta}</span>}
            </div>
          )}

          {/* Chân thông báo: giờ ghi nhận + nút hành động */}
          <div className="mt-2.5 pt-2 border-t border-[var(--border-hairline)]/80 flex items-center justify-between gap-3">
            <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
              {item.createdAt}
              {paused && <span className="ml-2 text-[var(--accent-gold)]">Đã tạm dừng</span>}
            </span>

            <div className="flex items-center gap-1.5">
              {item.copyText && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[var(--tone-good)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              )}

              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    item.action?.onClick();
                    onDismiss(item.id);
                  }}
                  className="inline-flex items-center px-2.5 py-1 rounded-md text-[11.5px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] whitespace-nowrap"
                >
                  {item.action.label}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Thanh đếm thời gian tự ẩn (compositor-only scaleX) */}
      <div className="h-[2.5px] w-full bg-[var(--surface-subtle)] overflow-hidden">
        <div
          className={`h-full w-full origin-left ${style.bar}`}
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
    </motion.div>
  );
}

export const NotificationStack: React.FC<NotificationStackProps> = ({
  items,
  onDismiss,
}) => {
  return (
    <div
      aria-label="Thông báo"
      className="no-print pointer-events-none fixed top-4 right-4 left-4 sm:left-auto sm:top-5 sm:right-5 z-[80] flex flex-col items-end gap-2.5"
    >
      <AnimatePresence mode="popLayout">
        {items.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
};
