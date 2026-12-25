import React from 'react';
import {
  LayoutGrid,
  Search,
  Database,
  History,
  SlidersHorizontal,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';

export type NavSection = 'overview' | 'check' | 'database' | 'transfer' | 'history' | 'settings';

interface SidebarProps {
  activeSection: NavSection;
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
  { id: 'check', label: 'Kiểm tra cổng', shortLabel: 'Kiểm tra', icon: Search, group: 'main' },
  { id: 'database', label: 'Cơ sở dữ liệu', shortLabel: 'Dữ liệu', icon: Database, group: 'main' },
  { id: 'transfer', label: 'Chuyển điểm', shortLabel: 'Chuyển', icon: ArrowLeftRight, group: 'main' },
  { id: 'history', label: 'Lịch sử tra cứu', shortLabel: 'Lịch sử', icon: History, group: 'main' },
  { id: 'settings', label: 'CH', shortLabel: 'CH', ariaLabel: 'CH — Cấu hình hệ thống', icon: SlidersHorizontal, group: 'system' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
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
        aria-label={item.ariaLabel || item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] whitespace-nowrap ${
          isActive
            ? 'bg-[var(--surface-subtle)] text-[var(--accent-gold)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {countText !== null && (
          <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0">
            {countText}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Thanh điều hướng cố định trên máy tính */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--surface-sidebar)] border-r border-[var(--border-hairline)] z-20 px-4 py-6">
        <button
          type="button"
          onClick={() => onSelect('overview')}
          className="flex items-center gap-2.5 px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] rounded-lg py-1"
        >
          <ShieldCheck className="w-5 h-5 text-[var(--accent-gold)] shrink-0" />
          <span className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Tra Cứu <span className="text-[var(--accent-gold)]">Cổng</span>
          </span>
        </button>

        <nav aria-label="Điều hướng chính" className="mt-9 flex-1 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-[var(--text-muted)]">
              Điều hướng chính
            </p>
            <div className="space-y-1">{mainItems.map(renderDesktopButton)}</div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-[var(--text-muted)]">
              Hệ thống
            </p>
            <div className="space-y-1">{systemItems.map(renderDesktopButton)}</div>
          </div>
        </nav>
      </aside>

      {/* Thanh điều hướng dưới cùng trên di động */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface-sidebar)] border-t border-[var(--border-hairline)] px-1.5 py-1.5"
      >
        <div className="grid grid-cols-6 gap-0.5">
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
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 rounded-md text-[10px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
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
