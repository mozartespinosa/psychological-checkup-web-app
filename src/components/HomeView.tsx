import { useState } from 'react';
import { ArrowRight, MessageCircle, Info, GraduationCap, Briefcase, Leaf } from 'lucide-react';
import type { AppView, StressLogEntry, UserRole } from '../types/checkup';
import { computeHistoryStats } from '../utils/storage';

interface HomeViewProps {
  role: UserRole;
  onSelectRole: (role: UserRole) => void;
  onNavigate: (view: AppView) => void;
  history: StressLogEntry[];
}

export function HomeView({ role, onSelectRole, onNavigate, history }: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const stats = computeHistoryStats(history);
  const latestEntry = history.length > 0 ? history[history.length - 1] : null;

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              <span>Campus Mindfulness & Stress Support</span>
              <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-600 dark:text-slate-400">
                UN SDG 3: Good Health &amp; Well-being
              </span>
            </p>

            <h1 className="mt-4 max-w-xl font-display text-3xl font-bold tracking-tight text-balance text-slate-900 dark:text-slate-50 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Psychological Check-up
            </h1>

            <p className="mt-4 max-w-prose text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              A calm daily space for college students and university staff to log stress, practice guided breathing routines, and talk with Calm Companion.
            </p>

            {/* Role Selector */}
            <div className="mt-7">
              <p
                id="role-selector-label"
                className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Choose your campus role
              </p>
              <div
                role="radiogroup"
                aria-labelledby="role-selector-label"
                className="mt-3 grid gap-3 sm:grid-cols-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'student'}
                  onClick={() => onSelectRole('student')}
                  className={`flex min-h-[60px] items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                    role === 'student'
                      ? 'border-teal-600 bg-teal-50/80 text-teal-950 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      role === 'student'
                        ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                        : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-display text-sm font-semibold">Student</span>
                    <span className="block text-xs text-slate-600 dark:text-slate-400">
                      Exams, coursework &amp; campus balance
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'staff'}
                  onClick={() => onSelectRole('staff')}
                  className={`flex min-h-[60px] items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                    role === 'staff'
                      ? 'border-teal-600 bg-teal-50/80 text-teal-950 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      role === 'staff'
                        ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                        : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-display text-sm font-semibold">
                      Teacher / Staff
                    </span>
                    <span className="block text-xs text-slate-600 dark:text-slate-400">
                      Teaching, advising &amp; office pacing
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            {/* Primary + Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('checkin')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 font-display text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <span className="whitespace-nowrap">Start Daily Check-in</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50/80 px-5 py-3 font-display text-sm font-semibold text-violet-950 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-100 dark:hover:bg-violet-900/60"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Talk to Calm Companion</span>
              </button>
            </div>

            {/* Visible Medical Notice */}
            <div
              role="note"
              className="flex items-start gap-3 rounded-2xl border border-violet-200/80 bg-violet-50/50 p-4 text-sm text-slate-700 dark:border-violet-900/60 dark:bg-violet-950/25 dark:text-slate-300"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-violet-700 dark:text-violet-300"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  This is not a medical or emergency service.
                </strong>{' '}
                Psychological Check-up offers psychoeducational guidance and mindfulness exercises. No real names or student IDs are collected.
              </p>
            </div>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="relative flex min-h-[280px] overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-teal-50 via-white to-violet-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 lg:col-span-5">
          {!imgFailed ? (
            <img
              src="/src/assets/images/hero_calm_campus_1795511816734.jpg"
              alt="Peaceful university courtyard garden with sage foliage and lavender wildflowers"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                <Leaf className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-4 font-display text-lg font-semibold text-slate-800 dark:text-slate-200">
                A quiet pause in your campus day
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4-column Snapshot Strip from real localStorage History */}
      <section aria-label="Your recent check-in snapshot">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              7-day average stress
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {stats.averageStress !== null ? `${stats.averageStress} / 10` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {stats.hasSampleData ? 'Includes sample demo logs' : 'From your local logs'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Check-in streak
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {stats.streakCount} {stats.streakCount === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Consecutive daily check-ins
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              7-day average sleep
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {stats.averageSleep !== null ? `${stats.averageSleep} hrs` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Recorded nightly rest
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700 dark:hover:bg-teal-950/30"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Latest check-in mood
              </p>
              <p className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                {latestEntry ? latestEntry.mood : 'No entries yet'}
              </p>
            </div>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
              <span>View 7-day history</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
