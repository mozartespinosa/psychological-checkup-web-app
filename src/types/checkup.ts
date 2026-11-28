export type UserRole = 'student' | 'staff';

export type AppView = 'home' | 'checkin' | 'chat' | 'history' | 'about';

export type ResponseType =
  | 'routine'
  | 'crisis_escalation'
  | 'clarification_needed'
  | 'out_of_scope';

export interface RoutineStep {
  step_number?: number;
  title?: string;
  instruction: string;
  duration_seconds: number;
  breath_cue?: 'inhale' | 'hold' | 'exhale' | 'rest';
}

export interface RoutineData {
  title: string;
  technique?: string;
  duration_minutes: number;
  safety_note?: string;
  steps: RoutineStep[];
}

export interface RoutineResponse {
  response_type?: ResponseType;
  escalate?: boolean;
  recommend_professional_care?: boolean;
  message?: string;
  routine?: RoutineData | null;
  crisis_resources?: string[];
  safety_note?: string;
  follow_up_question?: string;
  non_clinical_reminder?: string;
  showCrisisModal?: boolean;
  reason?: string;
}

export interface CheckinPayload {
  role: UserRole;
  stressLevel: number;
  mood: string;
  sleepHours: number;
  stressors: string[];
  note: string;
}

export interface StressLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
  role: UserRole;
  stressLevel: number;
  mood: string;
  sleepHours: number;
  stressors: string[];
  note: string;
  isSample?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  error?: boolean;
}
