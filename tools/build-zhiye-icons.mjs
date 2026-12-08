// Draw the Zhiye application artwork and export transparent WebP for the web shell.
// Requires ImageMagick 7. The separately illustrated theme-manager icon is not generated here.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const target = fileURLToPath(new URL('../site/assets/img/themes/zhiye/icons/', import.meta.url));
const ink = '#263d31';
const paper = '#fff0cf';
const sand = '#e9b86d';
const leaf = '#abc6a3';
const petal = '#e4a18b';
const fog = '#c6d8d8';

const tiles = {
  bamboo: ['#587361', '#263e32'],
  river: ['#557476', '#294347'],
  clay: ['#936957', '#613e36'],
  night: ['#505f72', '#303e52'],
  tea: ['#876e50', '#534031']
};

const pathFill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color = ink, width = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x, y, width, height, color, radius = 3) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${color}"/>`;
const dot = (x, y, radius, color) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;

const artwork = {
  // The start tile uses the ginkgo mark from the campus illustrations.
  start: ['bamboo', pathFill('M31 15C25 12 17 16 14 22C10 31 16 40 29 42L32 49L35 42C48 39 54 29 49 22C45 15 39 12 33 16Z', sand) +
    line('M32 49V27M32 40L20 26M32 40L43 26', '#93623e', 2.5)],
  'thispc': ['river', rect(12, 15, 40, 29, paper, 6) + rect(16, 19, 32, 20, ink, 3) +
    pathFill('M16 38L24 29L31 35L38 26L48 37V39H16Z', leaf) + dot(28, 25, 2.6, sand) + line('M32 44V49M24 51H40', paper, 3.5)],
  projects: ['tea', pathFill('M12 22Q12 18 16 18H26L31 24H48Q52 24 52 28V44Q52 49 47 49H17Q12 49 12 44Z', sand) +
    pathFill('M16 30H48L44 46H15Z', paper) + line('M23 38H36M23 42H31', '#a77954', 2.5) + rect(32, 20, 9, 13, leaf, 1.6)],
  about: ['bamboo', dot(32, 31, 19, paper) + dot(32, 26, 7, '#ab7958') +
    pathFill('M18 42C21 33 25 34 32 34C39 34 43 33 46 42C38 51 26 51 18 42Z', '#658674') +
    pathFill('M39 32Q47 32 50 24Q50 34 42 37Z', sand)],
  skills: ['river', rect(15, 15, 34, 34, paper, 6) + rect(21, 21, 22, 22, leaf, 4) +
    line('M25 10V16M38 10V16M25 48V54M38 48V54M10 25H16M10 38H16M48 25H54M48 38H54', sand, 3) +
    line('M29 25L24 32L29 39M35 25L40 32L35 39', ink, 2.6)],
  contact: ['clay', rect(12, 19, 40, 28, paper, 5) + line('M14 23L32 36L50 23M14 44L24 34M50 44L40 34', '#b38263', 2.5) +
    dot(32, 35, 5.8, '#a95248') + dot(32, 35, 2.1, sand)],
  cv: ['tea', pathFill('M18 12H38L47 21V47Q47 51 43 51H21Q16 51 16 47V16Q16 12 18 12Z', paper) +
    pathFill('M38 12V22H47Z', '#c49a6f') + dot(25, 25, 4.5, '#9d725a') +
    line('M31 26H40M22 35H41M22 41H36', '#8b7254', 2.8) + pathFill('M38 40H44V48L41 46L38 48Z', sand)],
  notepad: ['bamboo', rect(18, 14, 30, 37, '#adc5a3', 6) + rect(15, 12, 30, 36, paper, 5) +
    line('M22 13V47', '#c68e66', 2.4) + line('M27 23H39M27 29H39M27 35H36', '#768e75', 2.7)],
  photos: ['river', rect(16, 15, 34, 32, leaf, 5) + rect(12, 20, 39, 30, paper, 5) +
    rect(16, 24, 31, 21, fog, 2) + dot(38, 29, 4, sand) + pathFill('M16 44L25 31L33 39L39 35L47 42V45H16Z', '#527766')],
  terminal: ['night', rect(11, 16, 42, 33, paper, 6) + rect(14, 21, 36, 24, '#233e40', 3) +
    line('M21 28L27 33L21 38M32 38H42', leaf, 3.2) + dot(18, 18.6, 1.2, petal)],
  settings: ['bamboo', [21, 32, 43].map((y, index) => line(`M15 ${y}H49`, paper, 3.4) + dot([24, 40, 29][index], y, 6, [sand, leaf, paper][index])).join('')],
  recycle: ['river', pathFill('M18 25H46L43 49H21Z', paper) + line('M15 21H49M26 18V15H38V18', leaf, 4) +
    line('M24 36L29 30L33 32M34 31L39 37L35 41M35 41H27L25 37', '#537a64', 2.8)],
  tingchao: ['night', dot(32, 31, 18.5, '#e2d6b2') + dot(32, 31, 14, '#3b5863') +
    dot(37, 24, 4.6, sand) + line('M21 33C26 28 29 29 33 33S40 38 45 32M21 39C26 34 30 36 34 39S40 43 44 39', fog, 2.5)],
  'frost-atlas': ['clay', pathFill('M13 25L24 19L38 24L51 17V43L38 50L25 45L13 50Z', paper) +
    line('M25 22V44M38 25V47', '#caa47e', 2) + dot(34, 31, 8, '#b15f4b') +
    line('M30 31H38M34 27V35M31 28L37 34M37 28L31 34', sand, 1.6)],
  'liyun-explorer': ['bamboo', dot(32, 32, 18.5, paper) + dot(32, 32, 15.5, '#d7ddba') +
    pathFill('M40 21L36 37L23 43L27 28Z', '#46735f') + pathFill('M40 21L36 37L27 28Z', sand) + dot(32, 32, 2.4, ink)],
  'genshin-start': ['tea', pathFill('M13 28H51L46 20L35 13H29L18 20Z', sand) +
    pathFill('M16 28H48V49H37V32Q32 29 27 32V49H16Z', paper) + line('M12 50H52', '#d6af85', 3.2) +
    line('M23 23H41M19 32V45M45 32V45', '#b27852', 2.3)],
  'genshin-original': ['night', pathFill('M20 49V27C20 16 29 13 32 13C35 13 44 16 44 27V49H38V28C38 23 35 20 32 20C29 20 26 23 26 28V49Z', paper) +
    pathFill('M31 24H37L43 44L31 49Z', fog) + pathFill('M47 15L50 21L56 22L51 26L52 32L47 29L42 32L43 26L39 22L45 21Z', sand)],
  'voxel-campus': ['bamboo', pathFill('M32 10L51 20V43L32 55L13 44V21Z', paper) +
    pathFill('M13 22L32 32V54L13 43Z', '#9bb297') + pathFill('M32 32L51 21V43L32 54Z', '#cc9f66') +
    line('M13 22L32 32L51 21M32 32V53M23 27V37L31 42M42 27V37L33 42', '#496e56', 2.5)],
  'liyun-moyuan': ['river', pathFill('M15 22Q27 22 30 13Q39 20 50 22L46 28H17Z', paper) +
    pathFill('M18 29H46V47H18Z', leaf) + rect(25, 34, 14, 13, '#35584d', 1) +
    line('M12 48H51M20 27H46', sand, 3) + dot(44, 18, 2.4, sand)],
  'zhuiguang-memory': ['clay', pathFill('M31 13L50 47Q32 55 14 47Z', sand) +
    pathFill('M30 21L43 45Q32 48 22 45Z', '#ffe7af') + dot(32, 40, 4.2, '#965c50') +
    pathFill('M25 50Q26 44 32 44Q37 44 39 50Z', '#965c50') + dot(32, 14, 3.5, paper)],
  'riyun-defense': ['tea', rect(11, 16, 42, 30, paper, 5) + rect(15, 20, 34, 21, '#647e65', 2) +
    pathFill('M27 24L39 30.5L27 37Z', '#f8d29a') + line('M32 46V51M24 52H40', sand, 3.6)],
  'rpi-task-manager': ['river', rect(11, 16, 42, 33, paper, 6) + rect(15, 20, 34, 23, '#2b5149', 3) +
    line('M17 34H23L27 27L32 39L38 24L42 32H47', sand, 3) + rect(26, 47, 12, 3, leaf, 1.5)],
  'wallpaper-driver': ['night', rect(11, 16, 42, 33, paper, 6) + rect(16, 20, 32, 23, '#55767b', 2.5) +
    pathFill('M16 42L22 32L32 40L48 32V43H16Z', leaf) + dot(35, 25, 13, '#314e53') + pathFill('M31 18L43 25L31 32Z', sand)],
  'win11-home': ['bamboo', pathFill('M12 30L32 13L52 30H47V49H17V30Z', paper) +
    rect(24, 29, 16, 16, '#547762', 2) + line('M32 30V44M25 37H39', sand, 2.5)],
  'pi-stress': ['clay', rect(15, 15, 34, 34, paper, 7) + rect(21, 21, 22, 22, '#485f52', 4) +
    pathFill('M34 22L24 34H31L28 42L41 29H34Z', sand) + line('M24 11V16M40 11V16M24 49V53M40 49V53M11 24H16M49 40H53', petal, 2.5)],
  'midi-player': ['night', rect(11, 20, 42, 24, paper, 4) + line('M20 21V42M29 21V42M37 21V42M45 21V42', '#ab9376', 1.8) +
    rect(17, 20, 5, 14, ink, 1) + rect(26, 20, 5, 14, ink, 1) + rect(42, 20, 5, 14, ink, 1)],
  globe: ['river', dot(32, 32, 18, paper) + dot(32, 32, 14.5, fog) +
    pathFill('M22 20L29 18L36 22L34 28L27 28V36L22 39L18 32Z', '#618576') + pathFill('M38 29L46 29L47 37L40 44L34 39Z', '#618576') +
    line('M22 46Q32 50 42 44', sand, 2)],
  info: ['tea', dot(32, 32, 18, paper) + dot(32, 23, 2.6, ink) + line('M32 30V41', ink, 4)]
};

function iconSvg(tile, drawing) {
  const [top, bottom] = tiles[tile];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64">
    <defs><linearGradient id="tile" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <rect x="3" y="4" width="58" height="58" rx="15" fill="#1a2b24" opacity=".4"/>
    <rect x="3" y="2" width="58" height="58" rx="15" fill="url(#tile)" stroke="#e0d0ab" stroke-opacity=".48"/>
    <path d="M10 17Q10 9 19 9H44" fill="none" stroke="#fbf0cf" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round"/>
    ${drawing}
  </svg>`;
}

mkdirSync(target, { recursive: true });
for (const [id, [tile, drawing]] of Object.entries(artwork)) {
  const out = path.join(target, id + '.webp');
  const result = spawnSync('magick', ['-background', 'none', 'svg:-', '-define', 'webp:lossless=true', '-strip', out], {
    input: iconSvg(tile, drawing), encoding: 'utf8', windowsHide: true
  });
  if (result.error || result.status !== 0) throw new Error(`Failed to write ${id}: ${result.error || result.stderr}`);
}
console.log(`Rendered ${Object.keys(artwork).length} Zhiye icons.`);
