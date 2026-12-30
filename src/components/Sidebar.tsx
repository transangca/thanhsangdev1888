import React from 'react';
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
  onToggleCollapse: () => void;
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

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  collapsed,
  onToggleCollapse,
  onSelect,
  totalCount,
  historyCount,
}) => {
  const mainItems = NAV_ITEMS.filter((item) => item.group === 'main');
  const systemItems = NAV_ITEMS.filter((item) => item.group === 'system');

  const renderDesktopButton = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const countText =
      item.id === 'database'
        ? String(totalCount)
        : item.id === 'history' && historyCount > 0
          ? String(historyCount)
          : null;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        title={collapsed ? item.label : undefined}
        aria-label={item.ariaLabel || item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center ${
          collapsed ? 'justify-center px-0' : 'justify-between px-3'
        } gap-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] whitespace-nowrap ${
          isActive
            ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>
        {!collapsed && countText !== null && (
          <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0">
            {countText}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Thanh điều hướng cố định có thể đóng/mở trên máy tính */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--surface-sidebar)] border-r border-[var(--border-hairline)] z-20 py-5 transition-[width,padding] duration-200 ease-out overflow-hidden ${
          collapsed ? 'lg:w-[72px] px-2.5' : 'lg:w-64 px-4'
        }`}
      >
        <div
          className={`flex items-center ${
            collapsed ? 'flex-col gap-3' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect('overview')}
            title="Tra Cứu Cổng"
            className={`flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] rounded-lg py-1 ${
              collapsed ? 'justify-center px-1' : 'px-2 min-w-0'
            }`}
          >
            <BrandLogo className={collapsed ? 'h-5 w-auto' : 'h-6 w-auto'} />
            {!collapsed && (
              <span className="font-display text-[16px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate">
                Tra Cứu <span className="text-[var(--accent-gold)]">Cổng</span>
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-transparent hover:border-[var(--border-hairline)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav aria-label="Điều hướng chính" className="mt-8 flex-1 space-y-6">
          <div>
            {!collapsed && (
              <p className="px-3 mb-2 text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                Điều hướng chính
              </p>
            )}
            <div className="space-y-1">{mainItems.map(renderDesktopButton)}</div>
          </div>

          <div className={collapsed ? 'pt-3 border-t border-[var(--border-hairline)]' : ''}>
            {!collapsed && (
              <p className="px-3 mb-2 text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                Hệ thống
              </p>
            )}
            <div className="space-y-1">{systemItems.map(renderDesktopButton)}</div>
          </div>
        </nav>
      </aside>

      {/* Thanh điều hướng dưới cùng trên di động */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface-sidebar)] border-t border-[var(--border-hairline)] px-1 py-1.5 overflow-x-auto"
      >
        <div className="flex items-stretch gap-0.5 min-w-max">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-label={item.ariaLabel || item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-w-[56px] flex-1 min-h-[44px] px-1.5 rounded-md text-[10px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                  isActive
                    ? 'text-[var(--accent-gold)] bg-[var(--surface-subtle)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
