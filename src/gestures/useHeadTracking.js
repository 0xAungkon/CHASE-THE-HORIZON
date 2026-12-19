import {useCallback,useEffect,useRef,useState} from 'react';
import {PoseController,extractSample} from './pose.js';
import {loadTracker} from './tracker.js';

const empty={active:false,stage:'off',message:'Camera off',ready:false,calibrated:false,progress:0,tilt:0,pitch:0,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,gesture:'Waiting',left:0,right:0,mouth:0,modelReady:false};
function explainError(e,stage){
 if(e?.name==='NotAllowedError'||e?.name==='PermissionDeniedError')return 'Camera permission was denied. Allow camera access in your browser settings, then retry.';
 if(e?.name==='NotFoundError'||e?.name==='DevicesNotFoundError')return 'No camera was detected. Connect or enable a webcam and retry.';
 if(e?.name==='NotReadableError'||e?.name==='TrackStartError')return 'The webcam is unavailable or in use by another app. Close that app and retry.';
 if(stage==='model')return 'The local tracking model could not initialize. Try an updated Chrome or Edge browser.';
 return 'Camera tracking stopped. Check camera permissions and retry.'
}
export function useHeadTracking(settings,onCalibrated){
 const videoRef=useRef(null), landmarkCanvasRef=useRef(null), controller=useRef(new PoseController());
 const generation=useRef(0), streamRef=useRef(null), animation=useRef(0), trackerRef=useRef(null), activeRef=useRef(false);
 const current=useRef({...empty}), control=useRef({enabled:false,ready:false}), settingsRef=useRef(settings), callbackRef=useRef(onCalibrated), stageRef=useRef('off');
 const [status,setStatus]=useState(empty);settingsRef.current=settings;callbackRef.current=onCalibrated;
 const publish=useCallback((patch)=>{current.current={...current.current,...patch};setStatus({...current.current});control.current={enabled:current.current.active,ready:current.current.ready,steer:current.current.steer||0,throttle:current.current.throttle||0,brakePressure:current.current.brakePressure||0,accelerate:!!current.current.accelerate,brake:!!current.current.brake}},[]);
 const halt=useCallback(()=>{generation.current++;activeRef.current=false;cancelAnimationFrame(animation.current);for(const t of streamRef.current?.getTracks()||[])t.stop();streamRef.current=null;if(videoRef.current)videoRef.current.srcObject=null;controller.current.reset();trackerRef.current=null;control.current={enabled:false,ready:false}},[]);
 const stop=useCallback(()=>{halt();stageRef.current='off';publish({...empty})},[halt,publish]);
 const calibrate=useCallback(()=>{if(!activeRef.current||!streamRef.current)return;controller.current.reset();publish({stage:'calibrating',message:'Hold your head comfortably upright',ready:false,calibrated:false,progress:0,tilt:0,pitch:0,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false})},[publish]);
 const start=useCallback(async()=>{
  if(activeRef.current)return false;
  const id=++generation.current;activeRef.current=true;controller.current.reset();
  const alive=()=>id===generation.current&&activeRef.current;
  stageRef.current='model';publish({...empty,active:true,stage:'model',message:'Preparing the local head tracker…'});
  if(!navigator.mediaDevices?.getUserMedia){halt();publish({active:true,stage:'error',ready:false,message:'Camera access requires HTTPS or localhost and a compatible browser.'});return false}
  try{
   const tracker=await loadTracker();if(!alive())return false;trackerRef.current=tracker;
   stageRef.current='permission';publish({stage:'permission',modelReady:true,message:'Allow the browser to use your camera'});
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:24,max:30}}});
   if(!alive()){stream.getTracks().forEach(t=>t.stop());return false}
   streamRef.current=stream;
   const video=videoRef.current;if(!video)throw Error('Video preview not mounted');video.srcObject=stream;await video.play();
   if(!alive())return false;
   stageRef.current='calibrating';publish({stage:'calibrating',message:'Hold your head comfortably upright',modelReady:true});
   for(const track of stream.getVideoTracks())track.addEventListener('ended',()=>{if(alive()){halt();publish({active:true,stage:'error',ready:false,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,message:'Camera disconnected. Reconnect and retry.'})}},{once:true});
   let last=0,lastFrame=-1,lastUi=0,wasCalibrated=false,lastDetected=null;
   const frame=now=>{
    if(!alive())return;
    animation.current=requestAnimationFrame(frame);
    if(now-last<55)return;last=now;
    if(video.readyState<2||lastFrame===video.currentTime){
     if(lastDetected===null||now-lastDetected>350){control.current={enabled:true,ready:false,steer:0};if(now-lastUi>250){lastUi=now;publish({ready:false,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,stage:'lost',message:'Waiting for a fresh camera frame…'})}}
     return
    }
    try{
     lastFrame=video.currentTime;const result=tracker.detectForVideo(video,performance.now());
     const sample=extractSample(result,video.videoWidth/video.videoHeight||4/3);
     if(sample)lastDetected=now;
     const pose=controller.current.update(sample,now,settingsRef.current);
     const stage=!sample?'lost':!pose.calibrated?'calibrating':'ready';
     control.current={enabled:true,ready:pose.ready,steer:pose.steer,throttle:pose.throttle,brakePressure:pose.brakePressure,accelerate:pose.accelerate,brake:pose.brake};
     // Mark the exact tracked eye line in the mirrored video preview.
     const overlay=landmarkCanvasRef.current;
     if(overlay){const c=overlay.getContext('2d');c.clearRect(0,0,overlay.width,overlay.height);if(sample){const l=sample.landmarks,points=[l[33],l[263]];c.strokeStyle='#fbe176';c.lineWidth=3;c.beginPath();c.moveTo((1-points[0].x)*overlay.width,points[0].y*overlay.height);c.lineTo((1-points[1].x)*overlay.width,points[1].y*overlay.height);c.stroke();for(const p of points){c.fillStyle='#fbe176';c.beginPath();c.arc((1-p.x)*overlay.width,p.y*overlay.height,3.5,0,Math.PI*2);c.fill()}}}
     if(now-lastUi>=90){lastUi=now;publish({...pose,stage,message:stage==='lost'?'Face not visible — car will slow down':stage==='calibrating'?'Hold your head comfortably upright':'Head steering and speed active'})}
     if(pose.calibrated&&!wasCalibrated){wasCalibrated=true;callbackRef.current?.()}
     if(!pose.calibrated)wasCalibrated=false;
    }catch(e){halt();publish({active:true,stage:'error',ready:false,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,message:explainError(e,'tracking')});console.warn('Head tracking stopped',e)}
   };animation.current=requestAnimationFrame(frame);return true
  }catch(e){if(alive()){const stage=stageRef.current;halt();publish({active:true,stage:'error',ready:false,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,message:explainError(e,stage)});console.warn('Camera initialization failed:',e)}return false}
 },[halt,publish]);
 useEffect(()=>{const cleanup=()=>halt();window.addEventListener('pagehide',cleanup);return()=>{window.removeEventListener('pagehide',cleanup);halt()}},[halt]);
 return {status,control,videoRef,landmarkCanvasRef,start,stop,calibrate}
}
