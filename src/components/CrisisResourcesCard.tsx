import { Phone, Building2, HeartHandshake } from 'lucide-react';
import { CRISIS_RESOURCES } from '../constants/crisisResources';

interface CrisisResourcesCardProps {
  supportiveLead?: string;
}

export function CrisisResourcesCard({ supportiveLead }: CrisisResourcesCardProps) {
  return (
    <section
      aria-label="Crisis support resources"
      className="rounded-3xl border border-teal-200 bg-white p-6 text-slate-900 shadow-sm dark:border-teal-900/60 dark:bg-slate-900 dark:text-slate-100 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
          <HeartHandshake className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {CRISIS_RESOURCES.heading}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {supportiveLead || CRISIS_RESOURCES.intro}
          </p>
        </div>
      </div>

      <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {CRISIS_RESOURCES.hotlines.map((hotline) => (
          <div
            key={hotline.id}
            className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
          >
            <div className="max-w-md">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {hotline.name}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {hotline.description}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {hotline.numbers.map((num) => (
                <a
                  key={num.tel}
                  href={`tel:${num.tel}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 font-mono text-sm font-semibold tabular-nums text-teal-900 transition-colors hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{num.label}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl bg-violet-50/70 p-4 dark:bg-violet-950/30">
        <Building2
          className="mt-0.5 h-5 w-5 shrink-0 text-violet-700 dark:text-violet-300"
          aria-hidden="true"
        />
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {CRISIS_RESOURCES.campusReminder.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {CRISIS_RESOURCES.campusReminder.detail}
          </p>
        </div>
      </div>
    </section>
  );
}
