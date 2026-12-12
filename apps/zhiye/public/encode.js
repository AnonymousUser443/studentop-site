import init from './codec/avif_enc.js'
import {defaultOptions} from './codec/meta.js'
self.onmessage = async ({data:{pixels,width,height}}) => {
  try {
    const codec = await init()
    const bytes = codec.encode(pixels,width,height,{...defaultOptions,quality:60,speed:8})
    self.postMessage(bytes)
  } catch { self.postMessage(null) }
}
