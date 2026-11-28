import { useMemo, useState } from 'react';
import { Trash2, PlusCircle, RotateCcw, Calendar } from 'lucide-react';
import type { StressLogEntry } from '../types/checkup';
import { computeHistoryStats } from '../utils/storage';
import { MOOD_OPTIONS } from '../constants/checkupOptions';

interface HistoryViewProps {
  history: StressLogEntry[];
  onClearData: () => void;
  onRestoreSampleData: () => void;
  onStartCheckin: () => void;
}

const MOOD_EMOJI_MAP = new Map(MOOD_OPTIONS.map((m) => [m.id, m.emoji]));

export function HistoryView({
  history,
  onClearData,
  onRestoreSampleData,
  onStartCheckin,
}: HistoryViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  const stats = useMemo(() => computeHistoryStats(history), [history]);
  const sortedEntries = useMemo(
    () => [...history].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [history],
  );

  // SVG chart dimensions
  const width = 680;
  const height = 240;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const chartPoints = useMemo(() => {
    return stats.past7Days.map((day, idx) => {
      const x =
        padLeft +
        (stats.past7Days.length > 1
          ? (idx / (stats.past7Days.length - 1)) * plotWidth
          : plotWidth / 2);
      const y = day.entry
        ? padTop + ((10 - day.entry.stressLevel) / 9) * plotHeight
        : null;
      return { ...day, idx, x, y };
    });
  }, [stats.past7Days, plotHeight, plotWidth]);

  const polylinePoints = chartPoints
    .filter((p): p is typeof p & { y: number } => p.y !== null)
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = useMemo(() => {
    const valid = chartPoints.filter((p): p is typeof p & { y: number } => p.y !== null);
    if (valid.length < 2) return '';
    const baseY = padTop + plotHeight;
    const segments = valid
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    return `${segments} L ${valid[valid.length - 1].x.toFixed(1)} ${baseY} L ${valid[0].x.toFixed(1)} ${baseY} Z`;
  }, [chartPoints, plotHeight]);

  const activePoint =
    selectedDayIndex !== null
      ? chartPoints[selectedDayIndex]
      : [...chartPoints].reverse().find((p) => p.entry !== null) ?? null;

  return (
    <div className="space-y-8">
      {/* Page Header & Clear Data Control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Stress History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            <span>Saved privately in your browser</span>
            {stats.hasSampleData && (
              <>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>Includes fictional sample data for preview</span>
              </>
            )}
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear my data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-1.5 dark:border-rose-900/60 dark:bg-rose-950/40">
                <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                  Erase local logs?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearData();
                    setConfirmClear(false);
                    setSelectedDayIndex(null);
                  }}
                  className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {history.length === 0 ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Calendar className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Your stress history is clear
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Complete a daily check-in to start tracking your stress trend, sleep hours, and streak privately on this device.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartCheckin}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Log Your First Check-in</span>
            </button>
            <button
              type="button"
              onClick={onRestoreSampleData}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Load fictional sample data</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Summary KPI Row */}
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Past 7 days average stress
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {stats.averageStress !== null ? `${stats.averageStress}` : '—'}
                <span className="ml-1 text-base font-normal text-slate-500 dark:text-slate-400">
                  / 10
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Check-in streak
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                {stats.streakCount}
                <span className="ml-1.5 font-sans text-base font-normal text-slate-500 dark:text-slate-400">
                  {stats.streakCount === 1 ? 'day' : 'days'}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Past 7 days average sleep
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {stats.averageSleep !== null ? `${stats.averageSleep}` : '—'}
                <span className="ml-1.5 font-sans text-base font-normal text-slate-500 dark:text-slate-400">
                  hrs
                </span>
              </p>
            </div>
          </section>

          {/* 7-Day Line Chart */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  Past 7 Days Stress Trend
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Select a point on the chart to inspect that day’s mood and sleep.
                </p>
              </div>

              {activePoint?.entry && (
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {activePoint.date}
                  </span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    Stress {activePoint.entry.stressLevel}/10
                  </span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{activePoint.entry.mood}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    {activePoint.entry.sleepHours}h sleep
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-label="Line chart of stress level over the past 7 days"
                className="h-auto w-full min-w-[460px]"
              >
                <defs>
                  <linearGradient id="stressAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines at 1, 4, 7, 10 */}
                {[1, 4, 7, 10].map((level) => {
                  const y = padTop + ((10 - level) / 9) * plotHeight;
                  return (
                    <g key={level}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 font-mono text-[11px] tabular-nums dark:fill-slate-500"
                      >
                        {level}
                      </text>
                    </g>
                  );
                })}

                {/* Area under curve */}
                {areaPath && <path d={areaPath} fill="url(#stressAreaFill)" />}

                {/* Main Line */}
                {polylinePoints && (
                  <polyline
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />
                )}

                {/* Day labels + interactive data points */}
                {chartPoints.map((pt) => {
                  const isSelected = activePoint?.idx === pt.idx;
                  return (
                    <g key={pt.date}>
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        className="fill-slate-500 text-[11px] font-medium dark:fill-slate-400"
                      >
                        {pt.label}
                      </text>
                      {pt.y !== null && pt.entry && (
                        <g>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isSelected ? 7 : 5}
                            className={`cursor-pointer transition-all ${
                              isSelected
                                ? 'fill-violet-600 stroke-white dark:fill-violet-400 dark:stroke-slate-900'
                                : 'fill-teal-600 stroke-white hover:fill-violet-600 dark:fill-teal-400 dark:stroke-slate-900'
                            }`}
                            strokeWidth="2.5"
                            tabIndex={0}
                            role="button"
                            aria-label={`${pt.date}: stress ${pt.entry.stressLevel} out of 10, mood ${pt.entry.mood}, ${pt.entry.sleepHours} hours sleep`}
                            onClick={() => setSelectedDayIndex(pt.idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedDayIndex(pt.idx);
                              }
                            }}
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Recent Entries List */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Recent Check-in Logs
            </h2>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {sortedEntries.map((entry) => {
                const emoji = MOOD_EMOJI_MAP.get(entry.mood) ?? '🙂';
                return (
                  <article key={entry.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl" aria-hidden="true">
                          {emoji}
                        </span>
                        <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {entry.mood}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {entry.date}
                        </span>
                        {entry.isSample && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Sample
                            </span>
                          </>
                        )}
                      </div>

                      <div className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        <span>Stress {entry.stressLevel}/10</span>
                        <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span>{entry.sleepHours}h sleep</span>
                      </div>
                    </div>

                    {entry.stressors.length > 0 && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Stressors: {entry.stressors.join(' · ')}
                      </p>
                    )}

                    {entry.note && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {entry.note}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
