import { emitUiSound } from '../audio/useUiSound';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CheckInEligibility } from '../location/checkIn';
import { photoImage, photoRecords, type PhotoRecord, type PhotoResult } from './api';
import type { PreparedPhoto } from './compress';
import { LiveCamera, idleCamera, captureLivePhoto, freshCapture } from './camera';
import './photos.css';
import { isAuthError } from '../account';
import { CameraGlyph } from '../hud/panels/LandmarkPhotoPages';
import { Icon } from '../hud/Icon';

export type PhotoCheckInProps = {
  token:string | null; landmarkId:string; eligibility:CheckInEligibility | null;
  onLocate:()=>void; onLogin:()=>void;
  onSubmit:(photo:PreparedPhoto,requestId:string,signal:AbortSignal)=>Promise<PhotoResult>;
  onComplete:(result:PhotoResult, capture:Blob)=>void; onReconcile:(ids:string[])=>void;
};
const sizeLabel = (bytes:number) => bytes >= 1024*1024 ? `${(bytes/1024/1024).toFixed(2)} MiB` : `${Math.max(1,Math.round(bytes/1024))} KiB`;
export default function PhotoCheckIn(p:PhotoCheckInProps & { active: boolean }) {
  const [photo,setPhoto] = useState<PreparedPhoto | null>(null);
  const [saved,setSaved] = useState<PhotoRecord | null>(null);
  const [preview,setPreview] = useState<string | null>(null);
  const [loading,setLoading] = useState(Boolean(p.token));
  const [stage,setStage] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState<string | null>(null);
  const [retryLoad,setRetryLoad] = useState(0);
  const [jpeg,setJpeg] = useState(false);
  const [needsLogin,setNeedsLogin] = useState(false);
  const [camera,setCamera] = useState(idleCamera);
  const [videoReady,setVideoReady] = useState(false);
  const [now,setNow] = useState(Date.now);
  const cameraSession = useRef<LiveCamera | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const operation = useRef<AbortController | null>(null);
  const requestId = useRef('');
  const autoOpened = useRef(false);
  const reconcile = useRef(p.onReconcile);reconcile.current=p.onReconcile;
  useEffect(()=>()=>operation.current?.abort(),[]);
  useLayoutEffect(() => {
    const session = cameraSession.current;
    if (!p.active && (session?.state.status === 'opening' || session?.state.status === 'live')) session.stop();
  }, [p.active]);
  useEffect(()=>{
    const session=new LiveCamera(navigator.mediaDevices,setCamera,window.isSecureContext);cameraSession.current=session;
    const pause=()=>{if(session.state.status==='live'||session.state.status==='opening')session.stop('相机已暂停，返回后请重新开启');};
    const visibility=()=>{if(document.hidden)pause();};
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pause);
    return()=>{session.dispose();cameraSession.current=null;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pause);};
  },[]);
  useEffect(()=>{
    const element=video.current,stream=camera.stream;setVideoReady(false);
    if(!element||!stream)return;
    element.srcObject=stream;
    void element.play().catch(()=>{if(cameraSession.current?.state.stream===stream)cameraSession.current.stop('相机画面未能播放，请重新开启相机');});
    return()=>{element.srcObject=null;};
  },[camera.stream]);
  useEffect(()=>{if(!photo)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[photo]);
  useEffect(()=>{
    if(!p.token)return;
    const controller=new AbortController();setLoading(true);setError(null);
    void photoRecords(p.token,controller.signal).then(records=>{
      if(controller.signal.aborted)return;
      setSaved(records.find(r=>r.landmarkId===p.landmarkId)??null);
      reconcile.current(records.map(r=>r.landmarkId));
    }).catch(e=>{if(!controller.signal.aborted){setNeedsLogin(isAuthError(e));setError(e instanceof TypeError?'无法连接照片服务，请检查网络后重试':e instanceof Error?e.message:'无法读取照片记录，请重试');}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[p.token,p.landmarkId,retryLoad]);
  useEffect(() => {
    if (!p.active) { autoOpened.current = false; return; }
    if (autoOpened.current || !p.token || loading || needsLogin || error || saved || photo || !p.eligibility?.allowed || !cameraSession.current) return;
    autoOpened.current = true;
    setError(null);
    void cameraSession.current.start();
  }, [p.active, p.token, p.eligibility?.allowed, loading, needsLogin, error, saved, photo]);
  useEffect(()=>{
    const controller=new AbortController();let url:string | null=null;
    setPreview(null);
    if(photo){url=URL.createObjectURL(photo.blob);setPreview(url);}
    else if(saved && p.token) {
      void photoImage(p.token,saved.id,controller.signal,jpeg).then(blob=>{
        if(controller.signal.aborted)return;
        url=URL.createObjectURL(blob);setPreview(url);
      }).catch(e=>{if(!controller.signal.aborted){setNeedsLogin(isAuthError(e));setError(e instanceof Error?e.message:'无法读取照片');}});
    }
    return()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[photo,saved,p.token,jpeg]);
  const takePhoto=async()=>{
    if(!p.active||!video.current||!videoReady||camera.status!=='live'||!p.eligibility?.allowed)return;
    operation.current?.abort();const controller=new AbortController();operation.current=controller;
    setBusy(true);setError(null);
    try {
      const prepared=await captureLivePhoto(video.current,controller.signal,setStage,()=>cameraSession.current?.stop());
      if(controller.signal.aborted)return;
      requestId.current=crypto.randomUUID();setPhoto(prepared);setStage('已在本机压缩，确认后上传');
    } catch(e) {if(!controller.signal.aborted){emitUiSound('error');setError(e instanceof Error?e.message:'拍摄失败，请重新拍摄');setStage('');}}
    finally {if(operation.current===controller){setBusy(false);operation.current=null;}}
  };
  const submit=async()=>{
    if(!photo || operation.current || !p.eligibility?.allowed)return;
    if(!freshCapture(photo.capturedAt)){setError('照片已超过3分钟，请现场重新拍摄后上传');return;}
    const controller=new AbortController();operation.current=controller;setBusy(true);setError(null);setStage('上传中，正在等待保存结果…');
    try {
      const result=await p.onSubmit(photo,requestId.current,controller.signal);
      if(controller.signal.aborted)return;
      cameraSession.current?.stop();setSaved(result.record);setPhoto(null);setStage('照片已保存，打卡成功');p.onComplete(result,photo.blob);
    } catch(e) {if(!controller.signal.aborted){emitUiSound('error');setNeedsLogin(isAuthError(e));setError(e instanceof TypeError?'网络连接中断，照片已保留，请重试':e instanceof Error?e.message:'上传失败，请检查网络后重试');setStage('上传未确认，照片已保留，可重试');}}
    finally {if(operation.current===controller){setBusy(false);operation.current=null;}}
  };
  const cameraOpen=camera.status==='opening'||camera.status==='live';
  const photoFresh=photo&&freshCapture(photo.capturedAt,now);
  if(!p.token)return <section className="photo-checkin photo-login" aria-label="拍照打卡"><h3>留一张校园记忆</h3><p>登录并到达点位后，现场开启相机拍摄，上传到你的打卡记录。</p><button className="outline-button" onClick={p.onLogin}>登录后拍照打卡</button></section>;
  return <section className="photo-checkin" aria-label="拍照打卡" aria-busy={busy || loading}>
    <div className={`photo-preview ${preview?'has-photo':''}`}>
      {cameraOpen?<video ref={video} className="photo-live-video" data-testid="photo-live-video" autoPlay playsInline muted onLoadedData={()=>setVideoReady(true)} aria-label="现场相机取景"/>:preview?<img src={preview} alt={saved?'我的打卡照片':'待上传照片预览'} onError={()=>{
        if(saved&&!jpeg){setJpeg(true);return;}
        setError('照片预览失败，请重试读取');
      }}/>:<div className="photo-empty"><span aria-hidden="true">◇</span><p>{loading?'正在读取打卡记录…':saved?'正在读取照片…':'把眼前的风景，收进这一页'}</p></div>}
    </div>
    {error&&<p className="photo-error" role="alert">{error}</p>}
    {camera.message&&<p className={camera.status==='error'?'photo-error':'photo-stage'} role={camera.status==='error'?'alert':'status'}>{camera.message}</p>}
    {needsLogin&&<button className="outline-button" onClick={p.onLogin}>登录已过期，重新登录</button>}
    {saved ? <p className="photo-saved" role="status">已上传 · {new Date(saved.createdAt).toLocaleString('zh-CN')}<small>{saved.mimeType.split('/')[1].toUpperCase()} · {saved.width} × {saved.height} · {sizeLabel(saved.bytes)}</small></p> : <>
      <div className="photo-choices">{cameraOpen?<>
        <button className="photo-action photo-shutter" data-testid="photo-shutter-button" aria-label="拍下照片" disabled={busy||!videoReady||!p.eligibility?.allowed} onClick={()=>void takePhoto()}><CameraGlyph /></button>
        <button className="photo-action" aria-label="取消拍摄" disabled={busy} data-sfx="cancel" onClick={()=>cameraSession.current?.stop()}><Icon name="close" /></button>
      </>:<button className="photo-action photo-shutter" aria-label={photo?'重新拍摄':'开启相机拍照'} disabled={busy||loading||needsLogin||!p.eligibility?.allowed} data-sfx="open" onClick={()=>{if(p.active){setError(null);void cameraSession.current?.start();}}}><CameraGlyph /></button>}
        {photo && !cameraOpen && <button className="photo-action photo-submit" data-testid="photo-upload-button" aria-label="上传照片并打卡" disabled={!photoFresh||busy||loading||needsLogin||!p.eligibility?.allowed} onClick={()=>void submit()}><Icon name="star" /></button>}
        {!p.eligibility?.allowed&&<button className="photo-action photo-locate" aria-label="定位并显示朝向" data-sfx="map" disabled={busy} onClick={p.onLocate}><Icon name="compass" /></button>}
      </div>
      {photo&&<p className="photo-compression" data-testid="photo-compression">{photo.mimeType.split('/')[1].toUpperCase()} · {photo.width} × {photo.height}<br/>{sizeLabel(photo.originalBytes)} → {sizeLabel(photo.blob.size)}</p>}
      <p className="photo-stage" role="status">{photo&&!photoFresh?'照片已超过3分钟，请重新拍摄':stage||(photo?'上传压缩照片和本次位置':'现场拍摄，确认后上传')}</p>
    </>}
    {error&&!busy&&<button className="photo-refresh" onClick={()=>{setJpeg(false);setRetryLoad(n=>n+1);}}>重新读取账号照片记录</button>}
  </section>;
}
