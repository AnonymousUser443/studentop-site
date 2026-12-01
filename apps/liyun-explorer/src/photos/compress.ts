export type PhotoMime = 'image/avif' | 'image/webp' | 'image/jpeg';
export type CompressedPhoto = {blob:Blob; width:number; height:number; originalBytes:number; mimeType:PhotoMime};
export type PreparedPhoto = CompressedPhoto & {capturedAt:number};
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 1536 * 1024;
export const MAX_PHOTO_EDGE = 1920;
export const MIME_ORDER: PhotoMime[] = ['image/avif'];
export function photoSize(width:number,height:number,edge=MAX_PHOTO_EDGE) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || width*height > 64_000_000) throw new Error('照片尺寸无效或过大，请换一张照片');
  const scale = Math.min(1,edge/Math.max(width,height));
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
export function validateSource(file:File) {
  if (!file.size) throw new Error('照片是空文件，请重新拍摄');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('拍摄画面超过20 MiB，请重新拍摄');
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type) && !(file.type === '' && /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name))) throw new Error('照片编码无效，请重新拍摄');
}
const aborted = (signal:AbortSignal) => { if (signal.aborted) throw new DOMException('已取消','AbortError'); };
const encodeCanvas = (canvas:HTMLCanvasElement,mime:string,quality:number) => new Promise<Blob | null>(resolve=>canvas.toBlob(resolve,mime,quality));

async function avif(canvas:HTMLCanvasElement,signal:AbortSignal,quality:number):Promise<Blob | null> {
  aborted(signal);
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return null;
  return new Promise(resolve=>{
    let worker:Worker;
    try { worker = new Worker(new URL('./avif.worker.ts',import.meta.url),{type:'module'}); } catch { resolve(null);return; }
    let finished = false;
    const finish = (value:Blob | null) => {
      if (finished) return; finished=true; clearTimeout(timer); signal.removeEventListener('abort',cancel); worker.terminate(); resolve(value);
    };
    const cancel = () => finish(null);
    const timer = setTimeout(()=>finish(null),12000);
    signal.addEventListener('abort',cancel,{once:true});
    worker.onmessage = e => finish(e.data.bytes instanceof ArrayBuffer ? new Blob([e.data.bytes],{type:'image/avif'}) : null);
    worker.onerror = e => { e.preventDefault();finish(null); };
    const pixels = canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data;
    worker.postMessage({pixels,width:canvas.width,height:canvas.height,quality},[pixels.buffer]);
  });
}
async function canPreview(blob:Blob) {
  const image = new Image(), url=URL.createObjectURL(blob);
  try { image.src=url;await image.decode();return true; } catch { return false; }
  finally { URL.revokeObjectURL(url);image.src=''; }
}

export async function compressPhoto(file:File,signal:AbortSignal,onStage?:(text:string)=>void):Promise<CompressedPhoto> {
  validateSource(file);aborted(signal);
  const image = new Image(), source=URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    onStage?.('读取照片…');image.src=source;
    try { await image.decode(); } catch { throw new Error('拍摄画面无法读取，请重新拍摄'); }
    aborted(signal);
    const size = photoSize(image.naturalWidth,image.naturalHeight);
    canvas.width=size.width;canvas.height=size.height;
    const context=canvas.getContext('2d');if (!context) throw new Error('设备无法压缩图片，请换一个浏览器重试');
    context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height); // Browser applies image orientation; metadata is not copied.
    onStage?.('正在本机压缩为 AVIF…');
    // Unsupported canvas encoders return PNG. Only actual AVIF output can leave
    // this function; the local WASM encoder provides AVIF on those browsers.
    for (const quality of [.72,.55,.4]) {
      let blob:Blob | null = null;
      try { blob = await encodeCanvas(canvas,'image/avif',quality); } catch { /* Try the bundled AVIF encoder below. */ }
      aborted(signal);
      if (blob?.type !== 'image/avif') break;
      if (blob.size > 0 && blob.size <= MAX_PHOTO_BYTES && await canPreview(blob)) {aborted(signal);return {blob,...size,originalBytes:file.size,mimeType:'image/avif'};}
    }
    for (const quality of [58,42,28]) {
      const blob = await avif(canvas,signal,quality);aborted(signal);
      if (!blob) break;
      if (blob.size > 0 && blob.size <= MAX_PHOTO_BYTES && await canPreview(blob)) {aborted(signal);return {blob,...size,originalBytes:file.size,mimeType:'image/avif'};}
    }
    throw new Error('AVIF 压缩未完成，请重新拍摄或更换浏览器后重试；照片未上传');
  } finally { URL.revokeObjectURL(source);image.src='';canvas.width=0;canvas.height=0; }
}
