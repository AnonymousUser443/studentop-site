import { readFileSync } from 'node:fs';
import { createCampusMap } from '../src/location/vendor/coordinates.mjs';
import { LANDMARK_UVS } from './progress.mjs';
import sharp from 'sharp';
import { currentPublication } from './published-content.mjs';

export const MAX_PHOTO_BYTES = 1536 * 1024;
export const MAX_UPLOAD_BYTES = MAX_PHOTO_BYTES + 32 * 1024;
export class PhotoError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (message, status = 400) => { throw new PhotoError(status, message); };
const map = createCampusMap(
  JSON.parse(readFileSync(new URL('../src/location/data/map.json', import.meta.url))),
  JSON.parse(readFileSync(new URL('../src/location/data/selected_model.json', import.meta.url))),
);
export const PHOTO_RADII = Object.freeze({ wencui:45, beihu:55, library:45, teaching:50, wenbo:55, sports:55, tower:35, park:35 });
export const PHOTO_ANCHORS = Object.fromEntries(Object.entries(LANDMARK_UVS).map(([id, uv]) => [id, map.uvToGeo(uv.u, uv.v)]));
const overrides = JSON.parse(readFileSync(new URL('../src/content/checkin-overrides.json', import.meta.url)));
export function photoTarget(id) {
  const publication = currentPublication();
  if (publication) {
    const site = publication.document.sites.find(site => site.id === id);
    if (!site) return null;
    return { ...(site.center.wgs84 ?? map.uvToGeo(site.center.uv.u, site.center.uv.v)), radius: site.radiusM };
  }
  if (!Object.hasOwn(PHOTO_RADII, id)) return null;
  const reviewed = overrides.schema_version === 1 && overrides.enabled && overrides.map_id === 'campus-v04-eaa124716c51375f' && overrides.review?.confirmed === true && overrides.review.reviewer?.trim() && Number.isFinite(Date.parse(overrides.review.reviewedAt));
  const point = reviewed && overrides.points.find(p => p.id === id);
  if (point && point.status === 'confirmed' && point.fieldConfirmationRequired === false && [point.latitude,point.longitude,point.radiusM,point.centerUv?.u,point.centerUv?.v].every(Number.isFinite) && Math.abs(point.latitude)<=85 && Math.abs(point.longitude)<=180 && point.radiusM>=5 && point.radiusM<=200 && point.centerUv.u>=0 && point.centerUv.u<=1 && point.centerUv.v>=0 && point.centerUv.v<=1) return {...point,radius:point.radiusM};
  return {...PHOTO_ANCHORS[id],radius:PHOTO_RADII[id]};
}
export function validateCaptureTime(capturedAt,now) {
  if (typeof capturedAt !== 'number' || !Number.isFinite(capturedAt) || capturedAt <= 0) fail('缺少本次拍摄时间，请开启相机现场拍摄');
  if (now-capturedAt > 180000 || capturedAt > now+5000) fail('照片已过期，请现场重新拍摄后上传',422);
}
const rad = x => x * Math.PI / 180;
export function validateArrival(id, fix, now) {
  const anchor = photoTarget(id);
  if (!anchor) fail('未知打卡点位');
  if (!fix || !['latitude','longitude','accuracy','timestamp'].every(key => typeof fix[key] === 'number' && Number.isFinite(fix[key]))) fail('请提供有效的本次定位');
  if (Math.abs(fix.latitude) > 85 || Math.abs(fix.longitude) > 180) fail('定位坐标无效');
  if (now - fix.timestamp > 15000 || fix.timestamp > now + 5000) fail('位置已过期，请重新定位后上传', 422);
  if (fix.accuracy <= 0 || fix.accuracy > 50) fail('定位精度不足，请等待误差不超过50米后上传', 422);
  const h = Math.sin(rad(anchor.latitude - fix.latitude) / 2) ** 2 + Math.cos(rad(anchor.latitude)) * Math.cos(rad(fix.latitude)) * Math.sin(rad(anchor.longitude - fix.longitude) / 2) ** 2;
  const distance = 2 * 6378137 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
  if (distance > anchor.radius) fail(`尚未到达${anchor.radius}米打卡范围，请靠近点位后上传`, 422);
}

const MIME_FORMATS = { 'image/avif':'heif', 'image/webp':'webp', 'image/jpeg':'jpeg' };
export async function validateCompressedImage(input, mimeType) {
  const bytes = Buffer.from(input);
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) fail('压缩后的照片不能超过1.5 MiB', 413);
  if (!Object.hasOwn(MIME_FORMATS,mimeType)) fail('仅支持 AVIF、WebP 或 JPG 照片',415);
  try {
    const image = sharp(bytes,{limitInputPixels:1920*1920,failOn:'warning',animated:false});
    const meta = await image.metadata();
    if (meta.format !== MIME_FORMATS[mimeType] || (mimeType === 'image/avif' && meta.compression !== 'av1')) fail('照片内容与声明格式不符',415);
    if (!meta.width || !meta.height || meta.width > 1920 || meta.height > 1920 || (meta.pages ?? 1) > 1) fail('请上传长边不超过1920像素的静态照片',422);
    if (meta.exif || meta.xmp || meta.iptc) fail('请先在本机压缩照片，移除原始拍摄元数据后重试',415);
    await image.raw().toBuffer(); // Fully decode; a plausible file header alone is not sufficient.
    return {bytes,width:meta.width,height:meta.height,mimeType};
  } catch (error) {
    if (error instanceof PhotoError) throw error;
    fail('照片无法解码或已损坏，请重新选择',415);
  }
}
export const jpegPreview = bytes => sharp(bytes,{limitInputPixels:1920*1920}).jpeg({quality:82}).toBuffer();

export async function readPhotoUpload(req) {
  const type = req.headers['content-type'] ?? '';
  if (!/^multipart\/form-data;\s*boundary=/i.test(type) || type.length > 200) fail('上传须使用 multipart/form-data', 415);
  if (Number(req.headers['content-length']) > MAX_UPLOAD_BYTES) fail('上传文件过大', 413);
  const chunks = []; let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn:false })) {
    length += chunk.length;
    if (length <= MAX_UPLOAD_BYTES) chunks.push(chunk);
    else { req.resume(); fail('上传文件过大', 413); }
  }
  let form;
  try { form = await new Response(Buffer.concat(chunks), { headers:{'Content-Type':type} }).formData(); }
  catch { fail('上传表单不完整，请重试'); }
  if ([...form.keys()].length !== 2 || form.getAll('photo').length !== 1 || form.getAll('metadata').length !== 1) fail('上传须包含一张照片和一份打卡信息');
  const photo = form.get('photo'), meta = form.get('metadata');
  if (!(photo instanceof File) || !Object.hasOwn(MIME_FORMATS,photo.type) || typeof meta !== 'string' || meta.length > 2048) fail('照片或打卡信息无效', 415);
  if (photo.type !== 'image/avif') fail('请先在本机将照片压缩为 AVIF 后再上传',415);
  let metadata;
  try { metadata = JSON.parse(meta); } catch { fail('打卡信息不是有效JSON'); }
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata) || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(metadata.requestId ?? '')) fail('打卡请求标识无效');
  return { metadata, image:await validateCompressedImage(await photo.arrayBuffer(),photo.type) };
}
