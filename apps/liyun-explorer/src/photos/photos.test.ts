import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressPhoto, photoSize, validateSource, MIME_ORDER, MAX_PHOTO_BYTES } from './compress';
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
  it('only allows AVIF output and aborts before reading data',async()=>{
    expect(MIME_ORDER).toEqual(['image/avif']);
    await expect(compressPhoto(new File(['x'],'x.jpg',{type:'image/jpeg'}),AbortSignal.abort())).rejects.toMatchObject({name:'AbortError'});
  });
});
describe('photo API contract',()=>{
  it('never sends JPEG/WebP or a blob with a mismatched AVIF label',async()=>{
    const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
    for(const mime of ['image/jpeg','image/webp'])for(const declared of [mime,'image/avif']) {
      await expect(uploadPhoto('token','wencui','uuid',{blob:new Blob(['x'],{type:mime}),mimeType:declared,width:1,height:1,originalBytes:1,capturedAt:Date.now()} as never,{latitude:39,longitude:116,accuracy:5,timestamp:Date.now()},new AbortController().signal)).rejects.toThrow('AVIF');
    }
    expect(fetch).not.toHaveBeenCalled();
  });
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
    const send=()=>uploadPhoto('synthetic','wencui','uuid',{blob:new Blob(['x'],{type:'image/avif'}),width:1,height:1,originalBytes:1,mimeType:'image/avif',capturedAt:Date.now()},{latitude:39,longitude:116,accuracy:5,timestamp:Date.now()},new AbortController().signal);
    vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({error:'尚未到达范围'}),{status:422})));await expect(send()).rejects.toThrow('尚未到达范围');
    vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({record,state:createInitialState()}),{status:200})));await expect(send()).rejects.toThrow('打卡结果响应异常');
  });
});

describe('AVIF encoding output',()=>{
  function fixture(outputs:Blob[]) {
    const toBlob=vi.fn((done:(blob:Blob)=>void)=>done(outputs.shift()!));
    const canvas={width:0,height:0,toBlob,getContext:()=>({fillRect:vi.fn(),drawImage:vi.fn()})};
    vi.stubGlobal('document',{createElement:()=>canvas});
    vi.stubGlobal('Image',class{src='';naturalWidth=100;naturalHeight=50;decode(){return Promise.resolve();}});
    vi.stubGlobal('Worker',undefined);
    return toBlob;
  }
  it('returns a genuine native AVIF blob and retries lower AVIF quality for an oversized result',async()=>{
    const blob=new Blob(['avif fixture'],{type:'image/avif'});
    const encode=fixture([new Blob([new Uint8Array(MAX_PHOTO_BYTES+1)],{type:'image/avif'}),blob]);
    const photo=await compressPhoto(new File(['source'],'frame.png',{type:'image/png'}),new AbortController().signal);
    expect(photo.blob).toBe(blob);expect(photo.mimeType).toBe('image/avif');expect(photo.width).toBe(100);
    expect(encode.mock.calls.map(call=>(call as unknown as [unknown,string,number]).slice(1))).toEqual([['image/avif',.72],['image/avif',.55]]);
  });
  it('rejects the PNG returned by unsupported encoders, without JPEG/WebP fallback',async()=>{
    const encode=fixture([new Blob(['png fixture'],{type:'image/png'})]);
    await expect(compressPhoto(new File(['source'],'frame.png',{type:'image/png'}),new AbortController().signal)).rejects.toThrow('AVIF');
    expect(encode).toHaveBeenCalledOnce();
  });
});
