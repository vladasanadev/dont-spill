import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
const clamp=THREE.MathUtils.clamp;
const compassPoints = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export class CoastalGame {
 constructor(host){
  this.host=host;this.keys={};this.started=false;this.paused=false;this.liters=0;this.delivered=0;this.runs=0;this.time=0;this.poured=false;this.yaw=-.19;this.pitch=-.02;this.walk=0;
  this.scene=new THREE.Scene();this.scene.fog=new THREE.FogExp2('#b8bba5',.006);
  this.camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.05,700);this.camera.rotation.order='YXZ';this.camera.position.set(-9,1.72,13);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));this.renderer.setSize(innerWidth,innerHeight);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.7;host.appendChild(this.renderer.domElement);
  this.scene.add(new THREE.HemisphereLight(0xc6e1e9,0x5a5541,2.1));
  const sun=new THREE.DirectionalLight(0xffe5b2,3.5);sun.position.set(-55,35,-70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:180});sun.shadow.bias=-.0004;this.scene.add(sun);
  const sky=new Sky();sky.scale.setScalar(500);const u=sky.material.uniforms;u.turbidity.value=5;u.rayleigh.value=2;u.mieCoefficient.value=.005;u.mieDirectionalG.value=.8;this.sunPosition=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(81),THREE.MathUtils.degToRad(220));u.sunPosition.value.copy(this.sunPosition);this.scene.add(sky);
  const pmrem=new THREE.PMREMGenerator(this.renderer);const envScene=new THREE.Scene();envScene.add(sky.clone());this.environment=pmrem.fromScene(envScene,.03);this.scene.environment=this.environment.texture;pmrem.dispose();
  this.boxShapes = new Map();
  this.landscape();this.facility();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  for (const [material, transforms] of this.boxShapes) this.instance(cube, material, transforms, true, true);
  this.boxShapes.clear();
  // The sun and every shadow caster are stationary. Water reflections reuse the same shadow map.
  this.renderer.shadowMap.autoUpdate = false;
  this.renderer.shadowMap.needsUpdate = true;
  this.makeBucket();
  this.hud = Object.fromEntries(['prompt','assignment','hint','water','water-bar','delivered','runs'].map(id => [id, document.getElementById(id)]));
  this.hud.water.replaceChildren(document.createTextNode('0.0 '), Object.assign(document.createElement('small'), { textContent: '/ 10 L' }));
  this.waterValue = this.hud.water.firstChild;
  this.lastWater = -1;
  this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.renderer.shadowMap.needsUpdate = true; });
  this.bind();this.resize=()=>{this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);};window.addEventListener('resize',this.resize);
  this.ready = this.startRendering();
 }
 async startRendering() {
  // Compile against the actual coastal lighting and draw the reflection pass
  // before enabling movement. The opening screen remains interactive to paint.
  const start = document.getElementById('start');
  await this.renderer.compileAsync(this.scene, this.camera);
  this.update(0);
  this.renderer.render(this.scene, this.camera);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  this.host.dataset.ready = 'true';
  start.disabled = false;
  start.firstChild.textContent = 'ENTER YOUR SHIFT ';
  this.last = performance.now();
  this.renderer.setAnimationLoop(now => {
   const dt = Math.min((now - this.last) / 1000, .05);
   this.last = now;
   if (document.hidden) return;
   this.update(dt);
   this.renderer.render(this.scene, this.camera);
  });
 }
 material(color,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
 instance(geometry, material, matrices, casts, receives) {
  if (!matrices.length) return;
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.castShadow = casts;
  mesh.receiveShadow = receives;
  mesh.computeBoundingSphere();
  this.scene.add(mesh);
 }
 box(w,h,d,mat,x,y,z) {
  let parts = this.boxShapes.get(mat);
  if (!parts) this.boxShapes.set(mat, parts = []);
  parts.push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
 }
 texture(kind){const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');c.fillStyle=kind==='dirt'?'#95836b':'#586047';c.fillRect(0,0,512,512);let seed=19;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<28000;i++){let v=Math.floor(50+rnd()*150);c.fillStyle=`rgba(${v+20},${v+10},${v},${rnd()*.3})`;const sz=rnd()*3+.3;c.fillRect(rnd()*512,rnd()*512,sz,sz);}const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='dirt'?3:30,kind==='dirt'?20:30);t.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());return t;}
 landscape(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(350,450),new THREE.MeshStandardMaterial({map:this.texture('grass'),roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(155,-.1,-100);ground.receiveShadow=true;this.scene.add(ground);
  const path=new THREE.Mesh(new THREE.PlaneGeometry(7,95,1,1),new THREE.MeshStandardMaterial({map:this.texture('dirt'),roughness:.98}));path.rotation.x=-Math.PI/2;path.position.set(-4,.01,-16);path.rotation.z=.12;path.receiveShadow=true;this.scene.add(path);
  const beach=new THREE.Mesh(new THREE.PlaneGeometry(13,450),this.material('#b2a18a'));beach.rotation.x=-Math.PI/2;beach.position.set(-18,-.06,-100);this.scene.add(beach);
  const bytes=new Uint8Array(128*128*4);for(let i=0;i<bytes.length;i+=4){const x=(i/4)%128,y=Math.floor(i/4/128);bytes[i]=128+Math.sin(x*.4+y*.7)*60;bytes[i+1]=128+Math.cos(x*.7-y*.3)*60;bytes[i+2]=230;bytes[i+3]=255;}const normals=new THREE.DataTexture(bytes,128,128);normals.needsUpdate=true;normals.wrapS=normals.wrapT=THREE.RepeatWrapping;
  this.ocean=new Water(new THREE.PlaneGeometry(700,900),{textureWidth:512,textureHeight:512,waterNormals:normals,sunDirection:this.sunPosition.clone().normalize(),sunColor:0xffedcc,waterColor:0x294e4b,distortionScale:2.8,fog:true});this.ocean.rotation.x=-Math.PI/2;this.ocean.position.set(-372,-.25,-150);this.scene.add(this.ocean);
  const stone=this.material('#78796a');let seed=812;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const rocks = [], trunks = [], foliage = [[], [], []];
  const transform = new THREE.Object3D();
  for (let i=0; i<150; i++) {
   const x = i<55 ? -20+rand()*7 : 9+rand()*100, z = rand()*170-130;
   const radius = .25+rand()*1.4;
   transform.scale.set(radius*(1+rand()), radius*(.4+rand()*.6), radius);
   transform.position.set(x,.05,z);
   transform.rotation.set(rand(),rand()*6,rand());
   transform.updateMatrix();
   rocks.push(transform.matrix.clone());
  }
  this.instance(new THREE.IcosahedronGeometry(1,2), stone, rocks, true, true);
  const trunkMat = this.material('#534b3d');
  const leafMats = ['#344b40','#425544','#53604a'].map(c=>this.material(c));
  for (let i=0; i<95; i++) {
   const x = 15+rand()*120, z = 30-rand()*190;
   if (x<25 && z<-22 && z>-65) continue;
   const height = 5+rand()*10;
   trunks.push(new THREE.Matrix4().makeScale(1,height,1).setPosition(x,height/2,z));
   for (let j=0; j<3; j++) {
    const width = height*.22*(1-j*.18);
    foliage[i%3].push(new THREE.Matrix4().makeScale(width,height*.5,width).setPosition(x,height*.53+j*height*.19,z));
   }
  }
  this.instance(new THREE.CylinderGeometry(.15,.34,1,7), trunkMat, trunks, true, false);
  const crown = new THREE.ConeGeometry(1,1,9);
  foliage.forEach((matrices,i) => this.instance(crown,leafMats[i],matrices,true,false));
  const grassMat=this.material('#777c54');const bladeGeo=new THREE.ConeGeometry(.06,.55,3);const blades=new THREE.InstancedMesh(bladeGeo,grassMat,2200);const dummy=new THREE.Object3D();for(let i=0;i<2200;i++){let x=-12+rand()*45,z=rand()*115-70;if(x>-9&&x<3){x+=16;}dummy.position.set(x,.2,z);dummy.rotation.set(rand()*.3,rand()*6,rand()*.3);dummy.scale.setScalar(.4+rand());dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}this.scene.add(blades);
  // Long low ridgelines keep the distant coast from ending at a flat horizon.
  const mountainMat=this.material('#6c7b72');for(let i=0;i<18;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(30+rand()*30,25+rand()*45,7),mountainMat);m.position.set(i*35-180,0,-240-rand()*40);m.scale.z=.6;this.scene.add(m);}
  const wood=this.material('#6d6050');for(let i=0;i<7;i++){const z=8-i*9;this.box(.16,1.1,.16,wood,-13,.5,z);if(i<6){this.box(.08,.08,9,wood,-13,.8,z-4.5);this.box(.08,.08,9,wood,-13,.4,z-4.5);}}
  this.sign('OCEAN ACCESS\nHOLD E TO FILL',-16,1.8,5,'#d5e2bf');this.sign('THE CLOUD™\nCOOLING INTAKE',0,4.8,-30,'#d5e2bf');
 }
 sign(text,x,y,z,color){const c=document.createElement('canvas');c.width=512;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#122b27dd';ctx.fillRect(0,0,512,160);ctx.strokeStyle='#d5dfac88';ctx.strokeRect(3,3,506,154);ctx.textAlign='center';ctx.fillStyle=color;ctx.font='500 27px monospace';text.split('\n').forEach((line,i)=>ctx.fillText(line,256,65+i*46));const m=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:true}));m.position.set(x,y,z);m.scale.set(4.7,1.47,1);this.scene.add(m);}
 facility(){
  const concrete=this.material('#c3c3b6'),metal=this.material('#6e817a',.35,.65),dark=this.material('#172b2b',.4,.5),glass=new THREE.MeshPhysicalMaterial({color:'#274e51',roughness:.15,metalness:.4});
  this.box(27,.45,18,concrete,4,.12,-43);this.box(25,7,15,concrete,4,3.7,-44);this.box(25.6,.3,15.6,metal,4,7.4,-44);this.box(23,3.8,.15,glass,4,4.4,-36.4);
  const panelLights = ['#bdd6b7','#91a7a0'].map(color => this.material(color,.5,.2));
  for(let x=-7;x<17;x+=1.65){this.box(.11,4,.22,metal,x,4.4,-36.2);for(let j=0;j<4;j++){this.box(.9,.07,.25,panelLights[j%2],x+.75,3+j*.7,-36);}}
  for(let x=-4;x<16;x+=5){this.box(3,1.4,3,metal,x,8.25,-44);const fan=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.15,32),dark);fan.position.set(x,9,-44);this.scene.add(fan);}
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,6,20),metal);pipe.rotation.z=Math.PI/2;pipe.position.set(-3,1,-33);this.scene.add(pipe);this.box(1.6,1.3,1.3,metal,0,.7,-32);this.box(1.2,.1,.9,dark,0,1.4,-31.8);this.box(1.1,.05,.8,this.material('#81a7a1',.12,.3),0,1.45,-31.8);
  const lightMat=new THREE.MeshBasicMaterial({color:'#cbeaab'});this.box(23,.05,.2,lightMat,4,6.5,-36.1);const labelCanvas=document.createElement('canvas');labelCanvas.width=1024;labelCanvas.height=128;const ctx=labelCanvas.getContext('2d');ctx.fillStyle='#233c37';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#dbe8cb';ctx.font='40px monospace';ctx.fillText('NIMBUS  /  INTELLIGENCE FACTORY',45,78);const label=new THREE.Mesh(new THREE.PlaneGeometry(14,1.75),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(labelCanvas)}));label.position.set(4,2,-36.2);this.scene.add(label);
  this.obstacles=[{minX:-8.8,maxX:16.8,minZ:-52,maxZ:-36.2},{minX:-1.1,maxX:1.1,minZ:-33,maxZ:-31.1}];
 }
 makeBucket(){
  this.bucket=new THREE.Group();this.camera.add(this.bucket);this.scene.add(this.camera);this.bucket.position.set(.42,-.5,-.82);this.bucket.rotation.x=.2;
  const steel=new THREE.MeshStandardMaterial({color:'#7e918d',metalness:.85,roughness:.3,side:THREE.DoubleSide});const shell=new THREE.Mesh(new THREE.CylinderGeometry(.27,.205,.45,64,1,true),steel);this.bucket.add(shell);
  const bottom=new THREE.Mesh(new THREE.CircleGeometry(.205,48),steel);bottom.rotation.x=-Math.PI/2;bottom.position.y=-.224;this.bucket.add(bottom);
  for(const y of [-.21,.215]){const rim=new THREE.Mesh(new THREE.TorusGeometry(y>0?.27:.207,.012,8,64),steel);rim.rotation.x=Math.PI/2;rim.position.y=y;this.bucket.add(rim);}
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.27,.009,8,48,Math.PI),steel);handle.position.y=.2;this.bucket.add(handle);
  this.bucketWater=new THREE.Mesh(new THREE.CircleGeometry(.248,48),new THREE.MeshPhysicalMaterial({color:'#508d8b',roughness:.12,metalness:.35,transparent:true,opacity:.86,side:THREE.DoubleSide}));this.bucketWater.rotation.x=-Math.PI/2;this.bucketWater.position.y=-.19;this.bucket.add(this.bucketWater);
  const skin=this.material('#ae8870',.95);const sleeve=this.material('#4e6559');const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.37,5,10),sleeve);forearm.rotation.z=-.6;forearm.rotation.x=-.8;forearm.position.set(.28,-.06,.13);this.bucket.add(forearm);const hand=new THREE.Mesh(new THREE.CapsuleGeometry(.047,.08,5,10),skin);hand.rotation.z=1;hand.position.set(.16,.12,.05);this.bucket.add(hand);
  this.stream=new THREE.Mesh(new THREE.CylinderGeometry(.014,.025,.45,10),new THREE.MeshPhysicalMaterial({color:'#96c8c3',transparent:true,opacity:.65,roughness:.1}));this.stream.position.set(-.1,-.24,-.12);this.bucket.add(this.stream);this.stream.visible=false;
 }
 bind(){
  const canvas=this.renderer.domElement;const enter=()=>{this.started=true;this.paused=false;document.querySelector('#intro').hidden=true;document.querySelector('#objective').style.display='block';document.querySelector('#pause').hidden=true;};
  document.querySelector('#start').onclick=enter;document.querySelector('#resume').onclick=enter;
  this.compass = [...document.querySelectorAll('#compass span, #compass b')];
  this.heading = null;
  document.addEventListener('pointerlockchange',()=>{if(this.started&&!document.pointerLockElement&&!matchMedia('(pointer:coarse)').matches){this.paused=true;this.keys={};document.querySelector('#pause').hidden=false;}});
  const look = (dx, dy) => { this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.55, 1.55); };
  document.addEventListener('mousemove', event => {
   if (document.pointerLockElement === canvas) look(event.movementX * .002, event.movementY * .002);
  });
  window.addEventListener('keydown', event => {
   if (!this.started || this.paused) return;
   if (['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown'].includes(event.code)) event.preventDefault();
   this.keys[event.code] = true;
   if (event.code === 'KeyU' && !event.repeat) { this.yaw += Math.PI; this.pitch = 0; }
  });
  window.addEventListener('keyup', e => this.keys[e.code] = false);
  window.addEventListener('blur', () => this.keys = {});
  let drag;
  canvas.addEventListener('pointerdown', event => {
   if (drag || !this.started || this.paused || document.pointerLockElement || ![0,2].includes(event.button)) return;
   drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
   canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
   if (event.pointerId !== drag?.id) return;
   const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
   if (!drag.moved && Math.hypot(dx, dy) < 4) return;
   look(dx * 2 * Math.PI / canvas.clientWidth, dy * 2.5 / canvas.clientHeight);
   drag.moved = true; drag.x = event.clientX; drag.y = event.clientY;
  });
  canvas.addEventListener('pointerup', event => {
   if (event.pointerId !== drag?.id) return;
   if (!drag.moved && event.pointerType === 'mouse' && event.button === 0) {
    try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch {}
   }
   drag = null;
  });
  for (const name of ['lostpointercapture','pointercancel']) canvas.addEventListener(name, e => { if (e.pointerId === drag?.id) drag = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.keys[key]=true;};for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>this.keys[key]=false);});
  document.querySelector('#restart').onclick=()=>{this.liters=this.delivered=this.runs=0;this.poured=false;this.camera.position.set(-9,1.72,13);this.yaw=-.19;this.pitch=-.02;};
 }
 setHudText(id, text) {
  const node = this.hud[id];
  if (node.textContent !== text) node.textContent = text;
 }
 update(dt){
  this.time+=dt;this.ocean.material.uniforms.time.value+=dt*.3;
  const active=this.started&&!this.paused;let moving=false;let flow=false;let pouredNow=false;
  if(active){
   const k = this.keys;
   this.yaw += (Number(!!k.Comma) - Number(!!k.Period)) * dt * 2.4;
   this.pitch = clamp(this.pitch + (Number(!!k.PageUp) - Number(!!k.PageDown)) * dt * 1.55, -1.55, 1.55);
   const forward = Number(!!(k.KeyW || k.ArrowUp)) - Number(!!(k.KeyS || k.ArrowDown));
   const side = Number(!!(k.KeyD || k.ArrowRight)) - Number(!!(k.KeyA || k.ArrowLeft));
   moving = !!(forward || side);
   const speed = (3.9 - this.liters * .11) * (k.ShiftLeft || k.ShiftRight ? 1.55 : 1);
   const len=Math.max(1,Math.hypot(forward,side));const dx=(-Math.sin(this.yaw)*forward+Math.cos(this.yaw)*side)*speed*dt/len,dz=(-Math.cos(this.yaw)*forward-Math.sin(this.yaw)*side)*speed*dt/len;
   const p=this.camera.position;const blocked=(x,z)=>this.obstacles.some(o=>x>o.minX-.3&&x<o.maxX+.3&&z>o.minZ-.3&&z<o.maxZ+.3);if(!blocked(p.x+dx,p.z))p.x=clamp(p.x+dx,-21,40);if(!blocked(p.x,p.z+dz))p.z=clamp(p.z+dz,-65,32);if(moving)this.walk+=dt*8;
   const nearOcean=p.x<-7&&p.x>-21&&p.z>7&&p.z<22,nearIntake=Math.hypot(p.x,p.z+30.5)<3;
   if(this.keys.KeyE&&nearOcean){this.liters=Math.min(10,this.liters+3.5*dt);flow=this.liters<10;}
   if(this.keys.KeyE&&nearIntake&&this.liters>0){const amount=Math.min(this.liters,4.5*dt);this.liters=Math.max(0,this.liters-amount);this.delivered+=amount;this.poured=true;flow=true;pouredNow=true;if(this.liters<.00001){this.liters=0;this.runs++;this.poured=false;}}
   this.setHudText('prompt',nearOcean?(this.liters>=10?'Bucket full · Follow the path to the cooling intake':'HOLD E · Collect ocean water'):nearIntake?(this.liters>0?'HOLD E · Pour into cooling intake':'Empty bucket · Return to the ocean'):this.liters>0?'Follow the path · Data center ahead':'Return to the shore · Ocean access behind you');
   this.setHudText('assignment', this.liters>0?'02 / Feed the machine':'01 / Fill your bucket');this.setHudText('hint',this.liters>0?'Carry water up the coastal path. The cooling intake is in front of the facility.':'Return to ocean access at the south end of the path. Hold E to collect water.');
  }
  this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');this.camera.position.y=1.72+(moving?Math.sin(this.walk)*.022:Math.sin(this.time*1.5)*.006);
  const heading = (Math.round(-this.yaw * 4 / Math.PI) % 8 + 8) % 8;
  if (this.heading !== heading) {
   this.heading = heading;
   this.compass.forEach((label, i) => { label.textContent = compassPoints[(heading + 2 * i + 6) % 8]; });
  }
  const targetTilt=pouredNow?-.85:0;this.bucket.rotation.z=THREE.MathUtils.lerp(this.bucket.rotation.z,targetTilt+(moving?Math.sin(this.walk*.5)*.025:0),.07);this.bucket.position.y=-.5+(moving?Math.sin(this.walk)*.012:Math.sin(this.time*1.7)*.004);
  this.bucketWater.visible=this.liters>.02;this.bucketWater.position.y=-.195+(this.liters/10)*.365;this.bucketWater.rotation.set(-Math.PI/2+(moving?Math.sin(this.walk*.7)*.035:Math.sin(this.time*2)*.006),0,Math.sin(this.time*2.5)*.01);this.stream.visible=flow;
  if (this.liters !== this.lastWater) {
   this.waterValue.data = this.liters.toFixed(1) + ' ';
   this.hud['water-bar'].style.width = this.liters*10+'%';
   this.lastWater = this.liters;
  }
  this.setHudText('delivered', this.delivered.toFixed(1)+' L');
  this.setHudText('runs', String(this.runs).padStart(2,'0'));
 }
}
