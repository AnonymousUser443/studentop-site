import type { Landmark } from '../types';
import { getRegion } from './regions';

const illustrations = [
  [/丹枫园/, 'danfeng'], [/北湖/, 'beihu'], [/甘棠园/, 'gantang'], [/文博中心/, 'wenbo'], [/校训石/, 'motto'],
  [/文萃(?:圆)?楼/, 'wencui'], [/图书馆/, 'library'], [/南操场/, 'south-field'], [/银杏林/, 'ginkgo'], [/工训楼/, 'workshop'],
  [/文化广场/, 'plaza-reference'], [/(?:文体中心|体育馆)/, 'sports-center-reference'],
] as const;

export function landmarkArt(name: string, id: string, photos?: Landmark['photos']) {
  const paper = illustrations.find(([pattern]) => pattern.test(name))?.[1];
  if (paper) return { url: '/assets/checkin-paper/' + paper + '.webp', alt: name + '的宣纸插画' };
  const original = photos?.[0];
  const region = getRegion(id)?.art;
  return original ?? (region?.hero ? { url: region.hero, alt: region.alt } : undefined);
}
