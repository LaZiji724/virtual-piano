import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { outline, extrude, profileExtrude, mesh, box, beam, instances, segmentTransform } from './geometry.js';
import { makeMaterials } from './materials.js';
import { SPEC, keyLayout } from './spec.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

function body(root, m) {
  const ring = outline();
  ring.holes.push(new THREE.Path(outline(.915).getPoints(96)));
  mesh(root, 'continuous-bent-rim', extrude(ring, .233, .003), m.lacquer, [0,.764,0]);
  const liner = outline(.91);
  liner.holes.push(new THREE.Path(outline(.881).getPoints(96)));
  mesh(root, 'inner-maple-rim', extrude(liner, .185, .002), m.maple, [0,.79,0]);
  mesh(root, 'spruce-soundboard', extrude(outline(.88), .009, .001), m.soundboard, [0,.804,0]);
  // Actual underbody depth and braces, visible from low viewpoints.
  mesh(root, 'bottom-perimeter', extrude(ring, .058, .004), m.underside, [0,.712,0]);
  for (let i = 0; i < 5; i++) {
    const x = -.6 + i * .16;
    box(root, `underside-brace-${i}`, [.065,.115,1.85-i*.14], [x,.71,.03], m.maple, .008);
  }
  box(root,'underbody-transverse-brace',[1.44,.09,.07],[0,.7,-.6],m.maple,.004);
  box(root, 'keyboard-bed', [1.572,.062,.535], [0,.681,-1.139], m.lacquer, .004);
  box(root, 'front-keyslip', [1.565,.057,.026], [0,.708,-1.394], m.lacquer, .004);
  // Curved cheeks rise from the keyslip to the main rim, as on real grands.
  const cheek=new THREE.Shape();cheek.moveTo(-1.402,.704);cheek.lineTo(-1.402,.774);
  cheek.quadraticCurveTo(-1.391,.801,-1.367,.803);cheek.lineTo(-1.314,.803);
  cheek.bezierCurveTo(-1.243,.803,-1.2,.833,-1.19,.893);
  cheek.bezierCurveTo(-1.176,.953,-1.19,.98,-1.153,.997);
  cheek.lineTo(-.865,.997);cheek.lineTo(-.865,.71);cheek.closePath();
  const cheekGeo=profileExtrude(cheek,.054);
  mesh(root,'curved-cheek-left',cheekGeo,m.lacquer,[-.732,0,0]);
  mesh(root,'curved-cheek-right',cheekGeo,m.lacquer,[.786,0,0]);
  for(const x of [-.67,.67])box(root,'key-end-block',[.106,.047,.171],[x,.739,-1.294],m.lacquer,.004);
  // A bowed fallboard replaces the flat vertical slab behind the keyboard.
  const profile=new THREE.Shape();profile.moveTo(-1.206,.761);
  profile.bezierCurveTo(-1.201,.832,-1.11,.854,-1.065,.954);
  profile.lineTo(-1.037,.954);profile.bezierCurveTo(-1.075,.838,-1.177,.813,-1.182,.761);profile.closePath();
  mesh(root,'curved-fallboard',profileExtrude(profile,1.236,.002),m.lacquer,[.618,0,0]);
  box(root, 'fallboard-lip', [1.241,.014,.025], [0,.754,-1.201], m.lacquer, .003);
  box(root, 'red-felt-key-rail', [1.226,.005,.008], [0,.747,-1.219], m.felt, .001);
}

function keyboard(root, m) {
  const group = new THREE.Group(); group.name = 'keyboard-88-keys'; root.add(group);
  const layout=keyLayout(),whiteWidth=SPEC.whitePitch-SPEC.keyGap;
  const blackFront=SPEC.keyFront+SPEC.whiteLength-SPEC.blackLength;
  const midZ=SPEC.keyFront+SPEC.whiteLength/2;
  const notchY=-(blackFront-.0008-midZ);
  for (const keyInfo of layout.filter(k=>!k.black)) {
    const {midi,x}=keyInfo;
    const left=layout.find(k=>k.midi===midi-1&&k.black),right=layout.find(k=>k.midi===midi+1&&k.black);
    const half = whiteWidth / 2;
    const rearLeft=left?left.x+SPEC.blackBase/2+.00075-x:-half;
    const rearRight=right?right.x-SPEC.blackBase/2-.00075-x:half;
    const s = new THREE.Shape();
    const coords=[[-half,SPEC.whiteLength/2],[half,SPEC.whiteLength/2],[half,notchY],[rearRight,notchY],[rearRight,-SPEC.whiteLength/2],[rearLeft,-SPEC.whiteLength/2],[rearLeft,notchY],[-half,notchY]];
    coords.forEach(([a,b],i) => i ? s.lineTo(a,b) : s.moveTo(a,b)); s.closePath();
    const key = mesh(group, `key-${midi}`, extrude(s,.019,.00015), m.ivory, [x,SPEC.keyTop-.01915,midZ]);
    key.userData.midi = midi; key.userData.natural = true;
  }
  const b=new THREE.Shape(),base=SPEC.blackBase/2-.00015,top=SPEC.blackTop/2-.00015;
  b.moveTo(-base,0);b.lineTo(base,0);b.lineTo(top,.0227);b.lineTo(-top,.0227);b.closePath();
  const blackGeometry=new THREE.ExtrudeGeometry(b,{depth:SPEC.blackLength-.0003,bevelEnabled:true,bevelSize:.00015,bevelThickness:.00015,bevelSegments:2,steps:1});
  blackGeometry.translate(0,0,-(SPEC.blackLength-.0003)/2);
  const placements=layout.filter(k=>k.black).map(k=>({position:[k.x,SPEC.keyTop+SPEC.blackRise-.02285,blackFront+SPEC.blackLength/2]}));
  const sharps = instances(group, 'black-keys-36', blackGeometry, m.ebony, placements);
  sharps.userData.midi=layout.filter(k=>k.black).map(k=>k.midi);
  group.userData = { count:88,naturals:52,sharps:36,firstMidi:21,lastMidi:108,width:52*SPEC.whitePitch-SPEC.keyGap,octave:SPEC.octave,whiteLength:SPEC.whiteLength,blackLength:SPEC.blackLength,blackBase:SPEC.blackBase,blackTop:SPEC.blackTop,blackRise:SPEC.blackRise };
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
  const positions=[[-.665,-1.1],[.665,-1.1],[-.35,1.105]];
  positions.forEach(([x,z],i)=>{
    const group=new THREE.Group();group.name=`leg-${i+1}`;group.position.set(x,0,z);root.add(group);
    box(group,'leg-socket',[.2,.085,.2],[0,i===2?.676:.662,0],m.lacquer,.013);
    const geo=new THREE.CylinderGeometry(.071,.045,.472,4,1);
    geo.rotateY(Math.PI/4);
    mesh(group,'tapered-leg',geo,m.lacquer,[0,.401,0]);
    box(group,'leg-foot',[.108,.064,.12],[0,.15,0],m.lacquer,.006);
    beam(group,'caster-stem',[0,.083,0],[0,.132,0],.012,m.brass);
    box(group,'caster-fork',[.073,.047,.069],[0,.093,0],m.brass,.005);
    for(const dx of [-.025,.025]) {
      const wheel=mesh(group,'brass-caster-wheel',new THREE.CylinderGeometry(.049,.049,.023,32),m.brass,[dx,.049,0]);wheel.rotation.z=Math.PI/2;
      const hub=mesh(group,'caster-hub',new THREE.CylinderGeometry(.024,.024,.027,24),m.brass,[dx,.049,0]);hub.rotation.z=Math.PI/2;
      const tread=mesh(group,'caster-tread',new THREE.TorusGeometry(.0435,.0035,8,32),m.rubber,[dx,.049,0]);tread.rotation.y=Math.PI/2;
    }
  });
  const lyre=new THREE.Group();lyre.name='pedal-lyre';root.add(lyre);
  box(lyre,'lyre-upper-cap',[.27,.064,.14],[0,.652,-1.01],m.lacquer,.012);
  for(const x of [-.086,.086]) beam(lyre,'lyre-column',[x,.19,-1.12],[x,.62,-1.015],.021,m.lacquer,.028);
  box(lyre,'lyre-base',[.29,.056,.135],[0,.168,-1.13],m.lacquer,.012);
  const foot=new THREE.Shape();foot.moveTo(-.006,-.07);foot.lineTo(.006,-.07);foot.lineTo(.015,.015);
  foot.quadraticCurveTo(.022,.045,.02,.063);foot.quadraticCurveTo(.018,.075,0,.075);foot.quadraticCurveTo(-.018,.075,-.02,.063);foot.quadraticCurveTo(-.022,.045,-.015,.015);foot.closePath();
  const pedalGeometry=extrude(foot,.009,.0015);
  for(const x of [-.065,0,.065]) {
    const pedal=mesh(lyre,'brass-pedal',pedalGeometry,m.brass,[x,.132,-1.227]);pedal.rotation.x=-.07;
    beam(lyre,'pedal-rod',[x,.183,-1.098],[x,.653,-1.045],.0035,m.brass);
  }
  for(const x of [-.086,.086]) beam(lyre,'lyre-brace',[x,.218,-1.112],[x*2,.7,-.6],.006,m.steel);
}

function lid(root,m) {
  const hingeX=-SPEC.width/2;
  const group=new THREE.Group();group.name='open-lid';group.position.set(hingeX,1.003,0);group.rotation.z=THREE.MathUtils.degToRad(SPEC.lidAngle);root.add(group);
  const geo=extrude(outline(1,-.58),.023,.004);geo.translate(-hingeX,0,0);
  mesh(group,'lid-black-polish',geo,m.lacquer);
  const bottom=extrude(outline(.99,-.58),.002,.001);bottom.translate(-hingeX,0,0);
  mesh(group,'lid-underside',bottom,m.underside,[0,-.005,0]);
  const mirrorGeo=new THREE.ShapeGeometry(outline(.994,-.58),64);mirrorGeo.scale(1,-1,1);
  const index=mirrorGeo.index;for(let i=0;i<index.count;i+=3){const b=index.getX(i+1);index.setX(i+1,index.getX(i+2));index.setX(i+2,b);}mirrorGeo.computeVertexNormals();
  const mirror=new Reflector(mirrorGeo,{textureWidth:1024,textureHeight:1024,color:0x74716b,clipBias:.001});
  mirror.name='polished-lid-interior-reflection';mirror.position.set(-hingeX,-.009,0);mirror.rotation.x=Math.PI/2;
  mirror.material.transparent=true;mirror.material.depthWrite=false;
  mirror.material.fragmentShader=mirror.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','gl_FragColor = vec4( blendOverlay( base.rgb, color ), 0.5 );');group.add(mirror);
  // Long split-fold hinge and polished screws follow the lid itself.
  box(group,'folded-front-lid',[1.564,.012,.304],[.79,.041,-.421],m.lacquer,.003);
  beam(group,'lid-fold-hinge', [.025,.034,-.58],[1.555,.034,-.58],.003,m.brass);
  for(const z of [-.6,.28,.9]) {
    beam(root,'rim-lid-hinge',[-.788,1.001,z-.032],[-.788,1.001,z+.032],.005,m.brass);
    box(root,'hinge-leaf',[.015,.026,.055],[-.785,.991,z],m.brass,.002);
  }
  group.updateMatrix();
  const anchor=new THREE.Vector3(1.005,-.008,.15).applyMatrix4(group.matrix);
  beam(root,'lid-prop',[.285,1.001,.15],anchor.toArray(),.016,m.lacquer,.011);
  box(root,'prop-cup',[.039,.014,.037],[.285,1.001,.15],m.brass,.003);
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
  ctx.fillText('C O N C E R T   G R A N D',512,66);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const label=mesh(root,'fallboard-gold-lettering',new THREE.PlaneGeometry(.245,.0306),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),[0,.8318,-1.1684]);
  label.rotation.y=Math.PI;
  label.rotation.x=-.89;
  label.castShadow=false;label.receiveShadow=false;
}

export function createPiano() {
  const root=new THREE.Group();root.name='original-concert-grand-275';
  const materials=makeMaterials();
  body(root,materials);keyboard(root,materials);plate(root,materials);strings(root,materials);legs(root,materials);lid(root,materials);lettering(root,materials);
  root.userData={lengthMetres:SPEC.length,widthMetres:SPEC.width,closedHeight:SPEC.closedHeight,name:SPEC.name,reference:'Cross-manufacturer study; original geometry',newGeometry:true};
  return root;
}
