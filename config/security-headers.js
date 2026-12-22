// Security headers for every response. scripts/build-pages.js writes them to public/_headers for Cloudflare;
// vite.config.js sends the same ones from `npm run preview`, so they are tested before launch.
import { LIVE } from './site.js';

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export const HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  ...(LIVE ? {} : { 'X-Robots-Tag': 'noindex, nofollow' }),
};

/** Cloudflare _headers file. */
export function headersFile() {
  const lines = ['/*', ...Object.entries(HEADERS).map(([name, value]) => `  ${name}: ${value}`)];
  return [...lines, '', '/assets/*', '  Cache-Control: public, max-age=31536000, immutable', '', '/sw.js', '  Cache-Control: no-cache', ''].join('\n');
}
