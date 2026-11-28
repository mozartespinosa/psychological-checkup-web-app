import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Info,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MOOD_OPTIONS, STRESSOR_OPTIONS } from '../constants/checkupOptions';
import { matchesCrisisKeywords } from '../constants/crisisKeywords';
import type {
  RoutineResponse,
  StressLogEntry,
  UserRole,
} from '../types/checkup';
import { hasValidationErrors, validateCheckinInput, type ValidationErrors } from '../utils/validation';
import { RoutinePlayer } from './RoutinePlayer';
import { CrisisResourcesCard } from './CrisisResourcesCard';

interface CheckinViewProps {
  role: UserRole;
  onSelectRole: (role: UserRole) => void;
  onSaveEntry: (entry: StressLogEntry) => void;
  onOpenChatWithPrompt: (prompt: string) => void;
  onShowCrisisModal: () => void;
}

const ROUTINE_TIMEOUT_MS = 35_000;

export function CheckinView({
  role,
  onSelectRole,
  onSaveEntry,
  onOpenChatWithPrompt,
  onShowCrisisModal,
}: CheckinViewProps) {
  const [stressLevel, setStressLevel] = useState<number>(5);
  const [mood, setMood] = useState<string>('Calm');
  const [sleepHours, setSleepHours] = useState<string>('7');
  const [stressors, setStressors] = useState<string[]>(['Workload']);
  const [note, setNote] = useState<string>('');

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState(false);
  const [result, setResult] = useState<RoutineResponse | null>(null);
  const inFlightRef = useRef(false);

  const toggleStressor = (item: string) => {
    setStressors((prev) =>
      prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item],
    );
  };

  const submitCheckin = async () => {
    if (inFlightRef.current || isSubmitting) return;

    setApiError(null);
    setIsQuotaError(false);
    const validationErrors = validateCheckinInput({
      stressLevel,
      sleepHours,
      note,
      mood,
    });

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    inFlightRef.current = true;
    setErrors({});
    setIsSubmitting(true);

    const trimmedNote = note.trim();
    // Browser crisis pre-check before any request to /api/routine
    if (matchesCrisisKeywords(trimmedNote)) {
      onShowCrisisModal();
    }

    const parsedSleep = Number(sleepHours);
    const abortController = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, ROUTINE_TIMEOUT_MS);

    try {
      const response = await fetch('/api/routine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          role,
          stressLevel,
          mood,
          sleepHours: parsedSleep,
          stressors,
          note: trimmedNote,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const quotaHit = response.status === 429 || data?.error_type === 'quota_exceeded';
        setIsQuotaError(quotaHit);
        setApiError(
          quotaHit
            ? "Calm Companion has reached its daily usage limit. Please try again later. If you need support right now, tap 'Need help now?'"
            : data?.error ||
                'Something went wrong while preparing your routine. Please try again.',
        );
        return;
      }

      if (data?.showCrisisModal) {
        setResult(null);
        onShowCrisisModal();
        return;
      }

      setResult(data as RoutineResponse);

      // Save entry locally in stress history
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      onSaveEntry({
        id: `log-${Date.now()}`,
        date: dateStr,
        createdAt: now.toISOString(),
        role,
        stressLevel,
        mood,
        sleepHours: parsedSleep,
        stressors,
        note: note.trim(),
        isSample: false,
      });
    } catch {
      setApiError(
        timedOut
          ? 'The request timed out. Please try again.'
          : 'Network error: could not reach Calm Companion. Please check your connection and retry.',
      );
    } finally {
      window.clearTimeout(timeoutId);
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitCheckin();
  };

  const stressDescription =
    stressLevel <= 3
      ? 'Low stress'
      : stressLevel <= 6
        ? 'Moderate stress'
        : stressLevel <= 8
          ? 'High stress'
          : 'Very high stress';

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left Column: Daily Stress Log Form */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Daily Stress Check-in
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Log how today feels to receive a guided routine from Calm Companion.
            </p>
          </div>

          {/* Role Toggle */}
          <div
            role="group"
            aria-label="Campus role"
            className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => onSelectRole('student')}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                role === 'student'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('staff')}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                role === 'staff'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Teacher / Staff
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-7">
          {/* 1. Stress Level Slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="stress-slider"
                className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Stress level (1–10)
              </label>
              <span className="font-mono text-lg font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                {stressLevel} / 10{' '}
                <span className="font-sans text-xs font-normal text-slate-500 dark:text-slate-400">
                  · {stressDescription}
                </span>
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease stress level"
                onClick={() => setStressLevel((v) => Math.max(1, v - 1))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                -
              </button>
              <input
                id="stress-slider"
                type="range"
                min={1}
                max={10}
                step={1}
                value={stressLevel}
                onChange={(e) => {
                  setStressLevel(Number(e.target.value));
                  if (errors.stressLevel) {
                    setErrors((prev) => ({ ...prev, stressLevel: undefined }));
                  }
                }}
                aria-valuemin={1}
                aria-valuemax={10}
                aria-valuenow={stressLevel}
                className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-teal-700 dark:bg-slate-700 dark:accent-teal-400"
              />
              <button
                type="button"
                aria-label="Increase stress level"
                onClick={() => setStressLevel((v) => Math.min(10, v + 1))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                +
              </button>
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>1 · Very calm</span>
              <span>5 · Balanced</span>
              <span>10 · Overwhelmed</span>
            </div>
            {errors.stressLevel && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.stressLevel}</span>
              </p>
            )}
          </div>

          {/* 2. Emoji Mood Selector */}
          <div>
            <p
              id="mood-group-label"
              className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Current mood
            </p>
            <div
              role="radiogroup"
              aria-labelledby="mood-group-label"
              className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6"
            >
              {MOOD_OPTIONS.map((opt) => {
                const selected = mood === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setMood(opt.id);
                      if (errors.mood) {
                        setErrors((prev) => ({ ...prev, mood: undefined }));
                      }
                    }}
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-950 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {opt.emoji}
                    </span>
                    <span className="text-xs font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {errors.mood && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.mood}</span>
              </p>
            )}
          </div>

          {/* 3. Hours of Sleep */}
          <div>
            <label
              htmlFor="sleep-hours"
              className="block font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Hours of sleep last night (0–24)
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="sleep-hours"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => {
                  setSleepHours(e.target.value);
                  if (errors.sleepHours) {
                    setErrors((prev) => ({ ...prev, sleepHours: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.sleepHours)}
                className="min-h-[44px] w-32 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <span className="text-sm text-slate-500 dark:text-slate-400">hours</span>
            </div>
            {errors.sleepHours && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.sleepHours}</span>
              </p>
            )}
          </div>

          {/* 4. Main Stressors (interactive toggle buttons) */}
          <div>
            <p
              id="stressors-label"
              className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Main stressors today
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Select all that apply.
            </p>
            <div
              role="group"
              aria-labelledby="stressors-label"
              className="mt-3 flex flex-wrap gap-2"
            >
              {STRESSOR_OPTIONS.map((item) => {
                const active = stressors.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleStressor(item)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                      active
                        ? 'border-violet-600 bg-violet-100 text-violet-950 dark:border-violet-400 dark:bg-violet-950/70 dark:text-violet-100'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Optional Note */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="checkin-note"
                className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Optional reflection note
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  note.length > 500
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {note.length} / 500
              </span>
            </div>
            <textarea
              id="checkin-note"
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note && e.target.value.length <= 500) {
                  setErrors((prev) => ({ ...prev, note: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.note)}
              placeholder={
                role === 'staff'
                  ? 'Share anything on your mind about classes, deadlines, or pacing (no real names needed)...'
                  : 'Share what is weighing on you today, like upcoming exams or sleep (no real names needed)...'
              }
              className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {errors.note && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.note}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 font-display text-base font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Preparing your routine...</span>
              </>
            ) : (
              <span>Get Guided Routine</span>
            )}
          </button>
        </form>
      </section>

      {/* Right Column: Structured Response Output by response_type */}
      <section className="lg:col-span-6" aria-live="polite">
        {isSubmitting && (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <Loader2
              className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Calm Companion is preparing your routine
            </h2>
            <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-400">
              Taking a brief pause while tailoring your check-in response.
            </p>
          </div>
        )}

        {!isSubmitting && apiError && (
          <div
            role="alert"
            className={`rounded-3xl border bg-white p-6 dark:bg-slate-900 sm:p-8 ${
              isQuotaError
                ? 'border-violet-200 dark:border-violet-900/60'
                : 'border-rose-200 dark:border-rose-900/60'
            }`}
          >
            <div className="flex items-start gap-3">
              {isQuotaError ? (
                <Info
                  className="mt-0.5 h-6 w-6 shrink-0 text-violet-700 dark:text-violet-300"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-hidden="true"
                />
              )}
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {isQuotaError
                    ? 'Daily usage limit reached'
                    : 'We could not complete your check-in'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {apiError}
                </p>
                {!isQuotaError && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void submitCheckin()}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!isSubmitting && !apiError && !result && (
          <div className="flex h-full min-h-[320px] flex-col justify-center rounded-3xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Your Calm Routine will appear here
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Complete your daily stress log on the left to receive a tailored breathing and mindfulness routine, reflection prompts, and gentle psychoeducation.
            </p>
          </div>
        )}

        {/* Branch strictly on result.response_type (not escalate boolean) */}
        {!isSubmitting && !apiError && result && (
          <>
            {result.response_type === 'routine' && (
              <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
                <div>
                  <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                    Your Calm Routine
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {result.routine?.title || 'Guided Mindfulness Pause'}
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-slate-700 dark:text-slate-200">
                    {result.message}
                  </p>
                </div>

                {result.routine && <RoutinePlayer routine={result.routine} />}

                {(result.routine?.safety_note || result.safety_note) && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                      aria-hidden="true"
                    />
                    <p>{result.routine?.safety_note || result.safety_note}</p>
                  </div>
                )}

                {result.recommend_professional_care && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-xs leading-relaxed text-teal-950 dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-teal-100">
                    Because you mentioned heavier or persistent symptoms, consider reaching out to a licensed mental health professional or your campus guidance and counseling office for extra support.
                  </div>
                )}

                {result.non_clinical_reminder && (
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {result.non_clinical_reminder}
                  </p>
                )}

                {result.follow_up_question && (
                  <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-5 dark:border-violet-900/60 dark:bg-violet-950/30">
                    <p className="text-xs font-semibold text-violet-900 dark:text-violet-200">
                      Gentle reflection
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {result.follow_up_question}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenChatWithPrompt(result.follow_up_question!)}
                      className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:bg-violet-500 dark:text-slate-950 dark:hover:bg-violet-400"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Explore in Calm Companion Chat</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {result.response_type === 'crisis_escalation' && (
              <CrisisResourcesCard supportiveLead={result.message} />
            )}

            {(result.response_type === 'clarification_needed' ||
              result.response_type === 'out_of_scope') && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
                <p className="text-base leading-relaxed text-slate-800 dark:text-slate-100">
                  {result.message}
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
