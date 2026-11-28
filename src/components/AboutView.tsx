import { ShieldCheck, Lock, HeartPulse, Compass } from 'lucide-react';

export function AboutView() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
          <span>About Psychological Check-up</span>
          <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">·</span>
          <span className="text-slate-600 dark:text-slate-400">
            UN SDG 3: Good Health &amp; Well-being
          </span>
        </p>

        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          How Psychological Check-up Works
        </h1>

        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Psychological Check-up is built for college students and university staff—including faculty and non-teaching personnel—to build steady daily awareness around stress, rest, and emotional pacing.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/40">
            <Compass className="h-5 w-5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              01. Daily Stress Log
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Rate your stress from 1 to 10, note your mood, log sleep hours, and select campus stressors in under a minute.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/40">
            <HeartPulse className="h-5 w-5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              02. Guided Routine
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Receive a tailored mindfulness or breathing routine with a visual pacing timer and accessible controls.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/40">
            <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              03. Calm Companion &amp; Trends
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Chat safely with Calm Companion for psychoeducation or inspect your 7-day stress and sleep trend locally.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Privacy &amp; Data Handling
            </h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                No personal identifiers:
              </strong>{' '}
              We never ask for real names, student IDs, employee numbers, or email addresses.
            </li>
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Local browser storage:
              </strong>{' '}
              Your stress history and sample demo logs stay inside your browser’s localStorage. Use “Clear my data” in History at any time to erase them immediately.
            </li>
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Server-mediated AI requests:
              </strong>{' '}
              Requests to Calm Companion pass through secure server endpoints so credentials stay protected on the server.
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-violet-700 dark:text-violet-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Important Limitations
            </h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Not a medical or emergency service:
              </strong>{' '}
              Psychological Check-up does not provide medical advice, psychiatric diagnosis, therapy, or emergency intervention.
            </li>
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                AI psychoeducation boundaries:
              </strong>{' '}
              Calm Companion offers general mindfulness and stress-management guidance and can make mistakes.
            </li>
            <li>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Direct human support:
              </strong>{' '}
              Select “Need help now?” in the header at any time for verified 24/7 hotlines and campus counseling reminders.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
