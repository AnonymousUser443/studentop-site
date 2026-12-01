import { compressPhoto, photoSize, type PreparedPhoto } from './compress';

export const MAX_CAPTURE_AGE_MS = 180_000;
export const freshCapture = (capturedAt:number,now=Date.now()) => Number.isFinite(capturedAt) && capturedAt > 0 && now-capturedAt <= MAX_CAPTURE_AGE_MS && capturedAt <= now+5000;
export type CameraState = {status:'idle'|'opening'|'live'|'error';stream:MediaStream | null;message:string};
export const idleCamera = ():CameraState => ({status:'idle',stream:null,message:''});
type MediaSource = Pick<MediaDevices,'getUserMedia'>;

/** Only user-initiated live video, no file picker. Late permission grants are
 * stopped after cancel/unmount; no microphone or recording is requested. */
export class LiveCamera {
  state=idleCamera();
  private generation=0;
  private disposed=false;
  private track:MediaStreamTrack | null=null;
  private ended:(()=>void) | null=null;
  constructor(private media:MediaSource | undefined,private update:(state:CameraState)=>void,private secure=true) {}
  private emit(state:CameraState) {this.state=state;if(!this.disposed)this.update(state);}
  private release() {
    if(this.track&&this.ended)this.track.removeEventListener('ended',this.ended);
    this.track=null;this.ended=null;
    this.state.stream?.getTracks().forEach(track=>track.stop());
  }
  stop(message='') {++this.generation;this.release();this.emit({...idleCamera(),message});}
  async start() {
    if(this.disposed)return;
    this.stop();const generation=this.generation;
    if(!this.secure) {this.emit({status:'error',stream:null,message:'开启相机需要HTTPS链接（电脑本机除外）'});return;}
    if(!this.media?.getUserMedia) {this.emit({status:'error',stream:null,message:'当前浏览器无法使用相机，请使用支持相机的系统浏览器'});return;}
    this.emit({status:'opening',stream:null,message:'请允许相机访问，准备现场取景…'});
    try {
      const stream=await this.media.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
      if(this.disposed||this.generation!==generation) {stream.getTracks().forEach(track=>track.stop());return;}
      const track=stream.getVideoTracks()[0];
      if(!track||track.readyState!=='live') {stream.getTracks().forEach(track=>track.stop());throw new Error('No live video track');}
      this.track=track;this.ended=()=>this.stop('相机已断开，请重新开启相机');
      track.addEventListener('ended',this.ended);
      this.emit({status:'live',stream,message:'现场取景中，请将镜头对准当前地标'});
    } catch(error) {
      if(this.disposed||this.generation!==generation)return;
      const name=error instanceof Error?error.name:'';
      const message=['NotAllowedError','SecurityError','PermissionDeniedError'].includes(name)?'相机权限未开启，请在浏览器设置中允许相机后重试'
        :['NotFoundError','DevicesNotFoundError','OverconstrainedError'].includes(name)?'未找到可用相机，请检查设备后重试'
        :['NotReadableError','TrackStartError'].includes(name)?'相机暂时无法使用，请关闭占用相机的应用后重试'
        :'相机开启失败，请重新开启相机';
      this.emit({status:'error',stream:null,message});
    }
  }
  dispose() {this.disposed=true;this.stop();}
}

export async function captureLivePhoto(video:HTMLVideoElement,signal:AbortSignal,onStage?:(text:string)=>void,onCaptured?:()=>void):Promise<PreparedPhoto> {
  if(signal.aborted)throw new DOMException('已取消','AbortError');
  if(video.readyState<2||!video.videoWidth||!video.videoHeight)throw new Error('相机画面尚未就绪，请稍候再拍');
  const canvas=document.createElement('canvas'),size=photoSize(video.videoWidth,video.videoHeight);
  canvas.width=size.width;canvas.height=size.height;
  try {
    const context=canvas.getContext('2d');if(!context)throw new Error('设备无法拍摄照片，请换一个浏览器重试');
    const capturedAt=Date.now();context.drawImage(video,0,0,size.width,size.height);
    onCaptured?.(); // Release hardware immediately after taking the frame.
    onStage?.('照片已拍下，正在本机压缩…');
    const blob=await new Promise<Blob | null>(resolve=>canvas.toBlob(resolve,'image/png'));
    if(signal.aborted)throw new DOMException('已取消','AbortError');
    if(!blob)throw new Error('拍摄失败，请重新拍摄');
    const compressed=await compressPhoto(new File([blob],'live-camera-frame.png',{type:'image/png'}),signal,onStage);
    return {...compressed,capturedAt};
  } finally {canvas.width=0;canvas.height=0;}
}
