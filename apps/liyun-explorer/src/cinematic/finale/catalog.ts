import type { UV } from '../../types';

// The playable ten-site catalogue at publication 978. Local GM previews can use
// this roster even when the development workspace still serves the base map.
const publishedTen = [
  ['lake', '北湖', .326868, .397686], ['gantang', '甘棠园', .519266, .348474],
  ['square', '文化广场', .228753, .492977], ['motto', '校训石', .347803, .492757],
  ['wencui', '文萃圆楼', .517609, .490239], ['sports', '文体中心', .679160, .490079],
  ['field', '南操场', .281996, .664985], ['ginkgo', '银杏林', .344115, .660400],
  ['workshop', '工训楼', .524922, .834928], ['danfeng', '丹枫园', .184999, .187892],
] as const;

export type Study = typeof publishedTen[number][0] | 'library' | 'museum' | 'marker';
export type FinaleSite = { name: string; uv: UV; study: Study };
type Site = { id: string; name: string; uv: UV };

export const finalPreviewSites: FinaleSite[] = publishedTen.map(([study, name, u, v]) => ({ study, name, uv: { u, v } }));

export function finaleSites(catalog: readonly Site[]): FinaleSite[] {
  if (catalog.length !== 10) return finalPreviewSites;
  return catalog.map(({ name, uv }) => ({ name, uv, study: finalPreviewSites.find(site => site.name === (name === '体育馆' ? '文体中心' : name))?.study
    ?? (/图书馆/.test(name) ? 'library' : /文博中心/.test(name) ? 'museum' : 'marker') }));
}

export function finishedTenSights(catalog: readonly Site[], before: readonly string[], after: readonly string[]) {
  return catalog.length === 10 && catalog.every(site => after.includes(site.id)) && catalog.some(site => !before.includes(site.id));
}
