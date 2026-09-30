import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { outline, extrude, mesh, box, beam, instances, segmentTransform } from './geometry.js';
import { makeMaterials } from './materials.js';

function body(root, m) {
  const ring = outline();
  ring.holes.push(new THREE.Path(outline(.915).getPoints(96)));
  mesh(root, 'continuous-bent-rim', extrude(ring, .247, .0035), m.lacquer, [0,.773,0]);
  const liner = outline(.91);
  liner.holes.push(new THREE.Path(outline(.881).getPoints(96)));
  mesh(root, 'inner-maple-rim', extrude(liner, .153, .002), m.maple, [0,.79,0]);
  mesh(root, 'spruce-soundboard', extrude(outline(.88), .009, .001), m.soundboard, [0,.804,0]);
  // Actual underbody depth and braces, visible from low viewpoints.
  mesh(root, 'bottom-perimeter', extrude(ring, .058, .004), m.underside, [0,.712,0]);
  for (let i = 0; i < 5; i++) {
    const x = -.6 + i * .16;
    box(root, `underside-brace-${i}`, [.065,.115,1.85-i*.14], [x,.71,.03], m.maple, .008);
  }
  box(root, 'keyboard-bed', [1.558,.075,.4], [0,.714,-1.206], m.lacquer, .012);
  box(root, 'front-keyslip', [1.45,.065,.031], [0,.735,-1.401], m.lacquer, .006);
  for (const x of [-.695,.695]) box(root, 'cheek-block', [.165,.124,.376], [x,.785,-1.202], m.lacquer, .009);
  box(root, 'fallboard-open', [1.237,.105,.043], [0,.881,-1.172], m.lacquer, .006);
  box(root, 'fallboard-lip', [1.245,.017,.032], [0,.824,-1.193], m.lacquer, .004);
  box(root, 'red-felt-key-rail', [1.228,.006,.012], [0,.781,-1.199], m.felt, .001);
}

function keyboard(root, m) {
  const group = new THREE.Group(); group.name = 'keyboard-88-keys'; root.add(group);
  const whiteWidth = 1.228 / 52, blackWidth = .0128;
  const isBlack = midi => [1,3,6,8,10].includes(midi % 12);
  let white = 0;
  for (let midi = 21; midi <= 108; midi++) {
    if (isBlack(midi)) continue;
    const x = -.614 + whiteWidth * (white + .5);
    const leftNotch = midi > 21 && isBlack(midi - 1);
    const rightNotch = midi < 108 && isBlack(midi + 1);
    const w = whiteWidth - .00155, half = w / 2;
    const s = new THREE.Shape();
    // White keys have genuine cutouts around the black keys, not overlapping blocks.
    const coords = [[-half,.08],[half,.08],[half,.007],[half-(rightNotch ? blackWidth*.54 : 0),.007],[half-(rightNotch ? blackWidth*.54 : 0),-.08],[-half+(leftNotch ? blackWidth*.54 : 0),-.08],[-half+(leftNotch ? blackWidth*.54 : 0),.007],[-half,.007]];
    coords.forEach(([a,b],i) => i ? s.lineTo(a,b) : s.moveTo(a,b)); s.closePath();
    const key = mesh(group, `key-${midi}`, extrude(s,.02,.00025), m.ivory, [x,.758,-1.29]);
    key.userData.midi = midi; key.userData.natural = true;
    white++;
  }
  const blackGeometry = new RoundedBoxGeometry(blackWidth,.02,.098,2,.0013);
  const placements = [];
  let precedingWhite = 0;
  for (let midi=21;midi<=108;midi++) {
    if (!isBlack(midi)) { precedingWhite++; continue; }
    placements.push({ position: [-.614 + precedingWhite * whiteWidth,.7815,-1.25] });
  }
  const sharps = instances(group, 'black-keys-36', blackGeometry, m.ebony, placements);
  sharps.userData.midi = Array.from({length:88},(_,i)=>i+21).filter(isBlack);
  group.userData = { count:88, naturals:52, sharps:36, firstMidi:21, lastMidi:108 };
}

function plate(root, m) {
  const group = new THREE.Group(); group.name='cast-iron-plate'; root.add(group);
  const frame = outline(.864);
  const inset = outline(.791);
  frame.holes.push(new THREE.Path(inset.getPoints(96)));
  mesh(group,'cast-perimeter',extrude(frame,.033,.003),m.plate,[0,.85,0]);
  const pinField = new THREE.Shape();
  pinField.moveTo(-.645,.873); pinField.lineTo(.643,.873); pinField.lineTo(.637,.582);
  pinField.bezierCurveTo(.25,.555,-.15,.61,-.64,.675);pinField.closePath();
  for (let i=0;i<3;i++) {
    const hole = new THREE.Path(); hole.absellipse(-.3 + i*.28,.777,.04,.043,0,Math.PI*2,true); pinField.holes.push(hole);
  }
  mesh(group,'tuning-pin-plate-with-portholes',extrude(pinField,.026,.003),m.plate,[0,.85,0]);
  // Cast ribs follow the string scale, with raised circular bosses.
  const ribs = [
    [[-.55,.858,-.61],[-.56,.858,1.03]],
    [[-.34,.858,-.64],[-.39,.858,1.12]],
    [[-.05,.858,-.64],[-.24,.858,.91]],
    [[.27,.858,-.62],[.03,.858,.63]],
    [[.56,.858,-.58],[.22,.858,.22]],
  ];
  ribs.forEach(([a,b],i) => {
    const rib = box(group,`plate-rib-${i}`,[.028,.035,new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b))],new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5).toArray(),m.plate,.009);
    rib.rotation.y = Math.atan2(b[0]-a[0],b[2]-a[2]);
  });
  const bosses=[], bolts=[];
  for (let i=0;i<16;i++) {
    const theta=i/16*Math.PI*2;
    // Sample only points on the perimeter; independent placement keeps holes open.
    const p=outline(.84).getSpacedPoints(16)[i];
    bosses.push({position:[p.x,.886,-p.y],scale:[.012,.013,.012]});
    bolts.push({position:[p.x,.898,-p.y],scale:[.005,.003,.005], quaternion:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),theta)});
  }
  instances(group,'cast-bolt-bosses',new THREE.CylinderGeometry(1,1,1,16),m.plate,bosses);
  instances(group,'hex-plate-bolts',new THREE.CylinderGeometry(1,1,1,6),m.steel,bolts);
}

function bridge(root, name, points, m) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  // A vertical ribbon gives the bridge a flat top and substantial wooden body.
  const samples=curve.getPoints(64), shape=new THREE.Shape();
  const left=[],right=[];
  samples.forEach((p,i)=>{
    const t=curve.getTangent(i/64); const n=new THREE.Vector3(-t.z,0,t.x).normalize().multiplyScalar(.019);
    left.push([p.x+n.x,-p.z-n.z]);right.push([p.x-n.x,-p.z+n.z]);
  });
  [...left,...right.reverse()].forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const height=name==='bass-bridge'?.098:.069;
  mesh(root,name,extrude(shape,height,.002),m.maple,[0,.815,0]);
  mesh(root,`${name}-graphite-cap`,extrude(shape,.003,.001),m.damper,[0,.815+height,0]);
}

function strings(root, m) {
  const group=new THREE.Group(); group.name='string-scale';root.add(group);
  bridge(group,'bass-bridge',[[-.31,0,1.05],[-.08,0,.92],[.085,0,.69]],m);
  bridge(group,'treble-bridge',[[-.5,0,.69],[-.27,0,.56],[-.01,0,.35],[.27,0,.07],[.53,0,-.28]],m);
  const copper=[],steel=[],pins=[],hitch=[],dampers=[],wools=[],bridgePins=[], windings=[];
  let stringCount=0;
  for(let note=0;note<88;note++) {
    const t=note/87, bass=note<26;
    const count=note<10?1:note<26?2:3;
    const xStart=-.617+t*1.215;
    const zStart=-.703 + (note%3)*.014;
    const end = bass ? [-.29 + note/25*.365,1.04-note/25*.34] : [-.49+(note-26)/61*1.03,.69-(note-26)/61*.97];
    const y=bass?.928:.899;
    for(let strand=0;strand<count;strand++) {
      const shift=(strand-(count-1)/2)*.0042;
      const a=[xStart+shift,y,zStart], b=[end[0]+shift,y-.012,end[1]];
      (bass?copper:steel).push(segmentTransform(a,b,bass?.0012:.00063));
      // Speaking length continues across the bridge to a separate hitch pin.
      const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
      const c=new THREE.Vector3(...b).addScaledVector(v,bass?.065:.052).toArray();
      (bass?copper:steel).push(segmentTransform(b,c,bass?.0012:.00063));
      pins.push({position:[a[0],.904,zStart-.016-(strand*.016)],scale:[.0031,.027,.0031]});
      hitch.push({position:[c[0],y-.017,c[2]],scale:[.0023,.016,.0023]});
      bridgePins.push({position:[b[0]-.002,y-.014,b[2]-.004],scale:[.0013,.02,.0013]});
      if(bass) windings.push(segmentTransform([a[0],y,zStart+.047],[a[0]+v.x*.074,y,zStart+.047+v.z*.027],.0015));
      stringCount++;
    }
    if(note<66) {
      const u=.19;
      dampers.push({position:[xStart+(end[0]-xStart)*u,y+.023,zStart+(end[1]-zStart)*u],scale:[1,1,1],quaternion:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(end[0]-xStart,end[1]-zStart))});
      wools.push({...dampers.at(-1),position:[dampers.at(-1).position[0],y+.006,dampers.at(-1).position[2]]});
    }
  }
  const unit=new THREE.CylinderGeometry(1,1,1,6);
  instances(group,'copper-wound-bass-strings',unit,m.copper,copper,false);
  instances(group,'steel-treble-strings',unit,m.steel,steel,false);
  instances(group,'tuning-pins',new THREE.CylinderGeometry(1,1,1,8),m.pin,pins);
  instances(group,'hitch-pins',unit,m.steel,hitch,false);
  instances(group,'bridge-pins',unit,m.pin,bridgePins,false);
  instances(group,'bass-winding-collars',unit,m.copper,windings,false);
  instances(group,'damper-maple-heads',new RoundedBoxGeometry(.012,.013,.046,2,.002),m.damper,dampers);
  instances(group,'damper-wool',new RoundedBoxGeometry(.013,.009,.039,2,.001),m.wool,wools);
  box(group,'damper-felt-crossbar',[1.25,.013,.022],[0,.865,-.565],m.felt,.002);
  group.userData={notes:88,strings:stringCount,bassNotes:26};
}

function legs(root,m) {
  const positions=[[-.625,-1.07],[.625,-1.07],[-.32,1.1]];
  positions.forEach(([x,z],i)=>{
    const group=new THREE.Group();group.name=`leg-${i+1}`;group.position.set(x,0,z);root.add(group);
    box(group,'leg-socket',[.18,.093,.18],[0,.697,0],m.lacquer,.016);
    const geo=new THREE.CylinderGeometry(.072,.047,.53,4,1);
    geo.rotateY(Math.PI/4);
    mesh(group,'tapered-leg',geo,m.lacquer,[0,.415,0]);
    box(group,'leg-foot',[.115,.065,.122],[0,.119,0],m.lacquer,.009);
    beam(group,'caster-stem',[0,.047,0],[0,.093,0],.012,m.brass);
    box(group,'caster-fork',[.058,.042,.065],[0,.058,0],m.brass,.005);
    const wheel=mesh(group,'double-caster',new THREE.CylinderGeometry(.035,.035,.077,24),m.brass,[0,.039,0]);wheel.rotation.z=Math.PI/2;
    for(const dx of [-.027,.027]) {
      const tread=mesh(group,'caster-tread',new THREE.TorusGeometry(.029,.006,8,24),m.rubber,[dx,.039,0]);tread.rotation.y=Math.PI/2;
    }
  });
  const lyre=new THREE.Group();lyre.name='pedal-lyre';root.add(lyre);
  box(lyre,'lyre-upper-cap',[.27,.064,.14],[0,.652,-1.01],m.lacquer,.012);
  for(const x of [-.086,.086]) beam(lyre,'lyre-column',[x,.19,-1.12],[x,.62,-1.015],.021,m.lacquer,.028);
  box(lyre,'lyre-base',[.29,.056,.135],[0,.168,-1.13],m.lacquer,.012);
  for(const x of [-.065,0,.065]) {
    const pedal=box(lyre,'brass-pedal',[.037,.019,.142],[x,.137,-1.227],m.brass,.009);pedal.rotation.x=-.11;
    beam(lyre,'pedal-rod',[x,.183,-1.098],[x,.653,-1.045],.0035,m.brass);
  }
  for(const x of [-.1,.1]) beam(lyre,'lyre-brace',[x,.23,-1.07],[x*2,.709,-.6],.006,m.steel);
}

function lid(root,m) {
  const group=new THREE.Group();group.name='open-lid';group.position.set(-.781,1.038,0);group.rotation.z=THREE.MathUtils.degToRad(54);root.add(group);
  const geo=extrude(outline(),.029,.005);geo.translate(.781,0,0);
  mesh(group,'lid-black-polish',geo,m.lacquer);
  const bottom=extrude(outline(.985),.002,.001);bottom.translate(.781,0,0);
  mesh(group,'lid-underside',bottom,m.underside,[0,-.005,0]);
  // Long split-fold hinge and polished screws follow the lid itself.
  beam(group,'lid-fold-hinge', [.025,.034,-.62],[1.53,.034,-.62],.003,m.brass);
  for(const z of [-.6,.28,.9]) {
    beam(root,'rim-lid-hinge',[-.785,1.025,z-.032],[-.785,1.025,z+.032],.005,m.brass);
    box(root,'hinge-leaf',[.015,.026,.055],[-.782,1.016,z],m.brass,.002);
  }
  group.updateMatrix();
  const anchor=new THREE.Vector3(1.135,-.008,.28).applyMatrix4(group.matrix);
  beam(root,'lid-prop',[.327,1.019,.28],anchor.toArray(),.013,m.lacquer,.01);
  box(root,'prop-cup',[.039,.014,.037],[.327,1.021,.28],m.brass,.003);
  const music=new THREE.Group();music.name='music-desk';music.position.set(0,1.013,-.785);music.rotation.x=THREE.MathUtils.degToRad(-12);root.add(music);
  const s=new THREE.Shape();s.moveTo(-.41,0);s.lineTo(.41,0);s.lineTo(.41,.225);s.quadraticCurveTo(.41,.245,.38,.245);s.lineTo(-.38,.245);s.quadraticCurveTo(-.41,.245,-.41,.225);s.closePath();
  const musicGeometry=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:3,curveSegments:12});
  mesh(music,'solid-music-rest',musicGeometry,m.lacquer);
  box(music,'music-rest-ledge',[.845,.018,.055],[0,.012,-.02],m.lacquer,.004);
  for(const x of [-.25,.25]) beam(root,'desk-support',[x,.988,-.67],[x,1.17,-.745],.009,m.lacquer);
  box(root,'desk-rail',[1.29,.029,.125],[0,.993,-.75],m.lacquer,.004);
}

function lettering(root,m) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#c4a16b';ctx.textAlign='center';ctx.font='44px Georgia';
  ctx.fillText('S T E I N W A Y  &  S O N S',512,66);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const label=mesh(root,'fallboard-gold-lettering',new THREE.PlaneGeometry(.245,.0306),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),[0,.881,-1.195]);
  label.rotation.y=Math.PI;
  label.castShadow=false;label.receiveShadow=false;
}

export function createPiano() {
  const root=new THREE.Group();root.name='concert-grand-d-reference';
  const materials=makeMaterials();
  body(root,materials);keyboard(root,materials);plate(root,materials);strings(root,materials);legs(root,materials);lid(root,materials);lettering(root,materials);
  root.userData={lengthMetres:2.74,widthMetres:1.56,reference:'Steinway Model D',newGeometry:true};
  return root;
}
