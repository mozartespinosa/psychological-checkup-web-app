/**
 * Editable crisis pre-check keyword and phrase list (English, Filipino/Tagalog, and Bisaya).
 * Used synchronously in both the browser (before network calls) and the server (before Gemini calls).
 *
 * NOTE FOR MAINTAINERS: Please have native Cebuano speakers review and extend
 * the Cebuano/Bisaya phrases and filler words in this file regularly to ensure
 * natural phrasing, regional variants, and high recall without false positives.
 */
export const CRISIS_KEYWORDS: readonly string[] = [
  // English
  'suicide',
  'suicidal',
  'kill myself',
  'killing myself',
  'end my life',
  'end it all',
  'want to die',
  'wanna die',
  'wish i was dead',
  'wish i were dead',
  'better off dead',
  "don't want to be here",
  'dont want to be here',
  'do not want to be here',
  "don't wanna be here",
  'dont wanna be here',
  'do not wanna be here',
  "don't want to live",
  'dont want to live',
  'do not want to live',
  "don't wanna live",
  'dont wanna live',
  'do not wanna live',
  'no reason to live',
  'self-harm',
  'self harm',
  'hurt myself',
  'harm myself',
  'cut myself',
  'cutting myself',
  'overdose',
  'hang myself',
  'jump off a bridge',
  'jump off a building',
  'jump off the roof',

  // Filipino / Tagalog
  'magpakamatay',
  'magpapakamatay',
  'gusto ko nang mamatay',
  'gusto ko na mamatay',
  'gusto nang mamatay',
  'ayoko nang mabuhay',
  'ayoko na mabuhay',
  'ayaw ko nang mabuhay',
  'wala nang pag-asa',
  'wala nang pag asa',
  'walang pag-asa',
  'patay na lang ako',
  'mamatay na lang ako',
  'tapusin ang buhay',
  'tapusin na lahat',
  'saktan ang sarili',
  'sinasaktan ang sarili',

  // Bisaya / Cebuano
  'maghikog',
  'pagpakamatay',
  'magpakamatay ko',
  'gusto na ko mamatay',
  'gusto na kong mamatay',
  'gusto ko mamatay',
  'patay na lang ko',
  'mamatay na lang ko',
  'ayaw na nako mabuhi',
  'ayaw na ko mabuhi',
  'wala nay paglaom',
  'wala na koy paglaom',
  'wala nay pulos akong kinabuhi',
  'wala nay pulos ang akong kinabuhi',
  'kapoy na mabuhi',
  'dili na ko gusto mabuhi',
  'di na ko gusto mabuhi',
  'sakitan akong kaugalingon',
];

function normalizeForCrisisCheck(input: string): string {
  return input
    .toLowerCase()
    .replace(/['\u2018\u2019\u02bc]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const CRISIS_MATCHERS: ReadonlyArray<{ keyword: string; regex: RegExp }> = CRISIS_KEYWORDS.map(
  (keyword) => {
    const normalized = normalizeForCrisisCheck(keyword);
    const pattern = escapeRegExp(normalized).replace(/ /g, '\\s+');
    return {
      keyword,
      regex: new RegExp(`(?:^|[^\\p{L}\\p{N}])${pattern}(?=$|[^\\p{L}\\p{N}])`, 'u'),
    };
  },
);

// Flexible Cebuano/Bisaya pattern: "gusto" or "buot" within up to 4 filler words of "mamatay"
const CEBUANO_FILLER_WORD = '(?:na|ko|nako|lang|gyud|jud|kaayo|nang|kong|ako|pa|man|ra|unta)';
const CEBUANO_WANT_TO_DIE_REGEX = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])((?:gusto|buot)(?:\\s+${CEBUANO_FILLER_WORD}){0,4}\\s+mamatay)(?=$|[^\\p{L}\\p{N}])`,
  'u',
);

export function findMatchedCrisisKeyword(text: string | null | undefined): string | null {
  if (!text) return null;
  const normalized = normalizeForCrisisCheck(text);
  if (!normalized) return null;

  for (const matcher of CRISIS_MATCHERS) {
    if (matcher.regex.test(normalized)) {
      return matcher.keyword;
    }
  }

  const cebuanoMatch = CEBUANO_WANT_TO_DIE_REGEX.exec(normalized);
  if (cebuanoMatch) {
    return cebuanoMatch[1];
  }

  return null;
}

export function matchesCrisisKeywords(text: string | null | undefined): boolean {
  return findMatchedCrisisKeyword(text) !== null;
}
