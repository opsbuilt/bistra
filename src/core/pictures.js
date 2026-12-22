// Every picture and icon, drawn as simple shapes on a 48 × 48 grid.
// Pictures must be recognisable by outline alone: colour only decorates (class "p1".."p6").
import { svg } from './dom.js';
import { t } from './i18n.js';

const path = (d, cls = '') => ['path', { d, class: cls }];
const circle = (cx, cy, r, cls = '') => ['circle', { cx, cy, r, class: cls }];
const round = (n) => Math.round(n * 100) / 100;

/** Star with any number of points. */
function starPath(points, outer, inner) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${i ? 'L' : 'M'}${round(24 + r * Math.cos(a))} ${round(24 + r * Math.sin(a))}`;
  }).join('') + 'z';
}

const DRAWINGS = {
  sun: [path(starPath(8, 21, 13), 'p4'), circle(24, 24, 7, 'light')],
  moon: [path('M29 5a19 19 0 1 0 14 27A17 17 0 0 1 29 5z', 'p1')],
  star: [path(starPath(5, 21, 9.5), 'p4')],
  heart: [path('M24 42C10 32 4 25 4 17a10 10 0 0 1 20-3.500a10 10 0 0 1 20 3.500c0 8-6 15-20 25z', 'p5')],
  leaf: [path('M8 40C5 18 20 7 42 6c1 23-10 37-34 34z', 'p6'), path('M7 41L30 18', 'line')],
  drop: [path('M24 4c9 11 14 18 14 25a14 14 0 0 1-28 0c0-7 5-14 14-25z', 'p1')],
  cloud: [path('M14 38a10 10 0 0 1-1.500-19.900a12.500 12.500 0 0 1 23.500-1.600A11 11 0 0 1 35 38z', 'p1')],
  fish: [path('M4 24c7-13 22-15 31-3l9-9v24l-9-9c-9 12-24 10-31-3z', 'p2'), circle(14, 22, 2.5, 'light')],
  house: [path('M24 5L4 23h6v19h28V23h6z', 'p2'), path('M20 42V30h8v12z', 'light')],
  boat: [path('M5 31h38l-7 11H12z', 'p3'), path('M26 5v22h16z', 'p1'), path('M22 12v15H10z', 'p1')],
  tree: [path('M21 32h6v12h-6z', 'p4'), path('M24 3l13 17h-6l9 13H8l9-13h-6z', 'p6')],
  mushroom: [path('M17 25h14l2 18H15z', 'p4'), path('M4 27C4 14 12 6 24 6s20 8 20 21z', 'p5'), circle(17, 17, 3, 'light'), circle(30, 15, 3.5, 'light')],
  cup: [path('M7 13h27v18a10 10 0 0 1-10 10h-7A10 10 0 0 1 7 31z', 'p3'), path('M34 18h3a5.500 5.500 0 0 1 0 12h-3', 'line line--thick')],
  bell: [path('M24 4c9 0 13 8 13 17 0 8 2 11 5 14H6c3-3 5-6 5-14 0-9 4-17 13-17z', 'p4'), path('M18 38h12a6 6 0 0 1-12 0z', 'p2')],

  circle: [circle(24, 24, 18, 'p1')],
  ring: [circle(24, 24, 15, 'ring s2')],
  square: [path('M8 8h32v32H8z', 'p3')],
  diamond: [path('M24 4l17 20-17 20L7 24z', 'p6')],
  triangle: [path('M24 6l20 35H4z', 'p4')],
  cross: [path('M18 6h12v12h12v12H30v12H18V30H6V18h12z', 'p5')],
  hexagon: [path('M14 7h20l10 17-10 17H14L4 24z', 'p1')],
  half: [path('M5 33a19 19 0 0 1 38 0z', 'p2')],
  spark: [path(starPath(4, 21, 7), 'p3')],
  hourglass: [path('M8 6h32L28 24l12 18H8l12-18z', 'p6')],
  bars: [path('M6 7h36v8H6zM6 20h36v8H6zM6 33h36v8H6z', 'p4')],
  arrow: [path('M24 5l18 19H31v19H17V24H6z', 'p5')],
  wave: [path('M4 28c7-14 13-14 20-5s13 9 20-5', 'line line--wave')],
  dots: [circle(13, 13, 7, 'p2'), circle(35, 13, 7, 'p2'), circle(13, 35, 7, 'p2'), circle(35, 35, 7, 'p2')],
};

// Expert cards: stars that differ only in points and filling.
export const STAR_POINTS = [3, 4, 5, 6, 8, 12];
for (const points of STAR_POINTS) {
  const d = starPath(points, 19, points === 12 ? 13.5 : 9);
  DRAWINGS[`full-${points}`] = [path(d, 'p3')];
  DRAWINGS[`open-${points}`] = [path(d, 'ring s3')];
}

export const PICTURE_SETS = {
  pictures: ['sun', 'moon', 'star', 'heart', 'leaf', 'drop', 'cloud', 'fish', 'house', 'boat', 'tree', 'mushroom', 'cup', 'bell'],
  shapes: ['circle', 'ring', 'square', 'diamond', 'triangle', 'cross', 'hexagon', 'half', 'spark', 'hourglass', 'bars', 'arrow', 'wave', 'dots'],
  lookalikes: STAR_POINTS.flatMap((points) => [`full-${points}`, `open-${points}`]),
};

export const picture = (id) => svg('0 0 48 48', DRAWINGS[id], 'picture');

/** Name for screen readers. */
export function pictureName(id) {
  const [kind, points] = id.split('-');
  return points ? t(`pictures.${kind}Star`, { n: Number(points) }) : t(`pictures.${id}`);
}

const ICONS = {
  memory: 'M4 7h9v13H4zM11 4h9v13h-4',
  attention: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5',
  spatial: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z',
  maths: 'M4 8h7M7.500 4.500v7M14 8h6M4.500 14.500l5 5M9.500 14.500l-5 5M14 15.500h6M14 19h6',
  logic: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',
  words: 'M4 19L9.500 5L15 19M6 14.500h7M17 12h4M19 10v9',
  back: 'M15 5l-7 7 7 7',
  help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.01',
  pause: 'M9 6v12M15 6v12',
  settings: 'M4 7h9M17 7h3M15 4.500v5M4 17h3M11 17h9M9 14.500v5',
  sound: 'M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  stats: 'M5 20v-8M12 20V5M19 20v-11M3 20h18',
};

export const icon = (id) => svg('0 0 24 24', [['path', { d: ICONS[id] }]], 'icon');
export { ICONS };
