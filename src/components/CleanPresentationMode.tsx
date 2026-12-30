import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  Brain,
  Clock,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  ArrowDown,
  MessageSquareWarning,
  Type,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface CleanPresentationModeProps {
  onClose: () => void;
}

interface SlideMeta {
  id: number;
  tag: string;
  shortLabel: string;
  durationMs: number;
}

const SLIDES: SlideMeta[] = [
  { id: 0, tag: 'Mở đầu', shortLabel: 'Mở đầu', durationMs: 7500 },
  { id: 1, tag: 'Cơ chế chung', shortLabel: '4 bước', durationMs: 8500 },
  { id: 2, tag: 'Tâm lý học', shortLabel: 'Tâm lý', durationMs: 8000 },
  { id: 3, tag: 'Nhận diện sớm', shortLabel: 'Dấu hiệu', durationMs: 9000 },
  { id: 4, tag: 'Cách xử lý', shortLabel: 'Hành động', durationMs: 8500 },
  { id: 5, tag: 'Tổng kết', shortLabel: 'Kết luận', durationMs: 7500 },
];

export const CleanPresentationMode: React.FC<CleanPresentationModeProps> = ({
  onClose,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);

  const currentSlide = SLIDES[slideIdx];
  const effectiveDuration = currentSlide.durationMs / speed;

  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = 80;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / effectiveDuration) * 100;
        if (next >= 100) {
          setSlideIdx((curr) => (curr + 1) % SLIDES.length);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, effectiveDuration]);

  // Phím tắt trình chiếu: Esc thoát, ←/→ chuyển slide, Space tạm dừng/phát
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setSlideIdx((c) => (c + 1) % SLIDES.length);
        setProgress(0);
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((c) => (c - 1 + SLIDES.length) % SLIDES.length);
        setProgress(0);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const jumpTo = (idx: number) => {
    setSlideIdx((idx + SLIDES.length) % SLIDES.length);
    setProgress(0);
  };

  const handleRestart = () => {
    setSlideIdx(0);
    setProgress(0);
    setIsPlaying(true);
  };

  const bodySize = largeText
    ? 'text-[15px] sm:text-[17px]'
    : 'text-[13.5px] sm:text-[15px]';

  const headingSize = largeText
    ? 'text-[28px] sm:text-[42px]'
    : 'text-[24px] sm:text-[34px]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chế độ trình chiếu bài giảng cảnh giác"
      className="fixed inset-0 z-[68] bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col overflow-hidden"
    >
      {/* Nền chiều sâu nhẹ, tĩnh và dịu mắt */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 45% at 50% 0%, rgba(217, 179, 108, 0.14), transparent 70%), radial-gradient(ellipse 50% 40% at 85% 95%, rgba(45, 212, 160, 0.08), transparent 70%)',
        }}
      />

      {/* Thanh tiêu đề trên cùng sạch sẽ — không lộ bất kỳ dữ liệu nội bộ nào */}
      <header className="relative z-10 px-4 sm:px-8 h-14 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 bg-[var(--surface-canvas)]/90 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="h-5 w-auto shrink-0" />
          <span className="font-display text-[14px] sm:text-[15px] font-bold tracking-tight truncate">
            Chia sẻ cảnh giác trực tuyến
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLargeText((l) => !l)}
            title="Phóng to / thu nhỏ cỡ chữ khi trình chiếu trên màn hình nhỏ"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
              largeText
                ? 'border-[var(--accent-gold)] bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{largeText ? 'Chữ lớn' : 'Cỡ chữ'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Thoát</span>
          </button>
        </div>
      </header>

      {/* Thanh tiến độ từng phần bài giảng */}
      <div className="relative z-10 px-4 sm:px-8 pt-3.5 shrink-0">
        <div className="max-w-5xl mx-auto grid grid-cols-6 gap-1.5">
          {SLIDES.map((slide, idx) => {
            const pct =
              idx < slideIdx ? 100 : idx === slideIdx ? progress : 0;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => jumpTo(idx)}
                className="group text-left space-y-1 focus-visible:outline-none"
              >
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-gold)] transition-[width] duration-100"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span
                  className={`hidden sm:block text-[11px] font-medium truncate transition-colors ${
                    idx === slideIdx
                      ? 'text-[var(--accent-gold)]'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {idx + 1}. {slide.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Vùng nội dung chính của từng slide */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-10 flex items-center justify-center">
        <div className="w-full max-w-4xl">
          <AnimatePresence mode="wait">
            <motion.section
              key={slideIdx}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 sm:space-y-8"
            >
              {/* Slide 1: Mở đầu */}
              {slideIdx === 0 && (
                <div className="space-y-7 text-center">
                  <div className="space-y-3 max-w-3xl mx-auto">
                    <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
                      Phần 1 / {SLIDES.length} · {currentSlide.tag}
                    </p>
                    <h1 className={`font-display font-bold tracking-tight text-balance leading-tight ${headingSize}`}>
                      Vì sao rất nhiều người mất tiền khi tham gia các nền tảng thiếu minh bạch?
                    </h1>
                    <p className={`text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed ${bodySize}`}>
                      Hầu hết các trường hợp đều đi qua cùng một kịch bản tâm lý. Hiểu rõ cách vận hành sẽ giúp bạn và người thân tránh xa rủi ro ngay từ đầu.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                    {[
                      {
                        icon: EyeOff,
                        title: 'Thiếu minh bạch',
                        desc: 'Người tham gia không thể tự kiểm chứng tính công bằng của hệ thống phía sau.',
                      },
                      {
                        icon: Brain,
                        title: 'Đánh vào tâm lý',
                        desc: 'Khai thác cảm giác hưng phấn lúc đầu và sự tiếc nuối khi bị hụt vốn.',
                      },
                      {
                        icon: Clock,
                        title: 'Ép thời gian',
                        desc: 'Luôn thúc giục quyết định vội vàng để bạn không kịp hỏi ý kiến người xung quanh.',
                      },
                    ].map((card, i) => {
                      const Icon = card.icon;
                      return (
                        <motion.div
                          key={card.title}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.12 * i, duration: 0.35 }}
                          className="rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-5 space-y-2.5"
                        >
                          <Icon className="w-5 h-5 text-[var(--accent-gold)]" />
                          <h2 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                            {card.title}
                          </h2>
                          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                            {card.desc}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Slide 2: Sơ đồ 4 bước */}
              {slideIdx === 1 && (
                <div className="space-y-7">
                  <div className="text-center space-y-2 max-w-2xl mx-auto">
                    <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
                      Phần 2 / {SLIDES.length} · {currentSlide.tag}
                    </p>
                    <h1 className={`font-display font-bold tracking-tight text-balance ${headingSize}`}>
                      Sơ đồ 4 bước thường gặp
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
                    {[
                      {
                        num: '01',
                        title: 'Tạo niềm tin',
                        desc: 'Mọi thứ ban đầu trông mượt mà, thuận lợi để khiến người mới thấy yên tâm.',
                        tone: 'var(--tone-good)',
                      },
                      {
                        num: '02',
                        title: 'Đẩy kỳ vọng',
                        desc: 'Khuyến khích nâng dần mức tham gia bằng lời hứa lợi nhuận hoặc gỡ lại dễ dàng.',
                        tone: 'var(--accent-gold)',
                      },
                      {
                        num: '03',
                        title: 'Tạo sự cố',
                        desc: 'Khi muốn dừng hoặc rút về, hệ thống báo lỗi, bảo trì hoặc khóa tạm thời.',
                        tone: 'var(--tone-mid)',
                      },
                      {
                        num: '04',
                        title: 'Đòi thêm phí',
                        desc: 'Yêu cầu nộp thêm tiền xác minh, mở khóa — dấu hiệu rõ nhất cần dừng ngay.',
                        tone: 'var(--tone-bad)',
                      },
                    ].map((step, i) => (
                      <motion.div
                        key={step.num}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.16, duration: 0.35 }}
                        className="relative flex flex-col gap-3"
                      >
                        <div className="flex-1 rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span
                              className="font-mono-num text-[22px] font-bold leading-none"
                              style={{ color: step.tone }}
                            >
                              {step.num}
                            </span>
                            {i < 3 && (
                              <ArrowRight className="hidden md:block w-4 h-4 text-[var(--text-muted)]" />
                            )}
                          </div>
                          <h2 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                            {step.title}
                          </h2>
                          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                            {step.desc}
                          </p>
                        </div>
                        {i < 3 && (
                          <ArrowDown className="md:hidden w-4 h-4 text-[var(--text-muted)] mx-auto" />
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 3: Vòng lặp tâm lý */}
              {slideIdx === 2 && (
                <div className="space-y-7">
                  <div className="text-center space-y-2 max-w-2xl mx-auto">
                    <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--tone-mid)]">
                      Phần 3 / {SLIDES.length} · {currentSlide.tag}
                    </p>
                    <h1 className={`font-display font-bold tracking-tight text-balance ${headingSize}`}>
                      Cái bẫy tâm lý "cố gỡ lại"
                    </h1>
                    <p className={`text-[var(--text-secondary)] leading-relaxed ${bodySize}`}>
                      Khi đã bỏ ra một khoản tiền, não bộ rất dễ bị cuốn vào suy nghĩ "cố thêm một lần nữa thôi" thay vì dừng lại.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-5 items-center">
                    {/* Sơ đồ đường đi tâm lý sạch */}
                    <div className="rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-6">
                      <svg viewBox="0 0 360 210" className="w-full h-48 overflow-visible">
                        <defs>
                          <linearGradient id="cleanRiskGrad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="var(--tone-good)" />
                            <stop offset="50%" stopColor="var(--tone-mid)" />
                            <stop offset="100%" stopColor="var(--tone-bad)" />
                          </linearGradient>
                        </defs>
                        <line x1="20" y1="55" x2="340" y2="55" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                        <line x1="20" y1="115" x2="340" y2="115" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                        <line x1="20" y1="175" x2="340" y2="175" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                        <motion.path
                          d="M 24 46 C 72 42, 95 72, 130 92 C 175 118, 215 116, 252 146 C 285 170, 312 182, 336 188"
                          fill="none"
                          stroke="url(#cleanRiskGrad)"
                          strokeWidth="4"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                        />
                        <text x="24" y="34" fill="var(--tone-good)" fontSize="12" fontWeight="600">
                          Bắt đầu bình tĩnh
                        </text>
                        <text x="116" y="76" fill="var(--tone-mid)" fontSize="12" fontWeight="600">
                          Tiếc nuối → gấp gáp
                        </text>
                        <text x="220" y="198" fill="var(--tone-bad)" fontSize="12" fontWeight="600">
                          Rủi ro tăng mất kiểm soát
                        </text>
                      </svg>
                    </div>

                    <div className="space-y-3">
                      {[
                        'Thất vọng khi hụt khoản đầu → muốn bù lại ngay.',
                        'Quyết định theo cảm xúc thay vì dừng lại suy nghĩ.',
                        'Càng cố kéo dài, thiệt hại càng khó quay đầu.',
                      ].map((text, idx) => (
                        <motion.div
                          key={text}
                          initial={{ opacity: 0, x: 12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 + idx * 0.14, duration: 0.35 }}
                          className="rounded-xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-4 flex items-start gap-3"
                        >
                          <span className="font-mono-num text-[13px] font-bold text-[var(--accent-gold)] mt-0.5 shrink-0">
                            0{idx + 1}
                          </span>
                          <p className={`text-[var(--text-primary)] leading-relaxed ${bodySize}`}>
                            {text}
                          </p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 4: 5 dấu hiệu cảnh báo đỏ */}
              {slideIdx === 3 && (
                <div className="space-y-6">
                  <div className="text-center space-y-2 max-w-2xl mx-auto">
                    <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--tone-bad)]">
                      Phần 4 / {SLIDES.length} · {currentSlide.tag}
                    </p>
                    <h1 className={`font-display font-bold tracking-tight text-balance ${headingSize}`}>
                      5 dấu hiệu cần cảnh giác ngay
                    </h1>
                  </div>

                  <div className="space-y-2.5 max-w-3xl mx-auto">
                    {[
                      'Cam kết lợi nhuận chắc chắn hoặc quảng cáo "có người kéo giúp về bờ".',
                      'Liên tục hối thúc thời gian, dọa mất quyền lợi nếu không làm ngay.',
                      'Yêu cầu đóng thêm "phí xác minh", "phí mở khóa" trước khi nhận lại tiền.',
                      'Địa chỉ liên hệ mập mờ, đổi tên và đường dẫn liên tục.',
                      'Kêu gọi giữ bí mật, không được nói với gia đình hoặc người thân.',
                    ].map((flag, idx) => (
                      <motion.div
                        key={flag}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.12, duration: 0.32 }}
                        className="rounded-xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] px-5 py-3.5 flex items-start gap-3.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-[var(--tone-bad)] mt-1 shrink-0" />
                        <p className={`text-[var(--text-primary)] leading-relaxed ${bodySize}`}>
                          {flag}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 5: Cách xử lý đúng */}
              {slideIdx === 4 && (
                <div className="space-y-6">
                  <div className="text-center space-y-2 max-w-2xl mx-auto">
                    <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--tone-good)]">
                      Phần 5 / {SLIDES.length} · {currentSlide.tag}
                    </p>
                    <h1 className={`font-display font-bold tracking-tight text-balance ${headingSize}`}>
                      Nên làm gì nếu nghi ngờ gặp bẫy?
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
                    {[
                      {
                        title: 'Dừng lại ngay lập tức',
                        desc: 'Không chuyển thêm bất kỳ khoản phí nào dù được hứa sẽ hoàn lại toàn bộ.',
                      },
                      {
                        title: 'Không vay mượn để gỡ',
                        desc: 'Cắt lỗ sớm luôn nhẹ nhàng hơn rất nhiều so với cố gồng bằng tiền vay.',
                      },
                      {
                        title: 'Lưu giữ bằng chứng',
                        desc: 'Chụp lại tin nhắn, hóa đơn và thông tin liên hệ phòng khi cần đối chiếu.',
                      },
                      {
                        title: 'Nói với người tin cậy',
                        desc: 'Chia sẻ với người thân hoặc trình báo cơ quan chức năng nếu bị lừa đảo.',
                      },
                    ].map((item, idx) => (
                      <motion.div
                        key={item.title}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.14, duration: 0.35 }}
                        className="rounded-2xl bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] p-5 space-y-2"
                      >
                        <div className="flex items-center gap-2 text-[var(--tone-good)]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <h2 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                            {item.title}
                          </h2>
                        </div>
                        <p className={`text-[var(--text-secondary)] leading-relaxed ${bodySize}`}>
                          {item.desc}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 6: Tổng kết */}
              {slideIdx === 5 && (
                <div className="text-center space-y-6 max-w-2xl mx-auto py-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-gold)]">
                    <MessageSquareWarning className="w-7 h-7" />
                  </div>
                  <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
                    Thông điệp kết thúc
                  </p>
                  <h1 className={`font-display font-bold tracking-tight text-balance leading-tight ${headingSize}`}>
                    Tỉnh táo 5 phút, tránh được rủi ro cả năm
                  </h1>
                  <p className={`text-[var(--text-secondary)] leading-relaxed ${bodySize}`}>
                    Không có đường tắt nào vừa dễ dàng vừa đảm bảo an toàn tuyệt đối. Hãy chia sẻ những dấu hiệu cảnh giác này để thêm nhiều người nhận biết sớm và bảo vệ chính mình.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[14px] font-semibold hover:brightness-105 transition-[filter]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Phát lại từ đầu</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.section>
          </AnimatePresence>
        </div>
      </main>

      {/* Thanh điều khiển trình chiếu ở đáy */}
      <footer className="relative z-10 px-4 sm:px-8 h-16 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)]/90 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => jumpTo(slideIdx - 1)}
            aria-label="Trang trước"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[12.5px] font-semibold hover:brightness-105 transition-[filter] whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Tự chạy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => jumpTo(slideIdx + 1)}
            aria-label="Trang tiếp theo"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 text-[12px]">
          <span className="hidden md:inline text-[var(--text-muted)]">
            Phím: ← / → chuyển trang · Space dừng · Esc thoát
          </span>
          <div className="flex items-center gap-1">
            {([0.75, 1, 1.5] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setSpeed(val)}
                className={`px-2 py-1 rounded-md font-mono-num text-[11px] font-semibold transition-colors ${
                  speed === val
                    ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {val}x
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
