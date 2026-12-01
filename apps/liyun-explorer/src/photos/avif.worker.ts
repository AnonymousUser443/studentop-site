import factory from '@jsquash/avif/codec/enc/avif_enc.js';
import { defaultOptions } from '@jsquash/avif/meta.js';
import wasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url';

// Explicit single-thread codec: no SharedArrayBuffer, COOP/COEP or nested workers.
const send = (self as unknown as {postMessage:(message:unknown,transfer?:Transferable[])=>void}).postMessage.bind(self);
onmessage = async (event: MessageEvent<{pixels:Uint8ClampedArray; width:number; height:number; quality:number}>) => {
  try {
    const module = await factory({locateFile:()=>wasmUrl});
    const {pixels,width,height,quality} = event.data;
    const output = module.encode(new Uint8Array(pixels.buffer),width,height,{...defaultOptions,quality,speed:8});
    if (!output) throw new Error('AVIF encode failed');
    const bytes = output.slice().buffer;
    send({bytes},[bytes]);
  } catch { send({error:'AVIF unavailable'}); }
};
