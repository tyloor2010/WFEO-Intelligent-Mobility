export const SITE_NAME = 'WFEO | Intelligent Mobility';
export const SITE_TITLE = 'WFEO | Intelligent Mobility Platform';
export const SITE_DESCRIPTION =
  'An integrated, engineering-led mobility platform for sustainable journeys, traffic intelligence, road safety, road monitoring, and fleet optimization.';

// Verified current production URL. Set VITE_SITE_URL to use a future custom domain.
export const DEFAULT_SITE_URL = 'https://homepage-redesign.replit.app';

export function resolveSiteUrl(override?: string): string {
  const value = override?.trim() || DEFAULT_SITE_URL;
  const url = new URL(value);

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('VITE_SITE_URL must use an http or https URL.');
  }

  return url.toString().replace(/\/+$/, '');
}
