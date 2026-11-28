import type { StressLogEntry, UserRole } from '../types/checkup';

const HISTORY_STORAGE_KEY = 'psych_checkup_history_v1';
const ROLE_STORAGE_KEY = 'psych_checkup_role_v1';
const THEME_STORAGE_KEY = 'psych_checkup_theme_v1';

function formatDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createFictionalSampleHistory(role: UserRole = 'student'): StressLogEntry[] {
  if (role === 'staff') {
    return [
      {
        id: 'sample-6',
        date: formatDateOffset(6),
        createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 6,
        mood: 'Tired',
        sleepHours: 6.5,
        stressors: ['Workload', 'Deadlines'],
        note: 'Sample entry: Prepared syllabus revisions and caught up on committee notes.',
        isSample: true,
      },
      {
        id: 'sample-5',
        date: formatDateOffset(5),
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 7,
        mood: 'Anxious',
        sleepHours: 6,
        stressors: ['Workload', 'Other'],
        note: 'Sample entry: Back-to-back afternoon consultations with students.',
        isSample: true,
      },
      {
        id: 'sample-4',
        date: formatDateOffset(4),
        createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 5,
        mood: 'Okay',
        sleepHours: 7,
        stressors: ['Deadlines'],
        note: 'Sample entry: Took a quiet 15-minute courtyard walk after lunch.',
        isSample: true,
      },
      {
        id: 'sample-3',
        date: formatDateOffset(3),
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 6,
        mood: 'Tired',
        sleepHours: 6,
        stressors: ['Workload', 'Health'],
        note: 'Sample entry: Mild shoulder tension from grading late.',
        isSample: true,
      },
      {
        id: 'sample-2',
        date: formatDateOffset(2),
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 4,
        mood: 'Calm',
        sleepHours: 7.5,
        stressors: ['Other'],
        note: 'Sample entry: Wrapped up reports ahead of schedule.',
        isSample: true,
      },
      {
        id: 'sample-1',
        date: formatDateOffset(1),
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        role: 'staff',
        stressLevel: 5,
        mood: 'Hopeful',
        sleepHours: 7,
        stressors: ['Workload'],
        note: 'Sample entry: Breathing reset helped before morning lecture.',
        isSample: true,
      },
      {
        id: 'sample-0',
        date: formatDateOffset(0),
        createdAt: new Date().toISOString(),
        role: 'staff',
        stressLevel: 4,
        mood: 'Calm',
        sleepHours: 7.5,
        stressors: ['Deadlines'],
        note: 'Sample entry: Steady pacing through today’s advising hours.',
        isSample: true,
      },
    ];
  }

  return [
    {
      id: 'sample-6',
      date: formatDateOffset(6),
      createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 7,
      mood: 'Anxious',
      sleepHours: 5.5,
      stressors: ['Exams', 'Deadlines'],
      note: 'Sample entry: Studying for midterm quiz while balancing lab write-up.',
      isSample: true,
    },
    {
      id: 'sample-5',
      date: formatDateOffset(5),
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 8,
      mood: 'Overwhelmed',
      sleepHours: 5,
      stressors: ['Exams', 'Workload'],
      note: 'Sample entry: Felt stretched thin before group presentation.',
      isSample: true,
    },
    {
      id: 'sample-4',
      date: formatDateOffset(4),
      createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 6,
      mood: 'Tired',
      sleepHours: 6.5,
      stressors: ['Workload', 'Finances'],
      note: 'Sample entry: Finished the presentation and rested after class.',
      isSample: true,
    },
    {
      id: 'sample-3',
      date: formatDateOffset(3),
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 5,
      mood: 'Okay',
      sleepHours: 7,
      stressors: ['Deadlines'],
      note: 'Sample entry: Broke my reading list into 25-minute blocks.',
      isSample: true,
    },
    {
      id: 'sample-2',
      date: formatDateOffset(2),
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 4,
      mood: 'Calm',
      sleepHours: 8,
      stressors: ['Relationships'],
      note: 'Sample entry: Caught up with friends over lunch and felt lighter.',
      isSample: true,
    },
    {
      id: 'sample-1',
      date: formatDateOffset(1),
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      role: 'student',
      stressLevel: 5,
      mood: 'Hopeful',
      sleepHours: 7.5,
      stressors: ['Exams'],
      note: 'Sample entry: Practiced box breathing before evening review.',
      isSample: true,
    },
    {
      id: 'sample-0',
      date: formatDateOffset(0),
      createdAt: new Date().toISOString(),
      role: 'student',
      stressLevel: 4,
      mood: 'Calm',
      sleepHours: 7.5,
      stressors: ['Deadlines'],
      note: 'Sample entry: Feeling grounded and ready for today’s classes.',
      isSample: true,
    },
  ];
}

export function loadStressHistory(defaultRole: UserRole = 'student'): StressLogEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === null) {
      const seeded = createFictionalSampleHistory(defaultRole);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveStressHistory(entries: StressLogEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function appendStressEntry(entry: StressLogEntry): StressLogEntry[] {
  const existing = loadStressHistory(entry.role);
  const updated = [...existing, entry].sort((a, b) => a.date.localeCompare(b.date));
  saveStressHistory(updated);
  return updated;
}

export function clearStressHistory(): StressLogEntry[] {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([]));
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function restoreSampleHistory(role: UserRole): StressLogEntry[] {
  const seeded = createFictionalSampleHistory(role);
  saveStressHistory(seeded);
  return seeded;
}

export function loadSavedRole(): UserRole {
  try {
    const val = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return val === 'staff' ? 'staff' : 'student';
  } catch {
    return 'student';
  }
}

export function saveRole(role: UserRole): void {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'dark' || val === 'light') return val;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function computeHistoryStats(entries: StressLogEntry[]) {
  if (entries.length === 0) {
    return {
      past7Days: [] as Array<{ date: string; label: string; entry: StressLogEntry | null }>,
      averageStress: null as number | null,
      averageSleep: null as number | null,
      streakCount: 0,
      hasSampleData: false,
    };
  }

  // Group by date, taking the latest entry for each day
  const byDate = new Map<string, StressLogEntry>();
  for (const item of entries) {
    const prev = byDate.get(item.date);
    if (!prev || item.createdAt >= prev.createdAt) {
      byDate.set(item.date, item);
    }
  }

  const past7Days: Array<{ date: string; label: string; entry: StressLogEntry | null }> = [];
  for (let i = 6; i >= 0; i--) {
    const dateStr = formatDateOffset(i);
    const d = new Date(`${dateStr}T12:00:00`);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    past7Days.push({
      date: dateStr,
      label,
      entry: byDate.get(dateStr) ?? null,
    });
  }

  const last7Entries = past7Days
    .map((d) => d.entry)
    .filter((e): e is StressLogEntry => e !== null);

  const averageStress =
    last7Entries.length > 0
      ? Number(
          (
            last7Entries.reduce((sum, e) => sum + e.stressLevel, 0) /
            last7Entries.length
          ).toFixed(1),
        )
      : null;

  const averageSleep =
    last7Entries.length > 0
      ? Number(
          (
            last7Entries.reduce((sum, e) => sum + e.sleepHours, 0) /
            last7Entries.length
          ).toFixed(1),
        )
      : null;

  // Compute consecutive daily check-in streak ending today (or yesterday if not logged today yet)
  let streakCount = 0;
  const startOffset = byDate.has(formatDateOffset(0)) ? 0 : 1;
  for (let offset = startOffset; offset < 365; offset++) {
    if (byDate.has(formatDateOffset(offset))) {
      streakCount++;
    } else {
      break;
    }
  }

  return {
    past7Days,
    averageStress,
    averageSleep,
    streakCount,
    hasSampleData: entries.some((e) => e.isSample),
  };
}
