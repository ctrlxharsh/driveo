import React, { useState } from 'react';
import { BarChart3, PieChart as PieIcon, Activity, TrendingUp, Info } from 'lucide-react';
import { DynamicWidgetProps } from '../../types/a2ui';

const DEFAULT_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#f97316', // orange
  '#6366f1', // indigo
];

export const DynamicWidget: React.FC<DynamicWidgetProps> = ({
  title,
  subtitle,
  widgetType = 'chart',
  chartType = 'bar',
  data = [],
  unit = '',
  footerNote,
  highlightIndex,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return null;
  }

  // Calculate totals and maximums for relative scaling
  const totalValue = data.reduce((acc, item) => acc + (Number(item.value) || 0), 0);
  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1);

  // 1. Render Pie / Donut Chart via dynamic SVG path arcs
  const renderPieOrDonut = (isDonut: boolean) => {
    let cumulativeAngle = 0;
    const size = 200;
    const center = size / 2;
    const outerRadius = 80;
    const innerRadius = isDonut ? 48 : 0;

    const slices = data.map((item, idx) => {
      const val = Number(item.value) || 0;
      const fraction = totalValue > 0 ? val / totalValue : 0;
      const angle = fraction * 360;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + angle;
      cumulativeAngle += angle;

      const startRad = ((startAngle - 90) * Math.PI) / 180;
      const endRad = ((endAngle - 90) * Math.PI) / 180;

      const x1 = center + outerRadius * Math.cos(startRad);
      const y1 = center + outerRadius * Math.sin(startRad);
      const x2 = center + outerRadius * Math.cos(endRad);
      const y2 = center + outerRadius * Math.sin(endRad);

      const ix1 = center + innerRadius * Math.cos(endRad);
      const iy1 = center + innerRadius * Math.sin(endRad);
      const ix2 = center + innerRadius * Math.cos(startRad);
      const iy2 = center + innerRadius * Math.sin(startRad);

      const largeArcFlag = angle > 180 ? 1 : 0;

      const pathData =
        isDonut
          ? `M ${x1} ${y1} A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${ix2} ${iy2} Z`
          : `M ${center} ${center} L ${x1} ${y1} A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

      const color = item.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
      const isHovered = hoveredIdx === idx;

      return {
        pathData,
        color,
        item,
        fraction,
        idx,
        isHovered,
      };
    });

    return (
      <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
        {/* SVG Circle */}
        <div className="relative flex-shrink-0">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-sm">
            {slices.map((slice) => (
              <path
                key={slice.idx}
                d={slice.pathData}
                fill={slice.color}
                opacity={hoveredIdx !== null && !slice.isHovered ? 0.45 : 1}
                className="transition-all duration-200 cursor-pointer hover:scale-[1.03] origin-center"
                onMouseEnter={() => setHoveredIdx(slice.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
          {isDonut && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[11px] font-medium text-slate-400">Total</span>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {unit ? `${unit}${totalValue.toLocaleString()}` : totalValue.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="flex-1 w-full space-y-2">
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = totalValue > 0 ? Math.round((val / totalValue) * 100) : 0;
            const color = item.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={idx}
                className={`flex items-center justify-between p-2 rounded-lg text-xs transition-all cursor-pointer ${
                  isHovered ? 'bg-slate-100 dark:bg-slate-800 ring-1 ring-blue-500/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">{pct}%</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {item.formattedValue || (unit ? `${unit}${val.toLocaleString()}` : val.toLocaleString())}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // 2. Render Bar Chart (Horizontal or Vertical Bars with smooth CSS scaling)
  const renderBarChart = () => {
    return (
      <div className="space-y-3 py-2">
        {data.map((item, idx) => {
          const val = Number(item.value) || 0;
          const percentage = Math.min(100, Math.max(8, (val / maxValue) * 100));
          const color = item.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const isHighlighted = highlightIndex === idx || hoveredIdx === idx;

          return (
            <div
              key={idx}
              className={`p-2.5 rounded-xl border transition-all ${
                isHighlighted
                  ? 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/60 shadow-sm'
                  : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 hover:border-slate-300'
              }`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[70%]">
                  {item.label}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {item.formattedValue || (unit ? `${item.value} ${unit}` : `${item.value}`)}
                </span>
              </div>

              {/* Bar track and progress */}
              <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700/60 rounded-full overflow-hidden flex">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: color,
                  }}
                />
              </div>

              {item.description && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{item.description}</p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // 3. Render Stat Grid / KPI Summary Cards
  const renderStatGrid = () => {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 py-2">
        {data.map((item, idx) => {
          return (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col justify-between"
            >
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {item.label}
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {item.formattedValue || (unit ? `${unit}${item.value}` : `${item.value}`)}
                </span>
                {item.unit && <span className="text-[10px] text-slate-400">{item.unit}</span>}
              </div>
              {item.description && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-1 flex items-center gap-0.5">
                  <TrendingUp className="w-2.5 h-2.5 inline" /> {item.description}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // 4. Render Breakdown / Stacked Segment Bar
  const renderBreakdown = () => {
    return (
      <div className="space-y-4 py-2">
        {/* Multi-segment stacked progress bar */}
        <div className="w-full h-4 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex shadow-inner">
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = totalValue > 0 ? (val / totalValue) * 100 : 0;
            const color = item.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
            return (
              <div
                key={idx}
                className="h-full transition-all duration-300 relative group cursor-pointer"
                style={{ width: `${pct}%`, backgroundColor: color }}
                title={`${item.label}: ${pct.toFixed(1)}%`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </div>

        {/* Legend Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = totalValue > 0 ? Math.round((val / totalValue) * 100) : 0;
            const color = item.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
            return (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {item.formattedValue || (unit ? `${unit}${val.toLocaleString()}` : `${val.toLocaleString()} (${pct}%)`)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const getHeaderIcon = () => {
    if (chartType === 'pie' || chartType === 'donut') return <PieIcon className="w-4 h-4 text-blue-500" />;
    if (widgetType === 'stat_grid') return <Activity className="w-4 h-4 text-emerald-500" />;
    return <BarChart3 className="w-4 h-4 text-indigo-500" />;
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm my-3 transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">{getHeaderIcon()}</div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{title}</h4>
            {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40">
          {chartType ? chartType.toUpperCase() : widgetType.toUpperCase()}
        </span>
      </div>

      {/* Body Content */}
      <div className="mt-2">
        {widgetType === 'stat_grid'
          ? renderStatGrid()
          : widgetType === 'breakdown'
          ? renderBreakdown()
          : chartType === 'pie' || chartType === 'donut'
          ? renderPieOrDonut(chartType === 'donut')
          : renderBarChart()}
      </div>

      {/* Footer Note */}
      {footerNote && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <Info className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
          <span>{footerNote}</span>
        </div>
      )}
    </div>
  );
};
