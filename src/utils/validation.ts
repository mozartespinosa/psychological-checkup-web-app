export interface ValidationErrors {
  stressLevel?: string;
  sleepHours?: string;
  note?: string;
  mood?: string;
}

export interface CheckinFormInput {
  stressLevel: number;
  sleepHours: string | number;
  note: string;
  mood: string;
}

export function validateCheckinInput(input: CheckinFormInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (
    typeof input.stressLevel !== 'number' ||
    Number.isNaN(input.stressLevel) ||
    input.stressLevel < 1 ||
    input.stressLevel > 10
  ) {
    errors.stressLevel = 'Please choose a stress level between 1 and 10.';
  }

  const parsedSleep =
    typeof input.sleepHours === 'number'
      ? input.sleepHours
      : input.sleepHours.trim() === ''
        ? NaN
        : Number(input.sleepHours);

  if (Number.isNaN(parsedSleep) || parsedSleep < 0 || parsedSleep > 24) {
    errors.sleepHours = 'Hours of sleep must be a number between 0 and 24.';
  }

  if (typeof input.note === 'string' && input.note.length > 500) {
    errors.note = `Your reflection note is ${input.note.length} characters. Please keep it within 500 characters.`;
  }

  if (!input.mood || !input.mood.trim()) {
    errors.mood = 'Please select the mood that best describes how you feel today.';
  }

  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}
