import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, SkipForward, RotateCcw, CheckCircle2 } from 'lucide-react';
import type { RoutineData } from '../types/checkup';

interface RoutinePlayerProps {
  routine: RoutineData;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RoutinePlayer({ routine }: RoutinePlayerProps) {
  const steps = routine.steps && routine.steps.length > 0 ? routine.steps : [];
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => steps[0]?.duration_seconds ?? 45);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [breathTick, setBreathTick] = useState(0);

  useEffect(() => {
    setCurrentStepIndex(0);
    setSecondsLeft(steps[0]?.duration_seconds ?? 45);
    setIsPlaying(false);
    setIsCompleted(false);
    setBreathTick(0);
  }, [routine]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    if (!isPlaying || isCompleted || steps.length === 0) return;

    const timer = window.setInterval(() => {
      setBreathTick((t) => t + 1);
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        // Advance to next step automatically
        if (currentStepIndex + 1 < steps.length) {
          const nextIndex = currentStepIndex + 1;
          setCurrentStepIndex(nextIndex);
          return steps[nextIndex].duration_seconds;
        }
        setIsPlaying(false);
        setIsCompleted(true);
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying, isCompleted, currentStepIndex, steps]);

  const currentStep = steps[currentStepIndex];

  // 10-second gentle breath cycle: 0-3 inhale (4s), 4-5 hold (2s), 6-9 exhale (4s)
  const breathPhase = useMemo(() => {
    if (!isPlaying) return { label: 'Ready when you are', scale: 1 };
    const cyclePos = breathTick % 10;
    if (cyclePos < 4) return { label: 'Breathe in slowly', scale: 1.24 };
    if (cyclePos < 6) return { label: 'Hold gently', scale: 1.24 };
    return { label: 'Breathe out softly', scale: 0.92 };
  }, [isPlaying, breathTick]);

  const totalStepSeconds = currentStep?.duration_seconds ?? 45;
  const stepProgress =
    totalStepSeconds > 0
      ? Math.min(100, Math.max(0, ((totalStepSeconds - secondsLeft) / totalStepSeconds) * 100))
      : 0;

  const handleNext = () => {
    if (steps.length === 0) return;
    if (currentStepIndex + 1 < steps.length) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      setSecondsLeft(steps[nextIndex].duration_seconds);
      setIsCompleted(false);
    } else {
      setIsPlaying(false);
      setIsCompleted(true);
      setSecondsLeft(0);
    }
  };

  const handleRestart = () => {
    if (steps.length === 0) return;
    setCurrentStepIndex(0);
    setSecondsLeft(steps[0].duration_seconds);
    setIsCompleted(false);
    setIsPlaying(true);
    setBreathTick(0);
  };

  if (steps.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-5 dark:border-teal-900/50 dark:bg-slate-800/60 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {routine.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            <span>Step {Math.min(currentStepIndex + 1, steps.length)} of {steps.length}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>About {routine.duration_minutes} min total</span>
          </p>
        </div>

        <div
          className="font-mono text-xl font-semibold tabular-nums text-teal-800 dark:text-teal-300"
          aria-live="polite"
          aria-label={`Time remaining in step: ${secondsLeft} seconds`}
        >
          {formatTimer(secondsLeft)}
        </div>
      </div>

      {/* Breathing Visual + Current Step */}
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div
          className="relative flex h-40 w-40 shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          {/* Outer soft lavender halo */}
          <div
            className="absolute inset-0 rounded-full bg-violet-200/50 dark:bg-violet-500/20"
            style={
              prefersReducedMotion
                ? undefined
                : {
                    transform: `scale(${breathPhase.scale})`,
                    transition: 'transform 1.8s cubic-bezier(0.16, 1, 0.3, 1)',
                  }
            }
          />
          {/* Inner breathing teal circle */}
          <div
            className="relative flex h-28 w-28 flex-col items-center justify-center rounded-full border border-teal-300/70 bg-white/90 text-center shadow-sm dark:border-teal-600/60 dark:bg-slate-900/90"
            style={
              prefersReducedMotion
                ? undefined
                : {
                    transform: `scale(${isPlaying ? (breathPhase.scale > 1 ? 1.08 : 0.96) : 1})`,
                    transition: 'transform 1.8s cubic-bezier(0.16, 1, 0.3, 1)',
                  }
            }
          >
            <span className="px-2 font-display text-xs font-semibold text-teal-800 dark:text-teal-200">
              {isCompleted ? 'Complete' : breathPhase.label}
            </span>
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          {isCompleted ? (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-teal-700 dark:text-teal-300">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span className="font-display text-base font-semibold">
                  Routine complete
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Nice work taking a few mindful minutes for yourself. Notice how your shoulders and breathing feel right now.
              </p>
            </div>
          ) : (
            <div>
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {currentStep.title || `Step ${currentStep.step_number ?? currentStepIndex + 1}`}
              </h4>
              <p className="mt-2 text-base leading-relaxed text-slate-700 dark:text-slate-200">
                {currentStep.instruction}
              </p>
              {prefersReducedMotion && isPlaying && (
                <p className="mt-2 text-xs font-medium text-teal-700 dark:text-teal-300">
                  Breathing cue: {breathPhase.label}
                </p>
              )}
            </div>
          )}

          {/* Step progress bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-500 dark:bg-teal-400"
              style={{ width: `${isCompleted ? 100 : stepProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Player Controls */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {isCompleted ? (
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Replay Routine</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Start</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              <span>Next</span>
            </button>
          </>
        )}
      </div>

      {/* Step selector list */}
      <ol className="mt-5 grid gap-2 sm:grid-cols-3">
        {steps.map((step, index) => {
          const isCurrent = index === currentStepIndex && !isCompleted;
          const isDone = isCompleted || index < currentStepIndex;
          return (
            <li key={`${step.step_number ?? index}-${index}`}>
              <button
                type="button"
                onClick={() => {
                  setCurrentStepIndex(index);
                  setSecondsLeft(step.duration_seconds);
                  setIsCompleted(false);
                }}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                  isCurrent
                    ? 'border-teal-500 bg-white font-semibold text-teal-900 dark:border-teal-400 dark:bg-slate-900 dark:text-teal-200'
                    : isDone
                      ? 'border-slate-200 bg-white/60 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400'
                      : 'border-slate-200/80 bg-transparent text-slate-600 hover:bg-white/60 dark:border-slate-700/70 dark:text-slate-400 dark:hover:bg-slate-900/40'
                }`}
              >
                <span className="truncate pr-2">
                  {step.title ? `${index + 1}. ${step.title}` : `Step ${step.step_number ?? index + 1}`}
                </span>
                <span className="shrink-0 font-mono tabular-nums text-[11px] opacity-80">
                  {step.duration_seconds}s
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
