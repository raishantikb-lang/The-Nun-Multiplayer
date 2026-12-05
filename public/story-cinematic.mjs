import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const manifest={
 'rod.glb':[5107036,'f684e804ef4236fea08ea2910717f951fdd0bfe7345575016b2c2290d57a494c'],
 'enda.glb':[6804628,'c528cb375d53e40af53d29b85bf1956661b973de701309db48fad43da8c70300'],
 'phillipa.glb':[2044500,'9515f8dba82186bcd3c924708af508a26cb4a42dfcfbc443df3b6e4fcb775fb8'],
 'baby_fully_rigged.glb':[2896544,'331f37c9309e2d8092cc46504d2f3ae594eb662a859d6f155303ceae48b4c9e5'],
 'young_evilnun.glb':[5116224,'a80145b1af717a663f0d3bbdd91a585665999ada73928c56872ea035009f757a']
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const vec=a=>new THREE.Vector3(...a);
const elevated=(a,h)=>[a[0],a[1]+h,a[2]];
const offset=(a,r,t)=>[a[0]+Math.cos(t)*r,a[1],a[2]+Math.sin(t)*r];
const face=(a,b)=>Math.atan2(b[0]-a[0],b[2]-a[2]);
const packNames=Object.keys(manifest);
async function verify(name,bytes){
 const [size,hash]=manifest[name];if(bytes.byteLength!==size)throw Error('Unexpected file size: '+name);
 const u=new Uint8Array(bytes),view=new DataView(bytes);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==size)throw Error('Invalid GLB: '+name);
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),b=>b.toString(16).padStart(2,'0')).join('');
 if(actual!==hash)throw Error('Checksum mismatch: '+name);
}
export async function readStoryPack(buffer){
 const view=new DataView(buffer),out={},dec=new TextDecoder();let at=0;
 while(at+30<=buffer.byteLength&&view.getUint32(at,true)===0x04034b50){
  const flags=view.getUint16(at+6,true),method=view.getUint16(at+8,true),size=view.getUint32(at+18,true),plain=view.getUint32(at+22,true),nl=view.getUint16(at+26,true),extra=view.getUint16(at+28,true);
  const begin=at+30+nl+extra,end=begin+size;
  if(end>buffer.byteLength||flags&9||method!==0||size!==plain)throw Error('Use the original uncompressed Build 38 story ZIP.');
  const name=dec.decode(new Uint8Array(buffer,at+30,nl));
  if(Object.hasOwn(manifest,name)){if(out[name])throw Error('Duplicate story model');out[name]=buffer.slice(begin,end);}
  at=end;
 }
 for(const name of packNames){if(!out[name])throw Error('Missing '+name);await verify(name,out[name]);}
 return out;
}
function fit(ctx,p){
 const y=ctx.floor(p[0],p[2],p[1]+.65,p[1]-2.6);
 if(!Number.isFinite(y))return null;
 const q=[p[0],y,p[2]];return ctx.open(q)?q:null;
}
function nearby(ctx,anchor,max=5){
 if(!anchor)return [];
 const candidates=[];
 for(const radius of [.6,1,1.5,2,2.6,3.2,4,5,6]){if(radius>max)continue;for(let j=0;j<16;j++){
  const q=fit(ctx,offset(anchor,radius,j*Math.PI/8));if(q)candidates.push(q);
 }}
 return candidates;
}
export function stageLayout(ctx){
 const laundry=ctx.laundry,entrance=ctx.entrance;
 if(!laundry||!entrance)throw Error('Required school scene markers missing.');
 const candidates=nearby(ctx,laundry,6);
 let meeting=null,ring=null;
 for(const c of candidates){
  for(const radius of [1.45,1.25,1.05]){for(const rotation of [0,Math.PI/8]){
   const points=Array.from({length:8},(_,i)=>fit(ctx,offset(c,radius,rotation+i*Math.PI/4)));
   if(points.every(p=>p&&Math.abs(p[1]-c[1])<.18)){meeting=c;ring=points;break;}
  }if(ring)break;}if(ring)break;
 }
 if(!ring)throw Error('Could not find clear meeting space near the laundry door on this map.');
 const steps=ctx.stairs.slice().sort((a,b)=>d(a,meeting)-d(b,meeting));
 const watcher=steps.map(p=>fit(ctx,p)).find(Boolean)||nearby(ctx,steps[0],2)[0];
 if(!watcher)throw Error('No clear staircase position.');
 const doors=nearby(ctx,entrance,6).sort((a,b)=>d(a,entrance)-d(b,entrance));
 let delivery=null;
 for(const a of doors){const b=doors.find(b=>d(a,b)>.95&&d(a,b)<1.65&&Math.abs(a[1]-b[1])<.15&&ctx.clear(elevated(a,1),elevated(b,1)));if(b){delivery=[a,b];break;}}
 if(!delivery)throw Error('No clear handover space near the entrance.');
 const witness=doors.find(q=>d(q,delivery[0])>2.1&&d(q,delivery[0])<4.5)||doors[doors.length-1];
 return {meeting,ring,watcher,delivery,witness};
}
function makeTexture(raw){
 if(!raw)return null;const bytes=raw.bytes;let tex;
 if(raw.fmt===34||raw.fmt===47){
  const fmt=raw.fmt===34?THREE.RGB_ETC2_Format:THREE.RGBA_ETC2_EAC_Format;
  if(!fmt)return null;
  tex=new THREE.CompressedTexture([{data:bytes,width:raw.w,height:raw.h}],raw.w,raw.h,fmt);
 }else{
  let rgba=bytes;
  if(raw.fmt===3){rgba=new Uint8Array(raw.w*raw.h*4);for(let i=0,j=0;i<bytes.length;i+=3,j+=4){rgba[j]=bytes[i];rgba[j+1]=bytes[i+1];rgba[j+2]=bytes[i+2];rgba[j+3]=255;}}
  if(rgba.byteLength!==raw.w*raw.h*4)return null;
  tex=new THREE.DataTexture(rgba,raw.w,raw.h,THREE.RGBAFormat);
 }
 tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex;
}
function createActor(model,height,scene){
 const source=clone(model.scene),group=new THREE.Group(),holder=new THREE.Group();holder.add(source);group.add(holder);
 source.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<.00001)throw Error('Empty character model');
 const scale=height/size.y;holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
 source.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;}});
 const mixer=new THREE.AnimationMixer(source);let current=null;
 const actor={group,holder,source,mixer,clips:model.animations,play(name,loop=true,speed=1){
  const clip=THREE.AnimationClip.findByName(model.animations,name);if(!clip)return;
  const next=mixer.clipAction(clip);if(next===current)return;next.reset();next.enabled=true;next.setEffectiveTimeScale(speed);next.setEffectiveWeight(1);next.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.play();if(current)current.crossFadeTo(next,.22,false);current=next;
 },place(p,t){group.position.set(...p);group.rotation.y=t;},hide(){group.visible=false;},show(){group.visible=true;}};
 scene.add(group);return actor;
}
async function readModels(pack){
 const loader=new GLTFLoader();const models={};
 // Decode sequentially to reduce peak memory on mobile.
 for(const name of packNames)models[name]=await loader.parseAsync(pack[name],'');
 return models;
}
export async function showStory(ctx){
 const layer=document.createElement('div');layer.style.cssText='position:fixed;inset:0;z-index:10050;background:#000;color:white;font-family:Original,Arial,sans-serif;overflow:hidden;touch-action:none;';
 const message=document.createElement('div');message.style.cssText='position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;z-index:4;white-space:pre-line;font:clamp(14px,3.5vh,22px) system-ui,sans-serif';
 const caption=document.createElement('div');caption.style.cssText='position:absolute;bottom:6vh;left:8%;right:8%;z-index:3;text-align:center;font:clamp(17px,4.2vh,29px) Original,Arial,sans-serif;text-shadow:0 2px 5px black,0 0 8px black;pointer-events:none';
 const fade=document.createElement('div');fade.style.cssText='position:absolute;inset:0;z-index:2;background:#000;opacity:1;pointer-events:none';
 const skip=document.createElement('button');skip.textContent='Skip';skip.style.cssText='position:absolute;right:3vw;top:3vh;z-index:5;border-radius:5px;padding:10px 20px;background:#171717b0';
 layer.append(fade,caption,message,skip);document.body.append(layer);
 let closed=false,renderer=null,scene=null,frame=0,actors=[],resources=[],pendingChoose=null;
 function close(){if(closed)return;closed=true;cancelAnimationFrame(frame);pendingChoose?.(null);for(const a of actors){a.mixer.stopAllAction();a.mixer.uncacheRoot(a.source);}const disposed=new Set();scene?.traverse(o=>{if(o.geometry&&!disposed.has(o.geometry)){disposed.add(o.geometry);o.geometry.dispose();}for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!disposed.has(m)){disposed.add(m);for(const v of Object.values(m))if(v?.isTexture&&!disposed.has(v)){disposed.add(v);v.dispose();}m.dispose();}});for(const x of resources)if(!disposed.has(x))x.dispose?.();renderer?.dispose();renderer?.forceContextLoss();layer.remove();ctx.onClose?.();}
 skip.onclick=close;
 try{
  message.textContent='Loading story assets…';
  let pack;
  try {
   pack={};
   for(const name of packNames){
    let bytes;
    try{const response=await fetch('/'+name,{cache:'no-cache'});if(!response.ok)throw Error('Model missing: '+name);bytes=await response.arrayBuffer();await verify(name,bytes);}
    catch(binaryError){
     const txtName=name.replace(/\.glb$/,'.txt'),response=await fetch('/'+txtName,{cache:'no-cache'});
     if(!response.ok)throw Error('Model missing: '+name+' or '+txtName);
     const encoded=(await response.text()).replace(/\s+/g,'');
     if(encoded.length!==Math.ceil(manifest[name][0]/3)*4)throw Error('Unexpected text length: '+txtName);
     const decoded=atob(encoded),out=new Uint8Array(decoded.length);
     for(let i=0;i<decoded.length;i++)out[i]=decoded.charCodeAt(i);
     bytes=out.buffer;await verify(name,bytes);
    }
    pack[name]=bytes;
   }
  }catch(individualError){
   pack=null;
   try{const response=await fetch('/story-assets.zip',{cache:'no-cache'});if(!response.ok)throw Error('Archive not hosted');pack=await readStoryPack(await response.arrayBuffer());}catch(archiveError){console.warn('Hosted story assets unavailable',individualError,archiveError);}
  }
  if(!pack){
   if(closed)return;
   message.textContent='Story models are not installed on the server.\nSelect the original Build 38 story-assets ZIP to play locally.';
   const input=document.createElement('input');input.type='file';input.accept='.zip,application/zip';input.style.cssText='margin:18px auto;max-width:85vw;touch-action:auto';message.append(input);
   const file=await new Promise(resolve=>{pendingChoose=resolve;input.onchange=()=>resolve(input.files?.[0]||null);});pendingChoose=null;
   if(!file||closed){close();return;}
   message.textContent='Checking model archive…';pack=await readStoryPack(await file.arrayBuffer());
  }
  if(closed)return;
  message.textContent='Preparing animated characters…';const models=await readModels(pack);pack=null;
  if(closed)return;const layout=stageLayout(ctx);
  renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x141515);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:1';
  layer.insertBefore(renderer.domElement,fade);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x131313);scene.add(new THREE.HemisphereLight(0xe6e8e5,0x51443f,1.8));const fill=new THREE.DirectionalLight(0xffe2bf,1.4);fill.position.set(-12,20,20);scene.add(fill);
  const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.045,80),textureCache=new Map(),materialCache=new Map(),shutters=[];
  const centers=[layout.meeting,layout.watcher,...layout.delivery];
  for(const b of ctx.meshes()){
   if(!b.vertices||!b.vertices.length||b.group.startsWith('item:')||b.group.startsWith('installed')||['padlock','chain'].includes(b.group))continue;
   const bounds=b.bounds,center=b.position.map((x,i)=>x+(bounds?.center[i]||0));
   if(centers.every(c=>d(c,center)>(bounds?.radius||0)+14))continue;
   const g=new THREE.BufferGeometry(),buffer=new THREE.InterleavedBuffer(b.vertices,8);
   g.setAttribute('position',new THREE.InterleavedBufferAttribute(buffer,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(buffer,3,3));g.setAttribute('uv',new THREE.InterleavedBufferAttribute(buffer,2,6));g.computeBoundingSphere();
   let m=materialCache.get(b.material);
   if(!m){const id=b.material.texture;if(id&&!textureCache.has(id))textureCache.set(id,makeTexture(ctx.texture(id)));m=new THREE.MeshLambertMaterial({color:new THREE.Color(...(b.material.color||[1,1,1])),map:textureCache.get(id)||null,side:THREE.DoubleSide});materialCache.set(b.material,m);}
   const obj=new THREE.Mesh(g,m);obj.position.set(...b.position);obj.rotation.y=b.yaw||0;scene.add(obj);if(b.group==='shutter')shutters.push({obj,y:obj.position.y});
  }
  const sisters=layout.ring.map((p,i)=>{const a=createActor(models[i%2?'phillipa.glb':'enda.glb'],1.62+(i%3)*.035,scene);a.place(p,face(p,layout.meeting));a.play(i%2?'idle1':'IdleNormal',true,.85+i*.035);return a;});
  const madeline=createActor(models['young_evilnun.glb'],1.68,scene),rod=createActor(models['rod.glb'],1.9,scene),baby=createActor(models['baby_fully_rigged.glb'],.54,scene);actors=[...sisters,madeline,rod,baby];
  const [giver,receiver]=layout.delivery;const eyeAt=(p,h=1.45)=>elevated(p,h);const middle=lerp(giver,receiver,.5);
  madeline.place(layout.watcher,face(layout.watcher,layout.meeting));madeline.play('IdleLooking');rod.hide();baby.hide();
  function cameraShot(anchor,target,radius,angle,height=1.55){
   const desired=elevated(offset(anchor,radius,angle),height),alt=[];
   for(let j=0;j<16;j++){const p=fit(ctx,offset(anchor,radius,angle+j*Math.PI/8));if(p){const eye=elevated(p,height);if(ctx.clear(eye,target))alt.push(eye);}}
   const eye=ctx.clear(desired,target)?desired:alt[0]||elevated(anchor,1.7);
   return {eye,target};
  }
  const shots={
   group:cameraShot(layout.meeting,elevated(layout.meeting,1.05),2.7,Math.PI/4,1.8),
   enda:cameraShot(layout.ring[0],eyeAt(layout.ring[0],1.25),1.65,face(layout.ring[0],layout.meeting)*-1+Math.PI/2),
   philippa:cameraShot(layout.ring[1],eyeAt(layout.ring[1],1.25),1.65,face(layout.ring[1],layout.meeting)*-1+Math.PI/2),
   stairs:cameraShot(layout.watcher,eyeAt(layout.watcher,1.25),1.9,Math.PI/4,1.6),
   handover:cameraShot(middle,elevated(middle,1.15),2.6,face(giver,receiver),1.55),
   reaction:cameraShot(layout.witness,eyeAt(layout.witness,1.2),1.6,Math.PI*.75,1.5),
  };
  let sceneIndex=-1,previous=performance.now(),start=previous,currentShot=shots.group;
  function setShot(n,shot){if(n!==sceneIndex){sceneIndex=n;currentShot=shot;}}
  function showHandover(){
   sisters.forEach(a=>a.hide());sisters[1].show();sisters[1].place(giver,face(giver,receiver));sisters[1].play('idle_basket');rod.show();rod.place(receiver,face(receiver,giver));rod.play('idle_look');baby.show();baby.group.rotation.z=Math.PI*.42;madeline.place(layout.witness,face(layout.witness,middle));madeline.play('IdleNormal');for(const q of shutters)q.obj.position.y=q.y+2.75;
  }
  message.style.display='none';skip.textContent='Skip story';fade.style.opacity='1';
  function tick(now){
   if(closed)return;
   const t=(now-start)/1000,dt=clamp((now-previous)/1000,0,.05);previous=now;
   if(t>=31){close();return;}
   let alpha=0,text='';
   if(t<2){setShot(0,shots.group);alpha=1;text='The Betrayal — unofficial fan story';}
   else if(t<6){setShot(1,shots.group);alpha=1-smooth((t-2)/.8);}
   else if(t<10){setShot(2,shots.enda);sisters[0].play('SpeakingJoseph');text='Sister Enda: The baby isn’t safe here.';}
   else if(t<14){setShot(3,shots.philippa);sisters[0].play('IdleNormal');sisters[1].play('idle2');text='Sister Philippa: Yes, we should give the baby to the ice cream man.';}
   else if(t<17){setShot(4,shots.stairs);text='Madeline hears the conversation.';alpha=smooth((t-16.4)/.6);}
   else if(t<19.5){if(sceneIndex!==5){setShot(5,shots.handover);showHandover();}alpha=1;text='After Some Time';}
   else if(t<25){setShot(6,shots.handover);const a=elevated(giver,1.02),b=elevated(receiver,1.08);baby.group.position.set(...lerp(lerp(a,b,.23),lerp(a,b,.78),smooth((t-21)/2.1)));baby.group.rotation.y=face(giver,receiver);alpha=1-smooth((t-19.5)/.7);}
   else if(t<28.5){setShot(7,shots.reaction);madeline.play('IdleSearching');text='Madeline witnesses the handover.';alpha=smooth((t-27.5)/1);}
   else{alpha=1;text='The school fell silent. Nothing would be the same again.';}
   // Keep titles readable over a black scene, with captions above the fade.
   fade.style.opacity=String(alpha);caption.textContent=text;caption.style.bottom=alpha>.95?'45%':'6vh';
   if(currentShot){const drift=.08*Math.sin(t*.65);camera.position.set(currentShot.eye[0]+drift,currentShot.eye[1],currentShot.eye[2]);camera.lookAt(...currentShot.target);}
   const width=innerWidth,height=innerHeight;if(renderer.domElement.clientWidth!==width||renderer.domElement.clientHeight!==height)renderer.setSize(width,height,false);if(camera.aspect!==width/height){camera.aspect=width/height;camera.updateProjectionMatrix();}
   for(const a of actors)if(a.group.visible)a.mixer.update(dt);
   renderer.render(scene,camera);frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }catch(error){if(!closed){message.style.display='grid';message.textContent='Story could not start.\n'+(error?.message||String(error))+'\nReturn to the menu and try again.';skip.textContent='Back';console.warn('Story load:',error);}}
}
