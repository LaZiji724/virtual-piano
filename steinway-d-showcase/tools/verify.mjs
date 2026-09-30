import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const executablePath=process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if(!existsSync(executablePath)) throw new Error('Set CHROME_PATH to an installed Chromium browser.');
const browser=await puppeteer.launch({executablePath,headless:!process.argv.includes('--headed'),args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const page=await browser.newPage();await page.setViewport({width:1440,height:900,deviceScaleFactor:1.5});
const errors=[],failedRequests=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
page.on('requestfailed',req=>failedRequests.push(req.url()));page.on('response',res=>{if(res.status()>=400)failedRequests.push(`${res.status()} ${res.url()}`);});
const shots=fileURLToPath(new URL('../shots/',import.meta.url));await mkdir(shots,{recursive:true});
const report={viewport:'1440 × 900',deviceScaleFactor:1.5,errors,failedRequests,screenshots:[],scenarios:[]};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try {
  await page.goto(process.env.SHOWCASE_URL || 'http://127.0.0.1:4178',{waitUntil:'networkidle0'});
  await page.waitForFunction(()=>window.showcase?.ready===true);
  report.structure=await page.evaluate(()=>{
    const piano=showcase.piano,keyboard=piano.getObjectByName('keyboard-88-keys');
    const invalid=[];piano.traverse(object=>{const positions=object.geometry?.attributes?.position;if(positions)for(let i=0;i<positions.array.length;i++){if(!Number.isFinite(positions.array[i])){invalid.push(object.name);break;}}});
    const gl=showcase.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const first=keyboard.getObjectByName('key-21'),last=keyboard.getObjectByName('key-108');first.geometry.computeBoundingBox();last.geometry.computeBoundingBox();
    const rim=piano.getObjectByName('continuous-bent-rim');rim.geometry.computeBoundingBox();
    const black=keyboard.getObjectByName('black-keys-36');black.geometry.computeBoundingBox();
    const bounds={keyboardWidth:last.position.x+last.geometry.boundingBox.max.x-first.position.x-first.geometry.boundingBox.min.x,rimWidth:rim.geometry.boundingBox.max.x-rim.geometry.boundingBox.min.x,whiteLength:first.geometry.boundingBox.max.z-first.geometry.boundingBox.min.z,blackLength:black.geometry.boundingBox.max.z-black.geometry.boundingBox.min.z,blackBase:black.geometry.boundingBox.max.x-black.geometry.boundingBox.min.x,keyTop:first.position.y+first.geometry.boundingBox.max.y};
    return {keyboard:keyboard.userData,whiteMeshes:keyboard.children.filter(o=>o.name.startsWith('key-')).length,blackInstances:black.count,stringScale:piano.getObjectByName('string-scale').userData,invalidGeometry:invalid,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),model:piano.userData,measuredBounds:bounds};
  });
  assert.equal(report.structure.whiteMeshes,52);assert.equal(report.structure.blackInstances,36);assert.equal(report.structure.stringScale.notes,88);assert.deepEqual(report.structure.invalidGeometry,[]);
  const bounds=report.structure.measuredBounds;
  assert.ok(Math.abs(bounds.keyboardWidth-1.22555)<.001);assert.ok(Math.abs(bounds.rimWidth-1.58)<.001);assert.ok(Math.abs(bounds.whiteLength-.15)<.001);assert.ok(Math.abs(bounds.blackLength-.095)<.001);assert.ok(Math.abs(bounds.blackBase-.0127)<.0005);
  report.scenarios.push('measured mesh proportions against independent reference dimensions');
  report.scenarios.push('88-key count and finite geometry');
  for(const name of ['hero','keyboard','interior','pedals','left','right','rear','top']) {
    if(['hero','keyboard','interior','pedals'].includes(name)) {
      await page.click(`[data-view="${name}"]`);
      await page.waitForFunction(n=>document.querySelector(`[data-view="${n}"]`).getAttribute('aria-pressed')==='true',{},name);
      await delay(1150);
    } else {await page.evaluate(n=>showcase.setView(n,true),name);await delay(250);}
    await page.screenshot({path:`${shots}${name}.png`});report.screenshots.push(`shots/${name}.png`);
  }
  report.scenarios.push('four view buttons and eight screenshot viewpoints');
  await page.click('#reset');await delay(1100);
  assert.equal(await page.$eval('[data-view="hero"]',b=>b.getAttribute('aria-pressed')),'true');
  const before=await page.evaluate(()=>showcase.camera.position.toArray());
  await page.mouse.move(850,400);await page.mouse.down();await page.mouse.move(1030,430,{steps:15});await page.mouse.up();await delay(400);
  const after=await page.evaluate(()=>showcase.camera.position.toArray());assert.notDeepEqual(before,after);
  const distanceBefore=await page.evaluate(()=>showcase.camera.position.distanceTo(showcase.controls.target));
  await page.mouse.wheel({deltaY:-250});await delay(500);
  const distanceAfter=await page.evaluate(()=>showcase.camera.position.distanceTo(showcase.controls.target));assert.ok(distanceAfter<distanceBefore);
  report.scenarios.push('mouse orbit, wheel zoom, reset');
  await page.evaluate(()=>{showcase.setView('hero',true);showcase.controls.autoRotate=true;showcase.controls.autoRotateSpeed=.75;showcase.clearMetrics();});
  await delay(10500);report.performance=await page.evaluate(()=>{showcase.controls.autoRotate=false;return showcase.metrics();});
  assert.ok(report.performance.fps>=30,`FPS ${report.performance.fps.toFixed(1)} below 30`);
  assert.ok(report.performance.minOneSecondFps>=30,`Minimum 1-second FPS ${report.performance.minOneSecondFps.toFixed(1)} below 30`);
  report.scenarios.push('10-second rotating render at >=30 FPS');
  // Exercise extreme zoom and pan to validate collision and floor constraints.
  report.boundaries=await page.evaluate(async()=>{
    showcase.camera.position.set(0,.8,-.8);showcase.controls.target.set(0,.8,0);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const p=showcase.camera.position;
    return {position:p.toArray(),floorSafe:p.y>=.105,bodySafe:!(p.x>-.84&&p.x<.84&&p.z>-1.46&&p.z<1.4&&p.y>.1&&p.y<1.07)};
  });
  assert.ok(report.boundaries.floorSafe&&report.boundaries.bodySafe);report.scenarios.push('body and floor camera boundaries');
  await page.evaluate(()=>{const s=showcase;s.setView('plan',true);s.piano.getObjectByName('open-lid').visible=false;s.piano.getObjectByName('music-desk').visible=false;});await delay(200);await page.screenshot({path:`${shots}proportions.png`});report.screenshots.push('shots/proportions.png');
  await page.evaluate(()=>{showcase.piano.getObjectByName('open-lid').visible=true;showcase.piano.getObjectByName('music-desk').visible=true;});
  await page.setViewport({width:390,height:844,deviceScaleFactor:1});await page.evaluate(()=>showcase.setView('hero',true));await delay(350);
  assert.equal(await page.$$eval('[data-view]',bs=>bs.filter(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}).length),4);
  await page.screenshot({path:`${shots}mobile.png`});report.screenshots.push('shots/mobile.png');report.scenarios.push('390px responsive controls');
  // Offline file:// use is part of the delivered self-contained entry point.
  await page.goto(new URL('../index.html',import.meta.url).href,{waitUntil:'load'});await page.waitForFunction(()=>window.showcase?.ready);report.scenarios.push('file:// direct offline entry');
  assert.deepEqual(errors,[]);assert.deepEqual(failedRequests,[]);report.pass=true;
} catch(error){report.pass=false;report.failure=error.message;process.exitCode=1;}
finally {await writeFile(fileURLToPath(new URL('../verification.json',import.meta.url)),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();}
