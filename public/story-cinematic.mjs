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
const packNames=['enda.glb','phillipa.glb','young_evilnun.glb','rod.glb','baby_fully_rigged.glb'];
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
function nearby(ctx,anchor,max=8){
 if(!anchor)return [];
 const candidates=[],seen=new Set();
 for(const radius of [0,.6,1,1.5,2,2.6,3.2,4,5,6,8,10,12]){if(radius>max)continue;for(let j=0;j<16;j++){
  const q=fit(ctx,offset(anchor,radius,j*Math.PI/8));if(!q)continue;
  const k=q.map(x=>Math.round(x*5)).join(',');if(!seen.has(k)){seen.add(k);candidates.push(q);}
 }}
 return candidates.sort((a,b)=>d(a,anchor)-d(b,anchor));
}
export function stageLayout(ctx){
 const laundry=ctx.laundry||ctx.stairs[0],entrance=ctx.entrance||laundry;
 if(!laundry)throw Error('School scene markers missing.');
 const candidates=nearby(ctx,laundry,12);
 let meeting=null,ring=null,best=null;
 for(const c of candidates.slice(0,120)){
  const points=nearby(ctx,c,3.2).filter(p=>Math.abs(p[1]-c[1])<.4&&d(p,c)>.45);
  const selected=[];
  for(let i=0;i<8;i++){
   const desired=offset(c,1.45,i*Math.PI/4);
   const available=points.filter(p=>selected.every(q=>d(p,q)>.52));
   available.sort((a,b)=>(d(a,desired)+(ctx.clear(elevated(a,1),elevated(c,1))?0:2))-(d(b,desired)+(ctx.clear(elevated(b,1),elevated(c,1))?0:2)));
   if(!available.length)break;selected.push(available[0]);
  }
  if(!best||selected.length>best.ring.length)best={meeting:c,ring:selected};
  if(selected.length===8){meeting=c;ring=selected;break;}
 }
 if(!ring&&best?.ring.length>=2){meeting=best.meeting;ring=best.ring;}
 // A crowded or narrow room can use a smaller cast and close-ups.
 if(!ring){meeting=candidates[0]||fit(ctx,laundry)||laundry.slice();ring=[meeting,offset(meeting,.85,0)];}
 const steps=ctx.stairs.slice().sort((a,b)=>d(a,meeting)-d(b,meeting));
 const watcher=steps.map(p=>fit(ctx,p)).find(Boolean)||nearby(ctx,steps[0],3)[0]||nearby(ctx,meeting,3).find(p=>d(p,meeting)>1)||meeting;
 const doors=nearby(ctx,entrance,10);
 let delivery=null;
 for(const a of doors){const b=doors.find(b=>d(a,b)>.95&&d(a,b)<1.65&&Math.abs(a[1]-b[1])<.35&&ctx.clear(elevated(a,1),elevated(b,1)));if(b){delivery=[a,b];break;}}
 if(!delivery){const a=doors[0]||meeting;const b=doors.find(p=>d(p,a)>.8&&d(p,a)<2.5&&Math.abs(p[1]-a[1])<.4)||fit(ctx,offset(a,1.1,0))||offset(a,1.1,0);delivery=[a,b];}
 const witness=doors.find(q=>d(q,delivery[0])>2.1&&d(q,delivery[0])<4.5)||watcher;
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
 source.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;}});
 const mixer=new THREE.AnimationMixer(source);let current=null;
 const actor={group,holder,source,mixer,clips:model.animations,play(name,loop=true,speed=1){
  const clip=THREE.AnimationClip.findByName(model.animations,name)||model.animations.find(c=>c.name.toLowerCase()===name.toLowerCase())||model.animations.find(c=>/idle/i.test(c.name));if(!clip)return;
  const next=mixer.clipAction(clip);if(next===current)return;next.reset();next.enabled=true;next.setEffectiveTimeScale(speed);next.setEffectiveWeight(1);next.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.play();if(current)current.crossFadeTo(next,.22,false);current=next;
 },place(p,t){group.position.set(...p);group.rotation.y=t;},hide(){group.visible=false;},show(){group.visible=true;}};
 scene.add(group);return actor;
}
function presentActor(asset,scene){
 if(!asset?.pos?.length||!asset.idx?.length)return null;
 const group=new THREE.Group(),g=new THREE.BufferGeometry(),positions=new Float32Array(asset.pos);
 g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(asset.uv),2));g.setIndex(new THREE.BufferAttribute(new Uint32Array(asset.idx),1));g.computeVertexNormals();g.computeBoundingBox();
 const box=g.boundingBox,scale=1.72/Math.max(.1,box.max.y-box.min.y),mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));
 mesh.scale.setScalar(scale);mesh.position.y=-box.min.y*scale;mesh.frustumCulled=false;
 if(asset.texture){const tex=new THREE.TextureLoader().load('data:image/png;base64,'+asset.texture);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;mesh.material.map=tex;}
 group.add(mesh);scene.add(group);group.visible=false;let phase=0;const c=asset.idle;
 const mixer={update(dt){if(!c?.raw||!c.frames)return;phase+=dt;const f=(phase/Math.max(.01,c.duration)%1)*(c.frames-1),a=Math.floor(f),b=Math.min(a+1,c.frames-1),u=f-a,n=positions.length;for(let i=0;i<n;i++)positions[i]=(c.raw[a*n+i]*(1-u)+c.raw[b*n+i]*u)/10000;g.attributes.position.needsUpdate=true;g.computeVertexNormals();},stopAllAction(){},uncacheRoot(){}};
 return {group,source:mesh,mixer,place(p,y){group.position.set(...p);group.rotation.y=y;},show(){group.visible=true;},hide(){group.visible=false;}};
}
function deadline(promise,ms,label){
 let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]).finally(()=>clearTimeout(timer));
}
async function readModels(pack,progress,cancelled){
 const loader=new GLTFLoader(),models={};
 for(let i=0;i<packNames.length;i++){
  if(cancelled())throw Error('Loading cancelled');
  const name=packNames[i];progress('Preparing character '+(i+1)+' / '+packNames.length+' — '+name);
  await new Promise(r=>setTimeout(r,0));
  models[name]=await deadline(loader.parseAsync(pack[name],location.origin+'/'),45000,name+' decoding');
  delete pack[name];
 }
 return models;
}
const storyLines=[
 ['The Betrayal','The sisters gather near the laundry.'],
 ['Sister Enda','The baby isn’t safe here.'],
 ['Sister Philippa','Yes, we should give the baby to the ice cream man.'],
 ['Madeline','Madeline hears the conversation.'],
 ['After Some Time','The baby is handed over to the ice cream man.'],
 ['Madeline','Madeline witnesses the handover.'],
 ['Madeline','Grief turns to anger.'],
 ['Years later','Madeline has become the figure who haunts the school.'],
 ['The sisters','The sisters flee as the school descends into fear.'],
 ['The corridor','A door shuts. Silence follows.'],
 ['Afterward','Eight sisters were lost. The school fell silent.'],
 ['The End','Nothing would be the same again.']
];

export async function showStory(ctx){
 const layer=document.createElement('div');layer.style.cssText='position:fixed;inset:0;z-index:10050;background:#000;color:white;font-family:Original,Arial,sans-serif;overflow:hidden;touch-action:none;';
 const message=document.createElement('div');message.style.cssText='position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;z-index:4;white-space:pre-line;font:clamp(14px,3.5vh,22px) system-ui,sans-serif';
 const caption=document.createElement('div');caption.style.cssText='position:absolute;bottom:6vh;left:8%;right:8%;z-index:3;text-align:center;font:clamp(16px,4.2vh,27px) system-ui,sans-serif;line-height:1.35;white-space:pre-line;text-shadow:0 2px 5px black,0 0 8px black;pointer-events:none';
 const fade=document.createElement('div');fade.style.cssText='position:absolute;inset:0;z-index:2;background:#000;opacity:1;pointer-events:none';
 const doorCut=document.createElement('div');doorCut.style.cssText='position:absolute;inset:0;z-index:2;pointer-events:none;display:none;background:repeating-linear-gradient(90deg,#25211e 0%,#39322c 19%,#181614 20%,#25211e 21%);box-shadow:inset 0 0 60px #000;transform-origin:left center';
 const skip=document.createElement('button');skip.textContent='Skip loading';skip.style.cssText='position:absolute;right:3vw;top:3vh;z-index:5;border-radius:5px;padding:10px 20px;background:#171717b0';
 const back=document.createElement('button');back.textContent='Back to menu';back.style.cssText='position:absolute;left:3vw;top:3vh;z-index:5;border-radius:5px;padding:10px 16px;background:#171717b0';layer.append(doorCut,fade,caption,message,skip,back);document.body.append(layer);
 let endSound=null,endSoundPlayed=false;let closed=false,abandoned=false,renderer=null,scene=null,frame=0,actors=[],resources=[],pendingChoose=null,activeFetch=null,ambience=null,soundButton=null;
 function stopAmbience(){if(endSound){endSound.pause();endSound=null;}if(ambience){ambience.pause();ambience=null;}soundButton?.remove();soundButton=null;}
 function startAmbience(){
  if(closed||abandoned||!ctx.ambience)return;
  try{ambience=ctx.ambience.cloneNode(true);ambience.loop=true;ambience.volume=.32;ambience.currentTime=0;
   ambience.play().catch(()=>{if(closed||abandoned||!ambience)return;
    soundButton=document.createElement('button');soundButton.textContent='Enable scene sound';soundButton.style.cssText='position:absolute;right:3vw;bottom:3vh;z-index:5;border-radius:5px;padding:8px 12px;background:#171717dd';
    layer.append(soundButton);soundButton.onclick=()=>{ambience?.play().then(()=>{soundButton?.remove();soundButton=null;}).catch(()=>{});};
   });
  }catch(e){console.warn('Story ambience unavailable',e);}
 }
 function close(){if(closed)return;closed=true;abandoned=true;stopAmbience();activeFetch?.abort();cancelAnimationFrame(frame);pendingChoose?.(null);for(const a of actors){a.mixer.stopAllAction();a.mixer.uncacheRoot(a.source);}const disposed=new Set();scene?.traverse(o=>{if(o.geometry&&!disposed.has(o.geometry)){disposed.add(o.geometry);o.geometry.dispose();}for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!disposed.has(m)){disposed.add(m);for(const v of Object.values(m))if(v?.isTexture&&!disposed.has(v)){disposed.add(v);v.dispose();}m.dispose();}});for(const x of resources)if(!disposed.has(x))x.dispose?.();renderer?.dispose();renderer?.forceContextLoss();layer.remove();ctx.onClose?.();}
 back.onclick=close;
 function fallback(reason){
  if(closed||abandoned)return;
  abandoned=true;stopAmbience();activeFetch?.abort();pendingChoose?.(null);cancelAnimationFrame(frame);
  renderer?.domElement&&(renderer.domElement.style.display='none');
  fade.style.opacity='1';message.style.display='grid';caption.textContent='';let n=0;
  function next(){
   if(closed)return;
   if(n>=storyLines.length){message.textContent='Story complete.';skip.textContent='Back to menu';skip.onclick=close;return;}
   const [speaker,line]=storyLines[n];message.textContent=(n===0?(reason?'3D unavailable: '+reason+'\n\n':'Subtitle-only story\n\n'):'')+speaker+'\n\n'+line;
   skip.textContent='Next scene';n++;
  }
  skip.onclick=next;next();
 }
 skip.onclick=()=>fallback('');
 async function getModel(path,asText){
  const ctrl=new AbortController();activeFetch=ctrl;
  let timer;const refresh=()=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),45000);};refresh();
  try{
   const response=await fetch(path,{cache:'no-cache',signal:ctrl.signal});
   if(!response.ok)throw Error(path+' HTTP '+response.status);
   if(!response.body)return asText?await response.text():await response.arrayBuffer();
   const reader=response.body.getReader(),parts=[];let total=0;
   const expected=Number(response.headers.get('content-length'))||0;
   while(true){const {done,value}=await reader.read();if(done)break;refresh();parts.push(value);total+=value.byteLength;message.textContent='Downloading '+path.split('/').pop()+' — '+(total/1048576).toFixed(1)+' MB'+(expected?' / '+(expected/1048576).toFixed(1)+' MB':'');}
   const bytes=new Uint8Array(total);let p=0;for(const part of parts){bytes.set(part,p);p+=part.length;}return asText?new TextDecoder().decode(bytes):bytes.buffer;
  }finally{clearTimeout(timer);if(activeFetch===ctrl)activeFetch=null;}
 }
 function decodeText(encoded,size){encoded=encoded.replace(/\s+/g,'');if(encoded.length!==Math.ceil(size/3)*4)throw Error('Unexpected model text length');const out=new Uint8Array(size);let pos=0;for(let j=0;j<encoded.length;j+=32768){const chunk=atob(encoded.slice(j,j+32768));for(let k=0;k<chunk.length;k++)out[pos++]=chunk.charCodeAt(k);}if(pos!==size)throw Error('Model length mismatch');return out.buffer;}
 function pickArchive(reason){return new Promise(resolve=>{message.textContent='Hosted models could not load. '+reason+'\nChoose the original Build 38 story ZIP, or press Skip loading for subtitles.';const input=document.createElement('input');input.type='file';input.accept='.zip,application/zip';input.style.cssText='margin:14px auto;max-width:80vw;touch-action:auto';message.append(input);pendingChoose=resolve;input.onchange=()=>{pendingChoose=null;resolve(input.files?.[0]||null);};});}
 try{
  message.textContent='Loading story assets…';
  // Decode each model immediately instead of retaining every downloaded GLB in memory.
  let models={};
  const loader=new GLTFLoader();
  const parseModel=async(name,bytes,label)=>{
   if(closed||abandoned)throw Error('Loading cancelled');
   message.textContent='Preparing '+label+'…';
   await new Promise(r=>setTimeout(r,0));
   const model=await deadline(loader.parseAsync(bytes,location.origin+'/'),45000,label+' decoding');
   if(!model.scene)throw Error(label+' has no scene');
   return model;
  };
  // If Android cannot decode the embedded textures, retain the real mesh, rig and clips.
  function untexturedGLB(bytes){
   const v=new DataView(bytes),n=v.getUint32(12,true),jsonEnd=20+n;
   if(v.getUint32(16,true)!==0x4e4f534a||jsonEnd>bytes.byteLength)throw Error('Invalid model JSON');
   const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
   for(const m of j.materials||[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;delete m.extensions;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
   delete j.textures;delete j.images;delete j.samplers;
   const encoded=new TextEncoder().encode(JSON.stringify(j)),padded=(encoded.length+3)&~3,tail=new Uint8Array(bytes,jsonEnd);
   const out=new Uint8Array(20+padded+tail.length),h=new DataView(out.buffer);h.setUint32(0,0x46546c67,true);h.setUint32(4,2,true);h.setUint32(8,out.length,true);h.setUint32(12,padded,true);h.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+padded);out.set(encoded,20);out.set(tail,20+padded);return out.buffer;
  }
  async function hosted(name){
   const label=name==='enda.glb'?'Sister Enda':name.replace('.glb','');
   if(name==='enda.glb'){
    try{
     const compact=decodeText(await getModel('/enda-story.txt',true),3074712),h=new DataView(compact);
     if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==compact.byteLength)throw Error('Invalid compact Enda model');
     try{return await parseModel(name,compact,label);}
     catch(e){if(closed||abandoned)throw e;console.warn('Compact Enda texture/decoder failure',e);
      try{return await parseModel(name,untexturedGLB(compact),label+' (low-memory mode)');}catch(e2){console.warn('Low-memory Enda unavailable',e2);}
     }
    }catch(e){if(closed||abandoned)throw e;console.warn('Compact Enda unavailable, trying original',e);}
   }
   const txtName=name.replace(/\.glb$/,'.txt');let bytes;
   try{bytes=decodeText(await getModel('/'+txtName,true),manifest[name][0]);await verify(name,bytes);}
   catch(e){if(closed||abandoned)throw e;bytes=await getModel('/'+name,false);await verify(name,bytes);}
   try{return await parseModel(name,bytes,label);}
   catch(e){if(closed||abandoned)throw e;return await parseModel(name,untexturedGLB(bytes),label+' (low-memory mode)');}
  }
  try{
   for(const name of packNames){if(closed||abandoned)return;models[name]=await hosted(name);}
  }catch(individualError){
   if(closed||abandoned)return;
   console.warn('Individual story model failed',individualError);models={};
   message.textContent='Checking backup story archive…';
   let pack;
   try{pack=await readStoryPack(await getModel('/story-assets.zip',false));}
   catch(archiveError){if(closed||abandoned)return;const f=await pickArchive(individualError.message||String(individualError));if(!f||closed||abandoned)return;message.textContent='Checking local story archive…';pack=await readStoryPack(await f.arrayBuffer());}
   models=await readModels(pack,t=>message.textContent=t,()=>closed||abandoned);
  }
  if(closed||abandoned)return;
  message.textContent='Preparing school scenes…';
  await new Promise(r=>setTimeout(r,0));
  if(closed||abandoned)return;
  const layout=stageLayout(ctx);
  renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(1150000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x141515);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:1';
  layer.insertBefore(renderer.domElement,fade);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x131313);scene.add(new THREE.HemisphereLight(0xe6e8e5,0x51443f,1.8));const fill=new THREE.DirectionalLight(0xffe2bf,1.4);fill.position.set(-12,20,20);scene.add(fill);
  const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.045,80),textureCache=new Map(),materialCache=new Map(),shutters=[];
  const centers=[layout.meeting,layout.watcher,...layout.delivery,layout.witness];
  for(const b of ctx.meshes()){
   if(!b.vertices||!b.vertices.length||b.group.startsWith('item:')||b.group.startsWith('installed')||['padlock','chain'].includes(b.group))continue;
   const bounds=b.bounds,center=b.position.map((x,i)=>x+(bounds?.center[i]||0));
   if(centers.every(c=>d(c,center)>(bounds?.radius||0)+10))continue;
   const g=new THREE.BufferGeometry(),buffer=new THREE.InterleavedBuffer(b.vertices,8);
   g.setAttribute('position',new THREE.InterleavedBufferAttribute(buffer,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(buffer,3,3));g.setAttribute('uv',new THREE.InterleavedBufferAttribute(buffer,2,6));g.computeBoundingSphere();
   let m=materialCache.get(b.material);
   if(!m){const id=b.material.texture;if(id&&!textureCache.has(id))textureCache.set(id,makeTexture(ctx.texture(id)));m=new THREE.MeshLambertMaterial({color:new THREE.Color(...(b.material.color||[1,1,1])),map:textureCache.get(id)||null,side:THREE.DoubleSide});materialCache.set(b.material,m);}
   const obj=new THREE.Mesh(g,m);obj.position.set(...b.position);obj.rotation.y=b.yaw||0;scene.add(obj);if(b.group==='shutter')shutters.push({obj,y:obj.position.y});
  }
  const sisters=layout.ring.map((p,i)=>{const a=createActor(models[i%2?'phillipa.glb':'enda.glb'],1.62+(i%3)*.035,scene);a.place(p,face(p,layout.meeting));a.play(i%2?'idle1':'IdleNormal',true,.85+i*.035);return a;});
  const madeline=createActor(models['young_evilnun.glb'],1.68,scene),rod=createActor(models['rod.glb'],1.9,scene),baby=createActor(models['baby_fully_rigged.glb'],.54,scene);const present=presentActor(ctx.presentNun?.(),scene);actors=[...sisters,madeline,rod,baby,...(present?[present]:[])];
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
  const finalAnchor=layout.meeting,finalShot=cameraShot(finalAnchor,elevated(finalAnchor,1.1),2.5,Math.PI*.3,1.5);
  const exitPaths=layout.ring.slice(0,4).map((p,i)=>{const options=nearby(ctx,p,4).filter(q=>d(q,finalAnchor)>d(p,finalAnchor)+.7&&Math.abs(q[1]-p[1])<.3&&ctx.clear(elevated(p,1),elevated(q,1)));return [p,options.sort((a,b)=>d(b,finalAnchor)-d(a,finalAnchor))[0]||p];});
  function showPresent(){madeline.hide();rod.hide();baby.hide();sisters.forEach(a=>a.hide());if(present){present.place(finalAnchor,face(finalAnchor,finalShot.eye));present.show();}else{madeline.place(finalAnchor,face(finalAnchor,finalShot.eye));madeline.show();}}
  let sceneIndex=-1,previous=performance.now(),start=previous,currentShot=shots.group,lastRendered=0,frameBudget=0,qualitySamples=0;
  function setShot(n,shot){if(n!==sceneIndex){sceneIndex=n;currentShot=shot;}}
  function showHandover(){
   sisters.forEach(a=>a.hide());sisters[1].show();sisters[1].place(giver,face(giver,receiver));sisters[1].play('idle_basket');rod.show();rod.place(receiver,face(receiver,giver));rod.play('idle_look');baby.show();baby.group.rotation.z=Math.PI*.42;madeline.place(layout.witness,face(layout.witness,middle));madeline.play('IdleNormal');for(const q of shutters)q.obj.position.y=q.y+2.75;
  }
  // The first actual frame must succeed before the soundtrack or story clock begins.
  message.textContent='Rendering first scene…';
  camera.position.set(...shots.group.eye);camera.lookAt(...shots.group.target);
  renderer.render(scene,camera);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(closed||abandoned)return;
  previous=start=performance.now();message.style.display='none';startAmbience();skip.textContent='Skip scene';fade.style.opacity='1';skip.onclick=()=>{const t=(performance.now()-start)/1000;const next=[2,6,10,14,17,19.5,25,28.5,34,37,44,49,52,57,61].find(x=>x>t+.15);if(next===undefined||next===61){close();return;}if(t<17&&next>=19.5){setShot(5,shots.handover);showHandover();}start=performance.now()-next*1000;};
  function tick(now){
   if(closed||abandoned)return;
   try{
   if(now-lastRendered<30){frame=requestAnimationFrame(tick);return;}const elapsed=now-previous;const t=(now-start)/1000,dt=clamp(elapsed/1000,0,.10);previous=now;lastRendered=now;if(t>3&&t<53){frameBudget+=elapsed;qualitySamples++;if(qualitySamples>=60){if(frameBudget/qualitySamples>48&&renderer.getPixelRatio()>1){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()*.85));renderer.setSize(innerWidth,innerHeight,false);}frameBudget=0;qualitySamples=0;}}
   if(t>=61){doorCut.style.display='none';stopAmbience();fade.style.opacity='1';caption.textContent='Story complete';caption.style.bottom='45%';skip.textContent='Back to menu';skip.onclick=close;return;}
   let alpha=0,text='';doorCut.style.display='none';
   if(t<2){setShot(0,shots.group);alpha=1;text='The Betrayal — unofficial fan story';}
   else if(t<6){setShot(1,shots.group);alpha=1-smooth((t-2)/.8);}
   else if(t<10){setShot(2,shots.enda);sisters[0].play('SpeakingJoseph');text='Sister Enda:\nThe baby isn’t safe here.';}
   else if(t<14){setShot(3,shots.philippa);sisters[0].play('IdleNormal');sisters[1].play('idle2');text='Sister Philippa:\nYes, we should give the baby to the ice cream man.';}
   else if(t<17){setShot(4,shots.stairs);text='Madeline hears the conversation.';alpha=smooth((t-16.4)/.6);}
   else if(t<19.5){if(sceneIndex!==5){setShot(5,shots.handover);showHandover();}alpha=1;text='After Some Time';}
   else if(t<25){setShot(6,shots.handover);const a=elevated(giver,1.02),b=elevated(receiver,1.08);baby.group.position.set(...lerp(lerp(a,b,.23),lerp(a,b,.78),smooth((t-21)/2.1)));baby.group.rotation.y=face(giver,receiver);alpha=1-smooth((t-19.5)/.7);}
   else if(t<28.5){setShot(7,shots.reaction);madeline.play('IdleSearching');text='Madeline witnesses the handover.';alpha=smooth((t-27.5)/1);}
   else if(t<34){setShot(8,shots.reaction);madeline.play('IdleSearching');rod.hide();baby.hide();sisters.forEach(a=>a.hide());alpha=0;text='Grief turns to anger.';}
   else if(t<37){alpha=1;text='Years later…';}
   else if(t<44){if(sceneIndex!==9){setShot(9,finalShot);showPresent();}alpha=1-smooth((t-37)/1.5);text='Madeline had changed.';}
   else if(t<49){if(sceneIndex!==10){setShot(10,shots.group);present?.hide();madeline.hide();}exitPaths.forEach(([a,b],i)=>{const actor=sisters[i],u=smooth((t-44-i*.3)/3.8);actor.show();actor.place(lerp(a,b,u),face(a,b));const clip=actor.clips.find(c=>/run|walk/i.test(c.name));if(clip)actor.play(clip.name);});text='The sisters fled in fear.';alpha=0;}
   else if(t<52){doorCut.style.display='block';doorCut.style.transform='scaleX('+smooth((t-49)/.85)+')';alpha=smooth((t-50.2)/.7);text='The door closed.';if(t>=49.7&&!endSoundPlayed){endSoundPlayed=true;try{if(ctx.doorSound){endSound=ctx.doorSound.cloneNode(true);endSound.volume=.55;endSound.play().catch(()=>{});}}catch(e){console.warn('Story door sound unavailable',e);}}}
   else if(t<57){alpha=1;text='Eight sisters were lost. The school fell silent.';}
   else{alpha=1;text='Nothing would be the same again.';}
   // Keep titles readable over a black scene, with captions above the fade.
   fade.style.opacity=String(alpha);caption.textContent=text;caption.style.bottom=alpha>.95?'45%':'6vh';
   if(currentShot){const drift=.08*Math.sin(t*.65);camera.position.set(currentShot.eye[0]+drift,currentShot.eye[1],currentShot.eye[2]);camera.lookAt(...currentShot.target);}
   const width=innerWidth,height=innerHeight;if(renderer.domElement.width!==Math.floor(width*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);if(camera.aspect!==width/height){camera.aspect=width/height;camera.updateProjectionMatrix();}
   for(const a of actors)if(a.group.visible)a.mixer.update(dt);
   renderer.render(scene,camera);frame=requestAnimationFrame(tick);
   }catch(error){console.warn('Story rendering:',error);fallback(error?.message||String(error));}
  }
  frame=requestAnimationFrame(tick);
 }catch(error){if(!closed&&!abandoned){console.warn('Story load:',error);fallback(error?.message||String(error));}}
}
