export interface CrisisHotline {
  id: string;
  name: string;
  description: string;
  numbers: Array<{
    label: string;
    tel: string;
  }>;
}

export const CRISIS_RESOURCES = {
  heading: 'Immediate Support & Crisis Resources',
  intro:
    'You do not have to carry heavy moments alone. If you feel overwhelmed, unsafe, or in immediate distress, please reach out directly to a trained responder.',
  hotlines: [
    {
      id: 'ncmh',
      name: 'NCMH Crisis Hotline',
      description: 'Free, confidential 24/7 crisis support and mental health referral.',
      numbers: [
        { label: '1553 (landline, toll-free)', tel: '1553' },
        { label: '1800-1888-1553', tel: '180018881553' },
        { label: '0919-057-1553 (Smart/TNT)', tel: '09190571553' },
        { label: '0917-899-8727 (Globe/TM)', tel: '09178998727' },
        { label: '0966-351-4518 (Globe/TM)', tel: '09663514518' },
      ],
    },
    {
      id: 'hopeline',
      name: 'Hopeline PH',
      description: '24/7 confidential emotional support and crisis intervention.',
      numbers: [
        { label: '0917-558-4673 (Globe/TM)', tel: '09175584673' },
        { label: '0918-873-4673 (Smart/Sun/TNT)', tel: '09188734673' },
        { label: '2919 (toll-free for Globe and TM)', tel: '2919' },
      ],
    },
    {
      id: 'tawag-paglaum',
      name: 'Tawag Paglaum (Centro Bisaya, Cebu)',
      description: '24/7 crisis support and emotional helpline in Cebu and Visayas.',
      numbers: [
        { label: '0939-937-5433 (Smart/Sun)', tel: '09399375433' },
        { label: '0927-654-1629 (Globe/TM)', tel: '09276541629' },
      ],
    },
    {
      id: 'emergency',
      name: 'Emergency',
      description: 'For urgent medical, safety, or life-threatening emergencies.',
      numbers: [{ label: '911 for emergencies', tel: '911' }],
    },
  ] as CrisisHotline[],
  campusReminder: {
    title: 'Campus Guidance & Counseling',
    detail:
      'Students and university staff can also connect with your campus Guidance & Counseling Center, Student Wellness Office, or Human Resources Employee Assistance Program for free, confidential campus support.',
  },
} as const;
