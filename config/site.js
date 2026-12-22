// Site-wide settings.
// Public address, no trailing slash. BISTRA_SITE_URL overrides it.
export const SITE_URL = (process.env.BISTRA_SITE_URL ?? 'https://bistra.opsbuilt.workers.dev').replace(/\/$/, '');

// Until launch (Phase 7) search engines are told to stay away.
export const LIVE = false;

// Who runs the site, as named on the legal pages (a handle, never a real name).
export const OPERATOR = 'opsbuilt';

// Contact for privacy and other questions, shown on the privacy and terms pages. BISTRA_CONTACT_EMAIL overrides it.
export const CONTACT_EMAIL = process.env.BISTRA_CONTACT_EMAIL ?? 'opsbuilt26@gmail.com';

// Date of the latest change to the privacy page, the terms or the licences page. Update it with every change to them.
export const LEGAL_UPDATED = '2026-12-22';

// A release build: on Cloudflare (Workers Builds sets WORKERS_CI=1) or with BISTRA_RELEASE=1.
export const IS_RELEASE = process.env.WORKERS_CI === '1' || process.env.BISTRA_RELEASE === '1';

/** What still stops the launch. A release build (and a live site) stops while this is not empty. */
export function launchProblems() {
  const problems = [];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(CONTACT_EMAIL)) problems.push('CONTACT_EMAIL in config/site.js is not a real email address (the privacy page needs one).');
  return problems;
}
