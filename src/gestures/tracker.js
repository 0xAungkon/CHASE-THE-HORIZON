// All executable WASM and model assets are hosted with the game.
let trackerPromise=null;
export function loadTracker(){
 if(trackerPromise)return trackerPromise;
 trackerPromise=(async()=>{
  const {FaceLandmarker,FilesetResolver}=await import('@mediapipe/tasks-vision');
  const root=import.meta.env.BASE_URL;
  const files=await FilesetResolver.forVisionTasks(root+'vision/wasm');
  // CPU is the compatibility-first choice; the small video input and throttled
  // inference keep render and tracking loops independent.
  return FaceLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetPath:root+'models/face_landmarker.task',delegate:'CPU'},
   runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true,
   minFaceDetectionConfidence:.45,minFacePresenceConfidence:.45,minTrackingConfidence:.45
  })
 })().catch(error=>{trackerPromise=null;throw error});
 return trackerPromise
}
