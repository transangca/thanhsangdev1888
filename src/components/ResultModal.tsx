import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from 'recharts';
import {
  X,
  OctagonAlert,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  Copy,
  Check,
} from 'lucide-react';
import {
  PortalRecord,
  parseNumericValue,
  getPortalSeverity,
  getRatingHexColor,
  formatVietnameseDateTime,
} from '../data/portals';
import { CountryFlag } from './CountryFlag';

interface ResultModalProps {
  portal: PortalRecord | null;
  theme: 'dark' | 'light';
  onClose: () => void;
  typewriterEffect: boolean;
  showDisclaimer: boolean;
}

function getPortalNoticeText(portal: PortalRecord): string {
  if (portal.flagged) {
    return portal.flagReason?.trim()
      ? `Máy chủ tại ${portal.country} — ${portal.flagReason.trim()}. Khuyến nghị nên tránh sử dụng trong thời điểm này.`
      : `Máy chủ tại ${portal.country} hiện không ổn định, tiềm ẩn rủi ro bảo mật và nạp rút — khuyến nghị nên tránh.`;
  }
  const rateNum = parseNumericValue(portal.rate);
  if (rateNum < 60 || portal.rating === 'Kém') {
    return `Máy chủ tại ${portal.country} có độ ổn định thấp (${portal.rate}), tiềm ẩn rủi ro — khuyến nghị nên tránh.`;
  }
  if (portal.rating === 'Trung bình') {
    return `Máy chủ tại ${portal.country} ở mức trung bình — nên theo dõi thêm tốc độ nạp rút trước khi lựa chọn.`;
  }
  return `Máy chủ đặt tại ${portal.country} — có độ nhả cao, độ bảo mật cao và thông tin nạp rút ổn định.`;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  portal,
  theme,
  onClose,
  typewriterEffect,
  showDisclaimer,
}) => {
  const [typedNote, setTypedNote] = useState('');
  const [typedDisclaimer, setTypedDisclaimer] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!portal) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [portal, onClose]);

  useEffect(() => {
    if (!portal) return;
    setCopied(false);
    const noticeText = getPortalNoticeText(portal);

    if (!typewriterEffect) {
      setTypedNote(portal.note);
      setTypedDisclaimer(noticeText);
      return;
    }

    setTypedNote('');
    setTypedDisclaimer('');

    let noteIdx = 0;
    const noteTimer = window.setInterval(() => {
      noteIdx += 1;
      setTypedNote(portal.note.slice(0, noteIdx));
      if (noteIdx >= portal.note.length) {
        window.clearInterval(noteTimer);
      }
    }, 18);

    let disclaimerIdx = 0;
    const disclaimerTimer = window.setInterval(() => {
      disclaimerIdx += 2;
      setTypedDisclaimer(noticeText.slice(0, disclaimerIdx));
      if (disclaimerIdx >= noticeText.length) {
        window.clearInterval(disclaimerTimer);
      }
    }, 12);

    return () => {
      window.clearInterval(noteTimer);
      window.clearInterval(disclaimerTimer);
    };
  }, [portal, typewriterEffect]);

  const handleCopySummary = async () => {
    if (!portal) return;
    const summary = [
      `Mã cổng: ${portal.name.toUpperCase()}`,
      `Trạng thái: ${portal.flagged ? 'Không OK' : 'Bình thường'}`,
      ...(portal.flagged && portal.flagReason ? [`Lý do Không OK: ${portal.flagReason}`] : []),
      `Tỷ lệ tham khảo: ${portal.rate}`,
      `Thời gian hoạt động: ${portal.years}`,
      `Quốc gia: ${portal.country}`,
      `Đánh giá: ${portal.rating}`,
      `Điểm tham khảo: ${portal.score}/10`,
      `Ghi chú: ${portal.note}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {portal && (() => {
        const rateNum = parseNumericValue(portal.rate);
        const clampedRate = Math.max(0, Math.min(100, rateNum));
        const scoreNum = parseNumericValue(portal.score);
        const scorePct = Math.max(0, Math.min(100, Math.round((scoreNum / 10) * 100)));
        const severity = getPortalSeverity(portal);
        const isHighRisk = severity.level === 'critical' || severity.level === 'warning';
        const isCritical = severity.level === 'critical';

        const gaugeColor = isHighRisk
          ? getRatingHexColor('Kém', theme)
          : getRatingHexColor(portal.rating, theme);
        const trackColor = theme === 'dark' ? '#1c2c44' : '#e5e7eb';

        const AlertIcon = isCritical
          ? OctagonAlert
          : severity.level === 'warning'
            ? ShieldAlert
            : severity.level === 'caution'
              ? AlertTriangle
              : severity.level === 'high'
                ? TrendingUp
                : ShieldCheck;

        return (
          <motion.div
            key="result-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[3px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-modal-title"
            onClick={onClose}
          >
            <motion.div
              key="result-dialog"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`w-full max-w-[540px] bg-[var(--surface-panel)] border rounded-xl overflow-hidden max-h-[92vh] flex flex-col ${
                isCritical ? 'border-[var(--tone-bad-border)]' : 'border-[var(--border-hairline)]'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dải cảnh báo siêu nổi bật trên cùng */}
              <div
                className={`px-6 py-4 border-b flex items-center justify-between gap-4 ${severity.softBgClass} ${severity.borderClass}`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    {isCritical && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.35, 1], opacity: [0.55, 0, 0.55] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 rounded-full bg-[var(--tone-bad)]"
                      />
                    )}
                    <div
                      className={`relative w-11 h-11 rounded-full flex items-center justify-center ${
                        isHighRisk
                          ? 'bg-[var(--tone-bad)] text-white'
                          : severity.level === 'caution'
                            ? 'bg-[var(--tone-mid)] text-[#141008]'
                            : severity.level === 'high'
                              ? 'bg-[var(--tone-high)] text-white'
                              : 'bg-[var(--tone-good)] text-[#062419]'
                      }`}
                    >
                      <AlertIcon className="w-6 h-6 stroke-[2.25]" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="result-modal-title"
                      className={`font-display text-[14px] font-bold tracking-tight ${severity.colorClass}`}
                    >
                      {severity.headline}
                    </h2>
                    <p className="text-[12px] text-[var(--text-secondary)] truncate">
                      Kết quả đối chiếu hồ sơ cổng <strong className="uppercase">{portal.name}</strong>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-panel)]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] shrink-0"
                  aria-label="Đóng hộp thoại"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Nội dung chính */}
              <div className="px-6 py-5 overflow-y-auto space-y-5">
                {/* Vùng đồng hồ đo phần trăm + đánh giá */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pb-5 border-b border-[var(--border-hairline)]">
                  <div className="sm:col-span-5 relative h-[156px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart
                        cx="50%"
                        cy="50%"
                        innerRadius="72%"
                        outerRadius="100%"
                        startAngle={220}
                        endAngle={-40}
                        data={[{ value: clampedRate }]}
                        barSize={12}
                      >
                        <PolarAngleAxis
                          type="number"
                          domain={[0, 100]}
                          angleAxisId={0}
                          tick={false}
                        />
                        <RadialBar
                          background={{ fill: trackColor }}
                          dataKey="value"
                          cornerRadius={6}
                          fill={gaugeColor}
                        />
                      </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span
                        className={`font-mono-num text-[32px] font-bold leading-none ${
                          isHighRisk
                            ? 'text-[var(--tone-bad)]'
                            : severity.colorClass
                        }`}
                      >
                        {portal.rate}
                      </span>
                      <span className="mt-1 text-[11px] text-[var(--text-muted)]">
                        tỷ lệ tham khảo
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-3">
                    <div>
                      <div className="font-display text-[26px] font-extrabold tracking-tight text-[var(--accent-gold)] leading-none">
                        {portal.name.toUpperCase()}
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {severity.description}
                      </p>
                    </div>

                    {/* Thanh tiến độ % điểm và tỷ lệ */}
                    <div className="space-y-2.5 pt-1">
                      <div>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="text-[var(--text-muted)]">Điểm tham khảo</span>
                          <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                            {portal.score}/10 ({scorePct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${scorePct}%` }}
                            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: gaugeColor }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="text-[var(--text-muted)]">Mức tỷ lệ ghi nhận</span>
                          <span className={`font-mono-num font-semibold ${severity.colorClass}`}>
                            {portal.rate}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${clampedRate}%` }}
                            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: gaugeColor }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Thông số chi tiết */}
                <dl className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-[var(--text-muted)] shrink-0">Mức xếp loại</dt>
                    <dd className={`text-right font-semibold ${severity.colorClass}`}>
                      {portal.rating} · {severity.shortLabel}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-[var(--text-muted)] shrink-0">Thời gian hoạt động</dt>
                    <dd className="text-right font-medium text-[var(--text-primary)]">{portal.years}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-[var(--text-muted)] shrink-0">Vị trí máy chủ</dt>
                    <dd className="text-right font-medium text-[var(--text-primary)] inline-flex items-center justify-end gap-2">
                      <CountryFlag country={portal.country} size="md" />
                      <span>{portal.country}</span>
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-[var(--text-muted)] shrink-0">Ghi chú hiện tại</dt>
                    <dd className="text-right font-semibold text-[var(--text-primary)] max-w-[280px]">
                      {typedNote || portal.note}
                    </dd>
                  </div>
                  {portal.flagged && portal.flagReason && (
                    <div className="flex items-start justify-between gap-4 py-2.5">
                      <dt className="text-[var(--tone-bad)] font-semibold shrink-0">Tình trạng ghi nhận</dt>
                      <dd className="text-right font-semibold text-[var(--tone-bad)] max-w-[280px]">
                        {portal.flagReason}
                      </dd>
                    </div>
                  )}
                  {portal.updatedAt && (
                    <div className="flex items-start justify-between gap-4 py-2.5">
                      <dt className="text-[var(--text-muted)] shrink-0">Cập nhật gần nhất</dt>
                      <dd className="text-right text-[12px] font-mono-num text-[var(--text-secondary)]">
                        {formatVietnameseDateTime(new Date(portal.updatedAt).toISOString())}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Dòng lưu ý theo trạng thái cổng */}
                {showDisclaimer && (
                  <div
                    className={`rounded-lg p-3.5 text-[12px] leading-relaxed ${
                      isHighRisk
                        ? 'bg-[var(--tone-bad-soft)] border border-[var(--tone-bad-border)] text-[var(--tone-bad)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className={`font-semibold ${
                        isHighRisk ? 'text-[var(--tone-bad)]' : 'text-[var(--accent-gold)]'
                      }`}
                    >
                      Lưu ý:{' '}
                    </span>
                    {typedDisclaimer || getPortalNoticeText(portal)}
                  </div>
                )}
              </div>

              {/* Chân hộp thoại */}
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[var(--tone-good)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copied ? 'Đã sao chép' : 'Sao chép kết quả'}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 transition-[filter] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  Đóng kết quả
                </button>
              </div>
            </motion.div>
          </motion.div>
        );
      })()}
    </AnimatePresence>
  );
};
