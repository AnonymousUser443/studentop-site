import { ApiError, sanitizeCloudState } from '../account';
import { KNOWN_ANCHORS } from '../content/catalog';
import type { ExplorationState } from '../types';
import type { PreparedPhoto, PhotoMime } from './compress';
export type PhotoRecord = {id:string;landmarkId:string;createdAt:string;width:number;height:number;bytes:number;mimeType:PhotoMime};
export type PhotoResult = {record:PhotoRecord;state:ExplorationState;updatedAt:string;replayed:boolean};
export type PhotoFix = {latitude:number;longitude:number;accuracy:number;timestamp:number};
const uuid = /^[a-f0-9-]{36}$/i;
export function validPhotoRecord(value:unknown):value is PhotoRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhotoRecord;
  return typeof r.id === 'string' && uuid.test(r.id) && Object.hasOwn(KNOWN_ANCHORS,r.landmarkId) && typeof r.createdAt === 'string' && Number.isFinite(Date.parse(r.createdAt)) && [r.width,r.height,r.bytes].every(n=>Number.isInteger(n)&&n>0) && ['image/avif','image/webp','image/jpeg'].includes(r.mimeType);
}
async function request(path:string,token:string,signal:AbortSignal,body?:FormData):Promise<Response> {
  if (location.protocol !== 'https:' && !['127.0.0.1','localhost','[::1]'].includes(location.hostname)) throw new Error('拍照打卡需要 HTTPS，请通过安全链接访问');
  const controller=new AbortController(), cancel=()=>controller.abort();
  signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
  const timer=setTimeout(()=>controller.abort(),60000);
  try {
    const res=await fetch('/api/photo-checkins'+path,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`},body,signal:controller.signal,credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
    // Buffer body inside the timeout, too.
    const data=await res.arrayBuffer();
    const copy=new Response(data,{status:res.status,headers:res.headers});
    if (!res.ok) {
      let message=`请求失败（${res.status}）`;
      try { const value=await copy.json();if(typeof value.error === 'string')message=value.error; } catch { /* Keep bounded generic feedback for HTML proxy errors. */ }
      throw new ApiError(res.status,message);
    }
    return copy;
  } catch(error) {
    if (controller.signal.aborted && !signal.aborted) throw new Error('请求超时，可保留照片重试');
    throw error;
  } finally { clearTimeout(timer);signal.removeEventListener('abort',cancel); }
}
export async function photoRecords(token:string,signal:AbortSignal):Promise<PhotoRecord[]> {
  const res=await request('',token,signal);
  const data=await res.json();
  if (!Array.isArray(data.records) || !data.records.every(validPhotoRecord)) throw new Error('照片记录响应异常，请重试');
  return data.records;
}
export async function photoImage(token:string,id:string,signal:AbortSignal,jpeg=false):Promise<Blob> {
  if(!uuid.test(id))throw new Error('照片编号无效');
  const res=await request(`/${id}/image${jpeg?'?format=jpeg':''}`,token,signal);
  if(!['image/avif','image/webp','image/jpeg'].includes(res.headers.get('Content-Type')??''))throw new Error('照片响应格式异常');
  return res.blob();
}
export async function uploadPhoto(token:string,landmarkId:string,requestId:string,photo:PreparedPhoto,fix:PhotoFix,signal:AbortSignal):Promise<PhotoResult> {
  if(photo.mimeType!=='image/avif'||photo.blob.type!=='image/avif')throw new Error('请先将照片压缩为 AVIF 后再上传');
  const form=new FormData();
  form.append('photo',photo.blob,'campus-photo.avif');
  form.append('metadata',JSON.stringify({landmarkId,requestId,capturedAt:photo.capturedAt,location:{latitude:fix.latitude,longitude:fix.longitude,accuracy:fix.accuracy,timestamp:fix.timestamp}}));
  const res=await request('',token,signal,form), data=await res.json();
  if(!validPhotoRecord(data.record) || data.record.landmarkId!==landmarkId || !data.state?.discoveredIds?.includes(landmarkId))throw new Error('打卡结果响应异常，请保留照片重试以确认记录');
  return {record:data.record,state:sanitizeCloudState(data.state),updatedAt:data.updatedAt,replayed:data.replayed===true};
}
