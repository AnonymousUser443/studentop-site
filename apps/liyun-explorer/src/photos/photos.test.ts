import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressPhoto, photoSize, validateSource, MIME_ORDER } from './compress';
import { uploadPhoto, validPhotoRecord } from './api';
import { createInitialState } from '../state';
afterEach(()=>vi.unstubAllGlobals());
const record={id:'e01f539a-43be-4eaa-b3c1-bc9a547315dd',landmarkId:'wencui',createdAt:'2026-10-29T10:00:00Z',width:1920,height:1080,bytes:1024,mimeType:'image/avif'};
describe('photo preparation boundaries',()=>{
  it('preserves aspect/orientation without upscaling',()=>{expect(photoSize(4000,3000)).toEqual({width:1920,height:1440});expect(photoSize(3000,4000)).toEqual({width:1440,height:1920});expect(photoSize(300,200)).toEqual({width:300,height:200});});
  it('rejects invalid dimensions and oversized/empty/non-photo input',()=>{
    for(const [w,h] of [[0,5],[Infinity,10],[10000,10000]])expect(()=>photoSize(w,h)).toThrow();
    expect(()=>validateSource(new File([], 'empty.jpg',{type:'image/jpeg'}))).toThrow('空文件');
    expect(()=>validateSource(new File(['<svg/>'],'x.svg',{type:'image/svg+xml'}))).toThrow('编码无效');
    expect(()=>validateSource(new File([new Uint8Array(21*1024*1024)],'large.jpg',{type:'image/jpeg'}))).toThrow('20 MiB');
  });
  it('prioritizes AVIF/WebP/JPEG and aborts before reading data',async()=>{
    expect(MIME_ORDER).toEqual(['image/avif','image/webp','image/jpeg']);
    await expect(compressPhoto(new File(['x'],'x.jpg',{type:'image/jpeg'}),AbortSignal.abort())).rejects.toMatchObject({name:'AbortError'});
  });
});
describe('photo API contract',()=>{
  it('rejects arbitrary image URLs, unknown points and unsupported media',()=>{expect(validPhotoRecord(record)).toBe(true);expect(validPhotoRecord({...record,landmarkId:'unknown'})).toBe(false);expect(validPhotoRecord({...record,id:'https://attacker.test/a'})).toBe(false);expect(validPhotoRecord({...record,mimeType:'image/svg+xml'})).toBe(false);});
  it('uploads compressed bytes and a one-time allowlisted fix without heading/filename',async()=>{
    vi.stubGlobal('location',{protocol:'https:',hostname:'campus.test'});
    const fetch=vi.fn(async()=>new Response(JSON.stringify({record,state:{...createInitialState(),discoveredIds:['wencui']},updatedAt:record.createdAt}),{status:201}));vi.stubGlobal('fetch',fetch);
    const blob=new Blob(['synthetic'],{type:'image/avif'});
    await uploadPhoto('synthetic-token','wencui',record.id,{blob,width:1920,height:1080,originalBytes:5000,mimeType:'image/avif',capturedAt:Date.now()},{latitude:39,longitude:116,accuracy:5,timestamp:100,heading:40} as never,new AbortController().signal);
    const [url,options]=fetch.mock.calls[0] as unknown as [string,RequestInit];expect(url).toBe('/api/photo-checkins');expect(options.redirect).toBe('error');expect(options.cache).toBe('no-store');
    const form=options.body as FormData;expect((form.get('photo') as File).name).toBe('campus-photo.avif');expect((form.get('photo') as File).size).toBe(blob.size);expect(JSON.parse(form.get('metadata') as string).location).toEqual({latitude:39,longitude:116,accuracy:5,timestamp:100});
  });
  it('never treats failed uploads or malformed success as completed',async()=>{
    vi.stubGlobal('location',{protocol:'https:',hostname:'campus.test'});
    const send=()=>uploadPhoto('synthetic','wencui','uuid',{blob:new Blob(['x'],{type:'image/jpeg'}),width:1,height:1,originalBytes:1,mimeType:'image/jpeg',capturedAt:Date.now()},{latitude:39,longitude:116,accuracy:5,timestamp:Date.now()},new AbortController().signal);
    vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({error:'尚未到达范围'}),{status:422})));await expect(send()).rejects.toThrow('尚未到达范围');
    vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({record,state:createInitialState()}),{status:200})));await expect(send()).rejects.toThrow('打卡结果响应异常');
  });
});
