import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Search,
  Database,
  History,
  SlidersHorizontal,
  ArrowLeftRight,
  PanelLeftClose,
  PanelLeftOpen,
  Clapperboard,
  UserCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type NavSection =
  | 'overview'
  | 'check'
  | 'account-check'
  | 'database'
  | 'transfer'
  | 'simulation'
  | 'history'
  | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  collapsed: boolean;
  hideLogo: boolean;
  onToggleCollapse: () => void;
  onToggleHideLogo: () => void;
  onSelect: (section: NavSection) => void;
  totalCount: number;
  historyCount: number;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  shortLabel: string;
  ariaLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'system';
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutGrid, group: 'main' },
  { id: 'check', label: 'Kiểm tra cổng', shortLabel: 'Cổng', icon: Search, group: 'main' },
  { id: 'account-check', label: 'Check tài khoản', shortLabel: 'Tài khoản', icon: UserCheck, group: 'main' },
  { id: 'database', label: 'Cơ sở dữ liệu', shortLabel: 'Dữ liệu', icon: Database, group: 'main' },
  { id: 'transfer', label: 'Chuyển điểm', shortLabel: 'Chuyển', icon: ArrowLeftRight, group: 'main' },
  { id: 'simulation', label: 'Mô phỏng cảnh báo', shortLabel: 'Cảnh báo', icon: Clapperboard, group: 'main' },
  { id: 'history', label: 'Lịch sử tra cứu', shortLabel: 'Lịch sử', icon: History, group: 'main' },
  { id: 'settings', label: 'CH', shortLabel: 'CH', ariaLabel: 'CH — Cấu hình hệ thống', icon: SlidersHorizontal, group: 'system' },
];

const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 430,
  damping: 34,
  mass: 0.75,
};

/**
 * Vòng tia lửa SVG trong suốt ở giữa, chỉ vẽ đúng đường viền bo tròn và chạy đều tốc độ.
 */
function NavSparkBorder({
  id,
  mobile = false,
}: {
  id: string;
  mobile?: boolean;
}) {
  const gradId = `nav-spark-grad-${id}${mobile ? '-m' : '-d'}`;
  const traceClass = mobile ? 'nav-spark-trace nav-spark-trace--mobile' : 'nav-spark-trace';

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-xl z-[5]"
    >
      <svg
        className="w-full h-full overflow-visible block"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="50%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#facc15" />
          </linearGradient>
        </defs>

        {/* Quầng lửa mềm bám dọc viền */}
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx="12"
          ry="12"
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={mobile ? 3.2 : 4}
          strokeLinecap="round"
          strokeDasharray="16 34"
          className={`${traceClass} nav-spark-glow-svg`}
        />

        {/* Dải lửa sắc nét chạy đều quanh viền */}
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx="12"
          ry="12"
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={mobile ? 1.6 : 2}
          strokeLinecap="round"
          strokeDasharray="16 34"
          className={traceClass}
        />

        {/* Đầu tia lửa vàng rực */}
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx="12"
          ry="12"
          pathLength={100}
          stroke="#fde047"
          strokeWidth={mobile ? 1.8 : 2.2}
          strokeLinecap="round"
          strokeDasharray="3.5 46.5"
          className={traceClass}
        />
      </svg>
    </motion.span>
  );
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  collapsed,
  hideLogo,
  onToggleCollapse,
  onToggleHideLogo,
  onSelect,
  totalCount,
  historyCount,
}) => {
  const [hoveredSection, setHoveredSection] = useState<NavSection | null>(null);
  const sparkTargetSection = hoveredSection ?? activeSection;

  const mainItems = NAV_ITEMS.filter((item) => item.group === 'main');
  const systemItems = NAV_ITEMS.filter((item) => item.group === 'system');

  const renderDesktopButton = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const hasSpark = sparkTargetSection === item.id;
    const isHovered = hoveredSection === item.id && !isActive;
    const countText =
      item.id === 'database'
        ? String(totalCount)
        : item.id === 'history' && historyCount > 0
          ? String(historyCount)
          : null;

    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => onSelect(item.id)}
        onMouseEnter={() => setHoveredSection(item.id)}
        onFocus={() => setHoveredSection(item.id)}
        onBlur={() => setHoveredSection((curr) => (curr === item.id ? null : curr))}
        title={collapsed ? item.label : undefined}
        aria-label={item.ariaLabel || item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`relative w-full flex items-center ${
          collapsed ? 'justify-center px-0' : 'justify-between px-3'
        } gap-3 py-2.5 rounded-xl text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] whitespace-nowrap cursor-pointer ${
          isActive
            ? 'font-semibold text-[var(--accent-gold)]'
            : isHovered
              ? 'font-semibold text-[var(--text-primary)]'
              : 'font-medium text-[var(--text-secondary)]'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="desktop-nav-active-bg"
            transition={TAB_SPRING}
            aria-hidden="true"
            className="ui-nav-active absolute inset-0 rounded-xl pointer-events-none"
          />
        )}

        {/* Tia lửa SVG chạy đều quanh đúng viền bo tròn của mục đang rê chuột hoặc đang chọn */}
        {hasSpark && !isActive && (
          <motion.span
            layoutId="desktop-nav-spark-surface"
            transition={TAB_SPRING}
            aria-hidden="true"
            className="nav-spark-surface absolute inset-0 rounded-xl pointer-events-none"
          />
        )}
        {hasSpark && <NavSparkBorder id={item.id} />}

        {isActive && !collapsed && (
          <motion.span
            layoutId="desktop-nav-active-rail"
            transition={TAB_SPRING}
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-[#f97316] via-[var(--accent-gold)] to-[#f97316] pointer-events-none z-10"
          />
        )}
        <span className="relative z-10 flex items-center gap-3 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${
              isActive
                ? 'bg-[var(--accent-gold)]/16 text-[var(--accent-gold)]'
                : isHovered
                  ? 'bg-[#f97316]/12 text-[#ea580c] dark:text-[#fbbf24]'
                  : 'bg-[var(--surface-subtle)]/55 text-[var(--text-muted)]'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${isActive || isHovered ? 'stroke-[2.25]' : ''}`}
            />
          </span>
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>
        {!collapsed && countText !== null && (
          <span
            className={`relative z-10 font-mono-num text-[11px] px-1.5 py-0.5 rounded-md shrink-0 border transition-colors duration-150 ${
              isActive
                ? 'bg-[var(--accent-gold-bg)] border-[var(--accent-gold)]/35 text-[var(--accent-gold)] font-semibold'
                : isHovered
                  ? 'bg-[#f97316]/10 border-[#f97316]/35 text-[#ea580c] dark:text-[#fbbf24] font-semibold'
                  : 'bg-[var(--surface-recessed)] border-[var(--border-hairline)] text-[var(--text-muted)]'
            }`}
          >
            {countText}
          </span>
        )}
      </motion.button>
    );
  };

  return (
    <>
      {/* Thanh điều hướng cố định với chỉ báo tab trượt mượt */}
      <aside
        className={`ui-sidebar hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-[var(--border-hairline)] z-20 py-5 transition-[width,padding] duration-200 ease-out overflow-hidden ${
          collapsed ? 'lg:w-[74px] px-2.5' : 'lg:w-[264px] px-4'
        }`}
      >
        <div
          className={`flex items-center pb-4 border-b border-[var(--border-hairline)] ${
            collapsed ? 'flex-col gap-2.5' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect('overview')}
            title="Tra Cứu Cổng"
            className={`flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] rounded-xl py-1 cursor-pointer ${
              collapsed ? 'justify-center px-1' : 'px-0.5 min-w-0'
            }`}
          >
            {!hideLogo && (
              <span className="ac-logo-plaque inline-flex items-center justify-center rounded-lg px-2 py-1 shrink-0">
                <BrandLogo className="h-4 w-auto shrink-0" />
              </span>
            )}
            {!collapsed && (
              <span className="font-display text-[15px] font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                Tra Cứu <span className="text-[var(--accent-gold)]">Cổng</span>
              </span>
            )}
          </button>

          <div className={`flex items-center shrink-0 ${collapsed ? 'flex-col gap-1.5' : 'gap-1'}`}>
            <button
              type="button"
              onClick={onToggleHideLogo}
              title={hideLogo ? 'Hiện logo' : 'Ẩn logo'}
              aria-label={hideLogo ? 'Hiện logo' : 'Ẩn logo'}
              aria-pressed={hideLogo}
              className={`ui-pill-btn inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] cursor-pointer ${
                hideLogo
                  ? 'text-[var(--accent-gold)] border-[var(--accent-gold)]/55'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {hideLogo ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              className="ui-pill-btn inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-3.5 h-3.5" />
              ) : (
                <PanelLeftClose className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <nav
          aria-label="Điều hướng chính"
          onMouseLeave={() => setHoveredSection(null)}
          className="mt-6 flex-1 space-y-6"
        >
          <div>
            {!collapsed && (
              <p className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] whitespace-nowrap">
                Điều hướng chính
              </p>
            )}
            <div className="space-y-1">{mainItems.map(renderDesktopButton)}</div>
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)]">
            {!collapsed && (
              <p className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] whitespace-nowrap">
                Hệ thống
              </p>
            )}
            <div className="space-y-1">{systemItems.map(renderDesktopButton)}</div>
          </div>
        </nav>
      </aside>

      {/* Thanh tab dưới cùng trên di động với hiệu ứng trượt mượt kiểu ứng dụng điện thoại */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface-sidebar)]/94 backdrop-blur-xl border-t border-[var(--border-hairline)] px-1.5 py-1.5 overflow-x-auto"
      >
        <div className="flex items-stretch gap-1 min-w-max">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onSelect(item.id)}
                aria-label={item.ariaLabel || item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-w-[60px] flex-1 min-h-[46px] px-2 rounded-xl text-[10px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent-gold)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <>
                    <motion.span
                      layoutId="mobile-nav-active-pill"
                      transition={TAB_SPRING}
                      aria-hidden="true"
                      className="ui-nav-active absolute inset-0 rounded-xl pointer-events-none"
                    />
                    <NavSparkBorder id={item.id} mobile />
                  </>
                )}
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-active-bar"
                    transition={TAB_SPRING}
                    aria-hidden="true"
                    className="absolute top-0 left-3 right-3 h-[2px] rounded-b-full bg-gradient-to-r from-[#f97316] via-[var(--accent-gold)] to-[#f97316] pointer-events-none z-10"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10 whitespace-nowrap truncate max-w-full">
                  {item.shortLabel}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
