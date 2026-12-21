// Site-wide settings.
// Public address, no trailing slash. BISTRA_SITE_URL overrides it.
export const SITE_URL = (process.env.BISTRA_SITE_URL ?? 'https://bistra.opsbuilt.workers.dev').replace(/\/$/, '');

// Until launch (Phase 7) search engines are told to stay away.
export const LIVE = false;
