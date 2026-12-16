import { cp, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The artist's export contains built modules. Keep the hosting adaptations here
// so a future export can be checked and imported without hand-editing bundles.
const sourceArg = process.argv[2];
if (!sourceArg) throw new Error('Usage: node scripts/import-beach.mjs /path/to/build');
const source = path.resolve(sourceArg);
const destination = fileURLToPath(new URL('../public/beach/', import.meta.url));
const assetNames = await readdir(path.join(source, 'assets'));
const files = new Map();

async function edit(relativePath, transform) {
  const original = await readFile(path.join(source, relativePath), 'utf8');
  files.set(relativePath, transform(original));
}

function replaceOnce(text, original, replacement) {
  if (text.split(original).length !== 2) {
    throw new Error('The export has changed. Check the integration for ' + original);
  }
  return text.replace(original, () => replacement);
}

function replaceSection(text, start, end, replacement) {
  const first = text.indexOf(start);
  const last = text.indexOf(end, first + start.length);
  if (first < 0 || last < 0 || text.indexOf(start, first + start.length) !== -1) {
    throw new Error('The export has changed. Check the section beginning ' + start);
  }
  return replaceOnce(text, text.slice(first, last + end.length), replacement);
}

function asset(prefix, extension) {
  const matches = assetNames.filter(name => name.startsWith(prefix + '-') && name.endsWith(extension));
  if (matches.length !== 1) throw new Error('Expected one ' + prefix + ' ' + extension + ' in assets');
  return 'assets/' + matches[0];
}

const localAssetLinks = html => html.replaceAll('="/assets/', '="./assets/');

await edit('play.html', html => {
  html = localAssetLinks(html).replace('<title>Multiplayer Parody</title>', '<title>Spill the water</title>');
  html = replaceSection(html, '<style>html,body{overscroll-behavior:none', '</style>', '');
  html = replaceOnce(html, '</head>', '<link rel="stylesheet" href="./shore.css">\n</head>');
  html = replaceSection(html, '<div id="loading"><div class="ld">', '</body>', [
    '<div id="loading"><div class="loading-line"><span role="status">Opening the beach</span>',
    '<span class="pct" aria-hidden="true">0%</span></div><div class="bar" aria-hidden="true"><i></i></div>',
    '<div class="log" role="alert"></div></div>\n</body>',
  ].join(''));
  return replaceOnce(html, '<script type="module"', '<link rel="stylesheet" href="./navigation.css">\n  <script src="./session.js"></script>\n  <script type="module"');
});

await edit('design.html', html => localAssetLinks(html)
  .replace('Design Bible — Multiplayer Parody', 'Design notes · Spill the water')
  .replace(/^[^\S\n]*<link [^>]+https:\/\/fonts\.[^>]+>\s*$/gm, '')
  .replace('</head>', '<link rel="stylesheet" href="./type.css">\n  <link rel="stylesheet" href="./fonts/styles.css">\n</head>'));

await edit(asset('design', '.js'), js => replaceOnce(js, 'href="/">← Prototype hub', 'href="../launcher.html">← Game options'));
await edit(asset('events', '.js'), js => replaceOnce(js,
  'var z=new Map;function B(e,t=96,n=`disc`){let r=',
  'var z=new Map,markSizes=new Set([32,44,48,64,72,96,128,160,256]);function B(e,t=96,n=`disc`){if(n===`disc`&&markSizes.has(t))return `./marks/${e}-${t}.png`;let r='));
await edit(asset('BufferGeometryUtils', '.js'), js => {
  const anchor = 'float sd = max(dot(d, uSunDir), 0.0);';
  js = replaceOnce(js, anchor, '${dreamSky}\n        ' + anchor);
  js = replaceOnce(js, 'uCloudSharp:{value:e.cloudSharp??.25}', 'uCloudSharp:{value:e.cloudSharp??.25},uTitanStorm:titanStorm');
  js = replaceOnce(js, 'uniform float uTime, uStepTime, uCloudAmt,', 'uniform float uTitanStorm, uTime, uStepTime, uCloudAmt,');
  js = replaceOnce(js, '${e.extraFrag??``}\n        gl_FragColor', '${e.extraFrag??``}\n        ${stormSky}\n        gl_FragColor');
  return 'import { dreamSky, stormSky } from "../sky-art.js";\nimport { titanStorm } from "../titan-disaster.js";\n' + js;
});
await edit(asset('play', '.css'), css => {
  const fonts = css.match(/@font-face\{[^}]*\}/g);
  if (!fonts?.length) throw new Error('Could not find the bundled game fonts');
  files.set('type.css', fonts.join('\n').replaceAll('url(/assets/', 'url(./assets/') + '\n');
  return replaceOnce(css.replaceAll('url(/assets/', 'url(./'), 'content:"$ install "', 'content:""');
});
await edit(asset('play', '.js'), js => {
  // The preload map contains "assets/…", and the loader JS lives inside assets/.
  js = replaceOnce(js, 'cs=function(e){return`/`+e}', 'cs=function(e){return`../`+e}');
  js = js.replaceAll('new URL(`/assets/basis_transcoder-', 'new URL(`./basis_transcoder-');
  js = replaceOnce(js, 'setTranscoderPath(`/basis/`)', 'setTranscoderPath(`./basis/`)');
  js = replaceOnce(js, '=`/models/`', '=`./models/`');
  js = replaceOnce(js, 'cp.loadAsync(`${up}${e}.glb`)', 'readModel(cp,`${up}${e}.glb`)');
  js = replaceOnce(js, 'this.scene.add(o),await this.compileAhead(15e3)', 'this.scene.add(o),prepareBeachAudio(Y),await this.compileAhead(15e3)');
  js = replaceOnce(js, 'try{this.live=new e({latencyHint:`interactive`})}catch{return}this.attach(this.live),this.loadAll()',
    'try{this.live=this.prepared||new e({latencyHint:`interactive`})}catch{return}this.prepared?(this.ctx=this.live,this.prepared=null,this.musicEng.auto=!0,this.setVolumes(this.vol)):this.attach(this.live),this.loadAll()');
  // Meshopt's worker path produces the same vertex/index buffers and leaves
  // animation input responsive while a large actor is being decoded.
  js = replaceOnce(js, 'pp=!0,sp.detectSupport(e),dp()', 'pp=!0,enableMeshWorkers(op),sp.detectSupport(e),dp()');
  js = replaceOnce(js, 'installAssetWarmer(){wp(async e=>{let t=this.renderer;', 'installAssetWarmer(){wp(async e=>{if(e.userData.titanSurface)return warmTitanModel(this,e,Cv,xv);let t=this.renderer;');
  js = replaceOnce(js, 'async load(){let e;try{e=await yp(this.id)}', 'async load(){let extras=this.opts.extraClips?yp(`${this.id}__2`).catch(()=>null):null;let e;try{e=await yp(this.id)}');
  js = replaceOnce(js, 'if(this.opts.extraClips)try{let e=await yp(`${this.id}__2`);r.push(...e.animations)}catch{}if(await Tp(n),',
    'if(extras){let e=await extras;e&&r.push(...e.animations)}if(window.__game?.disaster.prepareModel(this.root,n),await Tp(n),');
  js = replaceOnce(js, 'let s=Gp(o),c=Wp(s,t);await Tp(c)', 'let s=Gp(o),c=Wp(s,t);window.__game?.disaster.prepareModel(i,c);await Tp(c)');
  js = replaceOnce(js, 'await cb.init(_b),cb.start_loop(),fb.querySelector', 'await cb.init(_b),cb.start_loop(),await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))),fb.querySelector');
  js = replaceOnce(js, 'e.icon.startsWith(`data:`)?`<img', '(e.icon.startsWith(`data:`)||e.icon.startsWith(`./marks/`))?`<img');
  js = replaceSection(js, 'loadAll(){if(!this.ctx)return Promise.resolve();if(this.loading)return this.loading;',
    'this.loading}setStyle(e){', 'loadAll(){if(this.ctx)this.requestSamples=sampleBank(this,sd,cd)}setStyle(e){');
  js = replaceOnce(js, 'pick(e){let t=sd[e]', 'pick(e){this.requestSamples?.(e);let t=sd[e]');
  // Warm the whole map once behind the loading screen. Streamed models still
  // use the export's per-asset compile queue before they enter the scene.
  js = replaceOnce(js, 'await this.compileAhead(15e3)', 'await this.warmUp()');
  js = replaceOnce(js, 'this.featBackpay(),this.warmUp(),setTimeout(()=>void this.warmUp(),9e3),', 'this.featBackpay(),');
  js = replaceSection(js, 'let e=hn.flatMap(e=>[64,44,160].map(t=>()=>S(e,t)))', 'setTimeout(()=>void this.warmUp(),7e3)', '');
  js = replaceOnce(js, 'for(let e of hn)for(let t of[256,128,72])S(e,t),await ib();', '');
  js = replaceOnce(js, 'this.el.classList.toggle(`hidden`,!e),e){this.structure=``,this.render();', 'this.el.classList.toggle(`hidden`,!e),e){this.render();');
  // Skip hidden rankings. Record expansion before the early return so the
  // first L press can immediately display fresh values.
  js = replaceOnce(js, 'updateRace(e,t,n,r){let i=', 'updateRace(e,t,n,r){this.raceEl.parentElement.classList.toggle(`expanded`,this.boardExpanded);if(!this.boardExpanded&&document.body.classList.contains(`hud-compact`))return;let i=');
  js = replaceOnce(js, 'this.lapEl.textContent=`T${i[0][2]}`,this.raceEl.parentElement.classList.toggle(`expanded`,this.boardExpanded),', 'this.lapEl.textContent=`T${i[0][2]}`,');
  js = js.replaceAll('<img src="${tv(', '<img decoding="async" src="${tv(');
  js = replaceOnce(js, 'this.canvas=e,addEventListener(`keydown`', 'this.canvas=e,installMouseLook(this),addEventListener(`keydown`');
  js = replaceOnce(js, '!this.locked&&this.wantsLock?this.requestLock():this.press(`primary`)',
    'this.locked&&this.press(`primary`)');
  js = replaceOnce(js, 'let e=this.canvas.requestPointerLock?.({unadjustedMovement:!1});e&&typeof e.catch==`function`&&e.catch(()=>this.canvas.requestPointerLock?.())',
    'requestMouseLook(this)');
  js = replaceSection(js, ',bv=class{el;onStart;onHover;onPick;onTheme;', 'hide(){this.el.remove()}};async function xv(',
    ';async function xv(');
  js = replaceSection(js, 'showTitle(){this.mode=`title`;let e={pastel:`Prototype A`',
    'async start(e,t){', 'async start(e,t){');
  js = replaceOnce(js, 'if(Y.init(),Y.resume(),Y.setStyle(this.style.id),Y.music(!0),Y.uiClick(),this.eco.name=e', 'if(this.eco.name=e');
  js = replaceOnce(js, 'window.__noIntro||(this.intro={t:0,from:this.camera.position.clone(),fromQ:this.camera.quaternion.clone()}),', '');
  js = replaceOnce(js, '!this.touch)this.input.wantsLock=!0,this.input.requestLock();else{', '!this.touch)this.input.wantsLock=!0;else{');
  js = replaceSection(js, 'else{if(this.buildTouch(),window.top===window)try{', 'document.addEventListener(`visibilitychange`',
    'else{this.buildTouch(),this.deliveryRun.receipts.attachTouch(this.touchUI.el);document.addEventListener(`visibilitychange`');
  js = replaceOnce(js, 'ky(()=>cb?.letGo());', '');
  js = replaceSection(js, ',pb=lb.querySelector(`.tip`)', 'fb.firstElementChild.remove()}',
    ',mb=0,hb=0;function _b(e){mb=Math.max(mb,e)}');
  js = replaceSection(js, 'var vb=[`beyond 5.6 m', '};bb();async function xb()', 'async function xb()');
  js = replaceOnce(js, 't.textContent=`something broke: ${e?.message??e}`', 't.textContent=`The beach could not open. Reload the page or try a browser with WebGL 2 enabled.`');
  js = replaceOnce(js, '<kbd>W</kbd> to the shoreline. <kbd>CLICK</kbd> to scoop.',
    'Walk to the surf with <kbd>↑</kbd> or <kbd>W</kbd>. Look down and <kbd>Left-click</kbd> to scoop.');
  js = replaceOnce(js, 'Walk down to the water and tap to scoop.', 'Walk into the surf, look down and tap <kbd>Scoop</kbd>.');
  js = replaceOnce(js, '<kbd>CLICK</kbd> to scoop. Your hands hold 0.5 L.', '<kbd>Left-click</kbd> to scoop. Your hands hold 0.5 L.');
  js = replaceOnce(js, 'i=this.eco.affiliated?`Walk to <b>${r}</b> behind you. ${this.touch?`Tap `+e:e}. Sprinting spills water.`:`Walk to <b>any lab logo</b> behind you. ${this.touch?`Tap `+e:e}. Sprinting spills water.`',
    'i=this.touch?`Left thumb moves · right thumb looks · tap <kbd>Turn</kbd> for the labs.`:`<kbd>Arrows</kbd> move · drag to look · <kbd>U</kbd> turns you around.`');
  js = replaceOnce(js, 'zu={Space:`jump`', 'zu={KeyU:`turnAround`,Space:`jump`');
  js = replaceOnce(js, 'wireInputHooks(){this.input.onLockChange=', 'wireInputHooks(){installFallbackPause(this);this.input.onLockChange=');
  js = replaceOnce(js, 'this.sprinting=t.sprint&&t.y>.3&&this.onGround',
    'this.sprinting=t.sprint&&(t.x*t.x+t.y*t.y)>.09&&this.onGround');
  js = replaceOnce(js, 'let o=a>.94&&-i>.5', 'let o=a>.94');
  js = replaceOnce(js, 'x?(this.pos.x=_,this.pos.z=v):(this.vel.x*=.2,this.vel.z*=.2)',
    'x?(this.pos.x=_,this.pos.z=v):slideAtShore(this,_,v,r)');
  js = replaceOnce(js, 'behind:l.z>1,label:a', 'behind:l.z>1,bearing:waypointAngle(n-t.x,i-t.z,this.player.yaw),label:a');
  js = replaceOnce(js, 'e.behind&&(i=n-i<n/2?-1:n+1,a=r*.62)',
    'e.behind&&(i=n*(.5+.49*Math.cos(e.bearing)),a=r*(.5+.48*Math.sin(e.bearing)))');
  js = replaceOnce(js, 'Math.atan2(a-r/2,i-n/2)}rad', '(e.behind?e.bearing:Math.atan2(a-r/2,i-n/2))}rad');
  js = replaceOnce(js, 'let o=n.consumeLook(),s=this.lookPend;s.yaw+=o.yaw',
    'let o=n.consumeLook(),s=this.lookPend;if(this.paused||this.shop.open||this.chatOpen){s.yaw=s.pitch=o.yaw=o.pitch=0}else{keyboardLook(n,t,o);n.wasPressed(`turnAround`)&&turnAround(this,s,o)}s.yaw+=o.yaw');
  js = replaceOnce(js, 'this.pitch=W(this.pitch+t,-1.45,1.45)', 'this.pitch=W(this.pitch+t,-1.55,1.55)');
  js = replaceSection(js, 'if(s.yaw-=u.yaw,s.pitch-=u.pitch,this.lookAccum=u,this.cinematic.on&&this.cinematic.target){',
    'else this.player.look(u.yaw,u.pitch);', 's.yaw-=u.yaw,s.pitch-=u.pitch,this.lookAccum=u,this.player.look(u.yaw,u.pitch);');
  js = replaceOnce(js, 'this.cinematic.on&&(this.camera.position.y+=ns(0,2,this.cinematic.t)*3),', '');
  js = replaceSection(js, 'let m=()=>(this.charge||this.tcharge?.5:', ')*1.5,h=(e,t)=>', 'let h=(e,t)=>');
  js = replaceOnce(js, 'let t=m();this.input.addTouchLook((e.clientX-r)*t,(e.clientY-i)*t)', 'swipeLook(this.input,e.clientX-r,e.clientY-i)');
  js = replaceOnce(js, 'this.touch&&this.assistAim(n.tgt.pos,e,n.tgt.kind===`player`),', '');
  js = replaceOnce(js, 'this.touch&&this.assistAim(n.f.pos,e,!1),', '');
  js = replaceSection(js, 'assistAim(e,t,n){', 'tappedNotHeld(e){', 'tappedNotHeld(e){');
  js = replaceOnce(js, '<button class="jump" data-b="jump">JUMP</button>',
    '<button class="turn-around" data-b="turnAround" aria-label="Turn around 180 degrees">↶ Turn</button><button class="jump" data-b="jump">JUMP</button>');
  const releaseButton = '(e===`jump`||e===`shop`)&&this.input.release(e)';
  if (js.split(releaseButton).length !== 3) throw new Error('Check the touch button release handlers');
  js = js.replaceAll(releaseButton, '(e===`jump`||e===`shop`||e===`turnAround`)&&this.input.release(e)');
  js = replaceOnce(js, '<kbd>W A S D</kbd>move', '<kbd>Arrows / WASD</kbd>move');
  js = replaceOnce(js, '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>Walk</span>', '<kbd>Arrows / WASD</kbd><span>Move in any direction</span>');
  js = replaceOnce(js, '<kbd>Click</kbd>scoop / pour', '<kbd>Mouse / , .</kbd>look</span><span><kbd>Left-click</kbd>scoop / pour</span><span><kbd>U</kbd>turn around');
  js = replaceOnce(js, '<kbd>Mouse</kbd><span>Look</span>', '<kbd>Mouse</kbd><span>Look freely. Drag with either mouse button if the pointer is visible.</span>');
  js = replaceOnce(js, '<kbd>Click</kbd><span>Scoop at the water, pour at a funnel',
    '<kbd>, and .</kbd><span>Turn left or right. Page Up / Down looks up or down.</span></div>\n    <div><kbd>U</kbd><span>Turn around 180°</span></div>\n    <div><kbd>Left-click</kbd><span>Scoop at the water, pour at a funnel');
  js = replaceOnce(js, 'Push it all the way up to sprint', 'Push to the edge in any direction to sprint');
  js = replaceOnce(js, '<kbd>Right thumb</kbd><span>Drag to look</span>',
    '<kbd>Right thumb</kbd><span>Drag to look</span></div>\n    <div><kbd>Turn</kbd><span>Turn around 180°</span>');
  js = replaceOnce(js, 'document.title=`Multiplayer Parody — ', 'document.title=`Spill the water · ');
  js = replaceOnce(js, 't.href=`https://fonts.googleapis.com/css2?${e.ui.fonts}&display=swap`', 't.href=`./fonts/styles.css`');
  js = replaceOnce(js, '<h2>Settings</h2>', '<h2>Settings</h2><a class="launcher-link" href="../launcher.html">Game options</a> <button type="button" data-delivery-receipt>Last receipt</button><label class="set"><span>Detailed HUD</span><input type="checkbox" data-detailed-hud></label><label class="set"><span>Receipt name</span><input data-receipt-name maxlength="16" autocomplete="off"></label>');
  js = replaceOnce(js, 'new xy({settings:this.settings', 'new xy({economy:this.eco,settings:this.settings');
  js = replaceOnce(js, 'wireSettings(e){let t=this.h.settings', 'wireSettings(e){wireReceiptName(e,this.h.economy);let t=this.h.settings');
  js = replaceOnce(js, 'Spend tokens. Carry more. Feed the machine.', 'Spend game tokens on gear. Gloves → Cup → Beach Pail → Bucket.');
  js = replaceOnce(js, '`Coming soon`:`${U_}<b>${i(o)}</b>', '`Coming soon`:`${a===`ok`?`Buy · `:``}${U_}<b>${i(o)}</b>');
  js = replaceOnce(js, 'n.label.innerHTML!==c&&(n.label.innerHTML=c)',
    'n.label.innerHTML!==c&&(n.label.innerHTML=c,n.btn.setAttribute(`aria-label`,a===`ok`?`Buy ${r.name} for ${i(o)} game tokens`:r.name+` · `+n.label.textContent.trim()))');
  js = replaceOnce(js, '<div class="rate">tokens</div>', '<div class="rate">game tokens</div>');
  js = replaceOnce(js, '/ s`:`tokens`;this.rateHtml', '/ s`:`game tokens`;this.rateHtml');
  js = replaceOnce(js, 't.step(this.stepIdx,this.nextTime+e,this.intensity)',
    't.step(this.stepIdx,this.nextTime+e,this.intensity),playShorePhrase(t,this.stepIdx,this.nextTime+e,this.beach)');
  js = replaceOnce(js, 'build(){let e=this.root;this.crossEl=', 'build(){let e=this.root;this.carry=carryStatus(this);this.crossEl=');
  js = replaceOnce(js, 'this.amtEl.textContent=r);let a=t>.05?', 'this.amtEl.textContent=this.carry.amount.textContent=r);let a=t>.05?');
  js = replaceOnce(js, 'c.l=o,G_(`.l`,this.vesselEl).innerHTML=o', 'c.l=o,G_(`.l`,this.vesselEl).innerHTML=o,this.carry.volume.textContent=G_(`.l`,this.vesselEl).textContent');
  js = replaceOnce(js, 'tokenTarget(){let e=this.tokensEl.querySelector(`.coin`).getBoundingClientRect()', 'tokenTarget(){let e=(document.body.classList.contains(`hud-compact`)?this.carry.balance:this.tokensEl.querySelector(`.coin`)).getBoundingClientRect()');
  js = replaceOnce(js, 'this.titans=new Wg(', 'this.disaster=new TitanDisaster(this,hs,Y),this.titans=new Wg(');
  js = replaceOnce(js, 'let n=this.titans.start(e);', 'let n=this.titans.start(e);this.disaster.arrive(n);');
  js = replaceOnce(js, 'o.titan.height*wg*', 'o.titan.height*wg*titanScale*');
  if (js.split('this.company.titan.height*wg').length !== 4) throw new Error('Check titan formation scaling');
  js = js.replaceAll('this.company.titan.height*wg', 'this.company.titan.height*wg*titanScale');
  js = replaceOnce(js, 'Math.min(70,n[1]*.5)', 'Math.min(70*titanScale,n[1]*.5)');
  js = replaceOnce(js, 'n.scale.setScalar(72)', 'n.scale.setScalar(72*titanScale)');
  js = replaceOnce(js, 'this.titans.update(r,t),this.updateTitanShadows()', 'this.titans.update(r,t),this.disaster.update(r),this.updateTitanShadows()');
  js = replaceOnce(js, 'this.menace=Bo(this.menace,+!!this.titans.busy,.7,e);', 'this.menace=Bo(this.menace,+!!this.titans.busy,.7,e),titanStorm.value=this.menace;');
  js = replaceOnce(js, '(1-this.menace*.1)', '(1-this.menace*.29)');
  js = replaceOnce(js, 'Y.titanStep(t.x,t.y,t.z,n*1.3);', 'Y.titanStep(t.x,t.y,t.z,n*1.3),e.disaster.impact(t);');
  js = replaceOnce(js, 'impact(t){Y.titanImpact(t.x,t.y,t.z)', 'impact(t){e.disaster.impact(t,!0),Y.titanImpact(t.x,t.y,t.z)');
  js = replaceOnce(js, 'this.style===`balloon`&&this.squeak(a.input,o+.02,.22*i,J(.85,1.15))', '');
  js = replaceOnce(js, 'encodeURIComponent(location.origin)', 'encodeURIComponent(new URL(`../`,location.href).href)');
  // A delivery already saves at the end of this frame. Include its full reward
  // in that save even when the page closes before the last animated coin lands.
  js = replaceOnce(js, ',E=0;this.hud.flyCoins(w.x,w.y,T,e=>{let t=e===T-1?x-E:x/T;E+=t,this.eco.earn(t),Y.token(',
    ';this.eco.earn(x),this.hud.flyCoins(w.x,w.y,T,e=>{Y.token(');
  // Attach to the existing scoop, spill, throw and payment events. The receipt
  // and the wallet consume the same payment, including bonuses and partial throws.
  js = replaceOnce(js, 'this.showTitle(),window.__game=this,window.THREE=hs', 'this.deliveryRun=new DeliveryRun(this,hs,Y),window.__game=this,window.THREE=hs,beginBeach(this,Y)');
  js = replaceOnce(js, 'this.loadScooped+=this.fill-r;', 'this.loadScooped+=this.fill-r,this.deliveryRun.scoop(this.fill-r,r);');
  js = replaceOnce(js, '},this.camera);let p=(Math.hypot(this.player.vel.x', '},this.camera);this.deliveryRun.update(t);let p=(Math.hypot(this.player.vel.x');
  js = replaceOnce(js, 'this.buffs.bucket&&(r=0);let i=Math.min(this.fill,r*e)', 'r=this.deliveryRun.lossRate(r),this.buffs.bucket&&(r=0);let i=Math.min(this.fill,r*e)');
  js = replaceOnce(js, 'if(Y.footstep(e,t),this.stepSide=', 'if(Y.footstep(this.deliveryRun.footstep(e),t),this.deliveryRun.carriedStep(),this.stepSide=');
  js = replaceOnce(js, 'this.shots.push({mesh:O,from:ee', 'this.shots.push({trip:this.deliveryRun.takeRun(),mesh:O,from:ee');
  js = replaceOnce(js, 'this.deliver(n,{litres:e.grade', 'this.deliver(n,{trip:e.trip,litres:e.grade');
  js = replaceOnce(js, 'this.hud.receipt(D,ee,`${U_}+${i(x)}`,te)', 'this.hud.receipt(D,ee,`${U_}+${i(x)}`,[...this.deliveryRun.finish(t,O[e.company].name,n,r,x),...te])');
  js = replaceOnce(js, 'this.eco.reset(),this.quests.reset()', 'this.deliveryRun.receipts.clear(),this.deliveryRun.secrets.clear(),this.eco.reset(),this.quests.reset()');
  return 'import { installMouseLook, requestMouseLook, turnAround, installFallbackPause, keyboardLook, swipeLook, slideAtShore, waypointAngle } from "../mouse-look.js";\n' +
    'import { beginBeach, prepareBeachAudio, wireReceiptName } from "../shore-title.js";\n' +
    'import { carryStatus } from "../carry-hud.js";\n' +
    'import { readModel, sampleBank, enableMeshWorkers, warmTitanModel } from "../stream-assets.js";\n' +
    'import { TitanDisaster, titanScale, titanStorm } from "../titan-disaster.js";\n' +
    'import { playShorePhrase } from "../shore-music.js";\n' +
    'import { DeliveryRun } from "../delivery-run.js";\n' + js;
});

// The export's filenames still contain its original build hashes after patching.
// Version every edge of its circular module graph together, including preloads.
const bundles = assetNames.filter(name => name.endsWith('.js') && !name.startsWith('basis_transcoder-'));
const adapters = ['mouse-look.js', 'delivery-run.js', 'sky-art.js', 'shore-music.js', 'shore-title.js', 'shore-secrets.js', 'shore.css', 'carry-hud.js', 'titan-disaster.js', 'stream-assets.js'];
const digest = createHash('sha256').update(await readFile(new URL(import.meta.url)));
for (const name of adapters) digest.update(await readFile(path.join(destination, name)));
for (const name of bundles) {
  const file = 'assets/' + name;
  if (!files.has(file)) files.set(file, await readFile(path.join(source, file), 'utf8'));
  digest.update(files.get(file));
}
const version = '?v=' + digest.digest('hex').slice(0, 10);
const runtime = new Set([...bundles, ...adapters, path.basename(asset('play', '.css'))]);
for (const [name, content] of files) {
  if (name.endsWith('.html') || name.endsWith('.js')) {
    files.set(name, content.replace(/(["'`])((?:\.{1,2}\/|assets\/)[\w./-]+\.(?:js|css))\1/g,
      (match, quote, url) => runtime.has(path.posix.basename(url)) ? quote + url + version + quote : match));
  }
}

// Validate the patches before copying anything into the project.
for (const directory of ['assets', 'basis', 'cards', 'hub', 'models', 'sfx', 'voices']) {
  await cp(path.join(source, directory), path.join(destination, directory), {
    recursive: true,
    filter: file => !path.basename(file).startsWith('.'),
  });
}
for (const [name, content] of files) await writeFile(path.join(destination, name), content);
console.log('Imported the beach game into public/beach.');
