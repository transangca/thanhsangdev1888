import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  PortalRecord,
  PortalRating,
  RATING_OPTIONS,
  parseNumericValue,
  getRatingHexColor,
} from '../data/portals';

interface AnalyticsChartsProps {
  portals: PortalRecord[];
  theme: 'dark' | 'light';
  onSelectPortal: (portal: PortalRecord) => void;
  onFilterByRating: (rating: PortalRating) => void;
}

interface BarDatum {
  name: string;
  rate: number;
  score: number;
  rating: PortalRating;
  rawRate: string;
  portal: PortalRecord;
}

interface PieDatum {
  rating: PortalRating;
  count: number;
  pct: number;
  color: string;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  portals,
  theme,
  onSelectPortal,
  onFilterByRating,
}) => {
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#21324a' : '#e5e7eb';
  const axisColor = isDark ? '#8192ac' : '#6b7280';
  const refLineColor = isDark ? '#ff5b76' : '#be123c';

  const barData: BarDatum[] = useMemo(() => {
    return [...portals]
      .sort((a, b) => parseNumericValue(a.rate) - parseNumericValue(b.rate))
      .map((portal) => ({
        name: portal.name.toUpperCase(),
        rate: parseNumericValue(portal.rate),
        score: parseNumericValue(portal.score),
        rating: portal.rating,
        rawRate: portal.rate,
        portal,
      }));
  }, [portals]);

  const pieData: PieDatum[] = useMemo(() => {
    const total = portals.length || 1;
    return RATING_OPTIONS.map((rating) => {
      const count = portals.filter((p) => p.rating === rating).length;
      return {
        rating,
        count,
        pct: Math.round((count / total) * 100),
        color: getRatingHexColor(rating, theme),
      };
    }).filter((item) => item.count > 0);
  }, [portals, theme]);

  const avgRate = useMemo(() => {
    if (portals.length === 0) return 0;
    const sum = portals.reduce((acc, p) => acc + parseNumericValue(p.rate), 0);
    return Math.round((sum / portals.length) * 10) / 10;
  }, [portals]);

  return (
    <section
      aria-label="Biểu đồ phân tích tỷ lệ phần trăm"
      className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch"
    >
      {/* Biểu đồ cột so sánh tỷ lệ % */}
      <div className="xl:col-span-8 bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
              So sánh tỷ lệ tham khảo (%) giữa các cổng
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Đường kẻ đỏ đánh dấu ngưỡng cảnh báo 60% · Bấm vào cột để xem chi tiết
            </p>
          </div>
          <div className="text-[12px] font-mono-num text-[var(--text-secondary)] shrink-0">
            Trung bình: <strong className="text-[var(--accent-gold)]">{avgRate}%</strong>
          </div>
        </div>

        <div className="w-full h-[270px] mt-auto">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 10, right: 12, left: -16, bottom: 18 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={gridColor}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: axisColor, fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
                interval={0}
                angle={-35}
                textAnchor="end"
                height={48}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v: number) => `${v}%`}
                tick={{ fill: axisColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <ReferenceLine
                y={60}
                stroke={refLineColor}
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Tooltip
                cursor={{
                  fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(17,24,39,0.04)',
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload as BarDatum;
                  return (
                    <div className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-lg px-3 py-2 text-[12px]">
                      <p className="font-display font-bold text-[var(--accent-gold)]">
                        {item.name}
                      </p>
                      <p className="mt-1 font-mono-num text-[var(--text-primary)]">
                        Tỷ lệ: <strong>{item.rawRate}</strong>
                      </p>
                      <p className="font-mono-num text-[var(--text-secondary)]">
                        Điểm: {item.score}/10 · Mức: {item.rating}
                      </p>
                      {item.rate < 60 && (
                        <p className="mt-1 font-semibold text-[var(--tone-bad)]">
                          Dưới ngưỡng cảnh báo 60%
                        </p>
                      )}
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="rate"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
                onClick={(barItem) => {
                  const datum = barItem?.payload as BarDatum | undefined;
                  if (datum?.portal) onSelectPortal(datum.portal);
                }}
                className="cursor-pointer"
              >
                {barData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.rate < 60
                        ? getRatingHexColor('Kém', theme)
                        : getRatingHexColor(entry.rating, theme)
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Biểu đồ tròn tỷ trọng đánh giá % */}
      <div className="xl:col-span-4 bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="mb-3">
          <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
            Tỷ trọng mức đánh giá
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Phần trăm số cổng theo từng nhóm xếp loại
          </p>
        </div>

        <div className="relative w-full h-[185px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="count"
                nameKey="rating"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={2}
                strokeWidth={0}
                onClick={(entry) => {
                  const datum = entry as unknown as PieDatum;
                  if (datum?.rating) onFilterByRating(datum.rating);
                }}
                className="cursor-pointer"
              >
                {pieData.map((entry) => (
                  <Cell key={entry.rating} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload as PieDatum;
                  return (
                    <div className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-lg px-3 py-2 text-[12px]">
                      <p className="font-semibold text-[var(--text-primary)]">
                        Mức {item.rating}
                      </p>
                      <p className="mt-0.5 font-mono-num text-[var(--text-secondary)]">
                        {item.count} cổng ({item.pct}%)
                      </p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="font-mono-num text-[26px] font-bold leading-none text-[var(--text-primary)]">
              {portals.length}
            </span>
            <span className="mt-1 text-[11px] text-[var(--text-muted)]">
              tổng số cổng
            </span>
          </div>
        </div>

        {/* Chú thích dạng dòng sắc nét */}
        <div className="mt-auto pt-4 border-t border-[var(--border-hairline)] space-y-2">
          {pieData.map((item) => (
            <button
              key={item.rating}
              type="button"
              onClick={() => onFilterByRating(item.rating)}
              className="w-full flex items-center justify-between gap-3 py-1 px-1.5 -mx-1.5 rounded-md hover:bg-[var(--surface-subtle)] transition-colors text-[13px]"
            >
              <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.rating}</span>
              </span>
              <span className="font-mono-num text-[var(--text-primary)] font-medium">
                {item.count} cổng · <span className="text-[var(--text-muted)]">{item.pct}%</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
