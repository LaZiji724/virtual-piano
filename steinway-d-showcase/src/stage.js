import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { box, instances } from './geometry.js';
import { woodTexture } from './materials.js';

export function createEnvironment(renderer) {
  // Capture an original studio-light rig once, independently of the visible stage.
  // Large luminous panels give the black lacquer broad, continuous highlights.
  const room=new THREE.Scene();room.background=new THREE.Color(.12,.115,.105);
  const panel=(name,size,position,color)=>{
    const obj=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(...color)}));obj.name=name;obj.position.set(...position);room.add(obj);return obj;
  };
  panel('softbox-key',[2.5,3.8,.05],[2.5,2.8,-3.4],[3.6,3.1,2.4]).rotation.y=-.45;
  panel('softbox-edge',[.7,3.7,.05],[-2.7,2.5,-1.5],[1.3,1.5,1.75]).rotation.y=.5;
  panel('front-lacquer-bounce',[2.7,2.6,.05],[-3.6,1.6,-4.6],[1.8,1.8,1.85]).rotation.y=.4;
  panel('side-softbox',[.05,2.8,3.5],[4.2,2,-.5],[1.75,1.65,1.5]);
  panel('softbox-rear',[3.4,1.1,.05],[0,3.3,3.6],[2.4,2.0,1.5]);
  panel('ceiling-bounce',[4.8,.05,2.8],[0,5.2,0],[1.5,1.35,1.2]);
  panel('dark-ground',[12,.05,12],[0,-1.2,0],[.035,.025,.017]);
  const pmrem=new THREE.PMREMGenerator(renderer);const target=pmrem.fromScene(room,0,.1,30);pmrem.dispose();
  room.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  return target;
}

export function createStage(scene,renderer) {
  const stage=new THREE.Group();stage.name='concert-hall-stage';scene.add(stage);
  const grain=woodTexture(true);grain.repeat.set(12,12);
  const floorMat=new THREE.MeshStandardMaterial({map:grain,color:0xc7bcb1,roughness:.43,metalness:0});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(24,24),floorMat);floor.name='warm-oak-stage';floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;stage.add(floor);
  const reflection=new Reflector(new THREE.PlaneGeometry(18,18),{textureWidth:768,textureHeight:768,color:0x9d8b75,clipBias:.004});
  reflection.name='subtle-floor-reflection';reflection.rotation.x=-Math.PI/2;reflection.position.y=.0015;
  reflection.material.transparent=true;reflection.material.opacity=.13;reflection.material.depthWrite=false;
  // Reflector's stock shader has an opaque alpha. Explicitly mix only 13% of its
  // rendered reflection, letting the real wood grain and shadows remain visible.
  reflection.material.fragmentShader=reflection.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','gl_FragColor = vec4( blendOverlay( base.rgb, color ), 0.13 );');
  stage.add(reflection);
  const wallMat=new THREE.MeshStandardMaterial({color:0x201a16,roughness:.85});
  box(stage,'acoustic-back-wall',[18,7,.18],[0,3.5,5.4],wallMat,.001);
  const slatMat=new THREE.MeshStandardMaterial({color:0x3c2c20,roughness:.6});
  const slats=[];
  for(let i=0;i<101;i++) slats.push({position:[-8.5+i*.17,2.35,5.25],scale:[.055,4.55,.13]});
  instances(stage,'vertical-acoustic-slats',new THREE.BoxGeometry(1,1,1),slatMat,slats);
  box(stage,'stage-baseboard',[18,.11,.12],[0,.075,5.15],new THREE.MeshStandardMaterial({color:0x181412,roughness:.7}),.002);
  const dark=new THREE.MeshStandardMaterial({color:0x161616,roughness:1});
  for(const x of [-6,6]) box(stage,'hall-side-wing',[.12,7,10],[x,3.5,1],dark,.001);
  const hemi=new THREE.HemisphereLight(0xd9e1ef,0x65503b,1.05);scene.add(hemi);
  function spot(name,color,intensity,position,target,shadow=false) {
    const light=new THREE.SpotLight(color,intensity,0,.68,.65,2);light.name=name;light.position.set(...position);light.target.position.set(...target);
    light.castShadow=shadow;
    if(shadow){light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00015;light.shadow.normalBias=.018;light.shadow.camera.near=.5;light.shadow.camera.far=15;light.shadow.focus=.75;}
    scene.add(light,light.target);return light;
  }
  const key=spot('warm-key',0xffe7c1,100,[1.8,5,-3],[0,.8,0],true);
  spot('cool-fill',0xcdddf4,47,[-3,3.2,-1.7],[0,.9,0]);
  spot('golden-rim',0xffdc9f,125,[.6,4.6,3.3],[-.2,1.1,.2]);
  // Soft elliptical contact shadow supplements the direct-light shadow map.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(128,128,8,128,128,128);gradient.addColorStop(0,'rgba(0,0,0,.3)');gradient.addColorStop(.55,'rgba(0,0,0,.18)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(2.1,3.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));contact.name='soft-underbody-occlusion';contact.rotation.x=-Math.PI/2;contact.position.set(0,.004,-.04);stage.add(contact);
  return {reflection,key};
}
