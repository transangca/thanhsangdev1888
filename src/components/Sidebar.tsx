import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Home3D,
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
  Icon3DBadge,
} from './Icons3D';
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
  { id: 'overview', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: Home3D, group: 'main' },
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
  stiffness: 420,
  damping: 34,
  mass: 0.78,
};

/**
 * Tia sáng mảnh đỏ-trắng chạy quanh đúng đường viền bo tròn của mục menu.
 */
function NavSparkBorder({
  id,
  mobile = false,
}: {
  id: string;
  mobile?: boolean;
}) {
  const gradId = `nav-spark-crimson-${id}${mobile ? '-m' : '-d'}`;
  const traceClass = mobile ? 'nav-spark-trace nav-spark-trace--mobile' : 'nav-spark-trace';
  const radius = mobile ? '14' : '16';

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5]"
    >
      <svg
        className="w-full h-full overflow-visible block"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff2d46" />
            <stop offset="50%" stopColor="#ff758f" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx={radius}
          ry={radius}
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={mobile ? 2.6 : 3.2}
          strokeLinecap="round"
          strokeDasharray="14 36"
          className={`${traceClass} nav-spark-glow-svg`}
        />

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx={radius}
          ry={radius}
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={mobile ? 1.25 : 1.5}
          strokeLinecap="round"
          strokeDasharray="14 36"
          className={traceClass}
        />

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx={radius}
          ry={radius}
          pathLength={100}
          stroke="#fff1f2"
          strokeWidth={mobile ? 1.4 : 1.7}
          strokeLinecap="round"
          strokeDasharray="2.5 47.5"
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
      <div key={item.id} className={`relative ${collapsed ? 'px-2.5' : 'px-3.5'}`}>
        {/* Thanh đỏ nhỏ nhô nhẹ sát mép trái sidebar theo đúng mẫu */}
        {isActive && (
          <motion.span
            layoutId="desktop-nav-active-edge"
            transition={TAB_SPRING}
            aria-hidden="true"
            className="nav-aurora-left-tab absolute left-0 top-1/2 -translate-y-1/2 w-[5px] h-7 rounded-r-full pointer-events-none z-20"
          />
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.975 }}
          onClick={() => onSelect(item.id)}
          onMouseEnter={() => setHoveredSection(item.id)}
          onFocus={() => setHoveredSection(item.id)}
          onBlur={() => setHoveredSection((curr) => (curr === item.id ? null : curr))}
          title={collapsed ? item.label : undefined}
          aria-label={item.ariaLabel || item.label}
          aria-current={isActive ? 'page' : undefined}
          className={`relative w-full flex items-center ${
            collapsed ? 'justify-center px-1.5' : 'justify-between px-2.5'
          } gap-2.5 py-2 rounded-[16px] text-[13.5px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff2d46] whitespace-nowrap cursor-pointer ${
            isActive
              ? 'font-bold text-[#9f1239] dark:text-white'
              : isHovered
                ? 'font-semibold text-[var(--text-primary)]'
                : 'font-medium text-[var(--text-secondary)]'
          }`}
        >
          {/* Nền đỏ aurora kính mờ kèm tia sáng phản chiếu mép trên */}
          {isActive && (
            <motion.span
              layoutId="desktop-nav-active-bg"
              transition={TAB_SPRING}
              aria-hidden="true"
              className="nav-aurora-pill absolute inset-0 rounded-[16px] pointer-events-none overflow-hidden"
            >
              <span className="nav-aurora-top-glint absolute top-[-1px] left-[18%] right-[22%] h-[2px]" />
            </motion.span>
          )}

          {hasSpark && !isActive && (
            <motion.span
              layoutId="desktop-nav-spark-surface"
              transition={TAB_SPRING}
              aria-hidden="true"
              className="nav-aurora-pill--hover absolute inset-0 rounded-[16px] pointer-events-none overflow-hidden"
            >
              <span className="nav-aurora-top-glint absolute top-[-1px] left-[22%] right-[26%] h-[1.5px] opacity-80" />
            </motion.span>
          )}

          {hasSpark && <NavSparkBorder id={item.id} />}

          <span className="relative z-10 flex items-center gap-3 min-w-0">
            <Icon3DBadge
              tone={isActive || isHovered ? 'crimson' : 'dark-glass'}
              size="md"
              className="transition-transform duration-150"
            >
              <Icon
                className={`w-[19px] h-[19px] ${
                  isActive || isHovered ? 'text-white' : ''
                }`}
              />
            </Icon3DBadge>
            {!collapsed && <span className="truncate tracking-[-0.01em]">{item.label}</span>}
          </span>

          {!collapsed && countText !== null && (
            <span
              className={`relative z-10 font-mono-num text-[11px] px-2 py-0.5 rounded-lg shrink-0 border transition-colors duration-150 ${
                isActive
                  ? 'bg-[#ff2d46]/18 border-[#ff5f70]/45 text-[#9f1239] dark:text-[#ffd6dc] font-semibold'
                  : isHovered
                    ? 'bg-[#ff2d46]/12 border-[#ff5f70]/35 text-[#be123c] dark:text-[#fda4af] font-semibold'
                    : 'bg-[var(--surface-recessed)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {countText}
            </span>
          )}
        </motion.button>
      </div>
    );
  };

  return (
    <>
      {/* Thanh điều hướng cố định kiểu crimson aurora + icon 3D squircle bóng */}
      <aside
        className={`ui-sidebar hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-[var(--border-hairline)] z-20 py-5 transition-[width] duration-200 ease-out overflow-hidden ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[272px]'
        }`}
      >
        <div
          className={`flex items-center pb-4 border-b border-[var(--border-hairline)] ${
            collapsed ? 'mx-2.5 flex-col gap-2.5' : 'mx-3.5 justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect('overview')}
            title="Tra Cứu Cổng"
            className={`flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff2d46] rounded-xl py-1 cursor-pointer ${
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
              className={`ui-pill-btn inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff2d46] cursor-pointer ${
                hideLogo
                  ? 'text-[#ff3b4e] border-[#ff3b4e]/55'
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
              className="ui-pill-btn inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff2d46] cursor-pointer"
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
          aria-label="Menu chức năng"
          onMouseLeave={() => setHoveredSection(null)}
          className="mt-6 flex-1 space-y-6 overflow-y-auto"
        >
          <div>
            {!collapsed && (
              <div className="px-5 mb-3 flex items-center gap-2.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] whitespace-nowrap">
                  Menu chức năng
                </p>
                <span
                  aria-hidden="true"
                  className="flex-1 h-px bg-gradient-to-r from-[var(--border-strong)]/80 to-transparent"
                />
              </div>
            )}
            <div className="space-y-1.5">{mainItems.map(renderDesktopButton)}</div>
          </div>

          <div className="pt-2">
            {!collapsed && (
              <div className="px-5 mb-3 flex items-center gap-2.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] whitespace-nowrap">
                  Hệ thống
                </p>
                <span
                  aria-hidden="true"
                  className="flex-1 h-px bg-gradient-to-r from-[var(--border-strong)]/80 to-transparent"
                />
              </div>
            )}
            <div className="space-y-1.5">{systemItems.map(renderDesktopButton)}</div>
          </div>
        </nav>
      </aside>

      {/* Thanh tab dưới cùng trên di động đồng bộ icon 3D squircle và hiệu ứng aurora đỏ */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface-sidebar)]/95 backdrop-blur-xl border-t border-[var(--border-hairline)] px-1.5 py-1.5 overflow-x-auto"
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
                className={`relative flex flex-col items-center justify-center gap-1 min-w-[64px] flex-1 min-h-[54px] px-2 py-1.5 rounded-[14px] text-[10px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff2d46] cursor-pointer ${
                  isActive
                    ? 'text-[#be123c] dark:text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <>
                    <motion.span
                      layoutId="mobile-nav-active-pill"
                      transition={TAB_SPRING}
                      aria-hidden="true"
                      className="nav-aurora-pill absolute inset-0 rounded-[14px] pointer-events-none overflow-hidden"
                    >
                      <span className="nav-aurora-top-glint absolute top-[-1px] left-[20%] right-[20%] h-[2px]" />
                    </motion.span>
                    <NavSparkBorder id={item.id} mobile />
                  </>
                )}
                <Icon3DBadge
                  tone={isActive ? 'crimson' : 'dark-glass'}
                  size="sm"
                  className="relative z-10"
                >
                  <Icon className={`w-[15px] h-[15px] ${isActive ? 'text-white' : ''}`} />
                </Icon3DBadge>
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
