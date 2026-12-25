import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  Lock,
  AlertTriangle,
  ArrowRight,
  SkipBack,
  SkipForward,
  CheckCircle2,
  Eye,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';

interface ChapterConfig {
  id: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  durationMs: number;
  tone: 'good' | 'bad' | 'mid' | 'gold';
}

const CHAPTERS: ChapterConfig[] = [
  {
    id: 0,
    shortTitle: '1. Thả mồi',
    title: 'Giai đoạn 1: Tạo niềm tin giả',
    subtitle:
      'Người mới thường được thấy vài lượt thuận lợi đầu tiên để nảy sinh tâm lý chủ quan và muốn thử lớn hơn.',
    durationMs: 6500,
    tone: 'good',
  },
  {
    id: 1,
    shortTitle: '2. Lệch cửa',
    title: 'Giai đoạn 2: Minh họa cơ chế bóp kết quả',
    subtitle:
      'Với trò chơi online đóng kín mã nguồn, hệ thống hoàn toàn có thể so tổng hai cửa và thay đổi giá trị xúc xắc trước khi mở.',
    durationMs: 8500,
    tone: 'bad',
  },
  {
    id: 2,
    shortTitle: '3. Gỡ vốn',
    title: 'Giai đoạn 3: Bẫy tâm lý "càng thua càng gấp"',
    subtitle:
      'Sau chuỗi mất mát liên tiếp, tâm lý muốn gỡ lại vốn ban đầu khiến mức rủi ro tăng theo cấp số nhân.',
    durationMs: 7000,
    tone: 'mid',
  },
  {
    id: 3,
    shortTitle: '4. Vòi phí',
    title: 'Giai đoạn 4: Rào cản rút tiền & yêu cầu nạp thêm',
    subtitle:
      'Kịch bản lừa đảo phổ biến là dựng ra lỗi xác minh, khóa tạm thời và yêu cầu nộp thêm tiền mới cho rút.',
    durationMs: 7500,
    tone: 'bad',
  },
  {
    id: 4,
    shortTitle: '5. Phòng tránh',
    title: 'Giai đoạn 5: Nhận biết sớm để tránh mất tiền',
    subtitle:
      'Không có chiến thuật nào thắng được hệ thống đóng kín. Hiểu rõ kịch bản là cách tốt nhất để bảo vệ bản thân.',
    durationMs: 7000,
    tone: 'good',
  },
];

// Ánh xạ mặt xúc xắc 3x3 (chỉ số 0..8)
const PIP_LAYOUT: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Góc xoay 3D đưa từng giá trị ra chính diện (front)
const FACE_ROTATION: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

function DiceFace({ value, className }: { value: number; className: string }) {
  const pips = PIP_LAYOUT[value] || [4];
  const isRed = value === 1 || value === 4;
  return (
    <div className={`dice-3d-face ${className}`}>
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={
            pips.includes(idx)
              ? `dice-pip ${isRed ? 'dice-pip--red' : ''}`
              : 'opacity-0'
          }
        />
      ))}
    </div>
  );
}

function Dice3DCube({
  value,
  spinTurns,
  flagged = false,
}: {
  value: number;
  spinTurns: number;
  flagged?: boolean;
}) {
  const target = FACE_ROTATION[value] || FACE_ROTATION[1];
  const rotX = target.x + spinTurns * 360;
  const rotY = target.y + spinTurns * 360;

  return (
    <div className="dice-stage-perspective">
      <div
        className={`dice-3d-cube ${flagged ? 'dice-3d-cube--flagged' : ''}`}
        style={{
          transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
        }}
        aria-label={`Xúc xắc minh họa mặt ${value}`}
      >
        <DiceFace value={1} className="dice-3d-face--front" />
        <DiceFace value={6} className="dice-3d-face--back" />
        <DiceFace value={2} className="dice-3d-face--right" />
        <DiceFace value={5} className="dice-3d-face--left" />
        <DiceFace value={3} className="dice-3d-face--top" />
        <DiceFace value={4} className="dice-3d-face--bottom" />
      </div>
    </div>
  );
}

function toneTextClass(tone: ChapterConfig['tone']) {
  if (tone === 'good') return 'text-[var(--tone-good)]';
  if (tone === 'bad') return 'text-[var(--tone-bad)]';
  if (tone === 'mid') return 'text-[var(--tone-mid)]';
  return 'text-[var(--accent-gold)]';
}

function toneBarBg(tone: ChapterConfig['tone']) {
  if (tone === 'good') return 'bg-[var(--tone-good)]';
  if (tone === 'bad') return 'bg-[var(--tone-bad)]';
  if (tone === 'mid') return 'bg-[var(--tone-mid)]';
  return 'bg-[var(--accent-gold)]';
}

export const ScamAwarenessDemo: React.FC = () => {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);
  const [beat, setBeat] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  // Hộp minh họa tương tác: chỉ viên xúc xắc đổi số mới xoay, và chỉ hiện dãy số sau khi dừng đúng vị trí
  const [sandboxDice, setSandboxDice] = useState<[number, number, number]>([4, 5, 6]);
  const [sandboxRevealed, setSandboxRevealed] = useState<[number, number, number]>([4, 5, 6]);
  const [sandboxSpins, setSandboxSpins] = useState<[number, number, number]>([0, 0, 0]);
  const [sandboxMoving, setSandboxMoving] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [sandboxChangedIdx, setSandboxChangedIdx] = useState<number | null>(null);
  const [sandboxMode, setSandboxMode] = useState<'random' | 'preset'>('preset');
  const sandboxTimersRef = useRef<[number | null, number | null, number | null]>([null, null, null]);

  // Theo dõi số vòng quay độc lập và trạng thái dừng cho sân khấu tự chạy
  const [stageSpins, setStageSpins] = useState<[number, number, number]>([0, 0, 0]);
  const [stageMoving, setStageMoving] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const prevStageValsRef = useRef<[number, number, number]>([3, 4, 5]);
  const stageTimersRef = useRef<[number | null, number | null, number | null]>([null, null, null]);

  useEffect(() => {
    return () => {
      sandboxTimersRef.current.forEach((t) => {
        if (t !== null) window.clearTimeout(t);
      });
      stageTimersRef.current.forEach((t) => {
        if (t !== null) window.clearTimeout(t);
      });
    };
  }, []);

  const chapter = CHAPTERS[chapterIdx];
  const effectiveDuration = chapter.durationMs / speed;

  // Bộ đếm tiến trình tự động chuyển cảnh mượt mà (không cần thao tác)
  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = 80;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / effectiveDuration) * 100;
        if (next >= 100) {
          setChapterIdx((c) => (c + 1) % CHAPTERS.length);
          setBeat(0);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, effectiveDuration]);

  // Nhịp chuyển động con bên trong từng cảnh
  useEffect(() => {
    const newBeat =
      progress < 25 ? 0 : progress < 55 ? 1 : progress < 80 ? 2 : 3;
    if (newBeat !== beat) setBeat(newBeat);
  }, [progress, beat]);

  // Đóng chế độ phóng to bằng Esc
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const jumpToChapter = (idx: number) => {
    setChapterIdx((idx + CHAPTERS.length) % CHAPTERS.length);
    setProgress(0);
    setBeat(0);
  };

  const handleRestart = () => {
    setChapterIdx(0);
    setProgress(0);
    setBeat(0);
    setIsPlaying(true);
  };

  // Trạng thái xúc xắc minh họa theo từng cảnh & nhịp (chỉ viên thay đổi số mới quay)
  const diceState = useMemo((): {
    vals: [number, number, number];
    flaggedIndex: number;
    label: string;
  } => {
    if (chapterIdx === 0) {
      if (beat === 0) return { vals: [3, 4, 5], flaggedIndex: -1, label: 'Đang lắc minh họa...' };
      if (beat === 1) return { vals: [4, 4, 5], flaggedIndex: -1, label: 'Tổng 13 — Thắng nhỏ (+100đ giả định)' };
      if (beat === 2) return { vals: [4, 4, 6], flaggedIndex: -1, label: 'Tổng 14 — Thắng tiếp (+200đ giả định)' };
      return { vals: [4, 5, 6], flaggedIndex: -1, label: 'Tổng 15 — Tạo cảm giác "dễ ăn"' };
    }
    if (chapterIdx === 1) {
      // Chỉ duy nhất viên xúc xắc thứ 3 bị đổi từ 6 → 1 để minh họa can thiệp
      if (beat === 0) return { vals: [4, 5, 6], flaggedIndex: -1, label: 'Kết quả dự kiến ban đầu: 15 điểm (Cửa A)' };
      if (beat === 1) return { vals: [4, 5, 6], flaggedIndex: 2, label: 'Hệ thống so tổng: Cửa A đông hơn gấp 9 lần' };
      if (beat === 2) return { vals: [4, 5, 1], flaggedIndex: 2, label: 'Đổi riêng xúc xắc 3 (từ 6 → 1) trước khi mở' };
      return { vals: [4, 5, 1], flaggedIndex: 2, label: 'Tổng 10 (Cửa B) — Phía đông người chịu thua' };
    }
    if (chapterIdx === 2) {
      return {
        vals: beat % 2 === 0 ? [1, 2, 3] : [1, 2, 5],
        flaggedIndex: -1,
        label: 'Càng thua càng muốn tăng mức để gỡ vốn',
      };
    }
    if (chapterIdx === 3) {
      return {
        vals: [1, 1, 2],
        flaggedIndex: -1,
        label: 'Yêu cầu đóng thêm phí trước khi cho rút',
      };
    }
    return {
      vals: [6, 6, 6],
      flaggedIndex: -1,
      label: 'Tỉnh táo nhận diện — bảo vệ tài chính của bạn',
    };
  }, [chapterIdx, beat]);

  // Khi giá trị viên xúc xắc nào thay đổi ở sân khấu tự chạy -> chỉ xoay đúng viên đó
  useEffect(() => {
    const prev = prevStageValsRef.current;
    const changed: number[] = [];
    ([0, 1, 2] as const).forEach((idx) => {
      if (prev[idx] !== diceState.vals[idx]) {
        changed.push(idx);
      }
    });
    prevStageValsRef.current = diceState.vals;
    if (changed.length === 0) return;

    setStageSpins((curr) => {
      const next: [number, number, number] = [curr[0], curr[1], curr[2]];
      changed.forEach((i) => {
        next[i] += 1;
      });
      return next;
    });
    setStageMoving((curr) => {
      const next: [boolean, boolean, boolean] = [curr[0], curr[1], curr[2]];
      changed.forEach((i) => {
        next[i] = true;
      });
      return next;
    });

    changed.forEach((i) => {
      if (stageTimersRef.current[i] !== null) {
        window.clearTimeout(stageTimersRef.current[i]!);
      }
      stageTimersRef.current[i] = window.setTimeout(() => {
        setStageMoving((curr) => {
          const next: [boolean, boolean, boolean] = [curr[0], curr[1], curr[2]];
          next[i] = false;
          return next;
        });
        stageTimersRef.current[i] = null;
      }, 880);
    });
  }, [diceState.vals]);

  const anyStageMoving = stageMoving[0] || stageMoving[1] || stageMoving[2];
  const diceSum = diceState.vals.reduce((a, b) => a + b, 0);

  const anySandboxMoving = sandboxMoving[0] || sandboxMoving[1] || sandboxMoving[2];
  const sandboxSum = sandboxRevealed[0] + sandboxRevealed[1] + sandboxRevealed[2];
  const sandboxGroup = sandboxSum <= 10 ? 'Nhóm thấp (3–10)' : 'Nhóm cao (11–18)';

  const triggerDiceSpin = (targets: [number, number, number], mode: 'random' | 'preset') => {
    const changed: (0 | 1 | 2)[] = [];
    ([0, 1, 2] as const).forEach((idx) => {
      if (targets[idx] !== sandboxDice[idx]) {
        changed.push(idx);
      }
    });
    setSandboxMode(mode);
    if (changed.length === 0) return;

    setSandboxDice(targets);
    setSandboxChangedIdx(changed.length === 1 ? changed[0] : null);

    setSandboxSpins((prev) => {
      const next: [number, number, number] = [prev[0], prev[1], prev[2]];
      changed.forEach((idx) => {
        next[idx] += 1;
      });
      return next;
    });

    setSandboxMoving((prev) => {
      const next: [boolean, boolean, boolean] = [prev[0], prev[1], prev[2]];
      changed.forEach((idx) => {
        next[idx] = true;
      });
      return next;
    });

    changed.forEach((idx) => {
      if (sandboxTimersRef.current[idx] !== null) {
        window.clearTimeout(sandboxTimersRef.current[idx]!);
      }
      sandboxTimersRef.current[idx] = window.setTimeout(() => {
        setSandboxRevealed((prev) => {
          const next: [number, number, number] = [prev[0], prev[1], prev[2]];
          next[idx] = targets[idx];
          return next;
        });
        setSandboxMoving((prev) => {
          const next: [boolean, boolean, boolean] = [prev[0], prev[1], prev[2]];
          next[idx] = false;
          return next;
        });
        sandboxTimersRef.current[idx] = null;
      }, 880);
    });
  };

  const updateSandboxDie = (index: 0 | 1 | 2, value: number) => {
    if (value === sandboxDice[index]) return;
    const next: [number, number, number] = [sandboxDice[0], sandboxDice[1], sandboxDice[2]];
    next[index] = value;
    triggerDiceSpin(next, 'preset');
  };

  const applySandboxPreset = (mode: 'low' | 'high' | 'random') => {
    if (mode === 'random') {
      const next: [number, number, number] = [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ];
      triggerDiceSpin(next, 'random');
    } else if (mode === 'low') {
      triggerDiceSpin([1, 2, 3], 'preset');
    } else {
      triggerDiceSpin([5, 5, 6], 'preset');
    }
  };

  const stageContent = (
    <div
      className={`${
        fullscreen
          ? 'fixed inset-0 z-[65] overflow-y-auto bg-[var(--surface-canvas)] p-4 sm:p-8 flex flex-col justify-between'
          : 'space-y-5'
      }`}
    >
      {/* Dải cảnh báo cố định: giữ ngữ cảnh minh họa minh bạch */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] px-4 sm:px-5 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Eye className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Minh họa cảnh báo gian lận</strong>
            <span className="mx-1.5 text-[var(--text-muted)]">·</span>
            <span>Không phải trò chơi thật, chỉ dùng số liệu giả định để nhận diện rủi ro.</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFullscreen((f) => !f)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          {fullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Thu nhỏ</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Phóng to trình chiếu</span>
            </>
          )}
        </button>
      </div>

      {/* Sân khấu hoạt ảnh chính */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]">
        {/* Nền lưới chiều sâu tinh tế */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 68% 52% at 50% 18%, rgba(217, 179, 108, 0.16), transparent 72%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 40px 40px, 40px 40px',
          }}
        />

        {/* Thanh tiến độ chương ở mép trên */}
        <div className="relative z-10 grid grid-cols-5 gap-1 p-3 sm:px-6 sm:pt-5">
          {CHAPTERS.map((ch, idx) => {
            const fillPct =
              idx < chapterIdx ? 100 : idx === chapterIdx ? progress : 0;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(idx)}
                className="group text-left space-y-1.5 focus-visible:outline-none"
              >
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${toneBarBg(ch.tone)}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
                <span
                  className={`block text-[11px] font-medium truncate transition-colors ${
                    idx === chapterIdx
                      ? toneTextClass(ch.tone)
                      : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {ch.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Nội dung cảnh động */}
        <div className="relative z-10 px-5 sm:px-8 pb-6 sm:pb-8 pt-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={chapter.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Tiêu đề cảnh */}
              <div className="text-center max-w-2xl mx-auto space-y-1.5">
                <p
                  className={`text-[12px] font-semibold tracking-wide uppercase ${toneTextClass(chapter.tone)}`}
                >
                  Kịch bản cảnh báo · {chapter.id + 1}/{CHAPTERS.length}
                </p>
                <h2 className="font-display text-[22px] sm:text-[28px] font-bold text-[var(--text-primary)] text-balance">
                  {chapter.title}
                </h2>
                <p className="text-[13px] sm:text-[14px] text-[var(--text-secondary)] leading-relaxed">
                  {chapter.subtitle}
                </p>
              </div>

              {/* Cảnh 1 & 2: Sân khấu bàn xúc xắc 3D minh họa */}
              {(chapterIdx === 0 || chapterIdx === 1) && (
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-5 items-center max-w-4xl mx-auto">
                  {/* Cột trái: Bảng so sánh Cửa A */}
                  <div className="rounded-xl bg-[var(--surface-canvas)]/80 border border-[var(--border-hairline)] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        {chapterIdx === 0 ? 'Ván 1 → 3 (giả định)' : 'Tổng Cửa A (giả định)'}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          chapterIdx === 0 ? 'text-[var(--tone-good)]' : 'text-[var(--tone-bad)]'
                        }`}
                      >
                        {chapterIdx === 0
                          ? beat === 0
                            ? '0'
                            : beat === 1
                              ? '+100'
                              : beat === 2
                                ? '+300'
                                : '+550'
                          : '180 người'}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          chapterIdx === 0 ? 'bg-[var(--tone-good)]' : 'bg-[var(--tone-bad)]'
                        }`}
                        animate={{
                          width:
                            chapterIdx === 0
                              ? `${20 + beat * 24}%`
                              : chapterIdx === 1
                                ? '88%'
                                : '20%',
                        }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <p className="text-[11.5px] text-[var(--text-muted)]">
                      {chapterIdx === 0
                        ? 'Tâm lý ban đầu: "Thấy có vẻ dễ, thử thêm chút nữa."'
                        : 'Cửa quá đông → nếu trả thưởng thật sẽ phải chi lớn.'}
                    </p>
                  </div>

                  {/* Ở giữa: Khay xúc xắc 3D tròn */}
                  <div className="flex flex-col items-center gap-3">
                    <div
                      className={`relative w-[290px] sm:w-[320px] h-[168px] rounded-[84px] bg-gradient-to-b from-[#172133] via-[#0e1624] to-[#0a0f18] flex items-center justify-center gap-4 overflow-hidden transition-shadow duration-500 ${
                        chapterIdx === 1 && beat >= 1
                          ? 'stage-bowl-ring--alert'
                          : 'stage-bowl-ring'
                      }`}
                    >
                      {/* Tia quét kiểm tra minh họa ở Cảnh 2 */}
                      {chapterIdx === 1 && beat >= 1 && (
                        <div
                          aria-hidden="true"
                          className="stage-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[rgba(239,68,68,0.26)] to-transparent"
                        />
                      )}

                      <Dice3DCube
                        value={diceState.vals[0]}
                        spinTurns={stageSpins[0]}
                      />
                      <Dice3DCube
                        value={diceState.vals[1]}
                        spinTurns={stageSpins[1]}
                      />
                      <Dice3DCube
                        value={diceState.vals[2]}
                        spinTurns={stageSpins[2]}
                        flagged={chapterIdx === 1 && beat >= 1}
                      />
                    </div>

                    <div className="text-center space-y-0.5 min-h-[42px]">
                      <p className="font-mono-num text-[14px] font-bold text-[var(--accent-gold)]">
                        {anyStageMoving
                          ? `${stageMoving[0] ? '?' : diceState.vals[0]} + ${stageMoving[1] ? '?' : diceState.vals[1]} + ${stageMoving[2] ? '?' : diceState.vals[2]} = …`
                          : `${diceState.vals.join(' + ')} = ${diceSum} điểm`}
                      </p>
                      <p
                        className={`text-[12px] font-medium ${
                          chapterIdx === 1 && beat >= 1
                            ? 'text-[var(--tone-bad)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {anyStageMoving ? 'Đang xoay xúc xắc tới vị trí...' : diceState.label}
                      </p>
                    </div>
                  </div>

                  {/* Cột phải: Bảng so sánh Cửa B / Cảnh báo */}
                  <div className="rounded-xl bg-[var(--surface-canvas)]/80 border border-[var(--border-hairline)] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        {chapterIdx === 0 ? 'Cảm xúc người mới' : 'Tổng Cửa B (giả định)'}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          chapterIdx === 0 ? 'text-[var(--accent-gold)]' : 'text-[var(--tone-good)]'
                        }`}
                      >
                        {chapterIdx === 0 ? 'Hưng phấn' : '20 người'}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          chapterIdx === 0 ? 'bg-[var(--accent-gold)]' : 'bg-[var(--tone-good)]'
                        }`}
                        animate={{
                          width: chapterIdx === 0 ? `${30 + beat * 20}%` : '14%',
                        }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <p className="text-[11.5px] text-[var(--text-muted)]">
                      {chapterIdx === 0
                        ? 'Đây chỉ là phần minh họa bước đầu trước khi chuyển sang rủi ro lớn.'
                        : 'Cửa ít người → với phần mềm đóng kín, kết quả có thể bị ép nghiêng về đây.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Cảnh 3: Biểu đồ vòng lặp tâm lý "Gỡ vốn" */}
              {chapterIdx === 2 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl mx-auto items-center">
                  <div className="rounded-xl bg-[var(--surface-canvas)]/80 border border-[var(--border-hairline)] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                        Biểu đồ vốn minh họa
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] font-mono-num font-bold text-[var(--tone-bad)]">
                        <TrendingDown className="w-3.5 h-3.5" />
                        <span>
                          {beat === 0
                            ? '+550 → +100'
                            : beat === 1
                              ? '-400'
                              : beat === 2
                                ? '-1.500'
                                : '-3.800'}
                        </span>
                      </span>
                    </div>

                    <svg viewBox="0 0 360 150" className="w-full h-36 overflow-visible">
                      <line x1="0" y1="45" x2="360" y2="45" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                      <line x1="0" y1="95" x2="360" y2="95" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                      <motion.path
                        d="M 10 38 L 70 28 L 130 58 L 195 82 L 265 112 L 350 138"
                        fill="none"
                        stroke="var(--tone-bad)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: Math.min(1, 0.35 + beat * 0.25) }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                    <p className="text-[11.5px] text-[var(--text-muted)]">
                      Số liệu giả định mô phỏng tốc độ sụt giảm khi cố gấp đôi sau mỗi lần thua.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        step: 'Thua ván đầu',
                        desc: 'Cảm giác tiếc nuối khiến muốn vào lại ngay lập tức.',
                      },
                      {
                        step: 'Gấp thếp để gỡ',
                        desc: 'Mỗi lần tăng gấp đôi làm áp lực tâm lý nặng hơn nhiều lần.',
                      },
                      {
                        step: 'Ảo tưởng sắp về bờ',
                        desc: 'Nghĩ "thua mãi rồi sẽ đến lượt thắng", nhưng kết quả không có quy luật công bằng.',
                      },
                    ].map((item, i) => (
                      <motion.div
                        key={item.step}
                        animate={{
                          opacity: i <= beat ? 1 : 0.4,
                          x: i <= beat ? 0 : 8,
                        }}
                        transition={{ duration: 0.35 }}
                        className="rounded-xl bg-[var(--surface-canvas)]/80 border border-[var(--border-hairline)] p-3.5 flex items-start gap-3"
                      >
                        <span className="font-mono-num text-[12px] font-bold text-[var(--tone-mid)] mt-0.5 shrink-0">
                          0{i + 1}
                        </span>
                        <div>
                          <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                            {item.step}
                          </p>
                          <p className="text-[12px] text-[var(--text-muted)]">{item.desc}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cảnh 4: Minh họa các dấu hiệu "vòi phí rút tiền" */}
              {chapterIdx === 3 && (
                <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-stretch">
                  {[
                    {
                      icon: AlertTriangle,
                      title: '1. Báo lỗi rút tiền',
                      body: 'Khi yêu cầu rút, màn hình báo "sai thông tin" hoặc "bảo trì hệ thống" kéo dài.',
                    },
                    {
                      icon: Lock,
                      title: '2. Dọa khóa tài khoản',
                      body: 'Gây áp lực tâm lý, nói cần "xử lý trong vòng vài giờ" nếu không sẽ mất toàn bộ số dư.',
                    },
                    {
                      icon: ShieldAlert,
                      title: '3. Đòi nộp thêm phí',
                      body: 'Yêu cầu đóng "phí xác minh", "phí mở khóa" hoặc nạp thêm — dấu hiệu lừa đảo rõ ràng nhất.',
                    },
                  ].map((card, i) => {
                    const Icon = card.icon;
                    const active = i <= beat;
                    return (
                      <motion.div
                        key={card.title}
                        animate={{
                          opacity: active ? 1 : 0.35,
                          y: active ? 0 : 10,
                          borderColor: active
                            ? 'rgba(239, 68, 68, 0.5)'
                            : 'rgba(255, 255, 255, 0.08)',
                        }}
                        transition={{ duration: 0.4 }}
                        className="rounded-xl bg-[var(--surface-canvas)]/85 border p-4 space-y-2.5 relative"
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="w-5 h-5 text-[var(--tone-bad)]" />
                          {i < 2 && (
                            <ArrowRight className="w-4 h-4 text-[var(--text-muted)] hidden sm:block" />
                          )}
                        </div>
                        <h3 className="text-[13.5px] font-bold text-[var(--text-primary)]">
                          {card.title}
                        </h3>
                        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                          {card.body}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Cảnh 5: 4 nguyên tắc phòng tránh */}
              {chapterIdx === 4 && (
                <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    'Tránh xa mọi trò chơi trực tuyến không minh bạch hoặc hứa hẹn "kéo về bờ".',
                    'Không bao giờ nộp thêm "phí mở khóa" hay "phí xác minh" để rút tiền.',
                    'Ngừng tương tác ngay khi thấy dấu hiệu ép tâm lý, hối thúc thời gian.',
                    'Chia sẻ cảnh báo cho người thân để tránh rơi vào vòng xoáy gỡ vốn.',
                  ].map((tip, i) => (
                    <motion.div
                      key={tip}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.12, duration: 0.35 }}
                      className="rounded-xl bg-[var(--tone-good-soft)] border border-[var(--border-hairline)] p-4 flex items-start gap-3"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[var(--tone-good)] mt-0.5 shrink-0" />
                      <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">
                        {tip}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Thanh điều khiển phát tự động */}
        <div className="relative z-10 px-5 sm:px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => jumpToChapter(chapterIdx - 1)}
              aria-label="Cảnh trước"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] text-[12px] font-semibold hover:brightness-105 transition-[filter] whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Tự chạy tiếp</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => jumpToChapter(chapterIdx + 1)}
              aria-label="Cảnh kế tiếp"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="Phát lại từ đầu"
              title="Phát lại từ đầu"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-[12px]">
            <span className="text-[var(--text-muted)]">Tốc độ:</span>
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
      </div>

      {/* Ghi chú trách nhiệm ngắn gọn */}
      <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)] px-1">
        <ShieldCheck className="w-4 h-4 text-[var(--tone-good)] shrink-0" />
        <span>
          Trình chiếu tự lặp vòng qua 5 cảnh không cần thao tác chuột. Mọi hình ảnh và con số đều mang tính minh họa cảnh báo.
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {stageContent}

      {/* Hộp minh họa tương tác: thấy rõ vì sao hệ thống đóng kín có thể đặt trước kết quả 1–6 */}
      <section
        aria-label="Minh họa đặt trước mặt xúc xắc"
        className="rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <SlidersHorizontal className="w-4 h-4 text-[var(--tone-bad)] mt-1 shrink-0" />
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Minh họa trực quan: Kết quả 1–6 có thể bị đặt trước thế nào
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Chọn thử bất kỳ mặt nào từ 1 đến 6 để thấy với hệ thống đóng kín, xúc xắc trên màn hình hoàn toàn có thể quay đúng về số đã chọn sẵn — chỉ để minh họa rủi ro.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => applySandboxPreset('low')}
              className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
            >
              Ví dụ ép thấp (6)
            </button>
            <button
              type="button"
              onClick={() => applySandboxPreset('high')}
              className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
            >
              Ví dụ ép cao (16)
            </button>
            <button
              type="button"
              onClick={() => applySandboxPreset('random')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Ngẫu nhiên</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.15fr_auto] gap-6 items-center">
          {/* Bảng chọn mặt 1–6 cho từng viên xúc xắc */}
          <div className="space-y-3.5">
            {([0, 1, 2] as const).map((dieIdx) => (
              <div
                key={dieIdx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-[var(--surface-canvas)]/70 border border-[var(--border-hairline)] px-4 py-3"
              >
                <span className="text-[12.5px] font-semibold text-[var(--text-primary)] shrink-0">
                  Xúc xắc {dieIdx + 1}
                  <span
                    className={`ml-2 font-mono-num ${
                      sandboxMoving[dieIdx]
                        ? 'text-[var(--tone-mid)]'
                        : 'text-[var(--accent-gold)]'
                    }`}
                  >
                    {sandboxMoving[dieIdx] ? '(đang xoay...)' : `(${sandboxRevealed[dieIdx]})`}
                  </span>
                </span>

                <div className="grid grid-cols-6 gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((num) => {
                    const selected = sandboxDice[dieIdx] === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => updateSandboxDie(dieIdx, num)}
                        className={`w-9 h-9 rounded-lg font-mono-num text-[13px] font-bold border transition-colors ${
                          selected
                            ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[var(--accent-gold-fg)]'
                            : 'bg-[var(--surface-panel)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-gold)]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Khay xúc xắc 3D: chỉ viên vừa đổi số mới chuyển động, dừng đúng mặt mới hiện dãy số */}
          <div className="flex flex-col items-center gap-3">
            <div
              className={`relative w-[290px] sm:w-[320px] h-[156px] rounded-[78px] bg-gradient-to-b from-[#172133] via-[#0e1624] to-[#0a0f18] flex items-center justify-center gap-4 overflow-hidden transition-shadow duration-500 ${
                sandboxMode === 'preset' ? 'stage-bowl-ring--alert' : 'stage-bowl-ring'
              }`}
            >
              <Dice3DCube
                value={sandboxDice[0]}
                spinTurns={sandboxSpins[0]}
                flagged={sandboxMode === 'preset' && (sandboxChangedIdx === null || sandboxChangedIdx === 0)}
              />
              <Dice3DCube
                value={sandboxDice[1]}
                spinTurns={sandboxSpins[1]}
                flagged={sandboxMode === 'preset' && (sandboxChangedIdx === null || sandboxChangedIdx === 1)}
              />
              <Dice3DCube
                value={sandboxDice[2]}
                spinTurns={sandboxSpins[2]}
                flagged={sandboxMode === 'preset' && (sandboxChangedIdx === null || sandboxChangedIdx === 2)}
              />
            </div>

            <div className="text-center space-y-0.5 max-w-xs min-h-[46px]">
              {anySandboxMoving ? (
                <>
                  <p className="font-mono-num text-[15px] font-bold text-[var(--text-muted)]">
                    Đang di chuyển xúc xắc tới đúng mặt…
                  </p>
                  <p className="text-[12px] font-medium text-[var(--tone-mid)]">
                    Dãy số sẽ hiển thị ngay sau khi dừng hẳn.
                  </p>
                </>
              ) : (
                <motion.div
                  key={sandboxRevealed.join('-')}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-0.5"
                >
                  <p className="font-mono-num text-[15px] font-bold text-[var(--accent-gold)]">
                    {sandboxRevealed.join(' + ')} = {sandboxSum} điểm · {sandboxGroup}
                  </p>
                  <p
                    className={`text-[12px] font-medium ${
                      sandboxMode === 'preset' ? 'text-[var(--tone-bad)]' : 'text-[var(--tone-good)]'
                    }`}
                  >
                    {sandboxMode === 'preset'
                      ? 'Đã dừng đúng mặt đặt trước — không có tính ngẫu nhiên công bằng.'
                      : 'Lượt ngẫu nhiên minh họa (không đặt trước số mặt).'}
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
