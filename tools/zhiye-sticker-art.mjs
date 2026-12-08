// Original die-cut stationery illustrations for the Zhiye shell. Coordinates use a 64px grid.
const cocoa = '#66574e';
const vanilla = '#fff0d5';
const mint = '#b9dcc8';
const matcha = '#c6daa4';
const peach = '#f3b8a3';
const honey = '#ffd18b';
const lilac = '#d1c4e8';
const sky = '#bbd8e8';
const lake = '#6b968e';
const blush = '#dc8b85';

const piece = (d, fill, stroke = cocoa) => ({ element: 'path', geometry: `d="${d}"`, fill, stroke });
const box = (x, y, width, height, radius, fill, stroke = cocoa) => ({
  element: 'rect', geometry: `x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"`, fill, stroke
});
const circle = (x, y, radius, fill, stroke = cocoa) => ({
  element: 'circle', geometry: `cx="${x}" cy="${y}" r="${radius}"`, fill, stroke
});
const wash = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color = cocoa, width = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, radius, color = cocoa) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;
const face = (x, y) => dot(x - 4, y, 1.25) + dot(x + 4, y, 1.25) +
  line(`M${x - 1.7} ${y + 3}q1.7 1.8 3.4 0`, cocoa, 1.35) + dot(x - 7, y + 2.7, 1.65, blush) + dot(x + 7, y + 2.7, 1.65, blush);
const star = 'M32 12L36 21L46 22L38 29L40 39L32 34L23 39L25 29L18 22L28 21Z';

export const artwork = {
  start: {
    shapes: [piece('M32 43C18 44 9 36 9 26C9 18 15 13 21 14C27 12 29 17 32 20C34 16 39 12 46 15C53 16 56 23 54 30C52 39 43 43 35 44L34 55Q32 58 29 55L31 44Z', honey)],
    details: wash('M12 25Q16 17 26 18Q19 22 18 28L14 31Z', '#ffe4a8') + line('M32 44Q27 36 19 31M34 43Q40 37 45 33', '#bb8657', 1.5) + face(32, 29)
  },
  thispc: {
    shapes: [piece('M25 39H39L41 48H46Q50 48 49 53H16Q14 48 19 48H23Z', peach), box(8, 12, 48, 33, 10, vanilla), box(13, 17, 38, 22, 6, mint)],
    details: wash('M14 33L22 25L29 31L37 25L50 34V37H14Z', matcha) + dot(41, 23, 3, honey) + face(31, 32)
  },
  projects: {
    shapes: [piece('M8 22Q8 17 13 17H25L30 22H51Q56 22 56 27V45Q56 50 51 50H13Q8 50 8 45Z', honey), box(32, 12, 14, 20, 3, mint),
      piece('M8 30Q8 27 13 27H54L50 48Q49 52 44 52H15Q11 52 10 48Z', '#f8c895')],
    details: face(31, 38) + line('M39 18H43M39 22H43', '#7b9780', 1.35) + line('M15 30H24', '#ffe5b4', 2)
  },
  about: {
    shapes: [piece('M13 49Q17 39 30 38Q46 38 51 49Q47 56 33 56Q19 56 13 49Z', mint),
      piece('M15 28Q13 14 24 11Q33 7 42 12Q52 18 49 32Q50 48 33 50Q16 48 15 28Z', '#f6d8b9'),
      piece('M12 29Q10 17 20 12Q25 6 32 10Q43 5 50 16Q54 21 50 31L44 27L42 30L37 25L31 28L28 23L21 31L18 27L13 32Z', '#b0c0a4')],
    details: line('M20 19Q24 14 29 15M40 14Q44 15 46 19', '#dbe6c6', 2) + face(32, 36) +
      wash('M19 24Q13 19 17 17Q20 15 22 19Q26 16 28 19Q30 23 25 24Q25 30 22 28Q20 29 19 24Z', honey) + dot(22.5, 22, 1.2, '#a48160')
  },
  skills: {
    shapes: [piece('M21 16L19 10Q23 7 27 9L29 16H38L42 10Q46 8 48 12L45 20Q52 25 52 36Q52 49 39 52H25Q12 49 12 36Q12 26 19 22Z', lilac), box(19, 25, 26, 19, 7, sky)],
    details: line('M15 34H8M15 42H9M49 34H56M49 42H55', '#957db0', 2.5) + line('M27 30L23 34L27 38M37 30L41 34L37 38', cocoa, 2) + dot(32, 39, 1.15, blush)
  },
  contact: {
    shapes: [piece('M17 15L42 10Q47 9 48 14L52 34L22 41L15 20Q13 16 17 15Z', mint), box(9, 21, 46, 30, 7, peach)],
    details: line('M11 25L32 39L53 25M12 46L22 36M51 46L42 37', '#af7467', 2) +
      wash('M32 45Q23 39 27 35Q30 32 32 36Q35 32 38 35Q42 39 32 45Z', '#de8383') + dot(30, 37, .9, vanilla)
  },
  cv: {
    shapes: [box(14, 13, 36, 42, 8, vanilla), box(24, 8, 16, 9, 3, lilac), circle(26, 30, 7, peach), piece('M20 34Q26 29 32 34Q28 38 25 38Q22 37 20 34Z', mint)],
    details: line('M36 27H43M36 32H43M22 43H43M22 47H36', '#9f8c74', 2) + dot(26, 28.5, 2.2, '#c28777')
  },
  notepad: {
    shapes: [piece('M17 12H46Q50 12 50 17V42L38 54H18Q12 54 12 48V17Q12 12 17 12Z', vanilla), piece('M38 54V44Q38 42 41 42H50Z', peach)],
    details: line('M19 16V10M28 16V10M37 16V10M45 16V10', '#b8786b', 2.4) + line('M20 26H42M20 32H39M20 38H31', '#99ac86', 2) +
      wash('M25 48Q17 45 21 41Q24 40 25 43Q28 40 30 42Q33 45 25 48Z', peach)
  },
  photos: {
    shapes: [piece('M16 17L47 10Q51 9 53 15L58 41L22 49L12 23Q11 18 16 17Z', lilac), box(8, 21, 42, 32, 6, vanilla), box(12, 25, 34, 20, 3, sky, '#859eb0')],
    details: wash('M12 44L21 33L27 40L33 36L46 43V45H12Z', matcha) + dot(36, 30, 4, honey) + line('M19 48H27', '#cba487', 1.5)
  },
  terminal: {
    shapes: [piece('M7 23Q7 15 16 14L47 11Q56 11 57 20L57 42Q57 50 49 51L16 54Q7 54 7 46Z', lilac), box(12, 18, 40, 30, 7, '#607b7b')],
    details: line('M20 27L27 33L20 39M32 39H43', vanilla, 3.1) + dot(17, 22, 1.3, peach) + dot(21, 22, 1.3, honey)
  },
  settings: {
    shapes: [piece('M24 15Q26 7 33 8Q41 8 42 17Q50 14 54 21Q58 28 51 33Q57 40 52 46Q48 52 40 48Q40 57 32 57Q23 57 23 49Q15 52 10 45Q6 39 13 33Q6 28 10 21Q14 15 24 15Z', peach), circle(32, 32, 12, honey)],
    details: line('M28 12Q34 10 38 14M18 18Q13 20 13 23', '#fce0cb', 2) + face(32, 30)
  },
  recycle: {
    shapes: [piece('M17 21H48L44 48Q43 54 38 54H25Q20 54 19 48Z', mint), box(13, 17, 38, 9, 4, vanilla), piece('M25 18Q23 9 30 9Q37 9 39 18Z', matcha)],
    details: line('M24 38L30 31L34 34M36 33L41 40L36 45M36 45H28L25 42', '#61816f', 2.9) + line('M18 20H26', '#fff9e8', 1.65)
  },
  tingchao: {
    shapes: [piece('M12 34V28Q12 10 31 9Q50 9 52 27V35H45V28Q44 16 31 16Q19 16 19 28V34Z', lilac),
      piece('M9 33Q10 28 17 29Q23 29 23 34V46Q22 52 16 52Q10 51 9 46Z', peach), piece('M45 31Q54 28 56 34V46Q55 52 49 52Q42 51 42 47V35Q42 32 45 31Z', peach), circle(32, 38, 11, mint)],
    details: line('M24 38Q28 34 32 38Q36 42 40 38M27 43Q31 41 35 44', '#55796f', 2) + dot(34, 33, 2.3, honey)
  },
  'frost-atlas': {
    shapes: [piece('M9 22L23 16L36 23L54 16V44L38 52L24 46L9 53Z', vanilla),
      piece('M24 17L36 23L38 52L24 46Z', mint, '#9a9578'), circle(37, 31, 9, '#e8a89b')],
    details: line('M13 41Q18 35 22 38M43 42L50 37', '#a18368', 1.7) + line('M37 25V37M32 28L42 34M42 28L32 34', vanilla, 1.65)
  },
  'liyun-explorer': {
    shapes: [box(26, 7, 12, 11, 4, peach), circle(32, 35, 20, honey), circle(32, 35, 15, vanilla), piece('M39 23L36 37L25 47L28 32Z', lake)],
    details: wash('M39 23L36 37L28 32Z', peach) + dot(32, 35, 2.2, vanilla) + line('M17 34V36M32 47H33M46 34V36', '#c79b72', 1.6)
  },
  'genshin-start': {
    shapes: [piece('M13 23Q16 13 24 12H42Q48 13 52 23L48 50H37V32Q32 29 27 32V50H16Z', vanilla),
      piece('M9 24L18 15L23 19H41L46 15L55 24Q53 29 47 29H17Q11 29 9 24Z', peach)],
    details: line('M13 52H51M18 34V45M46 34V45', '#a0765d', 2) + wash('M28 22H36V26H28Z', honey)
  },
  'genshin-original': {
    shapes: [piece('M15 52V30Q15 13 31 12Q47 13 49 30V52H40V31Q40 22 31 22Q23 22 23 31V52Z', lilac),
      piece('M33 29L40 25L48 46L33 53Z', sky), piece(star, honey)],
    details: line('M16 49H24M41 49H49', '#8f80a3', 1.8) + dot(38, 43, 1.3, cocoa)
  },
  'voxel-campus': {
    shapes: [piece('M33 9L52 19V43L33 55L13 44V20Z', vanilla), piece('M13 20L33 31V55L13 44Z', mint), piece('M33 31L52 19V43L33 55Z', honey)],
    details: line('M23 26V36L32 41M42 26V37L33 42M24 14L42 25', '#8e9471', 1.8) + dot(28, 18, 1.8, peach)
  },
  'liyun-moyuan': {
    shapes: [piece('M17 27H50V50H16Z', vanilla), piece('M9 28Q19 19 21 13Q32 20 43 12Q47 23 56 28Q52 32 47 32H17Q11 32 9 28Z', mint),
      piece('M27 49V38Q33 34 39 38V49Z', peach)],
    details: line('M12 52H53M24 24Q32 26 44 23', '#897860', 2) + dot(33, 41, 1.2, cocoa) + wash('M21 39H25V45H21Z', matcha)
  },
  'zhuiguang-memory': {
    shapes: [piece('M37 23L52 47Q49 53 34 54Q20 53 12 47L26 24Z', '#ffe2a7'),
      piece('M24 27L15 19Q15 14 20 11L30 10L42 20L37 29Q32 33 24 27Z', peach)],
    details: line('M19 16L26 22M36 21L31 28', '#af7766', 1.9) + wash('M32 32L35 39L42 39L37 43L39 50L32 46L26 50L27 43L22 39L29 39Z', '#edaa78')
  },
  'riyun-defense': {
    shapes: [piece('M25 39H39L40 49H45V54H19V49H24Z', honey), box(9, 13, 46, 31, 8, vanilla), box(14, 18, 36, 21, 4, peach, '#ab766c')],
    details: wash('M28 22L40 29L28 36Z', vanilla) + line('M19 39H45', '#efc8a9', 1.4)
  },
  'rpi-task-manager': {
    shapes: [box(26, 8, 12, 12, 3, peach), box(44, 15, 7, 12, 3, honey), circle(32, 35, 19, mint), circle(32, 35, 14, vanilla)],
    details: line('M20 36H25L29 30L34 41L39 32L42 36H45', '#71927b', 2.9) + dot(32, 24, 1.2, blush)
  },
  'wallpaper-driver': {
    shapes: [piece('M9 21Q10 16 15 16L49 13Q55 13 55 19L55 43Q55 49 49 49L15 52Q9 52 9 46Z', peach), box(14, 22, 35, 20, 4, sky), circle(47, 39, 9, mint)],
    details: wash('M15 41L25 29L35 39L42 34L48 39V42H15Z', matcha) + dot(40, 27, 3, honey) + wash('M45 35L51 39L45 43Z', cocoa) + line('M19 19H24M29 18H34', '#ffebc9', 1.6)
  },
  'win11-home': {
    shapes: [piece('M15 28L32 15L49 28V47Q49 53 44 53H20Q15 53 15 47Z', vanilla), piece('M8 28L29 11Q32 8 35 11L56 28L52 33L32 18L12 33Z', peach), box(28, 34, 10, 19, 4, mint)],
    details: wash('M19 33H26V41H19Z', sky) + line('M22 34V40M20 37H25', vanilla, 1.2) + dot(35, 44, 1.1, cocoa)
  },
  'pi-stress': {
    shapes: [piece('M32 20Q23 18 23 10Q29 9 33 16Q36 8 44 9Q45 16 38 21Z', matcha),
      piece('M20 20Q24 16 31 20Q40 16 46 22Q53 29 49 37Q50 46 44 48Q41 54 32 54Q24 53 21 48Q13 47 14 37Q10 29 20 20Z', peach)],
    details: wash('M33 23L25 35H32L29 48L42 33H35Z', honey) + dot(20, 32, 1.5, '#d98681') + dot(43, 45, 1.4, '#d98681')
  },
  'midi-player': {
    shapes: [piece('M9 24Q9 17 16 17L48 14Q55 14 55 20V43Q55 49 49 49L16 52Q9 52 9 46Z', lilac), box(14, 24, 36, 21, 3, vanilla)],
    details: line('M21 25V43M28 25V43M36 25V43M43 25V43', '#b5a5a0', 1.5) + wash('M18 24H23V35H18ZM26 24H31V35H26ZM40 24H45V35H40Z', '#6a6780') + dot(16, 21, 1.4, peach)
  },
  globe: {
    shapes: [circle(32, 31, 19, sky), piece('M17 21L26 15L32 17L32 23L23 29L24 38L17 41L13 32Z', matcha, '#7d9477'), piece('M40 26L48 28L50 39L42 46L36 38Z', mint, '#7d9477'),
      piece('M8 41Q19 46 35 36Q48 28 54 23L57 27Q53 34 38 43Q21 54 9 47Q6 45 8 41Z', honey)],
    details: dot(36, 19, 2, vanilla)
  },
  info: {
    shapes: [piece('M12 18Q16 11 27 11H39Q53 11 54 25V34Q54 46 42 48H28L18 54V46Q10 43 10 33Q10 23 12 18Z', sky), circle(32, 29, 12, vanilla)],
    details: dot(32, 24, 1.8, cocoa) + line('M32 29V35', cocoa, 2.8) + line('M15 24Q17 19 22 18', '#e1eef0', 2)
  }
};

function draw(part, fill, stroke, width) {
  return `<${part.element} ${part.geometry} fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

export function stickerSvg({ shapes, details = '' }) {
  const shadow = shapes.map(part => draw(part, '#4e5748', '#4e5748', 5)).join('');
  const rim = shapes.map(part => draw(part, '#fff6e5', '#fff6e5', 5)).join('');
  const colors = shapes.map(part => draw(part, part.fill, part.stroke, 1.7)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 64 64">
    <g stroke-linecap="round" stroke-linejoin="round">
      <g opacity=".26" transform="translate(0 1.7)">${shadow}</g>
      ${rim}${colors}${details}
    </g>
  </svg>`;
}
