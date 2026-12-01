import { describe,it,expect,vi } from 'vitest';
import { LiveCamera,captureLivePhoto,freshCapture } from './camera';
function stream() {
  const listeners=new Map<string,()=>void>();
  const track={readyState:'live',stop:vi.fn(()=>{track.readyState='ended';}),addEventListener:vi.fn((name:string,fn:()=>void)=>listeners.set(name,fn)),removeEventListener:vi.fn((name:string)=>listeners.delete(name))};
  const media={getVideoTracks:()=>[track],getTracks:()=>[track]} as unknown as MediaStream;
  return {track,media,end:()=>listeners.get('ended')?.()};
}
describe('live camera session',()=>{
  it('does not request permission on construction; user start requests only video and prefers the rear camera',async()=>{
    const s=stream(),getUserMedia=vi.fn(async()=>s.media),session=new LiveCamera({getUserMedia},vi.fn());
    expect(getUserMedia).not.toHaveBeenCalled();await session.start();
    expect(getUserMedia).toHaveBeenCalledWith({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    expect(session.state.status).toBe('live');session.stop();expect(s.track.stop).toHaveBeenCalledOnce();expect(session.state.stream).toBeNull();
  });
  it('stops a late permission grant after cancel',async()=>{
    let resolve!:(stream:MediaStream)=>void;const s=stream();
    const session=new LiveCamera({getUserMedia:()=>new Promise<MediaStream>(r=>{resolve=r;})},vi.fn());
    const request=session.start();session.stop();resolve(s.media);await request;
    expect(s.track.stop).toHaveBeenCalledOnce();expect(session.state.status).toBe('idle');
  });
  it('unmount and repeated starts cannot leave older camera streams running',async()=>{
    let resolve!:(stream:MediaStream)=>void;const old=stream(),current=stream();
    const getUserMedia=vi.fn().mockImplementationOnce(()=>new Promise<MediaStream>(r=>{resolve=r;})).mockResolvedValueOnce(current.media);
    const session=new LiveCamera({getUserMedia},vi.fn());const pending=session.start();await session.start();resolve(old.media);await pending;
    expect(old.track.stop).toHaveBeenCalledOnce();expect(current.track.stop).not.toHaveBeenCalled();session.dispose();expect(current.track.stop).toHaveBeenCalledOnce();
  });
  it('camera unplugging closes preview and offers explicit retry',async()=>{
    const s=stream(),session=new LiveCamera({getUserMedia:async()=>s.media},vi.fn());await session.start();s.end();
    expect(session.state.status).toBe('idle');expect(session.state.message).toContain('断开');expect(s.track.stop).toHaveBeenCalledOnce();
  });
  it.each(['NotAllowedError','NotFoundError','NotReadableError'])('reports %s without a file-picker fallback',async name=>{
    const getUserMedia=vi.fn(async()=>{throw new DOMException('synthetic',name);});
    const session=new LiveCamera({getUserMedia},vi.fn());await session.start();expect(session.state.status).toBe('error');expect(session.state.stream).toBeNull();
  });
  it('rejects insecure/unsupported cameras before requesting media',async()=>{
    const getUserMedia=vi.fn();const insecure=new LiveCamera({getUserMedia},vi.fn(),false);await insecure.start();expect(getUserMedia).not.toHaveBeenCalled();expect(insecure.state.message).toContain('HTTPS');
    const missing=new LiveCamera(undefined,vi.fn());await missing.start();expect(missing.state.status).toBe('error');
  });
});
describe('current live frames',()=>{
  it('cannot capture before a video frame exists or after cancellation',async()=>{
    await expect(captureLivePhoto({readyState:0,videoWidth:0,videoHeight:0} as HTMLVideoElement,new AbortController().signal)).rejects.toThrow('未就绪');
    await expect(captureLivePhoto({} as HTMLVideoElement,AbortSignal.abort())).rejects.toMatchObject({name:'AbortError'});
  });
  it('limits photo freshness to three minutes with only a small future-clock tolerance',()=>{
    const now=1_000_000;
    expect(freshCapture(now,now)).toBe(true);expect(freshCapture(now-180000,now)).toBe(true);
    expect(freshCapture(now-180001,now)).toBe(false);expect(freshCapture(now+5001,now)).toBe(false);
    expect(freshCapture(NaN,now)).toBe(false);expect(freshCapture(0,now)).toBe(false);
  });
});
