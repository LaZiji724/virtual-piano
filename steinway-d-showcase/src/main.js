import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPiano } from './piano.js';
import { createStage, createEnvironment } from './stage.js';

const status=document.querySelector('#status');
try {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.domElement.setAttribute('aria-label','拖动查看钢琴，滚轮缩放');renderer.domElement.tabIndex=0;
  document.querySelector('#viewport').append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x191714);scene.fog=new THREE.FogExp2(0x191714,.065);
  const environment=createEnvironment(renderer);scene.environment=environment.texture;
  const camera=new THREE.PerspectiveCamera(39,window.innerWidth/window.innerHeight,.025,60);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;
  controls.minDistance=.35;controls.maxDistance=7.5;controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI*.485;
  controls.maxTargetRadius=2.3;controls.cursor.set(0,.95,0);
  const piano=createPiano();scene.add(piano);
  const stage=createStage(scene,renderer);renderer.shadowMap.needsUpdate=true;
  const lidMirror=piano.getObjectByName('polished-lid-interior-reflection');
  // Keep the two planar passes independent: recursive floor/lid rendering would
  // waste GPU work and produce unstable reflections of reflections.
  for(const [reflector,other] of [[stage.reflection,lidMirror],[lidMirror,stage.reflection]]){
    const original=reflector.onBeforeRender;
    reflector.onBeforeRender=function(...args){const wasVisible=other.visible;other.visible=false;try{original.apply(this,args);}finally{other.visible=wasVisible;}};
  }
  const views={
    hero:{position:[3.3,2.15,-3.4],target:[0,.92,-.02],label:'音乐厅舞台 / 整体视角'},
    keyboard:{position:[.1,1.19,-2.48],target:[0,.80,-1.19],label:'88 键 / 黑檀与象牙色键面'},
    interior:{position:[1.9,3.35,-.2],target:[-.03,.89,.11],label:'交叉弦列 / 铸铁板与木质音板'},
    pedals:{position:[.62,.42,-2.1],target:[.04,.23,-1.08],label:'三踏板 / 黄铜与漆面'},
    left:{position:[-3.9,2,-2.6],target:[-.1,1,.05]},
    right:{position:[4.2,1.85,.35],target:[0,1.08,0]},
    rear:{position:[1.85,2.1,4],target:[-.1,1.05,.25]},
    top:{position:[.5,4.8,.25],target:[0,.85,0]},
    plan:{position:[0,5,-.035],target:[0,.83,-.035]},
  };
  let transition=null;
  function setView(name,instant=false) {
    const view=views[name];if(!view)return;
    const endpoint=new THREE.Vector3(...view.position),target=new THREE.Vector3(...view.target);
    if(innerWidth<680){const factor=name==='pedals'?1.15:name==='hero'?2.05:1.75;endpoint.sub(target).multiplyScalar(factor).add(target);controls.maxDistance=12;}
    else controls.maxDistance=7.5;
    if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){camera.position.copy(endpoint);controls.target.copy(target);transition=null;controls.update();}
    else transition={started:performance.now(),position:camera.position.clone(),target:controls.target.clone(),endPosition:endpoint,endTarget:target};
    document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===name)));
    document.querySelector('#caption').textContent=view.label||'音乐厅舞台 / 自由视角';
  }
  setView('hero',true);
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
  document.querySelector('#reset').addEventListener('click',()=>setView('hero'));
  controls.addEventListener('start',()=>{transition=null;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));document.querySelector('#caption').textContent='音乐厅舞台 / 自由视角';});
  renderer.domElement.addEventListener('keydown',event=>{if(event.key==='Home'){event.preventDefault();setView('hero');}});
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();status.hidden=false;status.textContent='图形上下文中断，请刷新页面重新加载。';});
  let last=performance.now(),frames=[];
  function animate(now){
    if(transition){const t=Math.min((now-transition.started)/850,1),ease=t*t*(3-2*t);camera.position.lerpVectors(transition.position,transition.endPosition,ease);controls.target.lerpVectors(transition.target,transition.endTarget,ease);if(t===1)transition=null;}
    controls.update();
    // Orbit limits and a body-aware distance boundary keep free exploration clear
    // of the wooden floor and the solid piano. Close presets remain accessible.
    camera.position.y=Math.max(camera.position.y,.105);
    const local=piano.worldToLocal(camera.position.clone());
    if(local.x>-.84&&local.x<.84&&local.z>-1.46&&local.z<1.4&&local.y>.1&&local.y<1.07){
      const nearest=[{d:Math.abs(local.x+.87),axis:'x',value:-.87},{d:Math.abs(local.x-.87),axis:'x',value:.87},{d:Math.abs(local.z+1.49),axis:'z',value:-1.49},{d:Math.abs(local.z-1.43),axis:'z',value:1.43},{d:Math.abs(local.y-1.11),axis:'y',value:1.11}].sort((a,b)=>a.d-b.d)[0];camera.position[nearest.axis]=nearest.value;
    }
    const lid=piano.getObjectByName('open-lid'),lidPosition=lid.worldToLocal(camera.position.clone());
    if(lidPosition.x>0&&lidPosition.x<1.58&&lidPosition.z>-.58&&lidPosition.z<1.34&&lidPosition.y>-.045&&lidPosition.y<.07){lidPosition.y=lidPosition.y<.012?-.047:.072;camera.position.copy(lid.localToWorld(lidPosition));}
    camera.lookAt(controls.target);
    renderer.render(scene,camera);
    frames.push(now-last);if(frames.length>1000)frames.shift();last=now;
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
  // Local inspection interface for deterministic screenshot and performance QA.
  const metrics=()=>{
    const sorted=[...frames].sort((a,b)=>a-b),windows=[];let elapsed=0,count=0;
    for(const time of frames){elapsed+=time;count++;if(elapsed>=1000){windows.push(count*1000/elapsed);elapsed=0;count=0;}}
    return {fps:frames.length?frames.length*1000/frames.reduce((a,b)=>a+b,0):0,p95FrameMs:sorted[Math.floor(sorted.length*.95)]||0,minOneSecondFps:windows.length?Math.min(...windows):0,pixelRatio:renderer.getPixelRatio(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,frameCount:frames.length};
  };
  window.showcase={ready:true,renderer,scene,camera,controls,piano,views,setView,metrics,clearMetrics:()=>{frames=[];last=performance.now();},reflection:stage.reflection};
  status.hidden=true;
} catch(error){status.hidden=false;status.textContent=`无法加载三维展示：${error.message}`;console.error(error);}
