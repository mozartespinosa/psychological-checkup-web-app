import type { UserRole } from '../types/checkup';

export interface MoodOption {
  id: string;
  emoji: string;
  label: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'Calm', emoji: '😌', label: 'Calm' },
  { id: 'Okay', emoji: '🙂', label: 'Okay' },
  { id: 'Tired', emoji: '😴', label: 'Tired' },
  { id: 'Anxious', emoji: '😟', label: 'Anxious' },
  { id: 'Overwhelmed', emoji: '😣', label: 'Overwhelmed' },
  { id: 'Hopeful', emoji: '🌱', label: 'Hopeful' },
];

export const STRESSOR_OPTIONS: string[] = [
  'Exams',
  'Deadlines',
  'Workload',
  'Finances',
  'Relationships',
  'Health',
  'Other',
];

export const QUICK_REPLY_CHIPS: Record<UserRole, string[]> = {
  student: [
    'I have an exam coming up and feel tense',
    'Guide me through a 2-minute breathing reset',
    'I have trouble sleeping before deadlines',
    'How can I stop procrastinating when overwhelmed?',
  ],
  staff: [
    'Back-to-back classes and admin tasks are draining me',
    'Guide me through a quick desk reset',
    'How do I unwind after a demanding workday?',
    'Share a short grounding exercise between meetings',
  ],
};
