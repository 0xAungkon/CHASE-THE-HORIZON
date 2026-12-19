import React from 'react';
export function CameraPanel({head,settings,pending,onClose,onRetry,onStart}){
 const {status:s}=head,ready=s.stage==='ready',failed=s.stage==='error';
 const tilt=Math.round(s.tilt||0),pitch=Math.round(s.pitch||0);
 const dot=Math.max(0,Math.min(100,50+(s.steer||0)*50));
 return <section className="camera glass" hidden={!s.active} aria-label="Head tracking">
  <div className="camTop"><span className="camera-title"><i className={'status-dot '+(ready?'live':'')}/> Head tracking</span><button type="button" onClick={onClose} aria-label="Turn camera off">×</button></div>
  <div className="videoWrap">
   <video ref={head.videoRef} autoPlay playsInline muted />
   <canvas ref={head.landmarkCanvasRef} className="landmark-overlay" width="480" height="360" aria-hidden="true"/>
   {!ready&&<div className="faceGuide"/>}
   <div className="camera-indicator">{s.stage==='model'?'LOADING TRACKER':s.stage==='permission'?'CAMERA PERMISSION':s.stage==='error'?'UNAVAILABLE':s.stage==='calibrating'?'CALIBRATING':s.stage==='lost'?'FINDING HEAD':s.gesture.toUpperCase()}</div>
  </div>
  <div className="camBottom">
   <div className={'tracking-message '+(failed?'tracking-error':'')} role="status">{s.message}</div>
   {s.modelReady&&<span className="model-status">● Tracking model ready</span>}
   {s.stage==='calibrating'&&<div className="calibration-track"><i style={{width:(s.progress*100)+'%'}}/></div>}
   {s.calibrated&&<><div className="tilt-header"><b>STEERING</b><strong>{Math.abs(tilt)}° {tilt>2?'R':tilt< -2?'L':'·'}</strong></div><div className="tilt-meter"><i className="tilt-center"/><i className="tilt-dot" style={{left:dot+'%'}}/></div><div className="tilt-labels"><span>LEFT</span><span>STRAIGHT</span><span>RIGHT</span></div></>}
   {s.calibrated&&<><div className="tilt-header"><b>SPEED CONTROL</b><strong>{Math.abs(pitch)}° {pitch>2?'FWD':pitch< -2?'BACK':'·'}</strong></div><div className="tilt-meter pitch-meter"><i className="tilt-center"/><i className="tilt-dot" style={{left:(50+50*((s.throttle||0)-(s.brakePressure||0)))+'%'}}/></div><div className="tilt-labels"><span>BRAKE</span><span>COAST</span><span>ACCEL</span></div></>}
   {settings.optionalGestures&&s.calibrated&&<div className="gesture-readouts"><span>Wink <b>{Math.round(Math.max(s.left||0,s.right||0)*100)}%</b></span><span>Mouth <b>{Math.round((s.mouth||0)*100)}%</b></span></div>}
   {failed?<button className="small-primary" onClick={onRetry}>Retry camera</button>:s.modelReady&&<button onClick={head.calibrate} disabled={s.stage==='permission'||s.stage==='model'}>Recalibrate head position</button>}
   {ready&&pending&&<button className="small-primary" onClick={onStart}>Start driving</button>}
   <small>Tilt left/right to steer. Nod forward to accelerate; tilt back to brake.</small>
  </div>
 </section>
}
